const { query, transaction } = require('../config/database');

const UserModel = {
  async findById(id) {
    const rows = await query(
      'SELECT id, email, first_name, last_name, role, org_id, mfa_enabled, last_login, created_at FROM users WHERE id = ?',
      [id]
    );
    return rows[0] || null;
  },

  async findByEmail(email) {
    const rows = await query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  },

  async create({ id, email, passwordHash, firstName, lastName, role, orgId }) {
    await query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, org_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [id, email, passwordHash, firstName, lastName, role || 'member', orgId]
    );
    return this.findById(id);
  },

  async update(id, fields) {
    const allowed = ['first_name', 'last_name', 'role', 'org_id', 'mfa_enabled', 'mfa_secret', 'avatar_url'];
    const updates = [];
    const values = [];

    for (const [key, value] of Object.entries(fields)) {
      if (allowed.includes(key)) {
        updates.push(`${key} = ?`);
        values.push(value);
      }
    }

    if (updates.length === 0) return this.findById(id);

    values.push(id);
    await query(`UPDATE users SET ${updates.join(', ')}, updated_at = NOW() WHERE id = ?`, values);
    return this.findById(id);
  },

  async updatePassword(id, passwordHash) {
    await query('UPDATE users SET password_hash = ?, updated_at = NOW() WHERE id = ?', [passwordHash, id]);
  },

  async updateLastLogin(id) {
    await query('UPDATE users SET last_login = NOW() WHERE id = ?', [id]);
  },

  async listByOrg(orgId, { limit = 50, offset = 0 } = {}) {
    return query(
      `SELECT id, email, first_name, last_name, role, last_login, created_at FROM users WHERE org_id = ? ORDER BY created_at DESC LIMIT ${parseInt(limit, 10) || 50} OFFSET ${parseInt(offset, 10) || 0}`,
      [orgId]
    );
  },

  async delete(id) {
    await query('DELETE FROM users WHERE id = ?', [id]);
  },

  async countByOrg(orgId) {
    const rows = await query('SELECT COUNT(*) as count FROM users WHERE org_id = ?', [orgId]);
    return rows[0].count;
  },
};

module.exports = UserModel;
