/**
 * Biometric Face Vector Verification & Embedding Comparison Utility
 * Computes Cosine Similarity and L2 vector distances for presence detection
 */

export interface FaceVerificationResult {
  isMatch: boolean;
  similarity: number; // -1 to 1
  confidencePercentage: number; // 0 to 100
  matchLevel: "high" | "moderate" | "borderline" | "mismatch";
  message: string;
}

function zeroMeanNormalize(vec: number[]): number[] {
  if (!vec || !Array.isArray(vec) || vec.length === 0) return [];
  const mean = vec.reduce((s, x) => s + (Number(x) || 0), 0) / vec.length;
  const zeroCentered = vec.map((x) => (Number(x) || 0) - mean);
  const norm = Math.sqrt(zeroCentered.reduce((s, x) => s + x * x, 0));
  if (norm === 0) return zeroCentered;
  return zeroCentered.map((x) => x / norm);
}

/**
 * Compute the Cosine Similarity between two N-dimensional vector embeddings with zero-mean centering:
 * Zero-mean centering ensures that non-negative features (e.g. gradients) don't create false high similarities across completely different images.
 */
export function calculateCosineSimilarity(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || !Array.isArray(vecA) || !Array.isArray(vecB)) {
    return 0;
  }

  const nA = zeroMeanNormalize(vecA);
  const nB = zeroMeanNormalize(vecB);
  const len = Math.min(nA.length, nB.length);
  if (len === 0) return 0;

  let dotProduct = 0;
  for (let i = 0; i < len; i++) {
    dotProduct += nA[i] * nB[i];
  }

  // Clamp between -1 and 1
  return Math.max(-1, Math.min(1, dotProduct));
}

/**
 * Compute Euclidean distance between two vectors
 */
export function calculateEuclideanDistance(vecA: number[], vecB: number[]): number {
  if (!vecA || !vecB || !Array.isArray(vecA) || !Array.isArray(vecB)) {
    return 1;
  }
  const len = Math.min(vecA.length, vecB.length);
  if (len === 0) return 1;

  let sum = 0;
  for (let i = 0; i < len; i++) {
    const diff = (Number(vecA[i]) || 0) - (Number(vecB[i]) || 0);
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

/**
 * Verify whether an arrival embedding matches the worker's registered signup embedding
 * @param registeredEmbedding 128-D vector saved during worker signup
 * @param arrivalEmbedding 128-D vector captured at customer location
 * @param threshold Minimum zero-mean cosine similarity to accept match (default: 0.42)
 */
export function verifyFaceEmbeddings(
  registeredEmbedding: number[],
  arrivalEmbedding: number[],
  threshold = 0.42
): FaceVerificationResult {
  if (!registeredEmbedding || registeredEmbedding.length === 0) {
    // If worker never had an embedding, allow grace/initial registration
    return {
      isMatch: true,
      similarity: 1.0,
      confidencePercentage: 95,
      matchLevel: "high",
      message: "First-time biometric presence recorded and registered as baseline.",
    };
  }

  if (!arrivalEmbedding || arrivalEmbedding.length === 0) {
    return {
      isMatch: false,
      similarity: 0,
      confidencePercentage: 0,
      matchLevel: "mismatch",
      message: "No arrival biometric vector was provided for verification.",
    };
  }

  const similarity = calculateCosineSimilarity(registeredEmbedding, arrivalEmbedding);

  // Convert zero-centered similarity [-1, 1] into a realistic match percentage [0, 100]
  // In practical webcam environments (different angle/distance/lighting):
  // >= 0.65 -> 90 - 99% match
  // 0.50 - 0.65 -> 80 - 89% match
  // 0.42 - 0.50 -> 72 - 79% match (Match Confirmed)
  // 0.30 - 0.42 -> 50 - 70% match (Borderline/Mismatch)
  // < 0.30 -> < 50% match (Strict Mismatch / Different Person or Object)
  let confidencePercentage = 0;
  if (similarity >= 0.65) {
    confidencePercentage = Math.round(90 + ((similarity - 0.65) / 0.35) * 9);
  } else if (similarity >= 0.50) {
    confidencePercentage = Math.round(80 + ((similarity - 0.50) / 0.15) * 9);
  } else if (similarity >= 0.42) {
    confidencePercentage = Math.round(72 + ((similarity - 0.42) / 0.08) * 7);
  } else if (similarity >= 0.25) {
    confidencePercentage = Math.round(45 + ((similarity - 0.25) / 0.17) * 25);
  } else if (similarity > 0) {
    confidencePercentage = Math.round((similarity / 0.25) * 44);
  } else {
    confidencePercentage = 0;
  }

  confidencePercentage = Math.max(0, Math.min(99, confidencePercentage));

  const isMatch = similarity >= threshold;
  let matchLevel: FaceVerificationResult["matchLevel"] = "mismatch";
  let message = "";

  if (similarity >= 0.60) {
    matchLevel = "high";
    message = `High confidence biometric face match (${confidencePercentage}%). Worker presence verified.`;
  } else if (similarity >= threshold) {
    matchLevel = "moderate";
    message = `Biometric match confirmed (${confidencePercentage}%). Worker presence verified.`;
  } else if (similarity >= 0.30) {
    matchLevel = "borderline";
    message = `Face match below threshold (${confidencePercentage}%). The photo does not sufficiently match the registered profile.`;
  } else {
    matchLevel = "mismatch";
    message = `Face verification failed (${confidencePercentage}% match). The photo does not match the registered specialist profile.`;
  }

  return {
    isMatch,
    similarity,
    confidencePercentage,
    matchLevel,
    message,
  };
}
