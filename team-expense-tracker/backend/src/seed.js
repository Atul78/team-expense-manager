const db = require('./db');

const categories = [
  { name: 'Food', monthly_budget: 300 },
  { name: 'Travel', monthly_budget: 500 },
  { name: 'Software', monthly_budget: 100 },
  { name: 'Office Supplies', monthly_budget: null },
];

const insertCategory = db.prepare('INSERT OR IGNORE INTO categories (name, monthly_budget) VALUES (@name, @monthly_budget)');
const getCategoryId = db.prepare('SELECT id FROM categories WHERE name = ?');
const insertExpense = db.prepare('INSERT INTO expenses (amount, description, category_id, date) VALUES (?, ?, ?, ?)');

const seed = db.transaction(() => {
  for (const c of categories) insertCategory.run(c);

  const foodId = getCategoryId.get('Food').id;
  const travelId = getCategoryId.get('Travel').id;
  const softwareId = getCategoryId.get('Software').id;
  const officeId = getCategoryId.get('Office Supplies').id;

  const expenses = [
    [45.5, 'Team lunch', foodId, '2026-07-01'],
    [120, 'Client dinner', foodId, '2026-07-03'],
    [200, 'Flight to client site', travelId, '2026-07-02'],
    [80, 'Taxi rides', travelId, '2026-07-05'],
    [29.99, 'Figma subscription', softwareId, '2026-07-01'],
    [59.99, 'GitHub Copilot seats', softwareId, '2026-07-04'],
    [15, 'Notebooks & pens', officeId, '2026-07-06'],
    [300, 'Conference tickets', travelId, '2026-07-07'],
  ];

  for (const [amount, description, category_id, date] of expenses) {
    insertExpense.run(amount, description, category_id, date);
  }
});

seed();
console.log('Seed complete.');
