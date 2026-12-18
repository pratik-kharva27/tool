require('dotenv').config();

const express = require('express');
const http = require('http');
const { Server: SocketIOServer } = require('socket.io');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');

const { initDatabase } = require('./config/database');
const { initRedis } = require('./config/redis');
const { setupSignaling } = require('./services/signaling.service');

// Route imports
const authRoutes = require('./routes/auth.routes');
const sessionRoutes = require('./routes/session.routes');
const meetingRoutes = require('./routes/meeting.routes');
const fileRoutes = require('./routes/file.routes');

const app = express();
if (process.env.TRUST_PROXY_HOPS === '1') app.set('trust proxy', 1);
const server = http.createServer(app);
const allowedOrigins = [process.env.CORS_ORIGIN || 'http://localhost:3000'];
if (process.env.ENABLE_DESKTOP === 'true') allowedOrigins.push('remoteconnect://client');

// ─── Socket.IO Setup ─────────────────────────────────────────
const io = new SocketIOServer(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  maxHttpBufferSize: 1e8, // 100MB for file chunks
  transports: ['websocket', 'polling'],
});

// ─── Security Middleware ─────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      connectSrc: ["'self'", 'wss:', 'ws:'],
      mediaSrc: ["'self'", 'blob:'],
    },
  },
}));

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Session-Token'],
}));

// ─── Rate Limiting ───────────────────────────────────────────
const { failedAuthenticationBudget } = require('./middleware/apiBudget');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Too many authentication attempts.' },
});

// ─── General Middleware ──────────────────────────────────────
app.use(compression());
// Handle temporary download URLs outside the general request logger.
app.get('/api/shared/:code', rateLimit({ windowMs: 60000, max: 60 }), require('./routes/library.routes').download);
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ─── Health Check ────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ─── API Routes ──────────────────────────────────────────────
app.use('/api/account', rateLimit({windowMs:900000,max:30}),require('./routes/account.routes'));
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/sessions', failedAuthenticationBudget, sessionRoutes);
app.use('/api/meetings', failedAuthenticationBudget, meetingRoutes);
app.use('/api/organization', failedAuthenticationBudget, require('./routes/organization.routes'));
app.use('/api/conversations', rateLimit({ windowMs: 60000, max: 180 }), require('./routes/conversations.routes'));
// Upload parts and library actions have a separate request budget from meeting controls.
app.use('/api/files', rateLimit({ windowMs: 15 * 60 * 1000, max: 100,
  standardHeaders: true, legacyHeaders: false, message: { error: 'Too many file requests. Please retry later.' } }), fileRoutes);

// ─── 404 Handler ─────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ─── Global Error Handler ────────────────────────────────────
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);

  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload too large' });
  }

  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : err.message,
  });
});

// ─── Start Server ────────────────────────────────────────────
const PORT = process.env.PORT || 3001;

async function start() {
  try {
    // Initialize database connection pool
    await initDatabase();
    console.log('✓ MySQL connected');

    // Initialize Redis (optional in development)
    const redis = await initRedis();
    if (!redis && process.env.NODE_ENV === 'production') throw new Error('Redis required in production');
    if (redis) console.log('Redis initialized');

    // Setup WebRTC signaling via Socket.IO
    app.set('io', io);
    setupSignaling(io);
    console.log('✓ Signaling server ready');

    server.listen(PORT, () => {
      console.log(`\n🚀 RemoteConnect server running on port ${PORT}`);
      console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
      console.log(`   Health: http://localhost:${PORT}/health\n`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

start();

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

module.exports = { app, server, io };
