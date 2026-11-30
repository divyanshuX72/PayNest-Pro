const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const path = require('path');
const setupDB = require('./config/dbSetup');
const { connectDB } = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Route files
const authRoutes = require('./routes/authRoutes');
const staffRoutes = require('./routes/staffRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const pdfRoutes = require('./routes/pdfRoutes');
const aiRoutes = require('./routes/aiRoutes');
const testRoutes = require('./routes/testRoutes');

// Load environment variables
dotenv.config();

// Initialize Express app
const app = express();
app.set('trust proxy', 1);

process.on('uncaughtException', (err) => {
    console.error('UNCAUGHT EXCEPTION:', err);
});
process.on('unhandledRejection', (reason, promise) => {
    console.error('UNHANDLED REJECTION at:', promise, 'reason:', reason);
});

// Middleware
app.use(cors({
    exposedHeaders: ['Content-Disposition']
}));
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// Root redirect to login
app.get('/', (req, res) => {
    res.redirect('/login.html');
});

// Vercel serves public/ at the CDN. Express serves it for local and standalone runs.
if (!process.env.VERCEL) {
    app.use(express.static(path.join(__dirname, '..', 'public')));
}

// Lazy one-time DB setup for serverless / cold starts
let dbInitPromise = null;
const ensureDbInitialized = () => {
    if (!dbInitPromise) {
        dbInitPromise = setupDB().catch((err) => {
            dbInitPromise = null;
            throw err;
        });
    }
    return dbInitPromise;
};

// Public health check (works even before DB is configured)
app.use('/api', testRoutes);

// Ensure DB schema is ready before DB-backed API routes
app.use('/api', async (req, res, next) => {
    try {
        await ensureDbInitialized();
        next();
    } catch (error) {
        const msg = error?.errors?.[0]?.message || error?.message || error?.code || 'Database connection failed';
        const production = process.env.VERCEL || process.env.NODE_ENV === 'production';
        res.status(500).json({ error: production ? 'Database unavailable' : `Database unavailable: ${msg}` });
    }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/pdf', pdfRoutes);
app.use('/api/ai', aiRoutes);

// Error Handling Middleware (must be after routes)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await ensureDbInitialized();
        await connectDB();

        app.listen(PORT, () => {
            console.log(`🚀 Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
            console.log(`👉 Access Frontend at http://localhost:${PORT}/login.html`);
        });
    } catch (error) {
        const msg = error?.errors?.[0]?.message || error?.message || error?.code || String(error);
        console.error('Failed to start server:', msg);
        process.exit(1);
    }
};

// Only bind a port when run directly (not when imported by Vercel Serverless)
if (!process.env.VERCEL && require.main === module) {
    startServer();
}

module.exports = app;
