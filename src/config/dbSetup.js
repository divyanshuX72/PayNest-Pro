const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

dotenv.config();

const DB_NAME = process.env.DB_NAME || 'payroll_db_2';

const ensureColumn = async (connection, tableName, columnName, columnDef) => {
    const [cols] = await connection.query(
        `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
        [DB_NAME, tableName, columnName]
    );
    if (cols.length === 0) {
        await connection.query(`ALTER TABLE \`${tableName}\` ADD COLUMN ${columnDef}`);
    }
};

const ensureStaffCompositeUnique = async (connection) => {
    const [indexes] = await connection.query(
        `SELECT INDEX_NAME, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) AS cols
         FROM INFORMATION_SCHEMA.STATISTICS
         WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'staff' AND NON_UNIQUE = 0
         GROUP BY INDEX_NAME`,
        [DB_NAME]
    );

    let hasComposite = false;
    for (const idx of indexes) {
        if (idx.INDEX_NAME === 'PRIMARY') continue;
        if (idx.cols === 'employee_id') {
            await connection.query(`ALTER TABLE staff DROP INDEX \`${idx.INDEX_NAME}\``);
        } else if (idx.cols === 'admin_id,employee_id') {
            hasComposite = true;
        }
    }

    if (!hasComposite) {
        await connection.query('ALTER TABLE staff ADD UNIQUE KEY uq_admin_emp (admin_id, employee_id)');
    }
};

const getDbConnection = async () => {
    const baseConfig = {
        host: process.env.DB_HOST || '127.0.0.1',
        port: parseInt(process.env.DB_PORT || '3306', 10),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || '',
        connectTimeout: 10000
    };

    try {
        // Connect directly to the target DB first (works on Hostinger/managed MySQL without CREATE DATABASE privilege)
        return await mysql.createConnection({ ...baseConfig, database: DB_NAME });
    } catch (err) {
        if (err.code === 'ER_BAD_DB_ERROR') {
            const conn = await mysql.createConnection(baseConfig);
            await conn.query(`CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;`);
            await conn.query(`USE \`${DB_NAME}\`;`);
            return conn;
        }
        throw err;
    }
};

