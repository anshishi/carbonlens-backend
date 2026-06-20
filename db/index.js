const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const seed = require('./seed');

const dbPath = process.env.DATABASE_URL || path.join(__dirname, '..', 'database.db');

// Ensure database directory exists if it's customized, though root dir is fine
const dbDir = path.dirname(dbPath);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

/**
 * Dynamically recalculates the rank for all users based on total_co2 ascending.
 * Lower emissions get higher (lower numeric value) ranks.
 */
function recalculateRanks() {
  const users = db.prepare('SELECT id, total_co2 FROM users ORDER BY total_co2 ASC').all();
  const updateRank = db.prepare('UPDATE users SET rank = ? WHERE id = ?');
  
  const transaction = db.transaction((usersList) => {
    for (let i = 0; i < usersList.length; i++) {
      updateRank.run(i + 1, usersList[i].id);
    }
  });
  
  transaction(users);
}

/**
 * Initializes tables and triggers seeding if database is empty.
 */
function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      total_co2 REAL DEFAULT 0.0,
      streak_days INTEGER DEFAULT 0,
      badges TEXT DEFAULT '[]',
      rank INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS activities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      category TEXT NOT NULL,
      subtype TEXT NOT NULL,
      value REAL NOT NULL,
      co2_kg REAL NOT NULL,
      date TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  const userCountRow = db.prepare('SELECT COUNT(*) as count FROM users').get();
  const userCount = userCountRow ? userCountRow.count : 0;

  if (userCount === 0) {
    console.log('Database empty. Running seed script...');
    try {
      db.transaction(() => {
        seed(db);
      })();
      recalculateRanks();
      console.log('Database seeded and ranks calculated successfully.');
    } catch (err) {
      console.error('Failed to seed database:', err);
    }
  }
}

module.exports = {
  db,
  initDb,
  recalculateRanks
};
