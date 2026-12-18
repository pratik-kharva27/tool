const { query } = require('../config/database');

const MeetingModel = {
  async findById(id) {
    const rows = await query('SELECT * FROM meetings WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findByCode(meetingCode) {
    const rows = await query(
      "SELECT * FROM meetings WHERE meeting_code = ? AND status IN ('scheduled', 'active')",
      [meetingCode]
    );
    return rows[0] || null;
  },

  async create({ id, hostUserId, title, meetingCode, scheduledAt, duration, maxParticipants, enableRecording, enableChat, passwordHash }) {
    await query(
      `INSERT INTO meetings (id, host_user_id, title, meeting_code, scheduled_at, duration_minutes,
       max_participants, enable_recording, enable_chat, password_hash, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'scheduled', NOW())`,
      [id, hostUserId, title, meetingCode, scheduledAt, duration, maxParticipants, enableRecording, enableChat, passwordHash]
    );
    return this.findById(id);
  },

  async activate(id) {
    await query("UPDATE meetings SET status = 'active', started_at = NOW() WHERE id = ?", [id]);
  },

  async end(id) {
    await query("UPDATE meetings SET status = 'ended', ended_at = NOW() WHERE id = ?", [id]);
  },

  async addParticipant({ id, meetingId, userId, displayName, role }) {
    await query(
      `INSERT INTO meeting_participants (id, meeting_id, user_id, display_name, role, status, joined_at)
       VALUES (?, ?, ?, ?, ?, 'active', NOW())
       ON DUPLICATE KEY UPDATE status = 'active', joined_at = NOW()`,
      [id, meetingId, userId, displayName, role]
    );
  },

  async removeParticipant(meetingId, userId) {
    await query(
      "UPDATE meeting_participants SET status = 'left', left_at = NOW() WHERE meeting_id = ? AND user_id = ?",
      [meetingId, userId]
    );
  },

  async getParticipants(meetingId) {
    return query(
      `SELECT mp.*, u.first_name, u.last_name, u.email
       FROM meeting_participants mp LEFT JOIN users u ON mp.user_id = u.id
       WHERE mp.meeting_id = ? AND mp.status = 'active'`,
      [meetingId]
    );
  },

  async getParticipantCount(meetingId) {
    const rows = await query(
      "SELECT COUNT(*) as count FROM meeting_participants WHERE meeting_id = ? AND status = 'active'",
      [meetingId]
    );
    return rows[0].count;
  },

  async listByUser(userId, { status, limit = 20, offset = 0 } = {}) {
    let sql = 'SELECT id, title, meeting_code, status, scheduled_at, started_at, created_at FROM meetings WHERE host_user_id = ?';
    const params = [userId];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ` ORDER BY created_at DESC LIMIT ${parseInt(limit, 10) || 20} OFFSET ${parseInt(offset, 10) || 0}`;

    return query(sql, params);
  },
};

module.exports = MeetingModel;
