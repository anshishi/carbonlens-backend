const express = require('express');
const router = express.Router();
const { db } = require('../db');

/**
 * @route GET /api/streak
 * @desc Get current streak and badges earned for user id=1
 */
router.get('/streak', (req, res) => {
  const userId = 1;
  try {
    const user = db.prepare('SELECT streak_days, badges FROM users WHERE id = ?').get(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }
    
    res.json({
      streak_days: user.streak_days,
      badges: JSON.parse(user.badges || '[]')
    });
  } catch (err) {
    console.error('Error fetching streak info:', err);
    res.status(500).json({ error: "Failed to fetch streak information." });
  }
});

module.exports = router;
