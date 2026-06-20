/**
 * Gets the current date string in local YYYY-MM-DD format.
 * @returns {string} YYYY-MM-DD
 */
function getLocalDateString() {
  const date = new Date();
  const offset = date.getTimezoneOffset();
  const localDate = new Date(date.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
}

/**
 * Calculates current consecutive days streak of logging activities.
 * @param {string[]} dates - array of activity dates (YYYY-MM-DD)
 * @returns {number} consecutive days streak
 */
function calculateStreak(dates) {
  if (!dates || dates.length === 0) return 0;
  
  // Deduplicate and sort dates descending
  const uniqueDates = [...new Set(dates)].sort((a, b) => new Date(b) - new Date(a));
  
  const todayStr = getLocalDateString();
  
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const offset = yesterday.getTimezoneOffset();
  const localYesterday = new Date(yesterday.getTime() - (offset * 60 * 1000));
  const yesterdayStr = localYesterday.toISOString().split('T')[0];
  
  const latestDateStr = uniqueDates[0];
  
  // If the latest logged activity is neither today nor yesterday, streak is broken
  if (latestDateStr !== todayStr && latestDateStr !== yesterdayStr) {
    return 0;
  }
  
  let streak = 1;
  let current = new Date(latestDateStr);
  
  for (let i = 1; i < uniqueDates.length; i++) {
    const prev = new Date(uniqueDates[i]);
    const diffTime = Math.abs(current - prev);
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      streak++;
      current = prev;
    } else if (diffDays > 1) {
      break;
    }
  }
  
  return streak;
}

/**
 * Evaluates and returns the badges earned by a user.
 * @param {object} db - better-sqlite3 database instance
 * @param {number} userId - user ID
 * @returns {string[]} array of badge names
 */
function determineBadges(db, userId) {
  const badges = [];
  
  // Fetch user info
  const userRow = db.prepare('SELECT streak_days, total_co2 FROM users WHERE id = ?').get(userId);
  if (!userRow) return [];
  
  const streak = userRow.streak_days;
  const totalCo2 = userRow.total_co2;
  
  // Badge: 7-Day Streak
  if (streak >= 7) {
    badges.push("7-Day Streak");
  }
  
  // Badge: Eco Warrior (<5kg/day avg)
  const dateRow = db.prepare('SELECT COUNT(DISTINCT date) as active_days FROM activities WHERE user_id = ?').get(userId);
  const activeDays = dateRow ? dateRow.active_days : 0;
  if (activeDays > 0) {
    const avgCo2 = totalCo2 / activeDays;
    if (avgCo2 < 5) {
      badges.push("Eco Warrior");
    }
  }
  
  // Badge: Plant Power (5+ vegetarian meals)
  const vegRow = db.prepare(`
    SELECT COUNT(*) as veg_count 
    FROM activities 
    WHERE user_id = ? AND category = 'food' AND subtype = 'vegetarian_meal'
  `).get(userId);
  const vegCount = vegRow ? vegRow.veg_count : 0;
  if (vegCount >= 5) {
    badges.push("Plant Power");
  }
  
  return badges;
}

module.exports = {
  getLocalDateString,
  calculateStreak,
  determineBadges
};
