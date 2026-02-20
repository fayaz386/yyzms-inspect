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
        console.log('Adding photos column to room_inspections...');
        await pool.query(`
      ALTER TABLE room_inspections 
      ADD COLUMN IF NOT EXISTS photos TEXT[];
    `);
        console.log('Success!');
    } catch (err) {
        console.error('Error:', err);
    } finally {
        pool.end();
    }
}

run();
