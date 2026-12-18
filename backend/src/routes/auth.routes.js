const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const { v4: uuidv4 } = require('uuid');
const validator = require('validator');

const { query } = require('../config/database');
const { blacklistToken } = require('../config/redis');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

const SALT_ROUNDS = 12;
const JWT_EXPIRES = process.env.JWT_EXPIRES_IN || '15m';
const JWT_REFRESH_EXPIRES = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

/**
 * Generate JWT tokens (access + refresh)
 */
function generateTokens(user) {
  const accessToken = jwt.sign(
    { userId: user.id, generation: Number(user.generation || 0), email: user.email, role: user.role, orgId: user.org_id },
    process.env.JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );

  const refreshToken = jwt.sign(
    { userId: user.id, generation: Number(user.generation || 0), type: 'refresh' },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: JWT_REFRESH_EXPIRES }
  );

  return { accessToken, refreshToken };
}

// ─── POST /api/auth/register ─────────────────────────────────
// Identity-aware gateway supplies a signed assertion after enterprise sign-in.
// Only pre-provisioned subject mappings are eligible. Never map by email alone.
router.post('/enterprise',async(req,res,next)=>{
  const {SSO_ISSUER,SSO_AUDIENCE,SSO_PUBLIC_KEY,SSO_BINDINGS}=process.env;
  if(!SSO_ISSUER||!SSO_AUDIENCE||!SSO_PUBLIC_KEY||!SSO_BINDINGS)
    return res.status(503).json({error:'Enterprise sign-in is not configured.'});
  let claims;
  try{
    claims=jwt.verify(req.get('X-Enterprise-Assertion'),SSO_PUBLIC_KEY.replace(/\\n/g,'\n'),{
      algorithms:['RS256'],issuer:SSO_ISSUER,audience:SSO_AUDIENCE,maxAge:'5m'
    });
  }catch{return res.status(401).json({error:'Sign in through your company gateway.'});}
  try{
    if(typeof claims.sub!=='string'||!claims.sub||!Number.isFinite(claims.exp)||claims.iat>Date.now()/1000+30)return res.sendStatus(401);
    const mapping=JSON.parse(SSO_BINDINGS).find(item=>item.subject===claims.sub);
    if(!mapping)return res.status(403).json({error:'This identity has no account assignment.'});
    const [user]=await query(`SELECT u.id,u.org_id,u.role,u.email,u.first_name,u.last_name,u.mfa_enabled,
      COALESCE(a.generation,0) AS generation FROM users u LEFT JOIN account_state a ON a.user_id=u.id
      WHERE u.id=? AND u.org_id=?`,[mapping.userId,mapping.organizationId]);
    if(!user)return res.sendStatus(403);
    if(user.mfa_enabled){
      const tempToken=jwt.sign({userId:user.id,generation:Number(user.generation),purpose:'mfa'},process.env.JWT_SECRET,{expiresIn:'5m'});
      return res.json({mfaRequired:true,tempToken});
    }
    await query("INSERT INTO audit_logs(id,user_id,action,ip_address) VALUES (?,?,'login_success',?)",[uuidv4(),user.id,req.ip]);
    res.json({user:{id:user.id,email:user.email,firstName:user.first_name,lastName:user.last_name,role:user.role},...generateTokens(user)});
  }catch(e){next(e);}
});

