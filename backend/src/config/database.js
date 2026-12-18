const mysql = require('mysql2/promise');

let pool = null;

/**
 * Initialize MySQL connection pool
 */
async function initDatabase() {
  pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'remoteconnect',
    waitForConnections: true,
    connectionLimit: parseInt(process.env.DB_POOL_SIZE, 10) || 10,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
    timezone: '+00:00',
    charset: 'utf8mb4',
  });

  // Test connection
  const connection = await pool.getConnection();
  await connection.ping();
  connection.release();

  return pool;
}

/**
 * Get the connection pool
 */
function getPool() {
  if (!pool) throw new Error('Database not initialized. Call initDatabase() first.');
  return pool;
}

/**
 * Execute a query with parameters
 * @param {string} sql - SQL query string
 * @param {Array} params - Query parameters
 * @returns {Promise<Array>} Query results
 */
async function query(sql, params = []) {
  const [rows] = await getPool().execute(sql, params);
  return rows;
}

/**
 * Execute a transaction with multiple queries
 * @param {Function} callback - Receives connection, should execute queries
 * @returns {Promise<any>} Transaction result
 */
async function transaction(callback) {
  const connection = await getPool().getConnection();
  await connection.beginTransaction();

  try {
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = { initDatabase, getPool, query, transaction };
