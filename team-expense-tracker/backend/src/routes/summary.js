// backend/src/routes/summary.js — full contents
const express = require("express");
const { pool } = require("../db");
const { isValidDateString } = require("../validation");

const router = express.Router();

router.get("/", async (req, res, next) => {
  const { from, to } = req.query;
  const where = [];
  const params = [];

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

  const whereClause = where.length ? `AND ${where.join(" AND ")}` : "";

  try {
    const { rows } = await pool.query(
      `
      SELECT
        c.id as category_id,
        c.name as category_name,
        c.monthly_budget,
        COALESCE(SUM(e.amount), 0) as total_spent,
        COUNT(e.id)::int as expense_count
      FROM categories c
      LEFT JOIN expenses e ON e.category_id = c.id ${whereClause}
      GROUP BY c.id, c.name, c.monthly_budget
      ORDER BY c.name ASC
    `,
      params,
    );

    const summary = rows.map((r) => {
      const monthly_budget =
        r.monthly_budget != null ? Number(r.monthly_budget) : null;
      const total_spent = Number(r.total_spent);
      return {
        ...r,
        monthly_budget,
        total_spent,
        over_budget: monthly_budget != null && total_spent > monthly_budget,
      };
    });

    res.json(summary);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
