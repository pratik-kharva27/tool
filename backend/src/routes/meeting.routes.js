const express = require('express');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcrypt');

const { query, transaction } = require('../config/database');
const { cacheMeeting, getMeetingCache } = require('../config/redis');
const { authenticate } = require('../middleware/auth');
const { requirePermission } = require('../middleware/rbac');

const router = express.Router();
const { accountBudget } = require('../middleware/apiBudget');
router.use(authenticate, accountBudget);
router.use(require('./meeting-tools.routes'));

router.get('/library/recordings',requirePermission('file:download'),async(req,res,next)=>{
  try {
    const recordings=await query(`SELECT f.id,f.original_name,f.size_bytes,r.started_at,m.title FROM recordings r
      JOIN meetings m ON m.id=r.meeting_id JOIN files f ON f.user_id=r.started_by
      AND f.original_name IN (CONCAT('meeting-',r.id,'.webm'),CONCAT('meeting-',r.id,'.mp4'))
      LEFT JOIN file_locations l ON l.file_id=f.id
      WHERE r.started_by=? AND r.status='completed' AND l.deleted_at IS NULL ORDER BY r.started_at DESC`,[req.user.id]);
    res.json({recordings});
  }catch(error){next(error);}
});

// ─── POST /api/meetings - Create a meeting ───────────────────
router.post('/', requirePermission('meeting:create'), async (req, res, next) => {
  try {
    const { title, scheduledAt, duration, maxParticipants, enableRecording, enableChat, password } = req.body;

    const start = scheduledAt == null ? null : new Date(scheduledAt);
    if (start && (typeof scheduledAt !== 'string' || !/Z$/.test(scheduledAt) ||
        !Number.isFinite(start.getTime()) || start.getTime() <= Date.now() || start.getUTCFullYear() > 9999)) {
      return res.status(400).json({ error: 'Choose a future date and time.' });
    }
    if (duration !== undefined && (!Number.isInteger(duration) || duration < 1 || duration > 1440)) {
      return res.status(400).json({ error: 'Choose a duration between 1 minute and 24 hours.' });
    }
    if (title != null && (typeof title !== 'string' || title.length > 255)) {
      return res.status(400).json({ error: 'Use a meeting title of up to 255 characters.' });
    }
    const meetingId = uuidv4();
    const meetingCode = generateMeetingCode();

    const hash = password ? await bcrypt.hash(password, 10) : null;
    await transaction(async db => {
      await db.execute(
        `INSERT INTO meetings (id, host_user_id, title, meeting_code, scheduled_at, duration_minutes,
         max_participants, enable_recording, enable_chat, password_hash, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', NOW())`,
        [
          meetingId,
          req.user.id,
          title || 'Untitled Meeting',
          meetingCode,
          start,
          duration || 60,
          maxParticipants || 50,
          enableRecording !== false,
          enableChat !== false,
          hash,
        ]
      );

      if(req.body.webinar===true) await db.execute('INSERT INTO room_modes(meeting_id,webinar) VALUES (?,TRUE)',[meetingId]);
      if (req.body.saveChat === true && enableChat !== false) {
        await db.execute('INSERT INTO meeting_chat_settings (meeting_id) VALUES (?)', [meetingId]);
      }

      await db.execute('INSERT INTO meeting_tools (meeting_id, waiting_room) VALUES (?, ?)',
        [meetingId, req.body.waitingRoom === true]);
    });

    await cacheMeeting(meetingId, {
      id: meetingId,
      hostUserId: req.user.id,
      title: title || 'Untitled Meeting',
      meetingCode,
      status: 'scheduled',
      participants: [],
      settings: { enableRecording: enableRecording !== false, enableChat: enableChat !== false, maxParticipants: maxParticipants || 50 },
    });

    res.status(201).json({
      meetingId,
      meetingCode,
      title: title || 'Untitled Meeting',
      scheduledAt: start,
      duration: duration || 60,
      joinUrl: `/meeting/${meetingCode}`,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/meetings/join - Join a meeting ────────────────
router.get('/:id/breakouts',async(req,res,next)=>{
  try{
    const [member]=await query("SELECT id FROM meeting_participants WHERE meeting_id=? AND user_id=? AND status='active'",[req.params.id,req.user.id]);
    if(!member)return res.sendStatus(403);
    const rooms=await query(`SELECT m.id,m.title,m.meeting_code,b.invited,m.host_user_id FROM room_modes b
      JOIN meetings m ON b.meeting_id=m.id WHERE b.parent_id=? AND m.status IN ('active','scheduled')`,[req.params.id]);
    res.json(rooms.filter(r=>r.host_user_id===req.user.id||r.invited.includes(req.user.id))
      .map(({id,title,meeting_code})=>({id,title,code:meeting_code})));
  }catch(e){next(e);}
});

router.post('/:id/breakouts',requirePermission('meeting:create'),async(req,res,next)=>{
  try{
    const {title,people}=req.body;
    if(typeof title!=='string'||!title.trim()||title.length>80||!Array.isArray(people)||!people.length||people.length>50)
      return res.status(400).json({error:'Name the room and select participants.'});
    const id=uuidv4(),code=generateMeetingCode();
    const created=await transaction(async db=>{
      const [[parent]]=await db.execute(`SELECT id FROM meetings WHERE id=? AND host_user_id=? AND status='active'
        AND NOT EXISTS(SELECT 1 FROM room_modes WHERE meeting_id=meetings.id) FOR UPDATE`,[req.params.id,req.user.id]);
      if(!parent)return false;
      const [members]=await db.execute("SELECT user_id FROM meeting_participants WHERE meeting_id=? AND status='active'",[parent.id]);
      if(!people.every(person=>members.some(m=>m.user_id===person)))return false;
      await db.execute('INSERT INTO meetings(id,host_user_id,title,meeting_code,enable_recording) VALUES (?,?,?,?,FALSE)',[id,req.user.id,title.trim(),code]);
      await db.execute('INSERT INTO meeting_tools(meeting_id) VALUES (?)',[id]);
      await db.execute('INSERT INTO room_modes(meeting_id,parent_id,invited) VALUES (?,?,?)',[id,parent.id,JSON.stringify(people)]);
      return true;
    });
    if(!created)return res.status(409).json({error:'Select people currently in your main meeting.'});
    req.app.get('io').to('meeting:'+req.params.id).emit('breakouts:update');
    res.status(201).json({id,code});
  }catch(e){next(e);}
});

router.post('/join', requirePermission('meeting:join'), async (req, res, next) => {
  try {
    const { meetingCode, password, displayName } = req.body;

    if (!meetingCode) {
      return res.status(400).json({ error: 'Meeting code is required' });
    }

    const meetings = await query(
      `SELECT id, host_user_id, title, max_participants, password_hash, enable_recording, enable_chat, status,
       (SELECT waiting_room FROM meeting_tools WHERE meeting_id = meetings.id) AS waiting_room,
       EXISTS(SELECT 1 FROM meeting_chat_settings c WHERE c.meeting_id = meetings.id) AS save_chat
       FROM meetings WHERE meeting_code = ? AND status IN ('scheduled', 'active')`,
      [meetingCode]
    );

    if (meetings.length === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const meeting = meetings[0];

    const [mode]=await query(`SELECT b.*,p.meeting_code AS parent_code,p.status AS parent_status FROM room_modes b
      LEFT JOIN meetings p ON b.parent_id=p.id WHERE b.meeting_id=?`,[meeting.id]);
    if(mode?.parent_id && (mode.parent_status!=='active'||(meeting.host_user_id!==req.user.id&&!mode.invited.includes(req.user.id))))
      return res.status(403).json({error:'This breakout room is closed or invitation only.'});
    const guest = meeting.waiting_room && meeting.host_user_id !== req.user.id;
    const requestId = guest && req.body.requestId;
    if (!requestId && meeting.password_hash && (typeof password !== 'string' || !await bcrypt.compare(password, meeting.password_hash))) {
      return res.status(403).json({
        code: 'MEETING_PASSWORD',
        error: password ? 'Incorrect meeting password.' : 'This meeting requires a password.',
      });
    }

    // Serialize admission for the last seat and allow the same user to reconnect.
    const rejected = await transaction(async db => {
      const [[current]] = await db.execute(
        'SELECT status, max_participants FROM meetings WHERE id = ? FOR UPDATE', [meeting.id]);
      if (!current || !['scheduled', 'active'].includes(current.status)) return 'Meeting ended';
      if (guest) {
        const [[active]] = await db.execute(
          "SELECT id FROM meeting_participants WHERE meeting_id = ? AND user_id = ? AND status = 'active'",
          [meeting.id, req.user.id]);
        if (!active || requestId) {
          if (!requestId) {
            const id = uuidv4();
            await db.execute(
              `INSERT INTO meeting_lobby (id, meeting_id, user_id) VALUES (?, ?, ?)
               ON DUPLICATE KEY UPDATE id = ?, decision = 'waiting', requested_at = NOW()`,
              [id, meeting.id, req.user.id, id]);
            return { waiting: true, requestId: id, meetingId: meeting.id };
          }
          const [[request]] = await db.execute(
            'SELECT decision FROM meeting_lobby WHERE id = ? AND user_id = ? AND meeting_id = ? AND requested_at > NOW() - INTERVAL 15 MINUTE FOR UPDATE',
            [requestId, req.user.id, meeting.id]);
          if (!request) return 'Your request expired. Please join again.';
          if (request.decision === 'decline') return 'The host declined your request.';
          if (request.decision === 'waiting') return { waiting: true, requestId, meetingId: meeting.id };
          await db.execute('DELETE FROM meeting_lobby WHERE id = ?', [requestId]);
        }
      }
      const [[others]] = await db.execute(
        "SELECT COUNT(*) AS total FROM meeting_participants WHERE meeting_id = ? AND status = 'active' AND user_id <> ?",
        [meeting.id, req.user.id]);
      if (others.total >= current.max_participants) return 'Meeting is full';
      await db.execute(
        `INSERT INTO meeting_participants (id, meeting_id, user_id, display_name, role, status, joined_at)
         VALUES (?, ?, ?, ?, ?, 'active', NOW())
         ON DUPLICATE KEY UPDATE joined_at = IF(status = 'active', joined_at, NOW()),
           status = 'active', left_at = NULL`,
        [uuidv4(), meeting.id, req.user.id, displayName || null, meeting.host_user_id === req.user.id ? 'host' : 'participant']);
      if (current.status === 'scheduled') {
        await db.execute("UPDATE meetings SET status = 'active', started_at = NOW() WHERE id = ?", [meeting.id]);
      }
    });
    if (rejected?.waiting) {
      if (!requestId) req.app.get('io').to('user:' + meeting.host_user_id).emit('lobby:update', meeting.id);
      return res.status(202).json(rejected);
    }
    if (rejected) return res.status(409).json({ error: rejected });

    res.json({
      meetingId: meeting.id,
      title: meeting.title,
      role: meeting.host_user_id === req.user.id ? 'host' : 'participant',
      settings: {
        webinar:Boolean(mode?.webinar),
        parentCode:mode?.parent_code || null,
        waitingRoom: Boolean(meeting.waiting_room),
        enableRecording: meeting.enable_recording,
        enableChat: meeting.enable_chat,
        saveChat: Boolean(meeting.save_chat),
      },
      iceServers: getIceServers(),
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/meetings/:id/end - End a meeting ─────────────
router.post('/:id/leave', async (req, res, next) => {
  try {
    const room = 'meeting:' + req.params.id;
    const sockets = await req.app.get('io').in(room).fetchSockets();
    if (!sockets.some(socket => socket.userId === req.user.id)) {
      await query("UPDATE meeting_participants SET status = 'left', left_at = NOW() WHERE meeting_id = ? AND user_id = ? AND status = 'active'",
        [req.params.id, req.user.id]);
    }
    res.sendStatus(204);
  } catch (error) {
    next(error);
  }
});

router.post('/:id/end', requirePermission('meeting:manage'), async (req, res, next) => {
  try {
    const meetingId = req.params.id;

    // Only host can end
    const meetings = await query(
      'SELECT host_user_id FROM meetings WHERE id = ?',
      [meetingId]
    );

    if (meetings.length === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (meetings[0].host_user_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the host can end the meeting' });
    }

    await query(
      "UPDATE meetings SET status = 'ended', ended_at = NOW() WHERE id = ?",
      [meetingId]
    );

    await query(
      "UPDATE meeting_participants SET status = 'left', left_at = NOW() WHERE meeting_id = ? AND status = 'active'",
      [meetingId]
    );

    const io=req.app.get('io');
    const children=await query('SELECT meeting_id FROM room_modes WHERE parent_id=?',[meetingId]);
    for(const child of children){
      await query("UPDATE meetings SET status='ended',ended_at=NOW() WHERE id=? AND status<>'ended'",[child.meeting_id]);
      await query("UPDATE meeting_participants SET status='left',left_at=NOW() WHERE meeting_id=? AND status='active'",[child.meeting_id]);
      io.to('meeting:'+child.meeting_id).emit('meeting:expired');
    }
    const [parent]=await query('SELECT parent_id FROM room_modes WHERE meeting_id=?',[meetingId]);
    if(parent?.parent_id)io.to('meeting:'+parent.parent_id).emit('breakouts:update');
    io.to('meeting:' + meetingId).emit('meeting:expired', {returnToMain:Boolean(parent?.parent_id)});
    res.json({ message: 'Meeting ended', meetingId });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/meetings/:id - Get meeting details ─────────────
router.get('/:id/attendance', requirePermission('meeting:join'), async (req, res, next) => {
  try {
    const [meeting] = await query('SELECT id FROM meetings WHERE id = ? AND host_user_id = ?', [req.params.id, req.user.id]);
    if (!meeting) return res.status(404).json({ error: 'Attendance is available to the meeting host.' });
    const people = await query(
      `SELECT COALESCE(p.display_name, u.first_name) AS name, p.role, p.status, p.joined_at, p.left_at
       FROM meeting_participants p JOIN users u ON u.id = p.user_id
       WHERE p.meeting_id = ? ORDER BY p.joined_at`, [meeting.id]);
    function cell(value) {
      const text = value instanceof Date ? value.toISOString() : String(value ?? '');
      const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
      return '"' + safe.replaceAll('"', '""') + '"';
    }
    const rows = people.map(person =>
      [person.name, person.role, person.status, person.joined_at, person.left_at].map(cell).join(','));
    res.attachment('attendance.csv').type('text/csv').send(
      ['Name,Role,Status,Last joined (UTC),Left (UTC)', ...rows].join('\r\n'));
  } catch (error) { next(error); }
});

router.get('/:id', requirePermission('meeting:join'), async (req, res, next) => {
  try {
    const cached = await getMeetingCache(req.params.id);
    if (cached) return res.json(cached);

    const meetings = await query(
      `SELECT m.*, u.first_name as host_name
       FROM meetings m LEFT JOIN users u ON m.host_user_id = u.id
       WHERE m.id = ?`,
      [req.params.id]
    );

    if (meetings.length === 0) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const participants = await query(
      `SELECT mp.user_id, mp.display_name, mp.role, mp.status, u.first_name, u.last_name
       FROM meeting_participants mp LEFT JOIN users u ON mp.user_id = u.id
       WHERE mp.meeting_id = ?`,
      [req.params.id]
    );

    res.json({ ...meetings[0], participants });
  } catch (err) {
    next(err);
  }
});

// ─── GET /api/meetings - List meetings ───────────────────────
router.get('/', requirePermission('meeting:join'), async (req, res, next) => {
  try {
    const { status, limit = 20, offset = 0 } = req.query;

    let sql = `SELECT id, title, meeting_code, status, scheduled_at, duration_minutes, started_at, created_at
               FROM meetings WHERE host_user_id = ?`;
    const params = [req.user.id];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    if (req.query.upcoming === 'true') {
      sql += " AND status = 'scheduled' AND scheduled_at > UTC_TIMESTAMP() ORDER BY scheduled_at LIMIT 20";
      return res.json({ meetings: await query(sql, params) });
    }
    const limitNum = parseInt(limit, 10) || 20;
    const offsetNum = parseInt(offset, 10) || 0;
    sql += ` ORDER BY created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const meetings = await query(sql, params);
    res.json({ meetings });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/meetings/:id/recording - Start/stop recording ─
router.post('/:id/recording', requirePermission('meeting:record'), async (req, res, next) => {
  try {
    const { action, recordingId, bytes } = req.body;
    const meetingId = req.params.id;
    const room = req.app.get('io')?.to('meeting:' + meetingId);
    if (action === 'start') {
      const id = uuidv4();
      const started = await transaction(async db => {
        const [[meeting]] = await db.execute(
          "SELECT id FROM meetings WHERE id = ? AND host_user_id = ? AND enable_recording = 1 AND status = 'active' FOR UPDATE",
          [meetingId, req.user.id]);
        if (!meeting) return false;
        const [existing] = await db.execute(
          "SELECT id FROM recordings WHERE meeting_id = ? AND status = 'recording'", [meetingId]);
        if (existing.length) return false;
        await db.execute(
          "INSERT INTO recordings (id, meeting_id, started_by, status, started_at) VALUES (?, ?, ?, 'recording', NOW())",
          [id, meetingId, req.user.id]);
        return true;
      });
      if (!started) return res.status(409).json({ error: 'Recording unavailable or already running.' });
      room?.emit('meeting:recording', { active: true });
      return res.json({ recordingId: id, status: 'recording' });
    }

    if (action === 'stop' || action === 'fail') {
      if (!recordingId || (action === 'stop' && (!Number.isSafeInteger(bytes) || bytes <= 0))) {
        return res.status(400).json({ error: 'Recording ID and valid output size required.' });
      }
      const status = action === 'stop' ? 'completed' : 'failed';
      const result = await query(
        `UPDATE recordings SET status = ?, ended_at = NOW(), file_size = ?,
         duration_seconds = TIMESTAMPDIFF(SECOND, started_at, NOW())
         WHERE id = ? AND meeting_id = ? AND started_by = ? AND status = 'recording'`,
        [status, status === 'completed' ? bytes : null, recordingId, meetingId, req.user.id]);
      if (!result.affectedRows) return res.status(409).json({ error: 'Recording is no longer active.' });
      room?.emit('meeting:recording', { active: false });
      return res.json({ status });
    }

    res.status(400).json({ error: 'Action must be "start" or "stop"' });
  } catch (err) {
    next(err);
  }
});

function generateMeetingCode() {
  const chars = 'abcdefghijklmnopqrstuvwxyz';
  const bytes = crypto.randomBytes(9);
  const seg = (offset) => Array.from({ length: 3 }, (_, i) => chars[bytes[offset + i] % chars.length]).join('');
  return `${seg(0)}-${seg(3)}-${seg(6)}`;
}

function getIceServers() {
  return [
    { urls: process.env.STUN_SERVER_URL || 'stun:stun.l.google.com:19302' },
    {
      urls: process.env.TURN_SERVER_URL || 'turn:localhost:3478',
      username: process.env.TURN_USERNAME || 'remoteconnect',
      credential: process.env.TURN_PASSWORD || 'turnpassword',
    },
  ];
}

module.exports = router;
