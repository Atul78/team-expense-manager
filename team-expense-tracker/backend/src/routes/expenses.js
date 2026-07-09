const express = require('express');
const db = require('../db');
const { validateExpensePayload, isValidDateString } = require('../validation');

const router = express.Router();

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 20;

// GET /api/expenses?category_id=&from=&to=&page=&limit=
// Filterable by category and/or date range, paginated (never returns the whole table).
router.get('/', (req, res) => {
  const { category_id, from, to } = req.query;
  let page = Number(req.query.page) || 1;
  let limit = Number(req.query.limit) || DEFAULT_LIMIT;
  if (page < 1) page = 1;
  if (limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;
  const offset = (page - 1) * limit;

  const where = [];
  const params = {};

  if (category_id !== undefined) {
    const cid = Number(category_id);
    if (!Number.isInteger(cid) || cid <= 0) {
      return res.status(400).json({ errors: ['category_id must be a positive integer'] });
    }
    where.push('e.category_id = @category_id');
    params.category_id = cid;
  }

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

  const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const totalRow = db.prepare(`SELECT COUNT(*) as count FROM expenses e ${whereClause}`).get(params);
  const rows = db.prepare(`
    SELECT e.id, e.amount, e.description, e.date, e.category_id, c.name as category_name
    FROM expenses e
    JOIN categories c ON c.id = e.category_id
    ${whereClause}
    ORDER BY e.date DESC, e.id DESC
    LIMIT @limit OFFSET @offset
  `).all({ ...params, limit, offset });

  res.json({
    data: rows,
    pagination: {
      page,
      limit,
      total: totalRow.count,
      totalPages: Math.max(1, Math.ceil(totalRow.count / limit)),
    },
  });
});

// POST /api/expenses
router.post('/', (req, res) => {
  const { errors, value } = validateExpensePayload(req.body);
  if (errors.length) return res.status(400).json({ errors });

  const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(value.category_id);
  if (!category) return res.status(400).json({ errors: ['category_id does not reference an existing category'] });

  const info = db.prepare(
    'INSERT INTO expenses (amount, description, category_id, date) VALUES (?, ?, ?, ?)'
  ).run(value.amount, value.description, value.category_id, value.date);

  const created = db.prepare(`
    SELECT e.id, e.amount, e.description, e.date, e.category_id, c.name as category_name
    FROM expenses e JOIN categories c ON c.id = e.category_id WHERE e.id = ?
  `).get(info.lastInsertRowid);

  res.status(201).json(created);
});

// PUT /api/expenses/:id
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM expenses WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ errors: ['expense not found'] });

  const { errors, value } = validateExpensePayload(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ errors });

  if (value.category_id !== undefined) {
    const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(value.category_id);
    if (!category) return res.status(400).json({ errors: ['category_id does not reference an existing category'] });
  }

  const merged = { ...existing, ...value };
  db.prepare('UPDATE expenses SET amount = ?, description = ?, category_id = ?, date = ? WHERE id = ?')
    .run(merged.amount, merged.description, merged.category_id, merged.date, id);

  const updated = db.prepare(`
    SELECT e.id, e.amount, e.description, e.date, e.category_id, c.name as category_name
    FROM expenses e JOIN categories c ON c.id = e.category_id WHERE e.id = ?
  `).get(id);

  res.json(updated);
});

// DELETE /api/expenses/:id
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT id FROM expenses WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ errors: ['expense not found'] });

  db.prepare('DELETE FROM expenses WHERE id = ?').run(id);
  res.status(204).send();
});

module.exports = router;
