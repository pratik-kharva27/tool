/**
 * Client-side E2E Encryption Service
 *
 * Uses Web Crypto API for:
 * - ECDH key exchange (P-256)
 * - AES-256-GCM symmetric encryption
 */

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12;

/**
 * Generate an ECDH key pair for key exchange
 */
export async function generateKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    true,
    ['deriveKey', 'deriveBits']
  );

  const publicKeyRaw = await crypto.subtle.exportKey('raw', keyPair.publicKey);

  return {
    keyPair,
    publicKey: arrayBufferToBase64(publicKeyRaw),
  };
}

/**
 * Derive a shared AES key from ECDH key exchange
 */
export async function deriveSharedKey(privateKey, peerPublicKeyBase64) {
  const peerPublicKeyBuffer = base64ToArrayBuffer(peerPublicKeyBase64);
  const peerPublicKey = await crypto.subtle.importKey(
    'raw',
    peerPublicKeyBuffer,
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    []
  );

  const sharedKey = await crypto.subtle.deriveKey(
    { name: 'ECDH', public: peerPublicKey },
    privateKey,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );

  return sharedKey;
}

/**
 * Encrypt data with AES-256-GCM
 * @param {string|ArrayBuffer} data - Data to encrypt
 * @param {CryptoKey} key - AES key
 * @returns {string} Base64-encoded [IV + ciphertext + tag]
 */
export async function encrypt(data, key) {
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
  const encoded = typeof data === 'string' ? new TextEncoder().encode(data) : data;

  const ciphertext = await crypto.subtle.encrypt(
    { name: ALGORITHM, iv },
    key,
    encoded
  );

  // Pack: IV + ciphertext (includes GCM tag)
  const packed = new Uint8Array(iv.length + ciphertext.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(ciphertext), iv.length);

  return arrayBufferToBase64(packed.buffer);
}

/**
 * Decrypt data with AES-256-GCM
 * @param {string} packedBase64 - Base64-encoded [IV + ciphertext + tag]
 * @param {CryptoKey} key - AES key
 * @returns {string} Decrypted string
 */
export async function decrypt(packedBase64, key) {
  const packed = new Uint8Array(base64ToArrayBuffer(packedBase64));

  const iv = packed.slice(0, IV_LENGTH);
  const ciphertext = packed.slice(IV_LENGTH);

  const decrypted = await crypto.subtle.decrypt(
    { name: ALGORITHM, iv },
    key,
    ciphertext
  );

  return new TextDecoder().decode(decrypted);
}

/**
 * Generate a random AES key (for file encryption)
 */
export async function generateSymmetricKey() {
  return crypto.subtle.generateKey(
    { name: ALGORITHM, length: KEY_LENGTH },
    true,
    ['encrypt', 'decrypt']
  );
}

/**
 * Export a CryptoKey to Base64 (for storage/transmission)
 */
export async function exportKey(key) {
  const raw = await crypto.subtle.exportKey('raw', key);
  return arrayBufferToBase64(raw);
}

/**
 * Import a Base64-encoded key
 */
export async function importKey(base64Key) {
  const raw = base64ToArrayBuffer(base64Key);
  return crypto.subtle.importKey(
    'raw',
    raw,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

// ─── Utility ─────────────────────────────────────────────────

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  // Process in chunks to avoid call stack overflow on large buffers
  const CHUNK = 8192;
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.byteLength));
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
