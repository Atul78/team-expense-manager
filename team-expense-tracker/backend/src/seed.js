// backend/src/seed.js — full contents
const { pool, initSchema } = require("./db");

const categories = [
  { name: "Food", monthly_budget: 300 },
  { name: "Travel", monthly_budget: 500 },
  { name: "Software", monthly_budget: 100 },
  { name: "Office Supplies", monthly_budget: null },
];

const expensesByCategory = [
  ["Food", 45.5, "Team lunch", "2026-07-01"],
  ["Food", 120, "Client dinner", "2026-07-03"],
  ["Travel", 200, "Flight to client site", "2026-07-02"],
  ["Travel", 80, "Taxi rides", "2026-07-05"],
  ["Software", 29.99, "Figma subscription", "2026-07-01"],
  ["Software", 59.99, "GitHub Copilot seats", "2026-07-04"],
  ["Office Supplies", 15, "Notebooks & pens", "2026-07-06"],
  ["Travel", 300, "Conference tickets", "2026-07-07"],
];

async function seed() {
  await initSchema();

  for (const c of categories) {
    await pool.query(
      "INSERT INTO categories (name, monthly_budget) VALUES ($1, $2) ON CONFLICT (name) DO NOTHING",
      [c.name, c.monthly_budget],
    );
  }

  const idsRes = await pool.query("SELECT id, name FROM categories");
  const idByName = Object.fromEntries(idsRes.rows.map((r) => [r.name, r.id]));

  for (const [catName, amount, description, date] of expensesByCategory) {
    await pool.query(
      "INSERT INTO expenses (amount, description, category_id, date) VALUES ($1, $2, $3, $4)",
      [amount, description, idByName[catName], date],
    );
  }

  console.log("Seed complete.");
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
