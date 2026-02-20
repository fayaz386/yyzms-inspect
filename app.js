// C:\hotel-hk-api\app.js

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// --------- MIDDLEWARE & STATIC FILES ----------

app.use(cors());
app.use(express.json());

// serve login.html, index.html, etc. from /public
app.use(express.static('public'));

// simple health check (no auth required)
app.get('/status', (req, res) => {
  res.json({ status: 'ok' });
});

// --------- AUTH / JWT HELPERS ----------

function generateToken(user) {
  const payload = {
    id: user.id,
    username: user.username,
    role: user.role,
  };

  const options = {};
  if (process.env.JWT_EXPIRES_IN) {
    options.expiresIn = process.env.JWT_EXPIRES_IN;
  }

  return jwt.sign(payload, process.env.JWT_SECRET || 'changeme', options);
}

function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'] || '';
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return res.status(401).json({ error: 'Missing or invalid Authorization header' });
  }

  const token = parts[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'changeme');
    req.user = decoded;
    next();
  } catch (err) {
    console.error('JWT error:', err.message);
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// --------- LOGIN AUDIT HELPERS ----------

async function logLoginAttempt(userId, username, success, ipAddress) {
  try {
    await pool.query(
      `INSERT INTO login_audit (user_id, username, success, ip_address)
       VALUES ($1, $2, $3, $4)`,
      [userId || null, username || null, success, ipAddress || null]
    );
  } catch (err) {
    console.error('Error writing login_audit:', err.message);
  }
}

// --------- AUTH ROUTES ----------

// POST /auth/login  { username, password }
app.post('/auth/login', async (req, res) => {
  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }

  try {
    const userResult = await pool.query(
      `SELECT id, username, password_hash, role, is_active
       FROM users
       WHERE username = $1`,
      [username]
    );

    if (userResult.rows.length === 0) {
      await logLoginAttempt(null, username, false, req.ip);
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      await logLoginAttempt(user.id, user.username, false, req.ip);
      return res.status(403).json({ error: 'User is inactive' });
    }

    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) {
      await logLoginAttempt(user.id, user.username, false, req.ip);
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    const token = generateToken(user);

    await logLoginAttempt(user.id, user.username, true, req.ip);

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Error during login' });
  }
});

