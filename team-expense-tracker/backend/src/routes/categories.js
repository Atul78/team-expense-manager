// backend/src/routes/categories.js — full contents
const express = require("express");
const { pool } = require("../db");
const { validateCategoryPayload } = require("../validation");

const router = express.Router();

// pg returns NUMERIC columns as strings (to avoid float precision loss) —
// convert monthly_budget back to a JS number (or null) before sending to the client.
function serializeCategory(row) {
  return {
    ...row,
    monthly_budget:
      row.monthly_budget != null ? Number(row.monthly_budget) : null,
  };
}

router.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM categories ORDER BY name ASC",
    );
    res.json(rows.map(serializeCategory));
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  const { errors, value } = validateCategoryPayload(req.body);
  if (errors.length) return res.status(400).json({ errors });

  try {
    const { rows } = await pool.query(
      "INSERT INTO categories (name, monthly_budget) VALUES ($1, $2) RETURNING *",
      [value.name, value.monthly_budget ?? null],
    );
    res.status(201).json(serializeCategory(rows[0]));
  } catch (err) {
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ errors: ["a category with this name already exists"] });
    }
    next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  try {
    const existingRes = await pool.query(
      "SELECT * FROM categories WHERE id = $1",
      [id],
    );
    const existing = existingRes.rows[0];
    if (!existing)
      return res.status(404).json({ errors: ["category not found"] });

    const { errors, value } = validateCategoryPayload(req.body, {
      partial: true,
    });
    if (errors.length) return res.status(400).json({ errors });

    const merged = { ...existing, ...value };
    const { rows } = await pool.query(
      "UPDATE categories SET name = $1, monthly_budget = $2 WHERE id = $3 RETURNING *",
      [merged.name, merged.monthly_budget, id],
    );
    res.json(serializeCategory(rows[0]));
  } catch (err) {
    if (err.code === "23505") {
      return res
        .status(409)
        .json({ errors: ["a category with this name already exists"] });
    }
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  try {
    const existingRes = await pool.query(
      "SELECT id FROM categories WHERE id = $1",
      [id],
    );
    if (!existingRes.rows[0])
      return res.status(404).json({ errors: ["category not found"] });

    const countRes = await pool.query(
      "SELECT COUNT(*)::int as count FROM expenses WHERE category_id = $1",
      [id],
    );
    const count = countRes.rows[0].count;
    if (count > 0) {
      return res.status(409).json({
        errors: [
          `cannot delete category: ${count} expense(s) still reference it`,
        ],
        expenseCount: count,
      });
    }

    await pool.query("DELETE FROM categories WHERE id = $1", [id]);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
