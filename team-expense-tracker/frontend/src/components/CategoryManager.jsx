import { useState } from 'react';
import { api } from '../api';

export default function CategoryManager({ categories, onChange }) {
  const [name, setName] = useState('');
  const [budget, setBudget] = useState('');
  const [error, setError] = useState('');

  const handleAdd = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.createCategory({ name, monthly_budget: budget || undefined });
      setName('');
      setBudget('');
      onChange();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this category?')) return;
    try {
      await api.deleteCategory(id);
      onChange();
    } catch (err) {
      // Expected case: category still has expenses attached (409 from the server).
      setError(err.message);
    }
  };

  return (
    <div>
      <h2>Categories</h2>
      <form onSubmit={handleAdd} style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} required />
        <input placeholder="Monthly budget (optional)" type="number" step="0.01" min="0.01"
          value={budget} onChange={(e) => setBudget(e.target.value)} />
        <button type="submit">Add Category</button>
      </form>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <ul>
        {categories.map((c) => (
          <li key={c.id}>
            {c.name} {c.monthly_budget ? `— budget $${c.monthly_budget.toFixed(2)}/mo` : '— no budget set'}{' '}
            <button onClick={() => handleDelete(c.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
