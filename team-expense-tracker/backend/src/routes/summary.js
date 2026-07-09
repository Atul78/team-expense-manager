const express = require('express');
const db = require('../db');
const { isValidDateString } = require('../validation');

const router = express.Router();

// GET /api/summary?from=&to=
// Total spend per category computed in SQL (aggregation in the query, not in JS).
// A category is "over budget" if it has a monthly_budget set and total spend exceeds it.
// Note: if no date range is given, this sums ALL expenses ever logged for the category
// and compares against the single monthly_budget value — see NOTES.md for the reasoning
// and the assumption this makes explicit (budget is evaluated against the selected window).
router.get('/', (req, res) => {
  const { from, to } = req.query;
  const where = [];
  const params = {};

  if (from !== undefined) {
    if (!isValidDateString(from)) return res.status(400).json({ errors: ['from must be a valid YYYY-MM-DD date'] });
    where.push('e.date >= @from');
    params.from = from;
  }
  if (to !== undefined) {
    if (!isValidDateString(to)) return res.status(400).json({ errors: ['to must be a valid YYYY-MM-DD date'] });
    where.push('e.date <= @to');
    params.to = to;
  }

  // LEFT JOIN so categories with zero expenses still show up with total 0.
  const whereClause = where.length ? `AND ${where.join(' AND ')}` : '';
  const rows = db.prepare(`
    SELECT
      c.id as category_id,
      c.name as category_name,
      c.monthly_budget,
      COALESCE(SUM(e.amount), 0) as total_spent,
      COUNT(e.id) as expense_count
    FROM categories c
    LEFT JOIN expenses e ON e.category_id = c.id ${whereClause}
    GROUP BY c.id, c.name, c.monthly_budget
    ORDER BY c.name ASC
  `).all(params);

  const summary = rows.map((r) => ({
    ...r,
    over_budget: r.monthly_budget != null && r.total_spent > r.monthly_budget,
  }));

  res.json(summary);
});

module.exports = router;
