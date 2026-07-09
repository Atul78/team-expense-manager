# Team Expense Tracker

A small full-stack app for a team to log shared expenses, organize them by category,
and see a spending summary.

- **Backend:** Node.js + Express + PostgreSQL (via `pg`)
- **Frontend:** React (Vite)
- **Auth:** none — single hardcoded team, as specified

## Project structure

```
team-expense-tracker/
  backend/     Express API + PostgreSQL access layer
  frontend/    React app (Vite)
```

## Prerequisites

- Node.js 18+ (tested on Node 22/24)
- npm
- A PostgreSQL database (local install, or a free hosted instance — see below)

## Running locally

### 1. Backend

```bash
cd backend
npm install
```

Set `DATABASE_URL` to point at a Postgres database. You can either run Postgres locally,
or use a free hosted instance (e.g. Render Postgres — see Deployment below) and point
your local backend at it too.

Create `backend/.env`:
```
DATABASE_URL=postgresql://user:password@host:port/dbname
PORT=4000
```

Then:
```bash
npm run seed    # creates tables (if needed) and inserts sample categories/expenses
npm start        # starts the API on http://localhost:4000
```

The database schema (`categories`, `expenses` tables) is created automatically on boot
via `initSchema()` in `src/db.js` — no manual migration step needed, `npm start` and
`npm run seed` both call it before doing anything else.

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
`frontend/`. Kept as separate processes so either side can be restarted/debugged
independently.

## Deployment

Deployed live with the backend on **Render** and the frontend on **Vercel**.

### Backend + database (Render)

1. Create a **PostgreSQL** instance on Render (free tier), copy its **Internal Database URL**.
2. Create a **Web Service** on Render pointing at this repo:
   - Root directory: `backend`
   - Build command: `npm install`
   - Start command: `npm start`
3. Add an environment variable on the web service:
   - `DATABASE_URL` = the Internal Database URL from step 1
4. Deploy. The schema is created automatically on first boot.
5. Seed the production database once — either via Render's Shell tab (paid instances
   only) running `npm run seed`, or by running `npm run seed` from your local machine
   with `DATABASE_URL` temporarily pointed at Render's **External** Database URL.

**Why Postgres instead of SQLite for deployment:** Render's free web services have an
ephemeral filesystem — any local file (including a SQLite database) is wiped on every
redeploy, restart, *and* on the automatic spin-down that happens after 15 minutes of
inactivity. That makes SQLite unusable for a deployment that needs to hold onto data
between visits. Render's free Postgres instance isn't subject to that — it's a real
managed database process, not a file on the web service's disk — so data survives
spin-downs. (Trade-off: Render's free Postgres does expire ~30 days after creation,
which is fine for this assignment's timeline but not for a real production app.)

### Frontend (Vercel)

1. Import this repo into Vercel.
2. Root directory: `frontend`
3. Framework preset: Vite (auto-detected)
4. Environment variable: `VITE_API_URL` = `https://<your-render-backend>.onrender.com/api`
5. Deploy.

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
categories (id SERIAL PK, name UNIQUE, monthly_budget NUMERIC NULLABLE, created_at)
expenses   (id SERIAL PK, amount NUMERIC, description, category_id -> categories.id, date, created_at)
```

`expenses.category_id` is a foreign key to `categories.id` with `ON DELETE RESTRICT`.

## Design decisions (see NOTES.md for the full reflection)

- **Deleting a category with expenses:** blocked at both the API layer and the DB layer
  (`ON DELETE RESTRICT`). The API returns a `409` telling the caller how many expenses are
  still attached, so they can reassign or delete those first.
- **Summary totals:** computed with a single `GROUP BY` + `SUM` query in SQL, not by
  fetching rows and summing in JavaScript.
- **Pagination:** the expense list defaults to 20 rows/page (max 100), never returns the
  full table.
- **Validation:** enforced server-side (amount > 0, description present, valid category,
  valid `YYYY-MM-DD` date) regardless of what the client sends.
- **Numeric serialization:** Postgres's `pg` driver returns `NUMERIC` columns as strings
  (to avoid silent float precision loss). All routes explicitly convert these to JS
  numbers before sending JSON to the client, so the frontend can safely call
  `.toFixed()` etc. on amounts and budgets.
