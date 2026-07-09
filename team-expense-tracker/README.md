# Team Expense Tracker

A small full-stack app for a team to log shared expenses, organize them by category,
and see a spending summary.

- **Backend:** Node.js + Express + SQLite (via `better-sqlite3`)
- **Frontend:** React (Vite)
- **Auth:** none — single hardcoded team, as specified

## Project structure

```
team-expense-tracker/
  backend/     Express API + SQLite database
  frontend/    React app (Vite)
```

## Prerequisites

- Node.js 18+ (tested on Node 22)
- npm

## Running locally

### 1. Backend

```bash
cd backend
npm install
npm run seed    # creates data.sqlite and inserts sample categories/expenses (optional but recommended)
npm start        # starts the API on http://localhost:4000
```

The SQLite database file (`backend/data.sqlite`) is created automatically on first run —
no separate DB server or setup needed. `npm run seed` is optional; the app works with an
empty database too, you'd just start by adding a category first.

### 2. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev      # starts the Vite dev server, usually on http://localhost:5173
```

Open the printed URL in your browser. The frontend is configured (via `frontend/.env`,
`VITE_API_URL`) to talk to the backend at `http://localhost:4000/api`. Change that if you
run the backend on a different port.

### Running both together

Two terminals: one running `npm start` in `backend/`, one running `npm run dev` in
`frontend/`. There's no combined dev script — keeping them as separate processes made it
simpler to restart/debug either side independently while building this.

## API overview

| Method | Path                         | Description                                   |
|--------|------------------------------|------------------------------------------------|
| GET    | /api/categories              | list categories                                |
| POST   | /api/categories               | create a category (`name`, optional `monthly_budget`) |
| PUT    | /api/categories/:id           | update a category                              |
| DELETE | /api/categories/:id           | delete a category (blocked if it has expenses) |
| GET    | /api/expenses                 | list expenses (filters: `category_id`, `from`, `to`, `page`, `limit`) |
| POST   | /api/expenses                 | create an expense                              |
| PUT    | /api/expenses/:id             | update an expense                              |
| DELETE | /api/expenses/:id             | delete an expense                              |
| GET    | /api/summary                  | per-category totals + over-budget flag (filters: `from`, `to`) |

All validation errors come back as `400 { "errors": ["..."] }`. Conflicts (like deleting
a category that's still in use) come back as `409` with an explanation.

## Database schema

Two related tables:

```sql
categories (id, name UNIQUE, monthly_budget NULLABLE, created_at)
expenses   (id, amount, description, category_id -> categories.id, date, created_at)
```

`expenses.category_id` is a foreign key to `categories.id` with `ON DELETE RESTRICT`.

## Design decisions (see NOTES.md for the full reflection)

- **Deleting a category with expenses:** blocked at both the API layer and the DB layer
  (`ON DELETE RESTRICT`). The API returns a `409` telling the caller how many expenses are
  still attached, so they can reassign or delete those first. See NOTES.md for why.
- **Summary totals:** computed with a single `GROUP BY` + `SUM` query in SQL, not by
  fetching rows and summing in JavaScript.
- **Pagination:** the expense list defaults to 20 rows/page (max 100), never returns the
  full table.
- **Validation:** enforced server-side (amount > 0, description present, valid category,
  valid `YYYY-MM-DD` date) regardless of what the client sends.
