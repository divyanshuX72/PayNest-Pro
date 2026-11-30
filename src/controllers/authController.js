const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const AdminModel = require('../models/adminModel');

exports.register = async (req, res, next) => {
    try {
        const identifier = String(req.body.userId || req.body.email || req.body.username || '').trim();
        const password = String(req.body.password || '');
        const displayName = String(req.body.name || req.body.company || identifier.split('@')[0] || '').trim();

        if (!identifier || !password) {
            return res.status(400).json({ error: 'User ID (or email) and password are required' });
        }
        if (identifier.length < 3 || /\s/.test(identifier)) {
            return res.status(400).json({ error: 'User ID must be at least 3 characters with no spaces' });
        }
        if (password.length < 4) {
            return res.status(400).json({ error: 'Password must be at least 4 characters' });
        }

        const existingAdmin = await AdminModel.findByEmail(identifier);
        if (existingAdmin) {
            return res.status(400).json({ error: 'This User ID / Email is already registered' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const adminId = await AdminModel.create(identifier, hashedPassword, displayName);

        const user = { id: adminId, email: identifier, name: displayName };
        const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });

        res.status(201).json({
            message: 'Account created successfully',
            token,
            user
        });
    } catch (error) {
        next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const identifier = String(req.body.userId || req.body.email || req.body.username || '').trim();
        const password = String(req.body.password || '');

        if (!identifier || !password) {
            return res.status(400).json({ error: 'User ID (or email) and password are required' });
        }

        const admin = await AdminModel.findByEmail(identifier);
        if (!admin) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const isMatch = await bcrypt.compare(password, admin.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        const user = {
            id: admin.id,
            email: admin.email,
            name: admin.name || admin.email
        };

        const token = jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '7d' });

        res.json({ message: 'Login successful', token, user });
    } catch (error) {
        next(error);
    }
};

exports.me = async (req, res) => {
    res.json({
        user: {
            id: req.admin.id,
            email: req.admin.email,
            name: req.admin.name || req.admin.email
        }
    });
};
