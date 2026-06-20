const express = require('express');
const router = express.Router();
const { db } = require('../db');
const { getLocalDateString } = require('../utils/streakBadgeHelper');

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
 * @route GET /api/dashboard-summary
 * @desc Get today's total CO2, this week's total, category breakdown, and trend vs last week
 */
router.get('/dashboard-summary', (req, res) => {
  const userId = 1; // Demo user ("You")
  const today = getLocalDateString();
  const weekStart = getPastLocalDateString(6);
  const prevWeekEnd = getPastLocalDateString(7);
  const prevWeekStart = getPastLocalDateString(13);
  
  try {
    // 1. Today's total CO2 emissions
    const todayRow = db.prepare(`
      SELECT SUM(co2_kg) as total 
      FROM activities 
      WHERE user_id = ? AND date = ?
    `).get(userId, today);
    const todayTotal = todayRow && todayRow.total !== null ? Number(todayRow.total) : 0.0;
    
    // 2. This week's total CO2 emissions (last 7 days, including today)
    const thisWeekRow = db.prepare(`
      SELECT SUM(co2_kg) as total 
      FROM activities 
      WHERE user_id = ? AND date >= ? AND date <= ?
    `).get(userId, weekStart, today);
    const thisWeekTotal = thisWeekRow && thisWeekRow.total !== null ? Number(thisWeekRow.total) : 0.0;
    
    // 3. Last week's total CO2 emissions (days 7 to 13 ago)
    const lastWeekRow = db.prepare(`
      SELECT SUM(co2_kg) as total 
      FROM activities 
      WHERE user_id = ? AND date >= ? AND date <= ?
    `).get(userId, prevWeekStart, prevWeekEnd);
    const lastWeekTotal = lastWeekRow && lastWeekRow.total !== null ? Number(lastWeekRow.total) : 0.0;
    
    // Calculate trend percentage (percentage change)
    let trend = 0;
    if (lastWeekTotal === 0) {
      if (thisWeekTotal > 0) trend = 100.0;
      else if (thisWeekTotal < 0) trend = -100.0;
      else trend = 0.0;
    } else {
      trend = Number((((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100).toFixed(2));
    }
    
    // 4. Category breakdown (all-time)
    const allTimeRow = db.prepare(`
      SELECT SUM(co2_kg) as total 
      FROM activities 
      WHERE user_id = ?
    `).get(userId);
    const allTimeTotal = allTimeRow && allTimeRow.total !== null ? Number(allTimeRow.total) : 0.0;
    
    const categoryRows = db.prepare(`
      SELECT category, SUM(co2_kg) as total 
      FROM activities 
      WHERE user_id = ?
      GROUP BY category
    `).all(userId);
    
    const breakdown = {
      transport: 0.0,
      food: 0.0,
      energy: 0.0,
      waste: 0.0
    };
    
    if (allTimeTotal !== 0) {
      categoryRows.forEach(row => {
        if (breakdown[row.category] !== undefined) {
          const pct = (row.total / allTimeTotal) * 100;
          breakdown[row.category] = Number(pct.toFixed(2));
        }
      });
    }
    
    res.json({
      today_total_co2: Number(todayTotal.toFixed(3)),
      this_week_total_co2: Number(thisWeekTotal.toFixed(3)),
      category_breakdown: breakdown,
      trend_vs_last_week: trend
    });
    
  } catch (err) {
    console.error('Error fetching dashboard summary:', err);
    res.status(500).json({ error: "Failed to fetch dashboard summary." });
  }
});

module.exports = router;
