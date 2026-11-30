const { pool } = require('../config/db');

class AdminModel {
    static async findByEmail(identifier) {
        const [rows] = await pool.query(
            'SELECT * FROM admins WHERE LOWER(email) = LOWER(?) LIMIT 1',
            [identifier]
        );
        return rows[0];
    }

    static async findById(id) {
        const [rows] = await pool.query(
            'SELECT id, name, email, role, created_at FROM admins WHERE id = ? LIMIT 1',
            [id]
        );
        return rows[0];
    }

    static async create(email, password, name = '') {
        const [result] = await pool.query(
            'INSERT INTO admins (name, email, password) VALUES (?, ?, ?)',
            [name, email, password]
        );
        return result.insertId;
    }
}

module.exports = AdminModel;
