/**
 * Simple Admin Authentication Middleware
 *
 * Uses stateless HMAC-signed tokens instead of an in-memory session Map so
 * authentication survives Netlify Server restarts and works across multiple
 * server instances.
 *
 * Configure these environment variables in production:
 *   ADMIN_USERNAME, ADMIN_PASSWORD, ADMIN_TOKEN_SECRET
 */

const crypto = require('crypto');
const logger = require('../utils/logger');

const ADMIN_CREDENTIALS = {
  username: process.env.ADMIN_USERNAME || 'admin',
  password: process.env.ADMIN_PASSWORD || 'admin123',
  role: 'super_admin'
};

const TOKEN_SECRET =
  process.env.ADMIN_TOKEN_SECRET || 'edi-voice-dev-secret-change-me';
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

if (!process.env.ADMIN_TOKEN_SECRET) {
  logger.warn(
    'ADMIN_TOKEN_SECRET is not set; using an insecure development default. Set it before deploying.'
  );
}

const insecurePasswords = new Set(['admin123', 'change-me', 'change-me-before-deploying']);
if (!process.env.ADMIN_PASSWORD || insecurePasswords.has(ADMIN_CREDENTIALS.password)) {
  logger.warn(
    'The admin password is using a default/placeholder value. Set ADMIN_PASSWORD before deploying.'
  );
}

/**
 * Sign a stateless admin token.
 */
function createToken(user) {
  const payload = {
    sub: user.username,
    role: user.role,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS
  };

  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(body)
    .digest('base64url');

  return `${body}.${signature}`;
}

/**
 * Verify a stateless admin token.
 * @returns {Object|null} payload when valid, otherwise null
 */
function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;

  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [body, signature] = parts;

  const expected = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(body)
    .digest('base64url');

  const givenBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (
    givenBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(givenBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(body, 'base64url').toString('utf8')
    );

    if (!payload.exp || payload.exp < Date.now()) {
      return null;
    }

    return payload;
  } catch (error) {
    return null;
  }
}

/**
 * Login endpoint handler
 */
const login = (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Username and password required'
      });
    }

    if (
      username === ADMIN_CREDENTIALS.username &&
      password === ADMIN_CREDENTIALS.password
    ) {
      const token = createToken(ADMIN_CREDENTIALS);

      logger.info(`✅ Admin logged in: ${username}`);

      return res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
          username: ADMIN_CREDENTIALS.username,
          role: ADMIN_CREDENTIALS.role
        }
      });
    }

    logger.warn(`❌ Failed login attempt: ${username}`);
    return res.status(401).json({
      success: false,
      message: 'Invalid credentials'
    });
  } catch (error) {
    logger.error(`Login error: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Login failed',
      error: error.message
    });
  }
};

/**
 * Logout endpoint handler.
 *
 * Tokens are stateless, so the client removes its copy. This endpoint exists
 * so the frontend can keep the same flow.
 */
const logout = (req, res) => {
  return res.json({
    success: true,
    message: 'Logged out successfully'
  });
};

/**
 * Middleware to verify admin authentication
 */
const verifyAdmin = (req, res, next) => {
  try {
    const token = req.headers.authorization?.replace('Bearer ', '');
    const payload = verifyToken(token);

    if (!payload) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session'
      });
    }

    req.admin = {
      username: payload.sub,
      role: payload.role,
      loginTime: new Date(payload.iat)
    };

    next();
  } catch (error) {
    logger.error(`Auth verification error: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

/**
 * Get current admin info
 */
const getCurrentAdmin = (req, res) => {
  return res.json({
    success: true,
    user: {
      username: req.admin.username,
      role: req.admin.role,
      loginTime: req.admin.loginTime
    }
  });
};

module.exports = {
  login,
  logout,
  verifyAdmin,
  getCurrentAdmin
};
