const express = require('express');
const router = express.Router();
const { db, recalculateRanks } = require('../db');

/**
 * @route GET /api/leaderboard
 * @desc Get all users sorted by total_co2 ascending (lower = better) with rank
 */
router.get('/leaderboard', (req, res) => {
  try {
    // Recalculate ranks dynamically to keep leaderboard consistent
    recalculateRanks();
    
    // Query users sorted by emissions
    const users = db.prepare('SELECT id, name, total_co2, streak_days, badges, rank FROM users ORDER BY total_co2 ASC').all();
    
    const leaderboard = users.map(user => ({
      id: user.id,
      name: user.name,
      total_co2: Number(user.total_co2.toFixed(3)),
      streak_days: user.streak_days,
      badges: JSON.parse(user.badges || '[]'),
      rank: user.rank
    }));
    
    res.json(leaderboard);
  } catch (err) {
    console.error('Error fetching leaderboard:', err);
    res.status(500).json({ error: "Failed to fetch leaderboard." });
  }
});

module.exports = router;
