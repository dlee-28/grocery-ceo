import { useState } from 'react';
import BasketBar from './components/BasketBar';
import BudgetView from './components/BudgetView';
import FoodEditor from './components/FoodEditor';
import MacrosView from './components/MacrosView';
import { useTheme } from './theme';

type Tab = 'macros' | 'budget';

export default function App() {
  const [tab, setTab] = useState<Tab>('macros');
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const { mode, toggle } = useTheme();

  return (
    <div className="app">
      <header className="header">
        <h1>🛒 Grocery CEO</h1>
        <nav className="tabs">
          <button className={tab === 'macros' ? 'active' : ''} onClick={() => setTab('macros')}>
            Macros
          </button>
          <button className={tab === 'budget' ? 'active' : ''} onClick={() => setTab('budget')}>
            Budget
          </button>
        </nav>
        <span className="tagline">Plan your week · hit your macros · stay on budget</span>
        <button
          type="button"
          className="theme-toggle"
          onClick={toggle}
          aria-label={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          {mode === 'dark' ? '☀️' : '🌙'}
        </button>
      </header>

      <BasketBar />

      {tab === 'macros' ? (
        <MacrosView onEdit={setEditing} onNew={() => setEditing('new')} />
      ) : (
        <BudgetView onEdit={setEditing} />
      )}

      {editing && <FoodEditor foodId={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
