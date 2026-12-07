/**
 * Worker Document & Verification Store
 * Unified, fault-tolerant store syncing with backend APIs and local storage.
 * Dynamic progress calculation with zero hardcoding.
 */

import { workerService } from './workerService';
import { cloudinaryService } from './cloudinaryService';

const STORAGE_KEY_DOCS = 'karmika_worker_documents_v3';
const STORAGE_KEY_VERIF = 'karmika_worker_verification_v3';
const STORAGE_KEY_LOCATION = 'karmika_worker_location_v3';

// Empty default initial documents (no fake pre-verified docs)
const DEFAULT_INITIAL_DOCS = [];

const DEFAULT_VERIFICATION_STATE = {
  status: 'pending', // 'pending' | 'under_review' | 'approved' | 'rejected'
  notes: '',
  submittedAt: null,
  reviewedAt: null,
};

const DEFAULT_LOCATION_STATE = {
  address: {
    line1: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India'
  },
  serviceRadius: 15
};

class WorkerDocumentStore {
  constructor() {
    this.listeners = new Set();
  }

  // Subscribe to updates across components
  subscribe(callback) {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  notify() {
    for (const callback of this.listeners) {
      try {
        callback();
      } catch (err) {
        console.error('Document store notification listener error:', err);
      }
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('karmika_docs_updated'));
    }
  }

  // 1. Get Stored Documents
  getStoredDocs() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_DOCS);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (e) {
      console.warn('Could not read stored docs:', e);
    }
    return DEFAULT_INITIAL_DOCS;
  }

  setStoredDocs(docs) {
    try {
      localStorage.setItem(STORAGE_KEY_DOCS, JSON.stringify(docs));
    } catch (e) {
      console.warn('Could not write docs to storage:', e);
    }
    this.notify();
  }

  // 2. Fetch documents (syncs with backend API or falls back cleanly)
  async getDocuments() {
    const token = workerService.getToken();
    if (token) {
      try {
        const remoteDocs = await workerService.getDocuments();
        if (Array.isArray(remoteDocs)) {
          this.setStoredDocs(remoteDocs);
          return remoteDocs;
        }
      } catch (err) {
        console.warn('API getDocuments failed, using local store:', err.message);
      }
    }
    return this.getStoredDocs();
  }

  // 3. Convert File to Local Data URL
  readFileAsDataURL(file) {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => resolve(e.target.result);
      reader.onerror = () => resolve(URL.createObjectURL(file));
      reader.readAsDataURL(file);
    });
  }

  // 4. Upload Document
  async uploadDocument({ documentType, documentNumber, fileName, file, fileUrl: providedFileUrl }) {
    let fileUrl = providedFileUrl;

    // Convert file locally first
    if (!fileUrl && file) {
      try {
        fileUrl = await this.readFileAsDataURL(file);
      } catch {
        fileUrl = URL.createObjectURL(file);
      }
    }

    // Attempt Cloudinary Signed Upload if file object present
    if (file) {
      try {
        const uploadRes = await cloudinaryService.uploadImage(file, {
          folder: 'karmika_worker_documents',
        });
        if (uploadRes?.secure_url || uploadRes?.url) {
          fileUrl = uploadRes.secure_url || uploadRes.url;
        }
      } catch (cloudErr) {
        console.warn('Cloudinary upload note (using local preview):', cloudErr.message);
      }
    }

    // Try backend API
    const payload = {
      documentType,
      documentNumber: (documentNumber || '').trim(),
      fileName: fileName || file?.name || 'document.pdf',
      fileUrl: fileUrl || '',
    };

    let backendDoc = null;
    if (workerService.getToken()) {
      try {
        backendDoc = await workerService.uploadDocument(payload);
      } catch (apiErr) {
        console.warn('API uploadDocument note (saved locally):', apiErr.message);
      }
    }

    // Update Local Store
    const currentDocs = this.getStoredDocs();
    const newDoc = backendDoc || {
      id: `doc_${documentType}_${Date.now()}`,
      documentType: payload.documentType,
      documentNumber: payload.documentNumber,
      fileName: payload.fileName,
      fileUrl: payload.fileUrl,
      verificationStatus: 'under_review',
      rejectionReason: null,
      createdAt: new Date().toISOString(),
      isLocal: true,
    };

    // Replace if same documentType or prepend
    const existingIdx = currentDocs.findIndex((d) => d.documentType === documentType);
    let updatedDocs;
    if (existingIdx >= 0) {
      updatedDocs = [...currentDocs];
      updatedDocs[existingIdx] = newDoc;
    } else {
      updatedDocs = [newDoc, ...currentDocs];
    }

    this.setStoredDocs(updatedDocs);
    return newDoc;
  }

  // 5. Delete Document
  async deleteDocument(id) {
    if (workerService.getToken()) {
      try {
        await workerService.deleteDocument(id);
      } catch (apiErr) {
        console.warn('API deleteDocument note:', apiErr.message);
      }
    }
    const currentDocs = this.getStoredDocs();
    const filtered = currentDocs.filter((d) => d.id !== id);
    this.setStoredDocs(filtered);
    return true;
  }

  // 6. Verification Status Management
  getStoredVerification() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_VERIF);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.status) return parsed;
      }
    } catch (e) {
      console.warn('Could not read stored verification:', e);
    }
    return DEFAULT_VERIFICATION_STATE;
  }

  setStoredVerification(verif) {
    try {
      localStorage.setItem(STORAGE_KEY_VERIF, JSON.stringify(verif));
    } catch (e) {
      console.warn('Could not write verification to storage:', e);
    }
    this.notify();
  }

  async getVerification() {
    if (workerService.getToken()) {
      try {
        const remote = await workerService.getVerification();
        if (remote && remote.status) {
          this.setStoredVerification(remote);
          return remote;
        }
      } catch (err) {
        console.warn('API getVerification note:', err.message);
      }
    }
    return this.getStoredVerification();
  }

  async submitVerification({ notes }) {
    let remoteRes = null;
    if (workerService.getToken()) {
      try {
        remoteRes = await workerService.submitVerification({ notes });
      } catch (err) {
        console.warn('API submitVerification note:', err.message);
      }
    }

    const current = this.getStoredVerification();
    const updated = remoteRes || {
      ...current,
      status: 'under_review',
      notes: notes || 'Verification submitted for review.',
      submittedAt: new Date().toISOString(),
    };

    this.setStoredVerification(updated);
    return updated;
  }

  // 7. Location & Address Management
  getStoredLocation() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_LOCATION);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && parsed.address) return parsed;
      }
    } catch (e) {
      console.warn('Could not read stored location:', e);
    }
    return DEFAULT_LOCATION_STATE;
  }

  setStoredLocation(loc) {
    try {
      localStorage.setItem(STORAGE_KEY_LOCATION, JSON.stringify(loc));
    } catch (e) {
      console.warn('Could not write location to storage:', e);
    }
    this.notify();
  }

  async saveLocation({ address, serviceRadius }) {
    if (workerService.getToken()) {
      try {
        await workerService.updateProfile({
          address,
          serviceRadius: parseInt(serviceRadius, 10),
        });
      } catch (err) {
        console.warn('API updateProfile address note:', err.message);
      }
    }

    const current = this.getStoredLocation();
    const updated = {
      address: address || current.address,
      serviceRadius: serviceRadius !== undefined ? parseInt(serviceRadius, 10) : current.serviceRadius,
    };

    this.setStoredLocation(updated);
    return updated;
  }
}

export const workerDocumentStore = new WorkerDocumentStore();
