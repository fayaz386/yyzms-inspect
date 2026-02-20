// C:\hotel-hk-api\auth.js

const jwt = require('jsonwebtoken');

// Middleware: require a valid JWT
function requireAuth(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing token' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // attach user info to request
    req.user = {
      id: payload.userId,
      role: payload.role,
      username: payload.username,
    };
    next();
  } catch (err) {
    console.error('JWT verify error:', err);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Middleware: only admins
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin only' });
  }
  next();
}

// Middleware: admin OR manager
function requireAdminOrManager(req, res, next) {
  if (!req.user || !['admin', 'manager'].includes(req.user.role)) {
    return res.status(403).json({ error: 'Admin or manager only' });
  }
  next();
}

// Helper: create JWT
function generateToken({ userId, username, role }) {
  return jwt.sign(
    { userId, username, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
  );
}

module.exports = {
  requireAuth,
  requireAdmin,
  requireAdminOrManager,
  generateToken,
};
