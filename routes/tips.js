const express = require('express');
const router = express.Router();
const { db } = require('../db');

// Hardcoded tips per category
const TIPS_BY_CATEGORY = {
  transport: [
    "Try walking, biking, or public transit for short trips instead of driving.",
    "Combine multiple errands into a single trip to reduce driving distance.",
    "Consider carpooling or switching to an electric vehicle for your daily commute.",
    "Avoid unnecessary flights and explore high-speed rail options when traveling."
  ],
  food: [
    "Try incorporating more plant-based meals (vegetarian/vegan) into your weekly diet.",
    "Reduce food waste by planning your meals, creating a shopping list, and using leftovers.",
    "Choose local, seasonal, and organic ingredients to minimize transportation emissions.",
    "Limit your consumption of high-impact foods like beef and dairy."
  ],
  energy: [
    "Unplug electronics and chargers when they are not in use to avoid phantom power draw.",
    "Switch to energy-efficient LED light bulbs throughout your home.",
    "Adjust your thermostat by 1-2 degrees (cooler in winter, warmer in summer) to save energy.",
    "Ensure your home is properly insulated and use double-paned windows where possible."
  ],
  waste: [
    "Avoid single-use plastics and switch to reusable shopping bags, water bottles, and containers.",
    "Set up a kitchen compost bin for organic waste to prevent landfill methane emissions.",
    "Follow local recycling guidelines strictly to ensure materials are correctly sorted and saved.",
    "Repair, donate, or buy secondhand items instead of purchasing new products."
  ],
  general: [
    "Track your carbon footprint daily to build mindfulness around your carbon impact.",
    "Advocate for renewable energy options in your community or switch to a green utility provider.",
    "Plant trees or support verified carbon offset initiatives to help neutralize emissions.",
    "Share your environmental goals with friends and family to inspire collective action."
  ]
};

/**
 * @route GET /api/tips
 * @desc Get 3-4 personalized tips based on user's highest-emission category
 */
router.get('/tips', (req, res) => {
  const userId = 1;
  try {
    // Find the category with the highest sum of co2_kg for user 1
    const highestRow = db.prepare(`
      SELECT category, SUM(co2_kg) as total
      FROM activities
      WHERE user_id = ?
      GROUP BY category
      ORDER BY total DESC
      LIMIT 1
    `).get(userId);
    
    // Default to 'general' if no activities exist or highest category has no emissions
    const category = (highestRow && highestRow.total > 0) ? highestRow.category : 'general';
    const tips = TIPS_BY_CATEGORY[category] || TIPS_BY_CATEGORY.general;
    
    res.json({
      highest_emission_category: category === 'general' ? null : category,
      tips: tips
    });
  } catch (err) {
    console.error('Error fetching tips:', err);
    res.status(500).json({ error: "Failed to fetch tips." });
  }
});

module.exports = router;