// quick "who am I" check
app.get('/auth/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// --------- ROOMS ROUTES ----------
// Expected table "rooms":
// id, room_number, floor, room_type, current_status, inspected, note, comments, last_cleaned_at

// GET /rooms  (list all rooms)
app.get('/rooms', authMiddleware, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT r.id,
              r.room_number,
              r.floor,
              r.room_type,
              r.current_status,
              r.inspected,
              r.note,
              r.comments,
              r.last_cleaned_at,
              (SELECT COUNT(*) FROM room_inspections ri WHERE ri.room_id = r.id) as inspection_count
       FROM rooms r
       ORDER BY r.floor, r.room_number`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET /rooms error:', err);
    res.status(500).json({ error: 'Error loading rooms' });
  }
});

// POST /rooms  (create new room)
app.post('/rooms', authMiddleware, async (req, res) => {
  try {
    const {
      room_number,
      floor,
      room_type,
      current_status,
      inspected,
      note,
      comments,
    } = req.body || {};

    if (!room_number || floor === undefined || floor === null) {
      return res.status(400).json({ error: 'room_number and floor are required' });
    }

    const result = await pool.query(
      `INSERT INTO rooms
         (room_number, floor, room_type, current_status, inspected, note, comments)
       VALUES ($1, $2, $3, COALESCE($4, 'VD'), COALESCE($5, false), $6, $7)
       RETURNING id, room_number, floor, room_type, current_status, inspected, note, comments, last_cleaned_at`,
      [
        room_number,
        floor,
        room_type || null,
        current_status || 'VD',
        inspected === true,
        note || null,
        comments || null,
      ]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /rooms error:', err);
    res.status(500).json({ error: 'Error creating room', detail: err.message });
  }
});

// PUT /rooms/:id  (update room fields)
app.put('/rooms/:id', authMiddleware, async (req, res) => {
  try {
    const roomId = parseInt(req.params.id, 10);
    if (!roomId) {
      return res.status(400).json({ error: 'Invalid room id' });
    }

    const {
      room_number,
      floor,
      room_type,
      current_status,
      inspected,
      note,
      comments,
    } = req.body || {};

    if (!room_number || floor === undefined || floor === null) {
      return res.status(400).json({ error: 'room_number and floor are required' });
    }

    const result = await pool.query(
      `UPDATE rooms
          SET room_number    = $1,
              floor          = $2,
              room_type      = $3,
              current_status = $4,
              inspected      = $5,
              note           = $6,
              comments       = $7
        WHERE id = $8
        RETURNING id, room_number, floor, room_type, current_status, inspected, note, comments, last_cleaned_at`,
      [
        room_number,
        floor,
        room_type || null,
        current_status || 'VD',
        inspected === true,
        note || null,
        comments || null,
        roomId,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PUT /rooms/:id error:', err);
    res.status(500).json({ error: 'Error updating room', detail: err.message });
  }
});

// PATCH /rooms/:id/status  { status }
app.patch('/rooms/:id/status', authMiddleware, async (req, res) => {
  try {
    const roomId = parseInt(req.params.id, 10);
    const { status } = req.body || {};

    if (!roomId || !status) {
      return res.status(400).json({ error: 'Missing room id or status' });
    }

    const result = await pool.query(
      `UPDATE rooms
          SET current_status = $1
        WHERE id = $2
        RETURNING id, room_number, floor, room_type, current_status, inspected, note, comments, last_cleaned_at`,
      [status, roomId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Room not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PATCH /rooms/:id/status error:', err);
    res.status(500).json({ error: 'Error updating room status', detail: err.message });
  }
});

// --------- INSPECTIONS ROUTES ----------

const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, 'public/uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// GET /inspections (Global history for Reports tab)
app.get('/inspections', authMiddleware, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 100;
    const { room, startDate, endDate } = req.query;

    let queryText = `
       SELECT ri.id, ri.room_id, ri.status, ri.notes, ri.inspector_username, ri.photos, ri.created_at,
              r.room_number, r.floor, r.room_type
       FROM room_inspections ri
       JOIN rooms r ON ri.room_id = r.id
       WHERE 1=1
    `;

    const queryParams = [];
    let paramIndex = 1;

    if (room) {
      queryText += ` AND r.room_number LIKE $${paramIndex}`;
      queryParams.push(`%${room}%`); // Partial match
      paramIndex++;
    }

    if (startDate) {
      queryText += ` AND ri.created_at >= $${paramIndex}`;
      queryParams.push(startDate); // Expecting YYYY-MM-DD or ISO string
      paramIndex++;
    }

    if (endDate) {
      // Add 1 day to include the end date fully if it's just a date string (YYYY-MM-DD)
      // Or users can send full ISO strings. Assuming simple date input for now.
      queryText += ` AND ri.created_at <= $${paramIndex}::date + interval '1 day'`;
      queryParams.push(endDate);
      paramIndex++;
    }

    queryText += ` ORDER BY ri.created_at DESC LIMIT $${paramIndex}`;
    queryParams.push(limit);

    const result = await pool.query(queryText, queryParams);
    res.json(result.rows);
  } catch (err) {
    console.error('GET /inspections error:', err);
    res.status(500).json({ error: 'Error loading inspections' });
  }
});

// GET /rooms/:id/inspections
app.get('/rooms/:id/inspections', authMiddleware, async (req, res) => {
  try {
    const roomId = parseInt(req.params.id, 10);
    const result = await pool.query(
      `SELECT id, status, notes, inspector_username, photos, created_at
       FROM room_inspections
       WHERE room_id = $1
       ORDER BY created_at DESC`,
      [roomId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET /rooms/:id/inspections error:', err);
    res.status(500).json({ error: 'Error loading inspections' });
  }
});

// POST /inspections
app.post('/inspections', authMiddleware, upload.array('photos', 5), async (req, res) => {
  try {
    const { room_id, status, notes } = req.body || {};
    // inspector_username comes from auth token
    const inspector_username = req.user.username;

    // multer adds req.files
    const photos = req.files ? req.files.map(f => '/uploads/' + f.filename) : [];

    if (!room_id) {
      return res.status(400).json({ error: 'room_id is required' });
    }

    const result = await pool.query(
      `INSERT INTO room_inspections (room_id, status, notes, inspector_username, photos)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, room_id, status, notes, inspector_username, photos, created_at`,
      [room_id, status, notes, inspector_username, photos]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /inspections error:', err);
    res.status(500).json({ error: 'Error saving inspection' });
  }
});

// DELETE /inspections/:id (ADMIN or MANAGER only)
app.delete('/inspections/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const id = parseInt(req.params.id, 10);
    const result = await pool.query('DELETE FROM room_inspections WHERE id = $1 RETURNING id', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inspection not found' });
    }

    res.json({ success: true });
  } catch (err) {
    console.error('DELETE /inspections/:id error:', err);
    res.status(500).json({ error: 'Error deleting inspection' });
  }
});

// PUT /inspections/:id (ADMIN or MANAGER only) - Update Status/Notes
app.put('/inspections/:id', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const id = parseInt(req.params.id, 10);
    const { status, notes } = req.body || {};

    // Update inspection
    const result = await pool.query(
      `UPDATE room_inspections 
           SET status = COALESCE($1, status), 
               notes = COALESCE($2, notes)
           WHERE id = $3
           RETURNING *`,
      [status, notes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Inspection not found' });
    }

    // Also update the Room's current status if status changed? 
    // The user usually expects the room status to be in sync with the latest inspection.
    // But this is an edit of history. If it's the *latest* inspection, maybe?
    // For now, let's just update the inspection record as requested. Syncing room status might have side effects.

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PUT /inspections/:id error:', err);
    res.status(500).json({ error: 'Error updating inspection' });
  }
});

// --------- USERS ROUTES ----------
// table "users": id, username, name, password_hash, role, is_active, created_at

// GET /users (ADMIN + MANAGER)
app.get('/users', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await pool.query(
      `SELECT id, username, name, role, is_active, created_at
       FROM users
       ORDER BY username`
    );
    res.json(result.rows);
  } catch (err) {
    console.error('GET /users error:', err);
    res.status(500).json({ error: 'Error loading users', detail: err.message });
  }
});

// POST /users  (create user, ADMIN only) – includes NOT NULL "name" column
app.post('/users', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Only ADMIN can create users' });
    }

    const { username, password, role, is_active } = req.body || {};

    if (!username || !password || !role) {
      return res
        .status(400)
        .json({ error: 'username, password and role are required' });
    }

    const hash = await bcrypt.hash(password, 10);

    // your table has NOT NULL "name", so set name = username
    const result = await pool.query(
      `INSERT INTO users (username, name, password_hash, role, is_active)
       VALUES ($1, $2, $3, $4, COALESCE($5, true))
       RETURNING id, username, name, role, is_active, created_at`,
      [username, username, hash, role, is_active]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('POST /users error:', err);
    if (err.code === '23505') {
      // unique violation (duplicate username)
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({
      error: 'Error creating user',
      detail: err.message || String(err),
    });
  }
});

// PUT /users/:id  (update username / role / is_active; keep name in sync with username)
app.put('/users/:id', authMiddleware, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const { username, role, is_active } = req.body || {};

    if (!targetId || !username || !role) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    // load target user first
    const existing = await pool.query(
      'SELECT id, username, role FROM users WHERE id = $1',
      [targetId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const targetUser = existing.rows[0];

    // only ADMIN can modify ADMIN accounts
    if (targetUser.role === 'ADMIN' && req.user.role !== 'ADMIN') {
      return res
        .status(403)
        .json({ error: 'Managers cannot edit ADMIN users' });
    }

    // managers cannot promote to ADMIN
    if (req.user.role === 'MANAGER' && role === 'ADMIN') {
      return res
        .status(403)
        .json({ error: 'Managers cannot make ADMIN users' });
    }

    const result = await pool.query(
      `UPDATE users
          SET username = $1,
              name     = $2,
              role     = $3,
              is_active = COALESCE($4, is_active)
        WHERE id = $5
        RETURNING id, username, name, role, is_active, created_at`,
      [username, username, role, is_active, targetId]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error('PUT /users/:id error:', err);
    if (err.code === '23505') {
      return res.status(400).json({ error: 'Username already exists' });
    }
    res.status(500).json({ error: 'Error updating user', detail: err.message });
  }
});

// PATCH /users/:id/password  (set / reset password)
app.patch('/users/:id/password', authMiddleware, async (req, res) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const { password } = req.body || {};

    if (!targetId || !password) {
      return res.status(400).json({ error: 'Invalid payload' });
    }

    const existing = await pool.query(
      'SELECT id, username, role FROM users WHERE id = $1',
      [targetId]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }
    const targetUser = existing.rows[0];

    // only ADMIN can reset ADMIN passwords
    if (targetUser.role === 'ADMIN' && req.user.role !== 'ADMIN') {
      return res
        .status(403)
        .json({ error: 'Managers cannot reset ADMIN passwords' });
    }

    const hash = await bcrypt.hash(password, 10);

    await pool.query(
      `UPDATE users
          SET password_hash = $1
        WHERE id = $2`,
      [hash, targetId]
    );

    res.json({ success: true });
  } catch (err) {
    console.error('PATCH /users/:id/password error:', err);
    res.status(500).json({ error: 'Error updating password', detail: err.message });
  }
});

// --------- AUDIT ROUTES ----------

// GET /audit/logins  (ADMIN + MANAGER)
app.get('/audit/logins', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'MANAGER') {
      return res.status(403).json({ error: 'Forbidden' });
    }

    const result = await pool.query(
      `SELECT la.created_at,
              la.username,
              la.success,
              la.ip_address
       FROM login_audit la
       ORDER BY la.created_at DESC
       LIMIT 500`
    );

    res.json(result.rows);
  } catch (err) {
    console.error('GET /audit/logins error:', err);
    res.status(500).json({ error: 'Error loading audit log', detail: err.message });
  }
});

// --------- START SERVER ----------

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Hotel HK API running on port ${PORT}`);
  });
}

module.exports = app;
