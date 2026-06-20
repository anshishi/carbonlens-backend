/**
 * Seeds the database with default users and initial rank computations.
 * @param {object} db - better-sqlite3 database instance
 */
function seed(db) {
  const insertUser = db.prepare(`
    INSERT INTO users (id, name, total_co2, streak_days, badges, rank)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  // Seed user "You" with id=1
  insertUser.run(1, 'You', 0.0, 0, JSON.stringify([]), 0);

  // Seed 7 fake users with varying total_co2 in the 50-300 kg range
  const fakeUsers = [
    { id: 2, name: 'Alice Green', total_co2: 55.4, streak_days: 5, badges: ['Eco Warrior'] },
    { id: 3, name: 'Robert Blue', total_co2: 120.3, streak_days: 2, badges: [] },
    { id: 4, name: 'Charlie Clean', total_co2: 78.9, streak_days: 10, badges: ['7-Day Streak', 'Eco Warrior'] },
    { id: 5, name: 'Diana Earth', total_co2: 245.1, streak_days: 0, badges: [] },
    { id: 6, name: 'Ethan Wind', total_co2: 62.1, streak_days: 4, badges: ['Eco Warrior'] },
    { id: 7, name: 'Fiona Solar', total_co2: 185.7, streak_days: 8, badges: ['7-Day Streak'] },
    { id: 8, name: 'George Coal', total_co2: 298.5, streak_days: 1, badges: [] }
  ];

  for (const user of fakeUsers) {
    insertUser.run(
      user.id,
      user.name,
      user.total_co2,
      user.streak_days,
      JSON.stringify(user.badges),
      0
    );
  }
}

module.exports = seed;
