// backend/src/server.js — full contents
const { initSchema } = require("./db");
const app = require("./app");

const PORT = process.env.PORT || 4000;

initSchema()
  .then(() => {
    app.listen(PORT, () => {
      console.log(
        `Team Expense Tracker API listening on http://localhost:${PORT}`,
      );
    });
  })
  .catch((err) => {
    console.error("Failed to initialize database schema:", err);
    process.exit(1);
  });
