const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../utils/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

// POST /api/messages - Submit contact form (Public)
router.post('/', (req, res) => {
    const { name, email, subject, message } = req.body;

    if (!name || !email || !message) {
        return res.status(400).json({ success: false, message: 'Name, email, and message are required' });
    }

    const db = readDB();

    const newMessage = {
        id: `msg-${Date.now()}`,
        name,
        email,
        subject: subject || 'General Enquiry',
        message,
        status: 'unread',
        reply: '',
        createdAt: new Date().toISOString()
    };

    db.messages.push(newMessage);
    writeDB(db);

    res.status(201).json({
        success: true,
        message: 'Your message has been sent! We will get back to you soon.',
        data: newMessage
    });
});

// GET /api/messages - Get all messages (Admin only)
router.get('/', authenticateToken, requireAdmin, (req, res) => {
    const db = readDB();
    const messages = [...db.messages].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    res.json({ success: true, data: messages, total: messages.length });
});

// PUT /api/messages/:id - Update message status / reply (Admin only)
router.put('/:id', authenticateToken, requireAdmin, (req, res) => {
    const { status, reply } = req.body;
    const db = readDB();
    const msgIndex = db.messages.findIndex(m => m.id === req.params.id);

    if (msgIndex === -1) {
        return res.status(404).json({ success: false, message: 'Message not found' });
    }

    if (status) db.messages[msgIndex].status = status;
    if (reply !== undefined) db.messages[msgIndex].reply = reply;
    db.messages[msgIndex].updatedAt = new Date().toISOString();

    writeDB(db);
    res.json({ success: true, message: 'Message updated', data: db.messages[msgIndex] });
});

// DELETE /api/messages/:id - Delete message (Admin only)
router.delete('/:id', authenticateToken, requireAdmin, (req, res) => {
    const db = readDB();
    const msgIndex = db.messages.findIndex(m => m.id === req.params.id);

    if (msgIndex === -1) {
        return res.status(404).json({ success: false, message: 'Message not found' });
    }

    db.messages.splice(msgIndex, 1);
    writeDB(db);
    res.json({ success: true, message: 'Message deleted successfully' });
});

module.exports = router;
