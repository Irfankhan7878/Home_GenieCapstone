/**
 * WebCrypto-based password hashing using PBKDF2 with SHA-256.
 * 100% compatible with Cloudflare Workers Edge Runtime (no native C++ Node bindings required).
 */

const ITERATIONS = 100000;
const KEY_LENGTH = 32; // 256 bits
const ALGORITHM = "PBKDF2";
const HASH_NAME = "SHA-256";

function bufferToHex(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function hexToBuffer(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.substr(i * 2, 2), 16);
  }
  return bytes;
}

export async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const passwordKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    { name: ALGORITHM },
    false,
    ["deriveBits"]
  );

  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: ALGORITHM,
      salt: salt,
      iterations: ITERATIONS,
      hash: HASH_NAME,
    },
    passwordKey,
    KEY_LENGTH * 8
  );

  const saltHex = bufferToHex(salt);
  const hashHex = bufferToHex(derivedBits);

  return `pbkdf2$${ITERATIONS}$${saltHex}$${hashHex}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const parts = storedHash.split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") {
      return false;
    }

    const iterations = parseInt(parts[1], 10);
    const salt = hexToBuffer(parts[2]);
    const originalHashHex = parts[3];

    const encoder = new TextEncoder();
    const passwordKey = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      { name: ALGORITHM },
      false,
      ["deriveBits"]
    );

    const derivedBits = await crypto.subtle.deriveBits(
      {
        name: ALGORITHM,
        salt: salt,
        iterations: iterations,
        hash: HASH_NAME,
      },
      passwordKey,
      KEY_LENGTH * 8
    );

    const calculatedHashHex = bufferToHex(derivedBits);

    // Constant time comparison to prevent timing attacks
    if (calculatedHashHex.length !== originalHashHex.length) {
      return false;
    }

    let diff = 0;
    for (let i = 0; i < calculatedHashHex.length; i++) {
      diff |= calculatedHashHex.charCodeAt(i) ^ originalHashHex.charCodeAt(i);
    }

    return diff === 0;
  } catch {
    return false;
  }
}
