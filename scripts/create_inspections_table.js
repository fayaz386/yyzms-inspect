const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function run() {
    try {
        console.log('Creating room_inspections table...');
        await pool.query(`
      CREATE TABLE IF NOT EXISTS room_inspections (
        id SERIAL PRIMARY KEY,
        room_id INTEGER REFERENCES rooms(id),
        status TEXT,
        inspector_username TEXT,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);
        console.log('Success!');
    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
}

run();
