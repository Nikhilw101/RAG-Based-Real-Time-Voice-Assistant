/**
 * Simple Admin Authentication Middleware
 * Hardcoded credentials for simplicity
 */

const logger = require('../utils/logger');

// Hardcoded admin credentials
const ADMIN_CREDENTIALS = {
    username: 'admin',
    password: 'admin123',
    role: 'super_admin'
};

// Simple session storage (in-memory)
const activeSessions = new Map();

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

        // Check credentials
        if (username === ADMIN_CREDENTIALS.username && password === ADMIN_CREDENTIALS.password) {
            // Generate simple session token
            const sessionToken = `admin_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

            // Store session
            activeSessions.set(sessionToken, {
                username: ADMIN_CREDENTIALS.username,
                role: ADMIN_CREDENTIALS.role,
                loginTime: new Date()
            });

            logger.info(`✅ Admin logged in: ${username}`);

            return res.json({
                success: true,
                message: 'Login successful',
                token: sessionToken,
                user: {
                    username: ADMIN_CREDENTIALS.username,
                    role: ADMIN_CREDENTIALS.role
                }
            });
        } else {
            logger.warn(`❌ Failed login attempt: ${username}`);
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }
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
 * Logout endpoint handler
 */
const logout = (req, res) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');

        if (token && activeSessions.has(token)) {
            activeSessions.delete(token);
            logger.info('✅ Admin logged out');
        }

        return res.json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        logger.error(`Logout error: ${error.message}`);
        return res.status(500).json({
            success: false,
            message: 'Logout failed'
        });
    }
};

/**
 * Middleware to verify admin authentication
 */
const verifyAdmin = (req, res, next) => {
    try {
        const token = req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'No authentication token provided'
            });
        }

        const session = activeSessions.get(token);

        if (!session) {
            return res.status(401).json({
                success: false,
                message: 'Invalid or expired session'
            });
        }

        // Attach admin info to request
        req.admin = session;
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
