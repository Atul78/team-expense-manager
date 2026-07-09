const express = require('express');
const db = require('../db');
const { validateCategoryPayload } = require('../validation');

const router = express.Router();

// GET /api/categories - list all categories
router.get('/', (req, res) => {
  const categories = db.prepare('SELECT * FROM categories ORDER BY name ASC').all();
  res.json(categories);
});

// POST /api/categories - create a category
router.post('/', (req, res) => {
  const { errors, value } = validateCategoryPayload(req.body);
  if (errors.length) return res.status(400).json({ errors });

  try {
    const stmt = db.prepare('INSERT INTO categories (name, monthly_budget) VALUES (?, ?)');
    const info = stmt.run(value.name, value.monthly_budget ?? null);
    const created = db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ errors: ['a category with this name already exists'] });
    }
    throw err;
  }
});

// PUT /api/categories/:id - update a category (e.g. change budget)
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ errors: ['category not found'] });

  const { errors, value } = validateCategoryPayload(req.body, { partial: true });
  if (errors.length) return res.status(400).json({ errors });

  const merged = { ...existing, ...value };
  try {
    db.prepare('UPDATE categories SET name = ?, monthly_budget = ? WHERE id = ?')
      .run(merged.name, merged.monthly_budget, id);
    res.json(db.prepare('SELECT * FROM categories WHERE id = ?').get(id));
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ errors: ['a category with this name already exists'] });
    }
    throw err;
  }
});

// DELETE /api/categories/:id
// Deliberate choice: if the category still has expenses attached, refuse to delete
// (SQLite FK ON DELETE RESTRICT enforces this at the DB layer too). This avoids
// silently orphaning or deleting financial records. The client is told exactly
// how many expenses are blocking the deletion so they can reassign/delete them first.
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ errors: ['category not found'] });

  const { count } = db.prepare('SELECT COUNT(*) as count FROM expenses WHERE category_id = ?').get(id);
  if (count > 0) {
    return res.status(409).json({
      errors: [`cannot delete category: ${count} expense(s) still reference it`],
      expenseCount: count,
    });
  }

  db.prepare('DELETE FROM categories WHERE id = ?').run(id);
  res.status(204).send();
});

module.exports = router;
