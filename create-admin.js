const bcrypt = require('bcryptjs');
const db = require('./db');

async function createAdmin() {
  try {
    const username = 'admin';
    const password = 'Admin1234!'; // change later
    const name = 'System Admin';

    const passwordHash = await bcrypt.hash(password, 10);

    const result = await db.query(
      `INSERT INTO users (name, username, password_hash, role, active)
       VALUES ($1, $2, $3, 'ADMIN', TRUE)
       RETURNING id, username`,
      [name, username, passwordHash]
    );

    console.log('Admin user created:');
    console.log('  username:', result.rows[0].username);
    console.log('  password:', password);
    console.log('  id:', result.rows[0].id);
  } catch (err) {
    console.error('Error creating admin:', err);
  } finally {
    process.exit(0);
  }
}

createAdmin();
