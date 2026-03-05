const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../utils/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// GET /api/bookings - Get all bookings (Admin) or user's bookings (Guest)
router.get('/', authenticateToken, (req, res) => {
    const db = readDB();

    let bookings = db.bookings;

    // Guests can only see their own bookings
    if (req.user.role !== 'admin') {
        bookings = bookings.filter(b => b.userId === req.user.id);
    }

    // Enrich bookings with room details
    const enrichedBookings = bookings.map(booking => {
        const room = db.rooms.find(r => r.id === booking.roomId);
        return { ...booking, room: room || null };
    });

    // Sort by createdAt descending
    enrichedBookings.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ success: true, data: enrichedBookings, total: enrichedBookings.length });
});

// GET /api/bookings/:id - Get single booking
router.get('/:id', authenticateToken, (req, res) => {
    const db = readDB();
    const booking = db.bookings.find(b => b.id === req.params.id);

    if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Guests can only access their own bookings
    if (req.user.role !== 'admin' && booking.userId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Access denied' });
    }

    const room = db.rooms.find(r => r.id === booking.roomId);
    res.json({ success: true, data: { ...booking, room } });
});

// POST /api/bookings - Create new booking
router.post('/', authenticateToken, (req, res) => {
    const { roomId, checkIn, checkOut, guests, specialRequests } = req.body;

    if (!roomId || !checkIn || !checkOut || !guests) {
        return res.status(400).json({ success: false, message: 'Room, check-in, check-out, and guests are required' });
    }

    const db = readDB();

    // Validate room exists and is available
    const room = db.rooms.find(r => r.id === roomId);
    if (!room) {
        return res.status(404).json({ success: false, message: 'Room not found' });
    }
    if (room.status === 'maintenance') {
        return res.status(409).json({ success: false, message: 'Room is under maintenance' });
    }

    // Check for date conflicts
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);

    if (checkInDate >= checkOutDate) {
        return res.status(400).json({ success: false, message: 'Check-out must be after check-in' });
    }

    const conflictingBooking = db.bookings.find(b => {
        if (b.roomId !== roomId || b.status === 'cancelled' || b.status === 'completed') return false;
        const existingCheckIn = new Date(b.checkIn);
        const existingCheckOut = new Date(b.checkOut);
        return checkInDate < existingCheckOut && checkOutDate > existingCheckIn;
    });

    if (conflictingBooking) {
        return res.status(409).json({ success: false, message: 'Room is not available for selected dates' });
    }

    const nights = Math.ceil((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24));
    const totalAmount = nights * room.price;

    // Get user details
    const user = db.users.find(u => u.id === req.user.id);

    const newBooking = {
        id: `booking-${Date.now()}`,
        userId: req.user.id,
        roomId,
        guestName: user ? user.name : req.user.name,
        guestEmail: user ? user.email : req.user.email,
        guestPhone: user ? user.phone : '',
        checkIn,
        checkOut,
        guests: parseInt(guests),
        nights,
        totalAmount,
        status: 'pending',
        specialRequests: specialRequests || '',
        createdAt: new Date().toISOString()
    };

    db.bookings.push(newBooking);

    // Update room status if needed
    room.status = 'occupied';
    const roomIndex = db.rooms.findIndex(r => r.id === roomId);
    db.rooms[roomIndex] = room;

    writeDB(db);

    res.status(201).json({
        success: true,
        message: 'Booking created successfully! Awaiting confirmation.',
        data: { ...newBooking, room }
    });
});

// PUT /api/bookings/:id/status - Update booking status
router.put('/:id/status', authenticateToken, (req, res) => {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];

    if (!validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: 'Invalid booking status' });
    }

    const db = readDB();
    const bookingIndex = db.bookings.findIndex(b => b.id === req.params.id);

    if (bookingIndex === -1) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const booking = db.bookings[bookingIndex];

    // Guests can only cancel their own pending bookings
    if (req.user.role !== 'admin') {
        if (booking.userId !== req.user.id) {
            return res.status(403).json({ success: false, message: 'Access denied' });
        }
        if (status !== 'cancelled' || booking.status !== 'pending') {
            return res.status(403).json({ success: false, message: 'Guests can only cancel pending bookings' });
        }
    }

    db.bookings[bookingIndex].status = status;
    db.bookings[bookingIndex].updatedAt = new Date().toISOString();

    // If cancelled or completed, check if room should be set to available
    if (status === 'cancelled' || status === 'completed') {
        const otherActiveBooking = db.bookings.find(
            b => b.roomId === booking.roomId && b.id !== booking.id && ['pending', 'confirmed'].includes(b.status)
        );
        if (!otherActiveBooking) {
            const roomIndex = db.rooms.findIndex(r => r.id === booking.roomId);
            if (roomIndex !== -1) {
                db.rooms[roomIndex].status = 'available';
            }
        }
    }

    writeDB(db);

    res.json({
        success: true,
        message: `Booking ${status} successfully`,
        data: db.bookings[bookingIndex]
    });
});

// DELETE /api/bookings/:id - Delete booking (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
    const db = readDB();
    const bookingIndex = db.bookings.findIndex(b => b.id === req.params.id);

    if (bookingIndex === -1) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    db.bookings.splice(bookingIndex, 1);
    writeDB(db);

    res.json({ success: true, message: 'Booking deleted successfully' });
});

// GET /api/bookings/stats/summary - Dashboard stats (Admin only)
router.get('/stats/summary', authenticateToken, requireAdmin, (req, res) => {
    const db = readDB();

    const totalGuests = db.users.filter(u => u.role === 'guest').length;
    const totalBookings = db.bookings.length;
    const activeRooms = db.rooms.filter(r => r.status === 'occupied').length;
    const availableRooms = db.rooms.filter(r => r.status === 'available').length;

    const today = new Date().toISOString().split('T')[0];
    const todayCheckIns = db.bookings.filter(b => b.checkIn === today).length;
    const todayCheckOuts = db.bookings.filter(b => b.checkOut === today).length;

    const totalRevenue = db.bookings
        .filter(b => b.status === 'completed' || b.status === 'confirmed')
        .reduce((sum, b) => sum + b.totalAmount, 0);

    const pendingBookings = db.bookings.filter(b => b.status === 'pending').length;
    const confirmedBookings = db.bookings.filter(b => b.status === 'confirmed').length;

    res.json({
        success: true,
        data: {
            totalGuests,
            totalBookings,
            activeRooms,
            availableRooms,
            totalRooms: db.rooms.length,
            todayCheckIns,
            todayCheckOuts,
            totalRevenue,
            pendingBookings,
            confirmedBookings,
            unreadMessages: db.messages.filter(m => m.status === 'unread').length
        }
    });
});

module.exports = router;
