require('./db'); // ensures schema is created on boot
const app = require('./app');

const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`Team Expense Tracker API listening on http://localhost:${PORT}`);
});
