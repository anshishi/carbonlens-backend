const express = require('express');
const router = express.Router();
const { db, recalculateRanks } = require('../db');
const { calculateCO2, EMISSION_FACTORS } = require('../utils/carbonCalculator');
const { getLocalDateString, calculateStreak, determineBadges } = require('../utils/streakBadgeHelper');

/**
 * Helper to get a local date string for N days ago.
 * @param {number} daysAgo - number of days to subtract
 * @returns {string} YYYY-MM-DD
 */
function getPastLocalDateString(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
}

/**
 * @route POST /api/activities
 * @desc Log new activity, calculate emissions, update stats, ranks, and badges
 */
router.post('/activities', (req, res) => {
  const { category, subtype, value, date } = req.body;
  
  if (!category || !subtype || value === undefined) {
    return res.status(400).json({ error: "Missing required fields: category, subtype, and value are required." });
  }
  
  const parsedValue = Number(value);
  if (isNaN(parsedValue) || parsedValue <= 0) {
    return res.status(400).json({ error: "Value must be a positive number." });
  }
  
  // Verify category and subtype exist
  if (!EMISSION_FACTORS[category] || EMISSION_FACTORS[category][subtype] === undefined) {
    return res.status(400).json({ error: `Invalid category (${category}) or subtype (${subtype}).` });
  }

  const co2_kg = calculateCO2(category, subtype, parsedValue);
  const activityDate = date || getLocalDateString();
  const userId = 1; // Demo user ("You")
  
  try {
    const insertActivity = db.prepare(`
      INSERT INTO activities (user_id, category, subtype, value, co2_kg, date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    
    const updateUserStats = db.prepare(`
      UPDATE users 
      SET total_co2 = total_co2 + ? 
      WHERE id = ?
    `);

    const updateStreakAndBadges = db.prepare(`
      UPDATE users
      SET streak_days = ?, badges = ?
      WHERE id = ?
    `);

    let newActivityId;
    
    // Process insertions and user stat updates inside a transaction
    db.transaction(() => {
      const result = insertActivity.run(userId, category, subtype, parsedValue, co2_kg, activityDate);
      newActivityId = result.lastInsertRowid;
      
      // Update user's total_co2
      updateUserStats.run(co2_kg, userId);
      
      // Recalculate streak
      const dateRows = db.prepare('SELECT DISTINCT date FROM activities WHERE user_id = ?').all(userId);
      const dates = dateRows.map(row => row.date);
      const newStreak = calculateStreak(dates);
      
      // Set temporary streak in DB so determineBadges can query it
      db.prepare('UPDATE users SET streak_days = ? WHERE id = ?').run(newStreak, userId);
      
      // Award badges based on new values
      const newBadges = determineBadges(db, userId);
      
      // Finalize update for streak and badges
      updateStreakAndBadges.run(newStreak, JSON.stringify(newBadges), userId);
    })();
    
    // Recalculate leaderboard ranks for all users
    recalculateRanks();
    
    // Retrieve the created activity details
    const createdActivity = db.prepare('SELECT * FROM activities WHERE id = ?').get(newActivityId);
    
    res.status(201).json(createdActivity);
  } catch (err) {
    console.error('Error logging activity:', err);
    res.status(500).json({ error: "Failed to log activity." });
  }
});

/**
 * @route GET /api/activities
 * @desc Get all activities for user id=1 with optional range query param
 */
router.get('/activities', (req, res) => {
  const { range } = req.query;
  const userId = 1;
  
  try {
    let query = 'SELECT * FROM activities WHERE user_id = ?';
    const params = [userId];
    
    if (range === '7days') {
      const thresholdDate = getPastLocalDateString(6);
      query += ' AND date >= ?';
      params.push(thresholdDate);
    } else if (range === '30days') {
      const thresholdDate = getPastLocalDateString(29);
      query += ' AND date >= ?';
      params.push(thresholdDate);
    }
    
    query += ' ORDER BY date DESC, id DESC';
    const activities = db.prepare(query).all(...params);
    res.json(activities);
  } catch (err) {
    console.error('Error fetching activities:', err);
    res.status(500).json({ error: "Failed to fetch activities." });
  }
});

module.exports = router;
