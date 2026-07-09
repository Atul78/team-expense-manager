import { useState, useEffect } from 'react';

const emptyForm = { amount: '', description: '', category_id: '', date: '' };

export default function ExpenseForm({ categories, onSubmit, editingExpense, onCancelEdit }) {
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (editingExpense) {
      setForm({
        amount: editingExpense.amount,
        description: editingExpense.description,
        category_id: editingExpense.category_id,
        date: editingExpense.date,
      });
    } else {
      setForm(emptyForm);
    }
  }, [editingExpense]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        amount: Number(form.amount),
        category_id: Number(form.category_id),
      });
      setForm(emptyForm);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 12 }}>
      <div>
        <label>Amount<br />
          <input type="number" step="0.01" min="0.01" value={form.amount}
            onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
        </label>
      </div>
      <div>
        <label>Description<br />
          <input type="text" value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })} required />
        </label>
      </div>
      <div>
        <label>Category<br />
          <select value={form.category_id}
            onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
            <option value="" disabled>Select...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
      </div>
      <div>
        <label>Date<br />
          <input type="date" value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })} required />
        </label>
      </div>
      <div>
        <button type="submit" disabled={submitting}>{editingExpense ? 'Save' : 'Add Expense'}</button>
        {editingExpense && (
          <button type="button" onClick={onCancelEdit} style={{ marginLeft: 6 }}>Cancel</button>
        )}
      </div>
      {error && <div style={{ color: 'red', width: '100%' }}>{error}</div>}
    </form>
  );
}
