const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../utils/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// GET /api/guests - Get all guests (Admin only)
router.get('/', authenticateToken, requireAdmin, (req, res) => {
    const db = readDB();
    const guests = db.users.filter(u => u.role === 'guest').map(u => {
        const { password, ...guestData } = u;
        const userBookings = db.bookings.filter(b => b.userId === u.id);
        return { ...guestData, bookingCount: userBookings.length };
    });

    res.json({ success: true, data: guests, total: guests.length });
});

// GET /api/guests/:id - Get single guest profile
router.get('/:id', authenticateToken, (req, res) => {
    // Guests can only see own profile, admins can see any
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const db = readDB();
    const user = db.users.find(u => u.id === req.params.id);

    if (!user) {
        return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { password, ...userData } = user;
    const userBookings = db.bookings.filter(b => b.userId === user.id);

    res.json({ success: true, data: { ...userData, bookings: userBookings } });
});

// PUT /api/guests/:id - Update profile
router.put('/:id', authenticateToken, (req, res) => {
    if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const db = readDB();
    const userIndex = db.users.findIndex(u => u.id === req.params.id);

    if (userIndex === -1) {
        return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { password, role, id, ...updateData } = req.body;

    db.users[userIndex] = {
        ...db.users[userIndex],
        ...updateData,
        updatedAt: new Date().toISOString()
    };

    writeDB(db);

    const { password: pw, ...updatedUser } = db.users[userIndex];
    res.json({ success: true, message: 'Profile updated successfully', data: updatedUser });
});

module.exports = router;
