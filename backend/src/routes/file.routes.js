const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');

const { query, transaction } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();
router.use(authenticate);

const UPLOAD_DIR = path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', '..', 'uploads'));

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
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE, 10) || 500 * 1024 * 1024; // 500MB
const CHUNK_SIZE = 8 * 1024 * 1024;
const blocked = ['.exe', '.bat', '.cmd', '.scr', '.pif', '.com'];

// Multer config for chunked uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(UPLOAD_DIR, req.user.id);
    fs.mkdirSync(uploadPath, { recursive: true });
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${Date.now()}-${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    // Block dangerous file types
    const ext = path.extname(file.originalname).toLowerCase();
    if (blocked.includes(ext)) {
      return cb(new Error('File type not allowed'));
    }
    cb(null, true);
  },
});

// ─── POST /api/files/upload - Upload a file ──────────────────
router.use('/library', require('./library.routes').library(upload,calculateChecksum));
router.post('/upload', requirePermission('file:upload'), upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const fileId = uuidv4();
    const checksum = await calculateChecksum(req.file.path);

    await query(
      `INSERT INTO files (id, user_id, original_name, stored_name, file_path, size_bytes, mime_type, checksum, session_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        fileId,
        req.user.id,
        req.file.originalname,
        req.file.filename,
        req.file.path,
        req.file.size,
        req.file.mimetype,
        checksum,
        req.body.sessionId || null,
      ]
    );

    res.status(201).json({
      fileId,
      name: req.file.originalname,
      size: req.file.size,
      checksum,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/files/upload/chunk - Upload a chunk ───────────
router.post('/upload/start', requirePermission('file:upload'), async (req, res, next) => {
  try {
    const { fileName, totalSize } = req.body;
    if (typeof fileName !== 'string' || !fileName.trim() || fileName.length > 500 ||
        blocked.includes(path.extname(fileName).toLowerCase()) || !Number.isSafeInteger(totalSize) ||
        totalSize < 1 || totalSize > MAX_FILE_SIZE) {
      return res.status(400).json({ error: 'Choose a supported file within the upload limit.' });
    }
    const uploadId = uuidv4();
    await query(
      `INSERT INTO file_uploads (id, user_id, file_name, total_size, total_chunks, chunk_size, status)
       VALUES (?, ?, ?, ?, ?, ?, 'in_progress')`,
      [uploadId, req.user.id, fileName, totalSize, Math.ceil(totalSize / CHUNK_SIZE), CHUNK_SIZE]);
    res.status(201).json({ uploadId, chunkSize: CHUNK_SIZE, nextIndex: 0 });
  } catch (err) { next(err); }
});

// Each request contains one raw part. Locking the upload makes retries idempotent.
router.put('/upload/:uploadId/:index', requirePermission('file:upload'),
  express.raw({ type: 'application/octet-stream', limit: CHUNK_SIZE }), async (req, res, next) => {
    try {
      const index = Number(req.params.index);
      if (!Number.isSafeInteger(index) || index < 0 || !Buffer.isBuffer(req.body)) {
        return res.status(400).json({ error: 'Choose a valid file part.' });
      }
      const result = await transaction(async db => {
        const [[upload]] = await db.execute(
          'SELECT * FROM file_uploads WHERE id = ? AND user_id = ? FOR UPDATE', [req.params.uploadId, req.user.id]);
        if (!upload) return { error: 'Upload not found.' };
        const { id, file_name: name, total_size: size, total_chunks: total, chunk_size: partSize } = upload;
        if (upload.status === 'completed') return { fileId: upload.file_id, nextIndex: total };
        if (upload.status !== 'in_progress' || index >= total ||
            req.body.length !== Math.min(partSize, size - index * partSize)) {
          return { error: 'File part size does not match this upload.' };
        }
        const [[parts]] = await db.execute('SELECT COUNT(*) AS count FROM file_chunks WHERE upload_id = ?', [id]);
        const digest = crypto.createHash('sha256').update(req.body).digest('hex').slice(0, 32);
        if (index < parts.count) {
          const [[prior]] = await db.execute('SELECT checksum FROM file_chunks WHERE upload_id = ? AND chunk_index = ?', [id, index]);
          return prior?.checksum === digest ? { nextIndex: parts.count } : { error: 'The selected file has changed.' };
        }
        if (index !== parts.count) return { error: 'Resume from the next missing part.' };
        const dir = path.join(UPLOAD_DIR, req.user.id);
        await fs.promises.mkdir(dir, { recursive: true });
        const stored = id + '.upload';
        const location = path.join(dir, stored);
        const handle = await fs.promises.open(location, index === 0 ? 'w' : 'r+');
        try {
          const offset = index * partSize;
          if ((await handle.stat()).size < offset) throw new Error('Previous upload parts unavailable');
          await handle.truncate(offset);
          let written = 0;
          while (written < req.body.length) {
            const part = await handle.write(req.body, written, req.body.length - written, offset + written);
            if (!part.bytesWritten) throw new Error('Upload write failed');
            written += part.bytesWritten;
          }
          await handle.sync();
        } finally { await handle.close(); }
        await db.execute(
          'INSERT INTO file_chunks (id, upload_id, chunk_index, chunk_path, size_bytes, checksum) VALUES (?, ?, ?, ?, ?, ?)',
          [uuidv4(), id, index, location, req.body.length, digest]);
        if (index + 1 < total) return { nextIndex: index + 1 };
        const fileId = uuidv4();
        const checksum = await calculateChecksum(location);
        await db.execute(
          `INSERT INTO files (id, user_id, original_name, stored_name, file_path, size_bytes, mime_type, checksum)
           VALUES (?, ?, ?, ?, ?, ?, 'application/octet-stream', ?)`,
          [fileId, req.user.id, name, stored, location, size, checksum]);
        await db.execute("UPDATE file_uploads SET file_id = ?, status = 'completed' WHERE id = ?", [fileId, id]);
        return { fileId, checksum, nextIndex: total };
      });
      res.status(result.error ? 409 : 200).json(result);
    } catch (err) { next(err); }
  });

router.delete('/upload/:uploadId', requirePermission('file:upload'), async (req, res, next) => {
  try {
    await transaction(async db => {
      const [[upload]] = await db.execute(
        "SELECT id FROM file_uploads WHERE id = ? AND user_id = ? AND status = 'in_progress' FOR UPDATE",
        [req.params.uploadId, req.user.id]);
      if (!upload) return;
      await fs.promises.rm(path.join(UPLOAD_DIR, req.user.id, upload.id + '.upload'), { force: true });
      await db.execute('DELETE FROM file_uploads WHERE id = ?', [upload.id]);
    });
    res.sendStatus(204);
  } catch (err) { next(err); }
});

router.get('/:id/download', requirePermission('file:download'), async (req, res, next) => {
  try {
    const files = await query(
      'SELECT * FROM files WHERE id = ? AND NOT EXISTS (SELECT 1 FROM file_locations l WHERE l.file_id = files.id AND l.deleted_at IS NOT NULL) AND (user_id = ? OR session_id IN (SELECT id FROM remote_sessions WHERE host_user_id = ? OR client_user_id = ?))',
      [req.params.id, req.user.id, req.user.id, req.user.id]
    );

    if (files.length === 0) {
      return res.status(404).json({ error: 'File not found' });
    }

    const file = files[0];

    if (!fs.existsSync(file.file_path)) {
      return res.status(404).json({ error: 'File no longer exists on disk' });
    }

    // Support range requests for resume
    const stat = fs.statSync(file.file_path);
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;

      res.status(206);
      res.set({
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Content-Type': file.mime_type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${file.original_name}"`,
      });

      fs.createReadStream(file.file_path, { start, end }).pipe(res);
    } else {
      res.set({
        'Content-Length': stat.size,
        'Content-Type': file.mime_type || 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${file.original_name}"`,
      });

      fs.createReadStream(file.file_path).pipe(res);
    }
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/files - List user's files ──────────────────────
router.get('/', requirePermission('file:download'), async (req, res, next) => {
  try {
    const { sessionId, limit = 50, offset = 0 } = req.query;

    let sql = `SELECT f.id, f.original_name, f.size_bytes, f.mime_type, f.created_at, l.folder_id, l.deleted_at
      FROM files f LEFT JOIN file_locations l ON l.file_id = f.id WHERE f.user_id = ?`;
    sql += req.query.bin === 'true' ? ' AND l.deleted_at IS NOT NULL' : ' AND l.deleted_at IS NULL';
    const params = [req.user.id];

    if (req.query.folder) {
      sql += ' AND l.folder_id = ?';
      params.push(req.query.folder);
    }
    if (sessionId) {
      sql += ' AND session_id = ?';
      params.push(sessionId);
    }

    const limitNum = parseInt(limit, 10) || 50;
    const offsetNum = parseInt(offset, 10) || 0;
    sql += ` ORDER BY created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const files = await query(sql, params);
    const [usage] = await query(
      'SELECT COUNT(*) AS count, COALESCE(SUM(size_bytes), 0) + COALESCE(SUM((SELECT SUM(v.size_bytes) FROM file_versions v WHERE v.file_id=files.id)),0) AS bytes FROM files WHERE user_id = ?', [req.user.id]);
    const folders = await query('SELECT id, name FROM file_folders WHERE owner_id = ? ORDER BY name', [req.user.id]);
    res.json({ files, folders, usage: { count: Number(usage.count), bytes: Number(usage.bytes) } });
  } catch (err) {
    next(err);
  }
});

// ─── DELETE /api/files/:id ───────────────────────────────────
router.post('/folders', requirePermission('file:upload'), async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
    if (!name || name.length > 100) return res.status(400).json({ error: 'Enter a folder name up to 100 characters.' });
    const id = uuidv4();
    await query('INSERT INTO file_folders (id, owner_id, name) VALUES (?, ?, ?)', [id, req.user.id, name]);
    res.status(201).json({ id, name });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'You already have a folder with that name.' });
    next(error);
  }
});

router.delete('/folders/:id', requirePermission('file:upload'), async (req, res, next) => {
  try {
    await query('DELETE FROM file_folders WHERE id = ? AND owner_id = ?', [req.params.id, req.user.id]);
    res.sendStatus(204);
  } catch (error) { next(error); }
});

router.patch('/:id/folder', requirePermission('file:upload'), async (req, res, next) => {
  try {
    const folder = req.body.folderId || null;
    if (folder) {
      const [entry] = await query('SELECT id FROM file_folders WHERE id = ? AND owner_id = ?', [folder, req.user.id]);
      if (!entry) return res.status(404).json({ error: 'Folder unavailable.' });
    }
    const [file] = await query('SELECT id FROM files WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    if (!file) return res.status(404).json({ error: 'File unavailable.' });
    await query('INSERT INTO file_locations (file_id, folder_id) VALUES (?, ?) ON DUPLICATE KEY UPDATE folder_id = ?',
      [file.id, folder, folder]);
    res.sendStatus(204);
  } catch (error) { next(error); }
});

router.post('/:id/restore', requirePermission('file:delete'), async (req, res, next) => {
  try {
    const result = await query(`UPDATE file_locations l JOIN files f ON f.id = l.file_id
      SET l.deleted_at = NULL WHERE f.id = ? AND f.user_id = ? AND l.deleted_at IS NOT NULL`, [req.params.id, req.user.id]);
    res.sendStatus(result.affectedRows ? 204 : 404);
  } catch (error) { next(error); }
});

router.delete('/:id', requirePermission('file:delete'), async (req, res, next) => {
  try {
    const files = await query('SELECT file_path FROM files WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);

    if (files.length === 0) {
      return res.status(404).json({ error: 'File not found' });
    }

    if (req.query.permanent !== 'true') {
      await query('INSERT INTO file_locations (file_id, deleted_at) VALUES (?, NOW()) ON DUPLICATE KEY UPDATE deleted_at = NOW()', [req.params.id]);
      await query('DELETE FROM file_links WHERE file_id=?',[req.params.id]);
      return res.json({ message: 'Moved to recycle bin' });
    }
    const [entry] = await query('SELECT file_id FROM file_locations WHERE file_id = ? AND deleted_at IS NOT NULL', [req.params.id]);
    if (!entry) return res.status(409).json({ error: 'Move the file to the recycle bin first.' });
    const versions = await query('SELECT file_path FROM file_versions WHERE file_id=?',[req.params.id]);
    for (const version of versions) if (fs.existsSync(version.file_path)) await safeRemove(version.file_path);
    // Remove from disk
    if (fs.existsSync(files[0].file_path)) {
      await safeRemove(files[0].file_path);
    }

    await query('DELETE FROM files WHERE id = ?', [req.params.id]);

    res.json({ message: 'File deleted' });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/files/upload/:uploadId/progress ────────────────
router.get('/upload/:uploadId/progress', requirePermission('file:upload'), async (req, res, next) => {
  try {
    const uploads = await query(
      'SELECT total_chunks, status, file_id, chunk_size FROM file_uploads WHERE id = ? AND user_id = ?',
      [req.params.uploadId, req.user.id]
    );

    if (uploads.length === 0) {
      return res.status(404).json({ error: 'Upload not found' });
    }

    const uploaded = await query(
      'SELECT COUNT(*) as count FROM file_chunks WHERE upload_id = ?',
      [req.params.uploadId]
    );

    const upload = uploads[0];
    res.json({
      uploadId: req.params.uploadId,
      status: upload.status,
      chunkSize: upload.chunk_size,
      nextIndex: uploaded[0].count,
      progress: Math.round((uploaded[0].count / upload.total_chunks) * 100),
      fileId: upload.file_id,
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Calculate SHA-256 checksum of a file
 */
function calculateChecksum(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (data) => hash.update(data));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

module.exports = router;
