const { query } = require('../config/database');
const jwt = require('jsonwebtoken');
const { isTokenBlacklisted } = require('../config/redis');

/**
 * JWT Authentication Middleware
 * Verifies the Bearer token and attaches user info to req.user
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const token = authHeader.split(' ')[1];

    // Check if token is blacklisted (logged out)
    const blacklisted = await isTokenBlacklisted(token);
    if (blacklisted) {
      return res.status(401).json({ error: 'Token has been revoked' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Resolve current membership so a role change applies on the next request.
    if (decoded.purpose || !decoded.userId) return res.status(401).json({ error: 'Please sign in.' });
    const [current] = await query('SELECT role, org_id, COALESCE((SELECT generation FROM account_state WHERE user_id=users.id),0) AS generation FROM users WHERE id = ?', [decoded.userId]);
    if (!current || Number(current.generation)!==(decoded.generation??0)) return res.status(401).json({ error: 'Please sign in.' });
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: current.role,
      orgId: current.org_id,
    };
    req.token = token;

    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    if (err.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid token' });
    }
    next(err);
  }
}

/**
 * Optional authentication - doesn't fail if no token present
 */
async function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader) return next();

  return authenticate(req, res, next);
}

/**
 * Verify MFA token middleware (used after initial login)
 */
function requireMFA(req, res, next) {
  if (!req.user.mfaVerified) {
    return res.status(403).json({
      error: 'MFA verification required',
      code: 'MFA_REQUIRED',
    });
  }
  next();
}

module.exports = { authenticate, optionalAuth, requireMFA };
