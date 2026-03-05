const express = require('express');
const router = express.Router();
const { readDB, writeDB } = require('../utils/db');
const { generateToken } = require('../middleware/auth');

// POST /api/auth/login
router.post('/login', (req, res) => {
    const { email, password, role } = req.body;

    if (!email || !password) {
        return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const db = readDB();
    const user = db.users.find(u => u.email === email && u.password === password);

    if (!user) {
        return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    // If role is specified, validate it
    if (role && user.role !== role) {
        return res.status(403).json({ success: false, message: `This account does not have ${role} privileges` });
    }

    const token = generateToken(user);

    res.json({
        success: true,
        message: 'Login successful',
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            phone: user.phone,
            address: user.address
        }
    });
});

// POST /api/auth/register
router.post('/register', (req, res) => {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ success: false, message: 'Name, email, and password are required' });
    }

    const db = readDB();
    const existingUser = db.users.find(u => u.email === email);

    if (existingUser) {
        return res.status(409).json({ success: false, message: 'Email already registered' });
    }

    const newUser = {
        id: `user-${Date.now()}`,
        name,
        email,
        password,
        role: 'guest',
        phone: phone || '',
        address: '',
        avatar: '',
        createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    writeDB(db);

    const token = generateToken(newUser);

    res.status(201).json({
        success: true,
        message: 'Registration successful',
        token,
        user: {
            id: newUser.id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
            phone: newUser.phone
        }
    });
});

module.exports = router;
