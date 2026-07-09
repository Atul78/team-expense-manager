import { useEffect, useState } from 'react';
import { api } from '../api';

export default function SummaryView({ refreshKey }) {
  const [summary, setSummary] = useState([]);
  const [range, setRange] = useState({ from: '', to: '' });
  const [error, setError] = useState('');

  useEffect(() => {
    api.getSummary(range).then(setSummary).catch((err) => setError(err.message));
  }, [range, refreshKey]);

  return (
    <div>
      <h2>Summary</h2>
      <div style={{ marginBottom: 8 }}>
        <label>From <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></label>{' '}
        <label>To <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></label>{' '}
        <button onClick={() => setRange({ from: '', to: '' })}>Clear</button>
      </div>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      <table border="1" cellPadding="6" style={{ borderCollapse: 'collapse', width: '100%' }}>
        <thead>
          <tr><th>Category</th><th>Total Spent</th><th>Budget</th><th>Status</th></tr>
        </thead>
        <tbody>
          {summary.map((s) => (
            <tr key={s.category_id} style={{ background: s.over_budget ? '#ffdddd' : 'transparent' }}>
              <td>{s.category_name}</td>
              <td>${s.total_spent.toFixed(2)}</td>
              <td>{s.monthly_budget != null ? `$${s.monthly_budget.toFixed(2)}` : '—'}</td>
              <td>{s.over_budget ? '⚠️ Over budget' : 'OK'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
