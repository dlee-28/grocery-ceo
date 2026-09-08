import { useMemo, useState } from 'react';
import {
  DAYS_PER_WEEK,
  budgetInPeriod,
  cartTotals,
  dailyToPeriod,
  fmtCount,
  fmtGrams,
  fmtUSD,
  itemStore,
  itemUnits,
  resolveStore,
} from '../lib/calc';
import { selectActiveBasket, useAppStore } from '../state/store';
import type { BudgetPeriod, Food, StoreChoice, StoreId } from '../types';
import { MACRO_KEYS, MACRO_LABELS, STORE_IDS, STORE_NAMES, STORE_SHORT } from '../types';

const PERIOD_NOUN: Record<BudgetPeriod, string> = { daily: 'day', weekly: 'week', monthly: 'month' };
const PERIOD_THIS: Record<BudgetPeriod, string> = {
  daily: 'Today',
  weekly: 'This week',
  monthly: 'This month',
};

export default function BudgetView({ onEdit }: { onEdit: (id: string) => void }) {
  const list = useAppStore((s) => selectActiveBasket(s).list);
  const foods = useAppStore((s) => s.foods);
  const settings = useAppStore((s) => s.settings);
  const setStore = useAppStore((s) => s.setStore);
  const setBudget = useAppStore((s) => s.setBudget);

  const [period, setPeriod] = useState<BudgetPeriod>(settings.budget.period);

  const totalsByChoice = useMemo(() => {
    const map = new Map<StoreChoice, number>();
    for (const s of STORE_IDS) map.set(s, cartTotals(list, foods, s).cost);
    map.set('cheapest', cartTotals(list, foods, 'cheapest').cost);
    return map;
  }, [list, foods]);

  const { macros } = useMemo(
    () => cartTotals(list, foods, settings.store),
    [list, foods, settings.store],
  );

  const dailyCost = totalsByChoice.get(settings.store) ?? 0;
  const cost = dailyToPeriod(dailyCost, period);
  const budget = budgetInPeriod(settings.budget, period);
  const pct = budget > 0 ? (cost / budget) * 100 : 0;
  const over = cost > budget;
  const weeklyTargets = settings.weeklyTargets;

  // Per-food rollup for the line-item table (a food may appear in several groups).
  // Split by the store it's actually priced at, so a pinned copy shows its own price.
  const tableRows = useMemo(() => {
    const rows = new Map<string, { food: Food; store: StoreId; qty: number }>();
    for (const item of list) {
      const food = foods[item.foodId];
      if (!food) continue;
      const store = resolveStore(food, itemStore(item, settings.store));
      const key = `${item.foodId}|${store}`;
      const row = rows.get(key);
      const units = itemUnits(food, item);
      if (row) row.qty += units;
      else rows.set(key, { food, store, qty: units });
    }
    return [...rows.values()]
      .map((r) => {
        const price = r.food.prices[r.store];
        return { ...r, price, total: price * r.qty };
      })
      .sort((a, b) => b.total - a.total);
  }, [list, foods, settings.store]);

  const pinnedCount = list.filter((i) => i.store).length;

  const maxStoreCost = Math.max(...STORE_IDS.map((s) => totalsByChoice.get(s) ?? 0), 0.01);
  const choices: { id: StoreChoice; name: string }[] = [
    ...STORE_IDS.map((s) => ({ id: s as StoreChoice, name: STORE_NAMES[s] })),
    { id: 'cheapest', name: 'Cheapest mix' },
  ];

  return (
    <div>
      <div className="filter-row">
        <span className="label">Shop at</span>
        {choices.map((c) => (
          <button
            key={c.id}
            className={`chip${settings.store === c.id ? ' active' : ''}`}
            onClick={() => setStore(c.id)}
          >
            {c.name}
          </button>
        ))}
        <div className="period-toggle">
          <button className={period === 'daily' ? 'active' : ''} onClick={() => setPeriod('daily')}>
            Daily
          </button>
          <button className={period === 'weekly' ? 'active' : ''} onClick={() => setPeriod('weekly')}>
            Weekly
          </button>
          <button
            className={period === 'monthly' ? 'active' : ''}
            onClick={() => setPeriod('monthly')}
          >
            Monthly
          </button>
        </div>
      </div>

      <div className="budget-grid">
        <div className="budget-col">
          <div className="card">
            <h2>
              {PERIOD_THIS[period]} at{' '}
              {settings.store === 'cheapest' ? 'the cheapest store per item' : STORE_NAMES[settings.store]}
            </h2>
            <div className="hero-cost">{fmtUSD(cost)}</div>
            <div className="hero-caption">
              {over ? (
                <span className="over">⚠ {fmtUSD(cost - budget)} over budget</span>
              ) : (
                <span className="left">{fmtUSD(budget - cost)} left</span>
              )}{' '}
              of {fmtUSD(budget)} {period} budget
            </div>
            <div className="meter">
              <div
                className={`fill${over ? ' over' : ''}`}
                style={{ width: `${Math.min(pct, 100)}%` }}
              />
            </div>
            <div className="meter-scale">
              <span>$0</span>
              <span>{fmtUSD(budget)}</span>
            </div>
            <div className="budget-input">
              <label htmlFor="budget-amount">Budget</label>
              <input
                id="budget-amount"
                type="number"
                min={0}
                step={5}
                value={Math.round(budget * 100) / 100}
                onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0), period)}
              />
              <span>per {PERIOD_NOUN[period]}</span>
            </div>
          </div>

          <div className="card">
            <h2>Store comparison</h2>
            <p className="sub">
              Same cart, priced {period} at each store. Click a bar to shop there.
              {pinnedCount > 0 && ' Pinned items keep their own store either way.'}
            </p>
            <div className="store-bars">
              {STORE_IDS.map((s) => {
                const c = dailyToPeriod(totalsByChoice.get(s) ?? 0, period);
                const selected = settings.store === s;
                return (
                  <div
                    key={s}
                    className={`store-bar-row${selected ? ' selected' : ''}`}
                    onClick={() => setStore(s)}
                    role="button"
                    title={`Shop at ${STORE_NAMES[s]}`}
                  >
                    <span className="store-name">{STORE_NAMES[s]}</span>
                    <span className="store-bar-track">
                      <span
                        className={`store-bar${selected ? ' selected' : ''}`}
                        style={{
                          width: `${((totalsByChoice.get(s) ?? 0) / maxStoreCost) * 100}%`,
                        }}
                      />
                    </span>
                    <span className="value">{fmtUSD(c)}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <h2>Macro check</h2>
            <p className="sub">Daily totals for this cart vs. your targets.</p>
            <div className="macro-strip">
              {MACRO_KEYS.map((m) => {
                const total = macros[m];
                const target = weeklyTargets[m] / DAYS_PER_WEEK;
                const p = target > 0 ? (total / target) * 100 : 0;
                const overM = p > 100;
                return (
                  <div key={m} className="macro-strip-row">
                    <div className="strip-head">
                      <span className="name">{MACRO_LABELS[m]}</span>
                      <span className="nums">
                        {fmtGrams(total)} / {fmtGrams(target)} · {Math.round(p)}%
                        {overM ? ' ⚠' : ''}
                      </span>
                    </div>
                    <div className="bar">
                      <div
                        className={`fill${overM ? ' over' : ''}`}
                        style={{ width: `${Math.min(p, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Line items</h2>
          <p className="sub">
            Unit prices at{' '}
            {settings.store === 'cheapest' ? 'the cheapest store per item' : STORE_NAMES[settings.store]}
            {pinnedCount > 0 &&
              `, except ${pinnedCount} item${pinnedCount > 1 ? 's' : ''} pinned to their own store`}{' '}
            — click a price to edit.
          </p>
          {tableRows.length === 0 ? (
            <p className="sub">Your day is empty — add foods on the Macros tab.</p>
          ) : (
            <table className="cost-table">
              <thead>
                <tr>
                  <th>Food</th>
                  <th className="num">Qty</th>
                  <th className="num">Unit price</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map(({ food, store, qty, price, total }) => (
                  <tr key={`${food.id}|${store}`}>
                    <td>
                      {food.emoji} {food.name}
                    </td>
                    <td className="num">
                      {fmtCount(qty)} × {food.unit}
                    </td>
                    <td className="num">
                      <button
                        className="price-btn"
                        onClick={() => onEdit(food.id)}
                        title={`Edit prices for ${food.name}`}
                      >
                        {fmtUSD(price)}
                      </button>
                      {store !== settings.store && (
                        <span className="store-tag" title={STORE_NAMES[store]}>
                          {STORE_SHORT[store]}
                        </span>
                      )}
                    </td>
                    <td className="num">{fmtUSD(total)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Daily total</td>
                  <td />
                  <td />
                  <td className="num">{fmtUSD(dailyCost)}</td>
                </tr>
              </tfoot>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
