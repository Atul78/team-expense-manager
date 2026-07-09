// backend/src/routes/expenses.js — full contents
const express = require("express");
const { pool } = require("../db");
const { validateExpensePayload, isValidDateString } = require("../validation");

const router = express.Router();

const MAX_LIMIT = 100;
const DEFAULT_LIMIT = 20;

router.get("/", async (req, res, next) => {
  const { category_id, from, to } = req.query;
  let page = Number(req.query.page) || 1;
  let limit = Number(req.query.limit) || DEFAULT_LIMIT;
  if (page < 1) page = 1;
  if (limit < 1) limit = DEFAULT_LIMIT;
  if (limit > MAX_LIMIT) limit = MAX_LIMIT;
  const offset = (page - 1) * limit;

  const where = [];
  const params = [];

  if (category_id !== undefined) {
    const cid = Number(category_id);
    if (!Number.isInteger(cid) || cid <= 0) {
      return res
        .status(400)
        .json({ errors: ["category_id must be a positive integer"] });
    }
    params.push(cid);
    where.push(`e.category_id = $${params.length}`);
  }

  if (from !== undefined) {
    if (!isValidDateString(from))
      return res
        .status(400)
        .json({ errors: ["from must be a valid YYYY-MM-DD date"] });
    params.push(from);
    where.push(`e.date >= $${params.length}`);
  }

  if (to !== undefined) {
    if (!isValidDateString(to))
      return res
        .status(400)
        .json({ errors: ["to must be a valid YYYY-MM-DD date"] });
    params.push(to);
    where.push(`e.date <= $${params.length}`);
  }

  const whereClause = where.length ? `WHERE ${where.join(" AND ")}` : "";

  try {
    const totalRes = await pool.query(
      `SELECT COUNT(*)::int as count FROM expenses e ${whereClause}`,
      params,
    );

    const dataParams = [...params, limit, offset];
    const rowsRes = await pool.query(
      `
      SELECT e.id, e.amount, e.description, e.date, e.category_id, c.name as category_name
      FROM expenses e
      JOIN categories c ON c.id = e.category_id
      ${whereClause}
      ORDER BY e.date DESC, e.id DESC
      LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}
    `,
      dataParams,
    );

    const total = totalRes.rows[0].count;
    res.json({
      data: rowsRes.rows.map((r) => ({ ...r, amount: Number(r.amount) })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  const { errors, value } = validateExpensePayload(req.body);
  if (errors.length) return res.status(400).json({ errors });

  try {
    const catRes = await pool.query("SELECT id FROM categories WHERE id = $1", [
      value.category_id,
    ]);
    if (!catRes.rows[0])
      return res
        .status(400)
        .json({
          errors: ["category_id does not reference an existing category"],
        });

    const insertRes = await pool.query(
      "INSERT INTO expenses (amount, description, category_id, date) VALUES ($1, $2, $3, $4) RETURNING id",
      [value.amount, value.description, value.category_id, value.date],
    );

    const createdRes = await pool.query(
      `
      SELECT e.id, e.amount, e.description, e.date, e.category_id, c.name as category_name
      FROM expenses e JOIN categories c ON c.id = e.category_id WHERE e.id = $1
    `,
      [insertRes.rows[0].id],
    );

    const row = createdRes.rows[0];
    res.status(201).json({ ...row, amount: Number(row.amount) });
  } catch (err) {
    next(err);
  }
});

router.put("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  try {
    const existingRes = await pool.query(
      "SELECT * FROM expenses WHERE id = $1",
      [id],
    );
    const existing = existingRes.rows[0];
    if (!existing)
      return res.status(404).json({ errors: ["expense not found"] });

    const { errors, value } = validateExpensePayload(req.body, {
      partial: true,
    });
    if (errors.length) return res.status(400).json({ errors });

    if (value.category_id !== undefined) {
      const catRes = await pool.query(
        "SELECT id FROM categories WHERE id = $1",
        [value.category_id],
      );
      if (!catRes.rows[0])
        return res
          .status(400)
          .json({
            errors: ["category_id does not reference an existing category"],
          });
    }

    const merged = { ...existing, ...value };
    await pool.query(
      "UPDATE expenses SET amount = $1, description = $2, category_id = $3, date = $4 WHERE id = $5",
      [merged.amount, merged.description, merged.category_id, merged.date, id],
    );

    const updatedRes = await pool.query(
      `
      SELECT e.id, e.amount, e.description, e.date, e.category_id, c.name as category_name
      FROM expenses e JOIN categories c ON c.id = e.category_id WHERE e.id = $1
    `,
      [id],
    );

    const row = updatedRes.rows[0];
    res.json({ ...row, amount: Number(row.amount) });
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", async (req, res, next) => {
  const id = Number(req.params.id);
  try {
    const existingRes = await pool.query(
      "SELECT id FROM expenses WHERE id = $1",
      [id],
    );
    if (!existingRes.rows[0])
      return res.status(404).json({ errors: ["expense not found"] });

    await pool.query("DELETE FROM expenses WHERE id = $1", [id]);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
