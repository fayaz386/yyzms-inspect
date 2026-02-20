const http = require('http');

const options = {
    hostname: 'localhost',
    port: 3000,
    path: '/rooms',
    method: 'GET',
    headers: {
        // We need to login first to getting a token, but for now let's see if we can just checking the DB directly is easier?
        // Actually, let's just query the DB directly to see if the record exists.
    }
};

// Better approach: Query DB directly to check rooms and inspections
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
        console.log('--- Checking Room Inspections ---');
        const inspections = await pool.query('SELECT * FROM room_inspections');
        console.log('Inspections count:', inspections.rows.length);
        console.log('Inspections:', inspections.rows);

        console.log('\n--- Checking Rooms ---');
        const rooms = await pool.query(`
        SELECT r.id, r.room_number, 
        (SELECT COUNT(*) FROM room_inspections ri WHERE ri.room_id = r.id) as inspection_count
        FROM rooms r
        WHERE r.room_number = '101'
    `);
        console.log('Room 101 Data:', rooms.rows);

    } catch (err) {
        console.error(err);
    } finally {
        pool.end();
    }
}

run();
