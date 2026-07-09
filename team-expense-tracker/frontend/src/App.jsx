import { useEffect, useState, useCallback } from 'react';
import { api } from './api';
import ExpenseForm from './components/ExpenseForm';
import ExpenseList from './components/ExpenseList';
import CategoryManager from './components/CategoryManager';
import SummaryView from './components/SummaryView';

export default function App() {
  const [categories, setCategories] = useState([]);
  const [editingExpense, setEditingExpense] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [error, setError] = useState('');

  const loadCategories = useCallback(async () => {
    try {
      setCategories(await api.getCategories());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => { loadCategories(); }, [loadCategories]);

  const bump = () => setRefreshKey((k) => k + 1);

  const handleSubmitExpense = async (data) => {
    if (editingExpense) {
      await api.updateExpense(editingExpense.id, data);
      setEditingExpense(null);
    } else {
      await api.createExpense(data);
    }
    bump();
  };

  const handleCategoryChange = () => {
    loadCategories();
    bump();
  };

  return (
    <div style={{ maxWidth: 900, margin: '20px auto', fontFamily: 'sans-serif' }}>
      <h1>Team Expense Tracker</h1>
      {error && <div style={{ color: 'red' }}>{error}</div>}

      <ExpenseForm
        categories={categories}
        onSubmit={handleSubmitExpense}
        editingExpense={editingExpense}
        onCancelEdit={() => setEditingExpense(null)}
      />

      <ExpenseList
        categories={categories}
        onEdit={setEditingExpense}
        refreshKey={refreshKey}
      />

      <hr style={{ margin: '24px 0' }} />
      <CategoryManager categories={categories} onChange={handleCategoryChange} />

      <hr style={{ margin: '24px 0' }} />
      <SummaryView refreshKey={refreshKey} />
    </div>
  );
}
