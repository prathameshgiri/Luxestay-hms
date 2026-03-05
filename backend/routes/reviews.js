const express = require('express');
const router = express.Router();
const { readDB } = require('../utils/db');

// GET /api/reviews - Get all reviews (Public)
router.get('/', (req, res) => {
    const db = readDB();
    const reviews = [...db.reviews].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    res.json({ success: true, data: reviews });
});

module.exports = router;
