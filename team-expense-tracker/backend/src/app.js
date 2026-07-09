// backend/src/app.js — full contents
const express = require("express");
const cors = require("cors");

const categoriesRouter = require("./routes/categories");
const expensesRouter = require("./routes/expenses");
const summaryRouter = require("./routes/summary");

const app = express();

app.set("etag", false);
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ ok: true }));

app.use("/api/categories", categoriesRouter);
app.use("/api/expenses", expensesRouter);
app.use("/api/summary", summaryRouter);

app.use((req, res) => res.status(404).json({ errors: ["not found"] }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ errors: ["internal server error"] });
});

module.exports = app;
