const { createClient } = require('redis');

let client = null;
let redisAvailable = false;

/**
 * Initialize Redis client — falls back to no-op in development if Redis is unavailable
 */
async function initRedis() {
  try {
    client = createClient({
      socket: {
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT, 10) || 6379,
        reconnectStrategy: (retries) => {
          if (!redisAvailable && retries >= 1) return new Error('Redis unavailable');
          return Math.min(retries * 100, 3000);
        },
      },
      password: process.env.REDIS_PASSWORD || undefined,
    });

    client.on('error', () => {});

    await client.connect();
    redisAvailable = true;
    return client;
  } catch (err) {
    console.warn('⚠ Redis unavailable — running without cache (development only)');
    client = null;
    redisAvailable = false;
  }
}

/**
 * Get the Redis client
 */
function getRedis() {
  return client;
}

// ─── Session Cache Helpers ───────────────────────────────────

const SESSION_PREFIX = 'session:';
const MEETING_PREFIX = 'meeting:';
const USER_PREFIX = 'user:';
const TOKEN_BLACKLIST = 'token:blacklist:';

/**
 * Cache a remote session
 */
async function cacheSession(sessionId, data, ttlSeconds = 86400) {
  if (!client) return;
  await getRedis().setEx(
    `${SESSION_PREFIX}${sessionId}`,
    ttlSeconds,
    JSON.stringify(data)
  );
}

async function getSessionCache(sessionId) {
  if (!client) return null;
  const data = await getRedis().get(`${SESSION_PREFIX}${sessionId}`);
  return data ? JSON.parse(data) : null;
}

async function deleteSessionCache(sessionId) {
  if (!client) return;
  await getRedis().del(`${SESSION_PREFIX}${sessionId}`);
}

/**
 * Cache meeting state
 */
async function cacheMeeting(meetingId, data, ttlSeconds = 43200) {
  if (!client) return;
  await getRedis().setEx(
    `${MEETING_PREFIX}${meetingId}`,
    ttlSeconds,
    JSON.stringify(data)
  );
}

async function getMeetingCache(meetingId) {
  if (!client) return null;
  const data = await getRedis().get(`${MEETING_PREFIX}${meetingId}`);
  return data ? JSON.parse(data) : null;
}

/**
 * Track online users
 */
async function setUserOnline(userId, socketId) {
  if (!client) return;
  await getRedis().hSet(`${USER_PREFIX}online`, userId, socketId);
}

async function setUserOffline(userId) {
  if (!client) return;
  await getRedis().hDel(`${USER_PREFIX}online`, userId);
}

async function isUserOnline(userId) {
  if (!client) return false;
  return await getRedis().hExists(`${USER_PREFIX}online`, userId);
}

/**
 * Blacklist a JWT token (on logout)
 */
async function blacklistToken(token, ttlSeconds) {
  if (!client) return;
  await getRedis().setEx(`${TOKEN_BLACKLIST}${token}`, ttlSeconds, '1');
}

async function isTokenBlacklisted(token) {
  if (!client) return false;
  return await getRedis().exists(`${TOKEN_BLACKLIST}${token}`);
}

module.exports = {
  initRedis,
  getRedis,
  cacheSession,
  getSessionCache,
  deleteSessionCache,
  cacheMeeting,
  getMeetingCache,
  setUserOnline,
  setUserOffline,
  isUserOnline,
  blacklistToken,
  isTokenBlacklisted,
};
