const express = require('express');
const router = express.Router();

/**
 * @route GET /api/health
 * @desc Deployment check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
