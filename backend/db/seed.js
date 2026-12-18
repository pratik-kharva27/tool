const { run } = require('./migrate');
const { randomUUID } = require('node:crypto');
const bcrypt = require('bcrypt');

async function seed(db) {
  const { NODE_ENV, SEED_EMAIL, SEED_PASSWORD } = process.env;
  if (!['development', 'test'].includes(NODE_ENV) || !SEED_EMAIL || !(SEED_PASSWORD?.length >= 12)) {
    throw Error('Set NODE_ENV to development or test and supply SEED_EMAIL and a SEED_PASSWORD of at least 12 characters.');
  }
  const [existing] = await db.execute('SELECT id FROM users WHERE email = ?', [SEED_EMAIL]);
  if (existing.length) return;
  await db.execute(
    "INSERT INTO users (id, email, password_hash, first_name, last_name, role) VALUES (?, ?, ?, 'Demo', 'Member', 'member')",
    [randomUUID(), SEED_EMAIL, await bcrypt.hash(SEED_PASSWORD, 12)]);
}

if (require.main === module) run(seed).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
module.exports = seed;
