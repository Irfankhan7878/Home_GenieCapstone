/**
 * Cloudinary Service — Client-side signed uploader
 *
 * Configure via Vite environment variables:
 * - VITE_CLOUDINARY_CLOUD_NAME
 * - VITE_CLOUDINARY_API_KEY
 * - VITE_CLOUDINARY_API_SECRET
 */

const CLOUDINARY_API_KEY = import.meta.env.VITE_CLOUDINARY_API_KEY || '';
const CLOUDINARY_API_SECRET = import.meta.env.VITE_CLOUDINARY_API_SECRET || '';
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '';

/**
 * Helper to compute SHA-1 hash for Cloudinary signed uploads
 */
async function computeSha1(message) {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-1', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

export const cloudinaryService = {
  getCloudName() {
    return CLOUDINARY_CLOUD_NAME;
  },

  getApiKey() {
    return CLOUDINARY_API_KEY;
  },

  /**
   * Upload an image file (File, Blob, or base64 DataURL) to Cloudinary using signed upload
   * @param {File|Blob|string} file - The file or base64 data URL to upload
   * @param {Object} options - Optional folder, tags, etc.
   * @returns {Promise<{ secure_url: string, public_id: string, url: string }>}
   */
  async uploadImage(file, options = {}) {
    const cloudName = options.cloudName || CLOUDINARY_CLOUD_NAME;
    if (!cloudName || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
      throw new Error('Cloudinary environment variables (VITE_CLOUDINARY_CLOUD_NAME, VITE_CLOUDINARY_API_KEY, VITE_CLOUDINARY_API_SECRET) are not configured.');
    }
    const folder = options.folder || 'karmika_profiles';
    const timestamp = Math.floor(Date.now() / 1000);

    // Prepare parameters in alphabetical order for Cloudinary signing
    // Cloudinary signature formula: SHA1(sorted_params_string + api_secret)
    const signString = `folder=${folder}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`;
    const signature = await computeSha1(signString);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('api_key', CLOUDINARY_API_KEY);
    formData.append('timestamp', timestamp.toString());
    formData.append('folder', folder);
    formData.append('signature', signature);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;

    try {
      const response = await fetch(uploadUrl, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || data.error) {
        const errorMsg = data.error?.message || `Cloudinary upload failed with status ${response.status}`;
        console.error('Cloudinary upload error:', errorMsg);
        throw new Error(errorMsg);
      }

      return {
        secure_url: data.secure_url,
        url: data.url,
        public_id: data.public_id,
        format: data.format,
        width: data.width,
        height: data.height,
      };
    } catch (err) {
      console.error('cloudinaryService.uploadImage failed:', err);
      throw err;
    }
  },

  /**
   * Get an optimized thumbnail URL using Cloudinary face-detection auto-crop
   * @param {string} url - The original Cloudinary URL
   * @param {number} size - Desired square pixel dimension (default 200)
   */
  getThumbnail(url, size = 200) {
    if (!url || !url.includes('cloudinary.com')) return url;
    // Insert transformation right after "/upload/"
    const transformation = `c_fill,g_face,w_${size},h_${size},q_auto,f_auto/`;
    return url.replace('/upload/', `/upload/${transformation}`);
  },
};
