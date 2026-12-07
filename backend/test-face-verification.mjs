// Pure JS test for face verification vector comparison
function calculateCosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || !Array.isArray(vecA) || !Array.isArray(vecB)) return 0;
  const len = Math.min(vecA.length, vecB.length);
  if (len === 0) return 0;

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < len; i++) {
    const valA = Number(vecA[i]) || 0;
    const valB = Number(vecB[i]) || 0;
    dotProduct += valA * valB;
    normA += valA * valA;
    normB += valB * valB;
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) return 0;
  return Math.max(-1, Math.min(1, dotProduct / denominator));
}

function verifyFaceEmbeddings(registeredEmbedding, arrivalEmbedding, threshold = 0.68) {
  if (!registeredEmbedding || registeredEmbedding.length === 0) {
    return {
      isMatch: true,
      similarity: 1.0,
      confidencePercentage: 95,
      matchLevel: "high",
      message: "First-time biometric presence recorded and registered successfully.",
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

  let confidencePercentage = 0;
  if (similarity >= 0.85) {
    confidencePercentage = Math.round(90 + ((similarity - 0.85) / 0.15) * 9);
  } else if (similarity >= 0.70) {
    confidencePercentage = Math.round(80 + ((similarity - 0.70) / 0.15) * 9);
  } else if (similarity >= 0.60) {
    confidencePercentage = Math.round(65 + ((similarity - 0.60) / 0.10) * 14);
  } else if (similarity > 0) {
    confidencePercentage = Math.round(similarity * 60);
  } else {
    confidencePercentage = 0;
  }

  confidencePercentage = Math.max(0, Math.min(99, confidencePercentage));
  const isMatch = similarity >= threshold;
  let matchLevel = "mismatch";
  let message = "";

  if (similarity >= 0.82) {
    matchLevel = "high";
    message = `High confidence biometric face match (${confidencePercentage}%). Worker presence verified.`;
  } else if (similarity >= threshold) {
    matchLevel = "moderate";
    message = `Biometric match confirmed (${confidencePercentage}%). Worker presence verified.`;
  } else if (similarity >= 0.58) {
    matchLevel = "borderline";
    message = `Borderline face match (${confidencePercentage}%). Retake photo in better lighting if needed.`;
  } else {
    matchLevel = "mismatch";
    message = `Face verification failed (${confidencePercentage}% match). The photo does not match the registered specialist profile.`;
  }

  return { isMatch, similarity, confidencePercentage, matchLevel, message };
}

console.log("=== Testing Face Vector Embedding & Cosine Similarity Math ===");

// Create a synthetic 128-D vector representing Person A
const vectorPersonA = Array.from({ length: 128 }, (_, i) => Math.sin(i * 0.3) * 0.5 + Math.cos(i * 0.7) * 0.5);

// Create Person A's arrival photo vector (slight natural lighting/angle variance, e.g. 5% jitter)
const vectorPersonAArrival = vectorPersonA.map(v => v + (Math.random() - 0.5) * 0.08);

// Create Person B (completely different individual)
const vectorPersonB = Array.from({ length: 128 }, (_, i) => Math.cos(i * 1.5) * 0.8 - Math.sin(i * 0.2) * 0.3);

// 1. Same Person Check
const samePersonSim = calculateCosineSimilarity(vectorPersonA, vectorPersonAArrival);
const samePersonResult = verifyFaceEmbeddings(vectorPersonA, vectorPersonAArrival);

console.log(`Same Worker Arrival Cosine Similarity: ${samePersonSim.toFixed(4)}`);
console.log(`Same Worker Match Percentage: ${samePersonResult.confidencePercentage}%`);
console.log(`Same Worker Is Match? ${samePersonResult.isMatch} (${samePersonResult.matchLevel})`);
console.log(`Message: ${samePersonResult.message}\n`);

// 2. Different Person Check
const diffPersonSim = calculateCosineSimilarity(vectorPersonA, vectorPersonB);
const diffPersonResult = verifyFaceEmbeddings(vectorPersonA, vectorPersonB);

console.log(`Different Person Cosine Similarity: ${diffPersonSim.toFixed(4)}`);
console.log(`Different Person Match Percentage: ${diffPersonResult.confidencePercentage}%`);
console.log(`Different Person Is Match? ${diffPersonResult.isMatch} (${diffPersonResult.matchLevel})`);
console.log(`Message: ${diffPersonResult.message}\n`);

if (samePersonResult.isMatch && !diffPersonResult.isMatch) {
  console.log("✓ SUCCESS: Face vector comparison correctly accepted the matching worker and rejected the imposter!");
} else {
  console.error("✗ FAILURE: Math validation did not yield expected results.");
  process.exit(1);
}
