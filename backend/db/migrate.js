const mysql = require('mysql2/promise');
const fs = require('node:fs/promises');
const path = require('node:path');

async function migrate(db) {
  const dir = path.join(__dirname, 'migrations');
  const files = (await fs.readdir(dir)).filter(name => name.endsWith('.sql')).sort();
  const [[lock]] = await db.query("SELECT GET_LOCK(CONCAT('migration:', DATABASE()), 30) AS acquired");
  if (lock.acquired !== 1) throw Error('Database migration lock unavailable');
  try {
    await db.query('CREATE TABLE IF NOT EXISTS schema_migrations (name VARCHAR(255) PRIMARY KEY, applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP)');
    for (const file of files) {
      const [applied] = await db.execute('SELECT name FROM schema_migrations WHERE name = ?', [file]);
      if (applied.length) continue;
      await db.query(await fs.readFile(path.join(dir, file), 'utf8'));
      await db.execute('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
      console.log('Applied', file);
    }
  } finally {
    await db.query("SELECT RELEASE_LOCK(CONCAT('migration:', DATABASE()))");
  }
}

async function run(task) {
  require('dotenv').config();
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost', port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root', password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'remoteconnect', multipleStatements: task === migrate,
  });
  try { await task(db); } finally { await db.end(); }
}

if (require.main === module) run(migrate).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
module.exports = { migrate, run };
