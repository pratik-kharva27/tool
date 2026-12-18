const { query } = require('../config/database');

const SessionModel = {
  async findById(id) {
    const rows = await query('SELECT * FROM remote_sessions WHERE id = ?', [id]);
    return rows[0] || null;
  },

  async findByAccessCode(accessCode) {
    const rows = await query(
      "SELECT * FROM remote_sessions WHERE access_code = ? AND status IN ('pending', 'active') ORDER BY created_at DESC LIMIT 1",
      [accessCode]
    );
    return rows[0] || null;
  },

  async create({ id, hostUserId, targetDeviceId, accessCode, displayName }) {
    await query(
      `INSERT INTO remote_sessions (id, host_user_id, target_device_id, access_code, display_name, status, created_at)
       VALUES (?, ?, ?, ?, ?, 'pending', NOW())`,
      [id, hostUserId, targetDeviceId, accessCode, displayName]
    );
    return this.findById(id);
  },

  async activate(id, clientUserId) {
    await query(
      "UPDATE remote_sessions SET status = 'active', client_user_id = ?, started_at = NOW() WHERE id = ?",
      [clientUserId, id]
    );
  },

  async end(id) {
    await query(
      "UPDATE remote_sessions SET status = 'ended', ended_at = NOW() WHERE id = ?",
      [id]
    );
  },

  async listByUser(userId, { status, limit = 20, offset = 0 } = {}) {
    let sql = `SELECT id, target_device_id, status, display_name, created_at, started_at, ended_at
               FROM remote_sessions WHERE (host_user_id = ? OR client_user_id = ?)`;
    const params = [userId, userId];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ` ORDER BY created_at DESC LIMIT ${parseInt(limit, 10) || 20} OFFSET ${parseInt(offset, 10) || 0}`;

    return query(sql, params);
  },

  async getActiveCount(userId) {
    const rows = await query(
      "SELECT COUNT(*) as count FROM remote_sessions WHERE (host_user_id = ? OR client_user_id = ?) AND status = 'active'",
      [userId, userId]
    );
    return rows[0].count;
  },
};

module.exports = SessionModel;
