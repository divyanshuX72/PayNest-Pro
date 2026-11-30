const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const DB_NAME = process.env.DB_NAME || 'payroll_db_2';

const pool = mysql.createPool({
    host: process.env.DB_HOST || '127.0.0.1',
    port: parseInt(process.env.DB_PORT || '3306', 10),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: DB_NAME,
    connectTimeout: 10000,
    waitForConnections: true,
    connectionLimit: process.env.VERCEL ? 3 : 10,
    queueLimit: 0
});

const connectDB = async () => {
    try {
        const connection = await pool.getConnection();
        console.log(`✅ Database (${DB_NAME}) connected successfully`);
        connection.release();
    } catch (error) {
        const msg = error?.errors?.[0]?.message || error?.message || error?.code || String(error);
        console.error('❌ Database connection failed:', msg);
        if (!process.env.VERCEL) {
            process.exit(1);
        }
        throw error;
    }
};

module.exports = {
    pool,
    DB_NAME,
    connectDB
};
