const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../utils/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// GET /api/rooms - Get all rooms
router.get('/', (req, res) => {
    const db = readDB();
    const { type, status, minPrice, maxPrice } = req.query;

    let rooms = db.rooms;

    if (type) rooms = rooms.filter(r => r.type.toLowerCase().includes(type.toLowerCase()));
    if (status) rooms = rooms.filter(r => r.status === status);
    if (minPrice) rooms = rooms.filter(r => r.price >= parseInt(minPrice));
    if (maxPrice) rooms = rooms.filter(r => r.price <= parseInt(maxPrice));

    res.json({ success: true, data: rooms, total: rooms.length });
});

// GET /api/rooms/:id - Get single room
router.get('/:id', (req, res) => {
    const db = readDB();
    const room = db.rooms.find(r => r.id === req.params.id);

    if (!room) {
        return res.status(404).json({ success: false, message: 'Room not found' });
    }

    res.json({ success: true, data: room });
});

// POST /api/rooms - Add new room (Admin only)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
    const { type, number, floor, price, capacity, size, bedType, description, amenities, image } = req.body;

    if (!type || !number || !price) {
        return res.status(400).json({ success: false, message: 'Type, number, and price are required' });
    }

    const db = readDB();

    // Check if room number already exists
    const existingRoom = db.rooms.find(r => r.number === number);
    if (existingRoom) {
        return res.status(409).json({ success: false, message: 'Room number already exists' });
    }

    const newRoom = {
        id: `room-${Date.now()}`,
        type,
        number,
        floor: floor || 1,
        price: parseFloat(price),
        capacity: capacity || 2,
        size: size || '30 sqm',
        bedType: bedType || 'Queen Bed',
        status: 'available',
        rating: 4.0,
        reviewCount: 0,
        image: image || 'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=800&q=80',
        description: description || '',
        amenities: amenities || ['Free WiFi', 'Air Conditioning'],
        createdAt: new Date().toISOString()
    };

    db.rooms.push(newRoom);
    writeDB(db);

    res.status(201).json({ success: true, message: 'Room created successfully', data: newRoom });
});

// PUT /api/rooms/:id - Update room (Admin only)
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
    const db = readDB();
    const roomIndex = db.rooms.findIndex(r => r.id === req.params.id);

    if (roomIndex === -1) {
        return res.status(404).json({ success: false, message: 'Room not found' });
    }

    const updatedRoom = {
        ...db.rooms[roomIndex],
        ...req.body,
        id: db.rooms[roomIndex].id,
        createdAt: db.rooms[roomIndex].createdAt,
        updatedAt: new Date().toISOString()
    };

    db.rooms[roomIndex] = updatedRoom;
    writeDB(db);

    res.json({ success: true, message: 'Room updated successfully', data: updatedRoom });
});

// DELETE /api/rooms/:id - Delete room (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
    const db = readDB();
    const roomIndex = db.rooms.findIndex(r => r.id === req.params.id);

    if (roomIndex === -1) {
        return res.status(404).json({ success: false, message: 'Room not found' });
    }

    // Check if room has active bookings
    const activeBooking = db.bookings.find(
        b => b.roomId === req.params.id && ['pending', 'confirmed'].includes(b.status)
    );

    if (activeBooking) {
        return res.status(409).json({ success: false, message: 'Cannot delete room with active bookings' });
    }

    db.rooms.splice(roomIndex, 1);
    writeDB(db);

    res.json({ success: true, message: 'Room deleted successfully' });
});

module.exports = router;
