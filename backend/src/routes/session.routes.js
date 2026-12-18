const express = require('express');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const { query } = require('../config/database');
const { cacheSession, getSessionCache, deleteSessionCache } = require('../config/redis');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();

// All session routes require authentication
const { accountBudget } = require('../middleware/apiBudget');
router.use(authenticate, accountBudget);

// Support chat is delivered only to the two active participants, without history.
router.post('/:id/messages', requirePermission('session:view'), async (req,res,next)=>{
  try {
    const {text}=req.body;
    if(typeof text!=='string'||!text.trim()||text.length>2000) return res.status(400).json({error:'Enter up to 2,000 characters.'});
    const [session]=await query(`SELECT host_user_id,client_user_id FROM remote_sessions
      WHERE id=? AND status='active' AND client_user_id IS NOT NULL AND (host_user_id=? OR client_user_id=?)`,
      [req.params.id,req.user.id,req.user.id]);
    if(!session) return res.status(409).json({error:'Both people must be in an active support session.'});
    const message={id:uuidv4(),session:req.params.id,sender:req.user.id,text:text.trim()};
    req.app.get('io').to('user:'+session.host_user_id).to('user:'+session.client_user_id).emit('support:message',message);
    res.sendStatus(204);
  } catch(error){next(error);}
});

// Private directory of user-supplied labels only. No device credentials or session codes.
router.get('/book', requirePermission('session:view'), async (req, res, next) => {
  try {
    const entries = await query(
      'SELECT id, label, favorite FROM computer_book WHERE owner_id = ? ORDER BY favorite DESC, label', [req.user.id]);
    res.json({ entries });
  } catch (error) { next(error); }
});

router.post('/book', requirePermission('session:view'), async (req, res, next) => {
  try {
    const label = typeof req.body.label === 'string' ? req.body.label.trim() : '';
    if (!label || label.length > 100) return res.status(400).json({ error: 'Enter a name up to 100 characters.' });
    const id = uuidv4();
    await query('INSERT INTO computer_book (id, owner_id, label) VALUES (?, ?, ?)', [id, req.user.id, label]);
    res.status(201).json({ id, label, favorite: false });
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'That name is already saved.' });
    next(error);
  }
});

router.patch('/book/:id', requirePermission('session:view'), async (req, res, next) => {
  try {
    if (typeof req.body.favorite !== 'boolean') return res.status(400).json({ error: 'Choose a favorite status.' });
    const saved = await query('UPDATE computer_book SET favorite = ? WHERE id = ? AND owner_id = ?',
      [req.body.favorite, req.params.id, req.user.id]);
    res.sendStatus(saved.affectedRows ? 204 : 404);
  } catch (error) { next(error); }
});

router.delete('/book/:id', requirePermission('session:view'), async (req, res, next) => {
  try {
    await query('DELETE FROM computer_book WHERE id = ? AND owner_id = ?', [req.params.id, req.user.id]);
    res.sendStatus(204);
  } catch (error) { next(error); }
});

// ─── POST /api/sessions - Create a remote session ────────────
router.post('/', requirePermission('session:create'), async (req, res, next) => {
  try {
    const { targetDeviceId, displayName } = req.body;

    if (!targetDeviceId) {
      return res.status(400).json({ error: 'Target device ID is required' });
    }

    const sessionId = uuidv4();
    const accessCode = crypto.randomBytes(4).toString('hex').substring(0, 6).toUpperCase();

    await query(
      `INSERT INTO remote_sessions (id, host_user_id, target_device_id, access_code, status, display_name, created_at)
       VALUES (?, ?, ?, ?, 'pending', ?, NOW())`,
      [sessionId, req.user.id, targetDeviceId, accessCode, displayName || null]
    );

    // Cache session for quick lookups
    await cacheSession(sessionId, {
      id: sessionId,
      hostUserId: req.user.id,
      targetDeviceId,
      accessCode,
      status: 'pending',
      participants: [],
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      sessionId,
      accessCode,
      status: 'pending',
      iceServers: getIceServers(),
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/sessions/join - Join via access code ──────────
router.post('/join', requirePermission('session:join'), async (req, res, next) => {
  try {
    const { accessCode, deviceId } = req.body;

    if (!accessCode) {
      return res.status(400).json({ error: 'Access code is required' });
    }

    const sessions = await query(
      `SELECT id, host_user_id, target_device_id, status FROM remote_sessions
       WHERE access_code = ? AND status IN ('pending', 'active')
       ORDER BY created_at DESC LIMIT 1`,
      [accessCode.toUpperCase()]
    );

    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found or expired' });
    }

    const session = sessions[0];

    // Update session status
    await query(
      `UPDATE remote_sessions SET status = 'active', client_user_id = ?, started_at = NOW() WHERE id = ?`,
      [req.user.id, session.id]
    );

    // Update cache
    const cached = await getSessionCache(session.id);
    if (cached) {
      cached.status = 'active';
      cached.clientUserId = req.user.id;
      await cacheSession(session.id, cached);
    }

    res.json({
      sessionId: session.id,
      status: 'active',
      hostUserId: session.host_user_id,
      iceServers: getIceServers(),
    });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/sessions/:id - Get session details ─────────────
router.get('/:id', requirePermission('session:view'), async (req, res, next) => {
  try {
    // Try cache first
    const cached = await getSessionCache(req.params.id);
    if (cached) {
      return res.json(cached);
    }

    const sessions = await query(
      `SELECT s.*, u.first_name as host_name, u.email as host_email
       FROM remote_sessions s
       LEFT JOIN users u ON s.host_user_id = u.id
       WHERE s.id = ?`,
      [req.params.id]
    );

    if (sessions.length === 0) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.json(sessions[0]);
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/sessions/:id/end - End a session ─────────────
router.post('/:id/end', async (req, res, next) => {
  try {
    const sessionId = req.params.id;

    await query(
      `UPDATE remote_sessions SET status = 'ended', ended_at = NOW() WHERE id = ? AND (host_user_id = ? OR client_user_id = ?)`,
      [sessionId, req.user.id, req.user.id]
    );

    await deleteSessionCache(sessionId);

    res.json({ message: 'Session ended', sessionId });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/sessions - List user's sessions ────────────────
router.get('/', async (req, res, next) => {
  try {
    const { status, limit = 20, offset = 0 } = req.query;

    let sql = `SELECT id, target_device_id, status, display_name, created_at, started_at, ended_at
               FROM remote_sessions
               WHERE (host_user_id = ? OR client_user_id = ?)`;
    const params = [req.user.id, req.user.id];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    const limitNum = parseInt(limit, 10) || 20;
    const offsetNum = parseInt(offset, 10) || 0;
    sql += ` ORDER BY created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const sessions = await query(sql, params);
    res.json({ sessions, limit: parseInt(limit, 10), offset: parseInt(offset, 10) });
  } catch (err) {
    next(err);
  }
});

/**
 * Get ICE server configuration for WebRTC
 */
function getIceServers() {
  return [
    { urls: process.env.STUN_SERVER_URL || 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    {
      urls: process.env.TURN_SERVER_URL || 'turn:localhost:3478',
      username: process.env.TURN_USERNAME || 'remoteconnect',
      credential: process.env.TURN_PASSWORD || 'turnpassword',
    },
  ];
}

module.exports = router;
