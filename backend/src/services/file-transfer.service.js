const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { query } = require('../config/database');
const { getRedis } = require('../config/redis');
const { v4: uuidv4 } = require('uuid');

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));
const CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE, 10) || 1024 * 1024; // 1MB default

/**
 * Retry file removal — Windows holds file locks longer than Unix
 */
async function safeRemove(target, opts = {}) {
  const maxRetries = 3;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      if (opts.recursive) {
        fs.rmSync(target, { recursive: true, force: true });
      } else {
        fs.unlinkSync(target);
      }
      return;
    } catch (err) {
      if (i === maxRetries || (err.code !== 'EBUSY' && err.code !== 'EPERM' && err.code !== 'ENOTEMPTY')) throw err;
      await new Promise((r) => setTimeout(r, 200 * (i + 1)));
    }
  }
}

/**
 * File Transfer Service
 *
 * Handles chunked file uploads/downloads with resume capability,
 * progress tracking, and integrity verification.
 */
class FileTransferService {
  /**
   * Initialize a new file upload
   * @returns {object} Upload metadata with uploadId
   */
  async initUpload(userId, fileName, totalSize, sessionId = null) {
    const uploadId = uuidv4();
    const totalChunks = Math.ceil(totalSize / CHUNK_SIZE);

    await query(
      `INSERT INTO file_uploads (id, user_id, file_name, total_size, total_chunks, chunk_size, session_id, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'initialized', NOW())`,
      [uploadId, userId, fileName, totalSize, totalChunks, CHUNK_SIZE, sessionId]
    );

    // Track progress in Redis for real-time updates
    const redis = getRedis();
    if (redis) {
      await redis.hSet(`upload:${uploadId}`, {
        status: 'initialized',
        totalChunks: totalChunks.toString(),
        uploadedChunks: '0',
        fileName,
        userId,
      });
    }

    return {
      uploadId,
      totalChunks,
      chunkSize: CHUNK_SIZE,
    };
  }

  /**
   * Save a chunk and track progress
   */
  async saveChunk(uploadId, chunkIndex, chunkData) {
    const chunkDir = path.join(UPLOAD_DIR, 'chunks', uploadId);
    fs.mkdirSync(chunkDir, { recursive: true });

    const chunkPath = path.join(chunkDir, `${chunkIndex}`);
    fs.writeFileSync(chunkPath, chunkData);

    // Compute chunk checksum
    const checksum = crypto.createHash('md5').update(chunkData).digest('hex');

    await query(
      `INSERT INTO file_chunks (id, upload_id, chunk_index, chunk_path, size_bytes, checksum, created_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW())
       ON DUPLICATE KEY UPDATE chunk_path = ?, size_bytes = ?, checksum = ?`,
      [uuidv4(), uploadId, chunkIndex, chunkPath, chunkData.length, checksum,
       chunkPath, chunkData.length, checksum]
    );

    // Update Redis progress
    const redis = getRedis();
    let uploaded, total;
    if (redis) {
      uploaded = await redis.hIncrBy(`upload:${uploadId}`, 'uploadedChunks', 1);
      total = parseInt(await redis.hGet(`upload:${uploadId}`, 'totalChunks'), 10);
    } else {
      const rows = await query('SELECT COUNT(*) as count FROM file_chunks WHERE upload_id = ?', [uploadId]);
      uploaded = rows[0].count;
      const upload = await query('SELECT total_chunks FROM file_uploads WHERE id = ?', [uploadId]);
      total = upload[0].total_chunks;
    }

    return {
      chunkIndex,
      checksum,
      progress: Math.round((uploaded / total) * 100),
      isComplete: uploaded >= total,
    };
  }

  /**
   * Assemble all chunks into the final file
   */
  async assembleFile(uploadId, userId) {
    const uploads = await query(
      'SELECT file_name, total_size, total_chunks FROM file_uploads WHERE id = ? AND user_id = ?',
      [uploadId, userId]
    );

    if (uploads.length === 0) throw new Error('Upload not found');

    const { file_name, total_size, total_chunks } = uploads[0];
    const userDir = path.join(UPLOAD_DIR, userId);
    fs.mkdirSync(userDir, { recursive: true });

    const finalPath = path.join(userDir, `${uploadId}${path.extname(file_name)}`);
    const writeStream = fs.createWriteStream(finalPath);

    const chunkDir = path.join(UPLOAD_DIR, 'chunks', uploadId);

    for (let i = 0; i < total_chunks; i++) {
      const chunkPath = path.join(chunkDir, `${i}`);
      if (!fs.existsSync(chunkPath)) {
        throw new Error(`Missing chunk ${i}`);
      }
      const data = fs.readFileSync(chunkPath);
      writeStream.write(data);
    }

    await new Promise((resolve, reject) => {
      writeStream.end((err) => (err ? reject(err) : resolve()));
    });

    // Verify total size
    const stat = fs.statSync(finalPath);
    if (stat.size !== total_size) {
      await safeRemove(finalPath);
      throw new Error(`Size mismatch: expected ${total_size}, got ${stat.size}`);
    }

    // Calculate final checksum
    const checksum = await this.calculateChecksum(finalPath);

    // Create file record
    const fileId = uuidv4();
    await query(
      `INSERT INTO files (id, user_id, original_name, stored_name, file_path, size_bytes, checksum, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [fileId, userId, file_name, path.basename(finalPath), finalPath, stat.size, checksum]
    );

    // Update upload record
    await query(
      "UPDATE file_uploads SET status = 'completed', file_id = ? WHERE id = ?",
      [fileId, uploadId]
    );

    // Cleanup chunks
    await safeRemove(chunkDir, { recursive: true });
    const redis = getRedis();
    if (redis) await redis.del(`upload:${uploadId}`);

    return { fileId, path: finalPath, size: stat.size, checksum };
  }

  /**
   * Get upload progress (for resume)
   */
  async getUploadProgress(uploadId) {
    // Try Redis first
    const redis = getRedis();
    const cached = redis ? await redis.hGetAll(`upload:${uploadId}`) : null;
    if (cached && cached.totalChunks) {
      return {
        uploadId,
        status: cached.status,
        progress: Math.round((parseInt(cached.uploadedChunks, 10) / parseInt(cached.totalChunks, 10)) * 100),
        uploadedChunks: parseInt(cached.uploadedChunks, 10),
        totalChunks: parseInt(cached.totalChunks, 10),
      };
    }

    // Fallback to DB
    const uploads = await query(
      'SELECT total_chunks, status FROM file_uploads WHERE id = ?',
      [uploadId]
    );

    if (uploads.length === 0) return null;

    const chunks = await query(
      'SELECT chunk_index FROM file_chunks WHERE upload_id = ? ORDER BY chunk_index',
      [uploadId]
    );

    return {
      uploadId,
      status: uploads[0].status,
      uploadedChunks: chunks.length,
      totalChunks: uploads[0].total_chunks,
      progress: Math.round((chunks.length / uploads[0].total_chunks) * 100),
      missingChunks: this.findMissingChunks(chunks.map((c) => c.chunk_index), uploads[0].total_chunks),
    };
  }

  /**
   * Find which chunks are missing (for resume)
   */
  findMissingChunks(uploadedIndices, totalChunks) {
    const set = new Set(uploadedIndices);
    const missing = [];
    for (let i = 0; i < totalChunks; i++) {
      if (!set.has(i)) missing.push(i);
    }
    return missing;
  }

  /**
   * Calculate SHA-256 checksum
   */
  calculateChecksum(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }
}

module.exports = new FileTransferService();
