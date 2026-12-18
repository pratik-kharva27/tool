const crypto = require('crypto');

const ALGORITHM = process.env.ENCRYPTION_ALGORITHM || 'aes-256-gcm';
const IV_LENGTH = 12; // GCM recommended IV length
const TAG_LENGTH = 16;
const KEY_LENGTH = 32; // 256 bits

/**
 * Encryption Service
 *
 * Provides E2E encryption for remote sessions and file transfers.
 * Uses AES-256-GCM for symmetric encryption and X25519 for key exchange.
 */

/**
 * Generate a random encryption key
 * @returns {Buffer} 256-bit key
 */
function generateKey() {
  return crypto.randomBytes(KEY_LENGTH);
}

/**
 * Generate an X25519 key pair for ECDH key exchange
 * @returns {{ publicKey: string, privateKey: string }} Base64-encoded keys
 */
function generateKeyPair() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('x25519', {
    publicKeyEncoding: { type: 'spki', format: 'der' },
    privateKeyEncoding: { type: 'pkcs8', format: 'der' },
  });

  return {
    publicKey: publicKey.toString('base64'),
    privateKey: privateKey.toString('base64'),
  };
}

/**
 * Derive a shared secret from ECDH key exchange
 * @param {string} privateKeyBase64 - Our private key (base64 DER)
 * @param {string} peerPublicKeyBase64 - Peer's public key (base64 DER)
 * @returns {Buffer} Shared secret (256-bit)
 */
function deriveSharedSecret(privateKeyBase64, peerPublicKeyBase64) {
  const privateKey = crypto.createPrivateKey({
    key: Buffer.from(privateKeyBase64, 'base64'),
    format: 'der',
    type: 'pkcs8',
  });

  const peerPublicKey = crypto.createPublicKey({
    key: Buffer.from(peerPublicKeyBase64, 'base64'),
    format: 'der',
    type: 'spki',
  });

  const sharedSecret = crypto.diffieHellman({
    privateKey,
    publicKey: peerPublicKey,
  });

  // Derive a proper encryption key using HKDF
  return crypto.hkdfSync('sha256', sharedSecret, '', 'remoteconnect-e2e', KEY_LENGTH);
}

/**
 * Encrypt data using AES-256-GCM
 * @param {Buffer|string} data - Data to encrypt
 * @param {Buffer} key - 256-bit encryption key
 * @returns {{ encrypted: Buffer, iv: Buffer, tag: Buffer }}
 */
function encrypt(data, key) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const dataBuffer = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
  const encrypted = Buffer.concat([cipher.update(dataBuffer), cipher.final()]);
  const tag = cipher.getAuthTag();

  return { encrypted, iv, tag };
}

/**
 * Decrypt data using AES-256-GCM
 * @param {Buffer} encrypted - Encrypted data
 * @param {Buffer} key - 256-bit decryption key
 * @param {Buffer} iv - Initialization vector
 * @param {Buffer} tag - Authentication tag
 * @returns {Buffer} Decrypted data
 */
function decrypt(encrypted, key, iv, tag) {
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

/**
 * Encrypt data and pack into a single buffer: [IV (12) | TAG (16) | ENCRYPTED (...)]
 * Convenient for transmission as a single blob
 */
function encryptPacked(data, key) {
  const { encrypted, iv, tag } = encrypt(data, key);
  return Buffer.concat([iv, tag, encrypted]);
}

/**
 * Decrypt a packed buffer
 */
function decryptPacked(packed, key) {
  const iv = packed.subarray(0, IV_LENGTH);
  const tag = packed.subarray(IV_LENGTH, IV_LENGTH + TAG_LENGTH);
  const encrypted = packed.subarray(IV_LENGTH + TAG_LENGTH);

  return decrypt(encrypted, key, iv, tag);
}

/**
 * Encrypt a file stream chunk by chunk
 * Used for large file transfers
 */
function createEncryptStream(key) {
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  return {
    iv,
    update: (chunk) => cipher.update(chunk),
    final: () => {
      const final = cipher.final();
      const tag = cipher.getAuthTag();
      return { final, tag };
    },
  };
}

/**
 * Hash a password or data using SHA-256
 */
function hash(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}

module.exports = {
  generateKey,
  generateKeyPair,
  deriveSharedSecret,
  encrypt,
  decrypt,
  encryptPacked,
  decryptPacked,
  createEncryptStream,
  hash,
};
