/**
 * Hotel Management System - Backend Server
 * User Portal:  http://localhost:3000
 * Admin Panel:  http://localhost:3001/admin
 * Author: Poonam Ganachari © 2026
 */

const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');

// ─── Route Imports ───────────────────────────────────────────────
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const bookingRoutes = require('./routes/bookings');
const guestRoutes = require('./routes/guests');
const messageRoutes = require('./routes/messages');
const reviewRoutes = require('./routes/reviews');

// ─── Port Configuration ──────────────────────────────────────────
const USER_PORT = 3000;
const ADMIN_PORT = 3001;

// ─── Rate Limiter ────────────────────────────────────────────────
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 min
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
});

// ════════════════════════════════════════════════════════════════
//  USER SERVER  (Port 3000)
// ════════════════════════════════════════════════════════════════
const userApp = express();

userApp.use(cors({ origin: '*' }));
userApp.use(express.json());
userApp.use(express.urlencoded({ extended: true }));
userApp.use(limiter);

// Serve user frontend static files
userApp.use(express.static(path.join(__dirname, '../frontend')));

// API Routes for user portal
userApp.use('/api/auth', authRoutes);
userApp.use('/api/rooms', roomRoutes);
userApp.use('/api/bookings', bookingRoutes);
userApp.use('/api/guests', guestRoutes);
userApp.use('/api/messages', messageRoutes);
userApp.use('/api/reviews', reviewRoutes);

// Serve index.html for all non-API routes (SPA)
userApp.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
        res.sendFile(path.join(__dirname, '../frontend/index.html'));
    }
});

// ════════════════════════════════════════════════════════════════
//  ADMIN SERVER  (Port 3001)
// ════════════════════════════════════════════════════════════════
const adminApp = express();

adminApp.use(cors({ origin: '*' }));
adminApp.use(express.json());
adminApp.use(express.urlencoded({ extended: true }));
adminApp.use(limiter);

// Serve admin frontend static files
adminApp.use('/admin', express.static(path.join(__dirname, '../admin')));

// API Routes for admin panel (shared same data)
adminApp.use('/api/auth', authRoutes);
adminApp.use('/api/rooms', roomRoutes);
adminApp.use('/api/bookings', bookingRoutes);
adminApp.use('/api/guests', guestRoutes);
adminApp.use('/api/messages', messageRoutes);
adminApp.use('/api/reviews', reviewRoutes);

// Root redirect → /admin
adminApp.get('/', (req, res) => res.redirect('/admin'));

// Serve admin index for all /admin/* routes
adminApp.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, '../admin/index.html'));
});
adminApp.get('/admin/*', (req, res) => {
    res.sendFile(path.join(__dirname, '../admin/index.html'));
});

// ─── Start Both Servers ──────────────────────────────────────────
userApp.listen(USER_PORT, () => {
    console.log('\n╔══════════════════════════════════════════════╗');
    console.log('║        HOTEL MANAGEMENT SYSTEM              ║');
    console.log('╠══════════════════════════════════════════════╣');
    console.log(`║  👤 User Portal  → http://localhost:${USER_PORT}     ║`);
    console.log('╚══════════════════════════════════════════════╝');
});

adminApp.listen(ADMIN_PORT, () => {
    console.log('╔══════════════════════════════════════════════╗');
    console.log(`║  🛠  Admin Panel  → http://localhost:${ADMIN_PORT}/admin ║`);
    console.log('╠══════════════════════════════════════════════╣');
    console.log('║  © 2026 Poonam Ganachari. All Rights Reserved ║');
    console.log('╚══════════════════════════════════════════════╝\n');
});