const setupDB = async () => {
    let connection;
    try {
        console.log(`Setting up database: ${DB_NAME}...`);
        connection = await getDbConnection();

        await connection.query(`
            CREATE TABLE IF NOT EXISTS admins (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) DEFAULT '',
                email VARCHAR(255) NOT NULL UNIQUE,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(100) DEFAULT 'admin',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS staff (
                id INT AUTO_INCREMENT PRIMARY KEY,
                admin_id INT NOT NULL DEFAULT 1,
                employee_id VARCHAR(50) NOT NULL,
                name VARCHAR(255) NOT NULL,
                role VARCHAR(100) DEFAULT '',
                department VARCHAR(255) NOT NULL,
                section VARCHAR(100) DEFAULT '',
                qualification VARCHAR(255) DEFAULT '',
                salary_type VARCHAR(50) DEFAULT 'Monthly',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY uq_admin_emp (admin_id, employee_id)
            );
        `);
        await ensureColumn(connection, 'staff', 'admin_id', 'admin_id INT NOT NULL DEFAULT 1 AFTER id');
        await ensureColumn(connection, 'staff', 'qualification', "qualification VARCHAR(255) DEFAULT ''");
        await ensureStaffCompositeUnique(connection);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS payroll (
                id INT AUTO_INCREMENT PRIMARY KEY,
                admin_id INT NOT NULL DEFAULT 1,
                staff_id INT NOT NULL,
                payroll_month VARCHAR(50) NOT NULL,
                payroll_year INT NOT NULL,
                basic FLOAT NOT NULL DEFAULT 0,
                hra FLOAT NOT NULL DEFAULT 0,
                da FLOAT NOT NULL DEFAULT 0,
                allowance FLOAT NOT NULL DEFAULT 0,
                pf FLOAT NOT NULL DEFAULT 0,
                tax FLOAT NOT NULL DEFAULT 0,
                working_days INT DEFAULT 30,
                cl_used INT DEFAULT 0,
                medical_used INT DEFAULT 0,
                personal_leave INT DEFAULT 0,
                gross_salary FLOAT NOT NULL DEFAULT 0,
                deduction FLOAT DEFAULT 0,
                final_salary FLOAT DEFAULT 0,
                payment_status VARCHAR(20) DEFAULT 'pending',
                paid_date DATE DEFAULT NULL,
                paid_time TIME DEFAULT NULL,
                transaction_id VARCHAR(100) DEFAULT NULL,
                slip_generated BOOLEAN DEFAULT FALSE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE
            );
        `);
        await ensureColumn(connection, 'payroll', 'admin_id', 'admin_id INT NOT NULL DEFAULT 1 AFTER id');
        await ensureColumn(connection, 'payroll', 'transaction_id', 'transaction_id VARCHAR(100) DEFAULT NULL');
        await ensureColumn(connection, 'payroll', 'slip_generated', 'slip_generated BOOLEAN DEFAULT FALSE');

        await connection.query(`
            CREATE TABLE IF NOT EXISTS salary_slips (
                id INT AUTO_INCREMENT PRIMARY KEY,
                admin_id INT NOT NULL DEFAULT 1,
                slip_id VARCHAR(100) UNIQUE NOT NULL,
                verification_token VARCHAR(100) UNIQUE NOT NULL,
                staff_id INT NOT NULL,
                payroll_id INT NOT NULL,
                pdf_path VARCHAR(500) NOT NULL,
                generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE CASCADE,
                FOREIGN KEY (payroll_id) REFERENCES payroll(id) ON DELETE CASCADE
            );
        `);
        await ensureColumn(connection, 'salary_slips', 'admin_id', 'admin_id INT NOT NULL DEFAULT 1 AFTER id');
        await ensureColumn(connection, 'salary_slips', 'slip_id', 'slip_id VARCHAR(100) UNIQUE NOT NULL AFTER admin_id');
        await ensureColumn(connection, 'salary_slips', 'verification_token', 'verification_token VARCHAR(100) UNIQUE NOT NULL AFTER slip_id');

        await connection.query(`
            CREATE TABLE IF NOT EXISTS activity_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                admin_id INT NOT NULL DEFAULT 1,
                activity_type VARCHAR(100) NOT NULL,
                message TEXT NOT NULL,
                staff_id INT DEFAULT NULL,
                department VARCHAR(255) DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (staff_id) REFERENCES staff(id) ON DELETE SET NULL
            );
        `);
        await ensureColumn(connection, 'activity_logs', 'admin_id', 'admin_id INT NOT NULL DEFAULT 1 AFTER id');

        await connection.query(`
            CREATE TABLE IF NOT EXISTS admin_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                admin_id INT NOT NULL,
                action VARCHAR(255) NOT NULL,
                ip_address VARCHAR(100) DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
            );
        `);

        await connection.query(`
            CREATE TABLE IF NOT EXISTS ai_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                admin_id INT NOT NULL,
                question TEXT NOT NULL,
                detected_intent VARCHAR(100) DEFAULT '',
                generated_sql TEXT,
                execution_time_ms INT DEFAULT 0,
                response_type VARCHAR(50) DEFAULT '',
                success BOOLEAN DEFAULT TRUE,
                ip_address VARCHAR(100) DEFAULT '',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
            );
        `);

        // Backfill payroll/slips/activity admin_id from parent staff if needed
        await connection.query(`
            UPDATE payroll p JOIN staff s ON p.staff_id = s.id
            SET p.admin_id = s.admin_id
            WHERE p.admin_id != s.admin_id
        `);

        // Hosted databases get their first account through the registration page.
        if (!process.env.VERCEL && process.env.NODE_ENV !== 'production') {
            const [rows] = await connection.query('SELECT COUNT(*) as count FROM admins');
            if (rows[0].count === 0) {
                const bcrypt = require('bcrypt');
                const defaultPassword = await bcrypt.hash('admin123', 10);
                await connection.query(
                    'INSERT INTO admins (name, email, password, role) VALUES (?, ?, ?, ?)',
                    ['Default Admin', 'admin@paynest.com', defaultPassword, 'admin']
                );
                console.log('Default admin created (admin@paynest.com / admin123)');
            }
        }

        console.log('Database setup completed successfully.');
    } catch (error) {
        const msg = error?.errors?.[0]?.message || error?.message || error?.code || String(error);
        console.error('Failed to setup database:', msg);
        if (msg.includes('ECONNREFUSED') || error?.code === 'ECONNREFUSED') {
            console.error('👉 MySQL server is not running or unreachable. Check DB_HOST / Remote MySQL.');
        }
        throw error;
    } finally {
        if (connection) await connection.end();
    }
};

module.exports = setupDB;

if (require.main === module) {
    setupDB().catch(() => process.exit(1));
}
