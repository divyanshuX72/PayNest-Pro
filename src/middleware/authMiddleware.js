const jwt = require('jsonwebtoken');
const AdminModel = require('../models/adminModel');

const authMiddleware = async (req, res, next) => {
    try {
        const token = req.header('Authorization') || (req.query.token ? 'Bearer ' + req.query.token : null);

        if (!token) {
            return res.status(401).json({ error: 'Access denied. No token provided.' });
        }

        const tokenString = token.startsWith('Bearer ') ? token.slice(7) : token;
        const decoded = jwt.verify(tokenString, process.env.JWT_SECRET);

        const admin = await AdminModel.findById(decoded.id);
        if (!admin) {
            return res.status(401).json({ error: 'Account no longer exists.' });
        }

        req.admin = {
            id: admin.id,
            email: admin.email,
            name: admin.name || admin.email,
            role: admin.role
        };

        next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid or expired token.' });
    }
};

module.exports = authMiddleware;
