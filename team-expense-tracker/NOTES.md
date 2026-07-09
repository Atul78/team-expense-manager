# NOTES.md

## What happens when a category with expenses is deleted?

**Decision: deletion is blocked (409 Conflict) if the category still has any expenses
attached.** This is enforced twice:

1. At the API layer (`DELETE /api/categories/:id` checks `COUNT(*)` first and returns a
   clear error with the number of blocking expenses).
2. At the database layer, via `FOREIGN KEY ... ON DELETE RESTRICT` on
   `expenses.category_id`, so this holds even if something bypasses the API.

**Why not the alternatives:**
- *Cascade delete the expenses* — silently destroying financial records because someone
  deleted a category felt like the wrong default for money data. A team could lose real
  spending history by accident.
- *Set `category_id` to NULL / an "Uncategorized" bucket* — reasonable, but it hides the
  problem rather than surfacing it, and it means historical expenses "change meaning"
  after the fact (an expense that was "Travel" silently becomes "Uncategorized").
- *Allow it and let the FK just orphan rows* — not viable in a relational schema without
  a nullable FK, and it would break the summary/list queries that join on category.

If I had more time, I'd add a "reassign expenses to another category, then delete" flow
in the UI, since right now the user has to delete/edit the individual expenses first,
which is deliberately safe but a bit tedious for bulk cleanup.

## How are summary totals computed?

In SQL, with one query:

```sql
SELECT c.id, c.name, c.monthly_budget, COALESCE(SUM(e.amount), 0) as total_spent
FROM categories c
LEFT JOIN expenses e ON e.category_id = c.id [AND date filters]
GROUP BY c.id, c.name, c.monthly_budget
```

The `LEFT JOIN` (instead of `INNER JOIN`) matters: it ensures a category with zero
expenses in the selected window still shows up in the summary with a total of 0, rather
than disappearing. The "over budget" flag is a simple comparison
(`total_spent > monthly_budget`) computed in the route handler after the query, since it
depends on a nullable value and reads more clearly there than as SQL `CASE` logic — but
it's a one-line comparison, not aggregation, so it doesn't violate "aggregate in SQL."

## How is pagination handled?

`GET /api/expenses` defaults to 20 rows per page, capped at a max of 100 regardless of
what a client requests, and always returns a `pagination` object (`page`, `limit`,
`total`, `totalPages`) alongside the data. The count query and the data query both apply
the same filters, computed with `COUNT(*)` in SQL rather than loading everything and
counting in JS.

## Validation approach

All validation lives server-side in `backend/src/validation.js` and is applied on both
create and update (update uses a `partial` mode so PUT can accept partial payloads
without re-requiring every field). Specifically rejected: non-numeric or non-positive
amounts, missing/empty descriptions, missing or non-existent `category_id`, and
malformed or logically-invalid dates (e.g. `2026-02-30` is caught, not just wrong
format). The frontend also does basic HTML5 validation (`required`, `min`), but that's
just UX — the server is the actual gate, and I confirmed this by hitting the API
directly with curl during development (see the negative-amount test in the README).

## What I'd do with more time

- Reassign-then-delete flow for categories, mentioned above.
- Sorting controls on the expense list (currently fixed to date DESC).
- Basic tests (I hand-tested the API with curl during development, but there's no
  automated test suite here — with more time I'd add integration tests for the
  validation edge cases and the category-delete guard specifically, since those are the
  parts most likely to regress silently).
- Currency formatting/locale handling — amounts are stored as plain `REAL` and displayed
  with a hardcoded `$`; a real multi-currency team would need more here.
- Optimistic UI updates instead of refetch-on-every-mutation (kept simple/predictable
  for this exercise).

## AI tool use

Built with the help of Claude (Anthropic) for scaffolding the Express routes, the React
components, and this documentation. I reviewed and adjusted the generated code myself,
in particular the category-deletion behavior and the SQL aggregation query, since those
were the parts the assignment specifically called out as places to make a deliberate
choice — I want to be able to explain and defend both in the follow-up call.
