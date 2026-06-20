require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { initDb } = require('./db');

// Import routes
const healthRouter = require('./routes/health');
const activitiesRouter = require('./routes/activities');
const dashboardRouter = require('./routes/dashboard');
const leaderboardRouter = require('./routes/leaderboard');
const tipsRouter = require('./routes/tips');
const streakRouter = require('./routes/streak');

// Initialize database schema and seed data if empty
initDb();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for all origins (to be restricted in production)
app.use(cors());

// Parse incoming JSON requests
app.use(express.json());

// Bind routes to API paths
app.use('/api', healthRouter);
app.use('/api', activitiesRouter);
app.use('/api', dashboardRouter);
app.use('/api', leaderboardRouter);
app.use('/api', tipsRouter);
app.use('/api', streakRouter);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal Server Error' });
});

// Start listening for connections
app.listen(PORT, () => {
  console.log(`Carbon Tracker Server is running on port ${PORT}`);
});