router.post('/register', async (req, res, next) => {
  try {
    const { email, password, firstName, lastName, organizationName } = req.body;

    // Validation
    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    if (!validator.isEmail(email)) {
      return res.status(400).json({ error: 'Invalid email format' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters' });
    }

    // Check if user exists
    const existing = await query('SELECT id FROM users WHERE email = ?', [email]);
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const userId = uuidv4();
    let orgId = null;

    // Create organization if name provided
    if (organizationName) {
      orgId = uuidv4();
      await query(
        'INSERT INTO organizations (id, name, owner_id, created_at) VALUES (?, ?, ?, NOW())',
        [orgId, organizationName, userId]
      );
    }

    // Create user
    await query(
      `INSERT INTO users (id, email, password_hash, first_name, last_name, role, org_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [userId, email, hashedPassword, firstName, lastName, orgId ? 'org_admin' : 'member', orgId]
    );

    const tokens = generateTokens({ id: userId, email, role: orgId ? 'org_admin' : 'member', org_id: orgId });

    res.status(201).json({
      user: { id: userId, email, firstName, lastName, role: orgId ? 'org_admin' : 'member' },
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/auth/login ────────────────────────────────────
router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const users = await query(
      'SELECT id, email, COALESCE((SELECT generation FROM account_state WHERE user_id=users.id),0) AS generation, password_hash, first_name, last_name, role, org_id, mfa_secret, mfa_enabled FROM users WHERE email = ?',
      [email]
    );

    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password_hash);

    if (!validPassword) {
      // Log failed attempt
      await query(
        'INSERT INTO audit_logs (id, user_id, action, details, ip_address, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
        [uuidv4(), user.id, 'login_failed', 'Invalid password', req.ip]
      );
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Check if MFA is enabled
    if (user.mfa_enabled) {
      const tempToken = jwt.sign(
        { userId: user.id, generation: Number(user.generation || 0), purpose: 'mfa' },
        process.env.JWT_SECRET,
        { expiresIn: '5m' }
      );
      return res.json({ mfaRequired: true, tempToken });
    }

    const tokens = generateTokens(user);

    // Log successful login
    await query(
      'INSERT INTO audit_logs (id, user_id, action, ip_address, created_at) VALUES (?, ?, ?, ?, NOW())',
      [uuidv4(), user.id, 'login_success', req.ip]
    );

    // Update last login
    await query('UPDATE users SET last_login = NOW() WHERE id = ?', [user.id]);

    res.json({
      user: {
        id: user.id,
        email: user.email,
        firstName: user.first_name,
        lastName: user.last_name,
        role: user.role,
      },
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/auth/mfa/verify ───────────────────────────────
router.post('/mfa/verify', async (req, res, next) => {
  try {
    const { tempToken, code } = req.body;

    const decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    if (decoded.purpose !== 'mfa') {
      return res.status(400).json({ error: 'Invalid MFA token' });
    }

    const users = await query(
      'SELECT id, email, COALESCE((SELECT generation FROM account_state WHERE user_id=users.id),0) AS generation, role, org_id, mfa_secret FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = users[0];
    if (Number(user.generation)!==(decoded.generation??0)) return res.sendStatus(401);
    const verified = speakeasy.totp.verify({
      secret: user.mfa_secret,
      encoding: 'base32',
      token: code,
      window: 1,
    });

    if (!verified) {
      return res.status(401).json({ error: 'Invalid MFA code' });
    }

    const tokens = generateTokens(user);

    res.json({
      user: { id: user.id, email: user.email, role: user.role },
      ...tokens,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/auth/mfa/setup ────────────────────────────────
router.post('/mfa/setup', authenticate, async (req, res, next) => {
  try {
    const secret = speakeasy.generateSecret({
      name: `RemoteConnect (${req.user.email})`,
      issuer: 'RemoteConnect',
    });

    await query('UPDATE users SET mfa_secret = ? WHERE id = ?', [secret.base32, req.user.id]);

    const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

    res.json({
      secret: secret.base32,
      qrCode: qrCodeUrl,
    });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/auth/mfa/enable ───────────────────────────────
router.post('/mfa/enable', authenticate, async (req, res, next) => {
  try {
    const { code } = req.body;

    const users = await query('SELECT mfa_secret FROM users WHERE id = ?', [req.user.id]);
    if (!users[0].mfa_secret) {
      return res.status(400).json({ error: 'MFA not set up yet' });
    }

    const verified = speakeasy.totp.verify({
      secret: users[0].mfa_secret,
      encoding: 'base32',
      token: code,
      window: 1,
    });

    if (!verified) {
      return res.status(401).json({ error: 'Invalid code. MFA not enabled.' });
    }

    await query('UPDATE users SET mfa_enabled = TRUE WHERE id = ?', [req.user.id]);

    res.json({ message: 'MFA enabled successfully' });
  } catch (err) {
    next(err);
  }
});

// ─── POST /api/auth/refresh ──────────────────────────────────
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    if (decoded.type !== 'refresh') {
      return res.status(401).json({ error: 'Invalid refresh token' });
    }

    const users = await query(
      'SELECT id, email, COALESCE((SELECT generation FROM account_state WHERE user_id=users.id),0) AS generation, role, org_id FROM users WHERE id = ?',
      [decoded.userId]
    );

    if (users.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    if(Number(users[0].generation)!==(decoded.generation??0)) return res.sendStatus(401);
    const tokens = generateTokens(users[0]);
    res.json(tokens);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Refresh token expired' });
    }
    next(err);
  }
});

// ─── POST /api/auth/logout ───────────────────────────────────
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    // Blacklist current access token
    const decoded = jwt.decode(req.token);
    const ttl = decoded.exp - Math.floor(Date.now() / 1000);
    if (ttl > 0) {
      await blacklistToken(req.token, ttl);
    }

    await query(
      'INSERT INTO audit_logs (id, user_id, action, ip_address, created_at) VALUES (?, ?, ?, ?, NOW())',
      [uuidv4(), req.user.id, 'logout', req.ip]
    );

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
