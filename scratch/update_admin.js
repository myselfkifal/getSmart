import db from '../api/db.js';

async function updateAdmin() {
    try {
        console.log('Connecting to database...');
        await db.initDB();
        
        const newUsername = 'admin!101';
        const newPassword = 'KifaL@()';
        
        console.log(`Updating admin credentials to: ${newUsername} / ${newPassword}`);
        
        // Check if admin exists
        const res = await db.query('SELECT * FROM admin_users WHERE username = $1', ['admin']);
        
        if (res.rows.length > 0) {
            await db.query('UPDATE admin_users SET username = $1, password = $2 WHERE username = $3', [newUsername, newPassword, 'admin']);
            console.log('Admin updated successfully.');
        } else {
            // Check if it's already updated
            const res2 = await db.query('SELECT * FROM admin_users WHERE username = $1', [newUsername]);
            if (res2.rows.length === 0) {
                await db.query('INSERT INTO admin_users (username, password) VALUES ($1, $2)', [newUsername, newPassword]);
                console.log('Admin created successfully.');
            } else {
                await db.query('UPDATE admin_users SET password = $1 WHERE username = $2', [newPassword, newUsername]);
                console.log('Admin password updated successfully.');
            }
        }
        
        process.exit(0);
    } catch (err) {
        console.error('Error updating admin:', err);
        process.exit(1);
    }
}

updateAdmin();
