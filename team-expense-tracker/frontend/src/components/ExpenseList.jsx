import { useEffect, useState, useCallback } from 'react';
import { api } from '../api';

export default function ExpenseList({ categories, onEdit, refreshKey }) {
  const [expenses, setExpenses] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filters, setFilters] = useState({ category_id: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const limit = 5;

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await api.getExpenses({ ...filters, page, limit });
      setExpenses(res.data);
      setPagination(res.pagination);
    } catch (err) {
      setError(err.message);
    }
  }, [filters, page]);

  useEffect(() => { load(); }, [load, refreshKey]);
  useEffect(() => { setPage(1); }, [filters]);

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    try {
      await api.deleteExpense(id);
      load();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h2>Expenses</h2>
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <select value={filters.category_id} onChange={(e) => setFilters({ ...filters, category_id: e.target.value })}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <label>From <input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></label>
        <label>To <input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></label>
        <button onClick={() => setFilters({ category_id: '', from: '', to: '' })}>Clear filters</button>
      </div>

      {error && <div style={{ color: 'red' }}>{error}</div>}

      <table border="1" cellPadding="6" style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead>
          <tr><th>Date</th><th>Description</th><th>Category</th><th>Amount</th><th></th></tr>
        </thead>
        <tbody>
          {expenses.map((exp) => (
            <tr key={exp.id}>
              <td>{exp.date}</td>
              <td>{exp.description}</td>
              <td>{exp.category_name}</td>
              <td>${exp.amount.toFixed(2)}</td>
              <td>
                <button onClick={() => onEdit(exp)}>Edit</button>{' '}
                <button onClick={() => handleDelete(exp.id)}>Delete</button>
              </td>
            </tr>
          ))}
          {expenses.length === 0 && (
            <tr><td colSpan="5">No expenses found.</td></tr>
          )}
        </tbody>
      </table>

      <div style={{ marginTop: 8 }}>
        <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
        <span style={{ margin: '0 8px' }}>Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)</span>
        <button disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
      </div>
    </div>
  );
}
