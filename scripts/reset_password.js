const bcrypt = require('bcryptjs');
const pool = require('../db');

async function resetPassword(username, newPassword) {
    try {
        const hash = await bcrypt.hash(newPassword, 10);
        const result = await pool.query(
            `UPDATE users SET password_hash = $1 WHERE username = $2 RETURNING id`,
            [hash, username]
        );

        if (result.rowCount === 0) {
            console.log(`User '${username}' not found.`);
        } else {
            console.log(`Password for '${username}' successfully reset to: ${newPassword}`);
        }
    } catch (err) {
        console.error('Error resetting password:', err);
    } finally {
        process.exit(0);
    }
}

const args = process.argv.slice(2);
if (args.length !== 2) {
    console.log("Usage: node reset_password.js <username> <new_password>");
    console.log("Example: node reset_password.js admin admin123");
    process.exit(1);
}

resetPassword(args[0], args[1]);
