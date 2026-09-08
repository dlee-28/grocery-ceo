import { useDraggable } from '@dnd-kit/core';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { cheapestStore, fmtUSD, unitPrice } from '../lib/calc';
import { useAppStore } from '../state/store';
import type { Category, Food, StoreChoice } from '../types';
import { CATEGORIES, CATEGORY_LABELS, STORE_IDS, STORE_NAMES } from '../types';

/**
 * Store picker shown when adding a food. Rendered in a portal because the food grid
 * scrolls, which would otherwise clip an absolutely positioned menu.
 */
function StorePicker({
  food,
  anchor,
  cartStore,
  onPick,
  onClose,
}: {
  food: Food;
  anchor: DOMRect;
  cartStore: StoreChoice;
  onPick: (store: StoreChoice | undefined) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: anchor.bottom + 6, left: anchor.right - 200 });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const left = Math.max(8, Math.min(anchor.right - width, window.innerWidth - width - 8));
    const top =
      anchor.bottom + 6 + height > window.innerHeight - 8
        ? Math.max(8, anchor.top - height - 6)
        : anchor.bottom + 6;
    setPos({ top, left });
  }, [anchor]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onClose, true);
    window.addEventListener('resize', onClose);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onClose, true);
      window.removeEventListener('resize', onClose);
    };
  }, [onClose]);

  const cheapest = cheapestStore(food);
  const cartLabel = cartStore === 'cheapest' ? 'Cheapest per item' : STORE_NAMES[cartStore];

  return createPortal(
    <div className="picker-backdrop" onClick={onClose} onPointerDown={(e) => e.stopPropagation()}>
      <div
        ref={ref}
        className="store-picker"
        style={{ top: pos.top, left: pos.left }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="picker-head">
          {food.emoji} {food.name} — price per {food.unit}
        </div>
        <button className="picker-row" onClick={() => onPick(undefined)}>
          <span className="picker-name">Follow cart · {cartLabel}</span>
          <span className="picker-price">{fmtUSD(unitPrice(food, cartStore))}</span>
        </button>
        <div className="picker-sep" />
        {STORE_IDS.map((s) => (
          <button key={s} className="picker-row" onClick={() => onPick(s)}>
            <span className="picker-name">
              {STORE_NAMES[s]}
              {s === cheapest && <span className="picker-flag">cheapest</span>}
            </span>
            <span className="picker-price">{fmtUSD(food.prices[s])}</span>
          </button>
        ))}
        <div className="picker-sep" />
        <button className="picker-row" onClick={() => onPick('cheapest')}>
          <span className="picker-name">Always cheapest store</span>
          <span className="picker-price">{fmtUSD(food.prices[cheapest])}</span>
        </button>
      </div>
    </div>,
    document.body,
  );
}

function FoodCard({ food, onEdit }: { food: Food; onEdit: (id: string) => void }) {
  const addItem = useAppStore((s) => s.addItem);
  const cartStore = useAppStore((s) => s.settings.store);
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `lib:${food.id}`,
    data: { type: 'food', foodId: food.id },
  });
  const lowest = food.prices[cheapestStore(food)];

  return (
    <div
      ref={setNodeRef}
      className={`food-card${isDragging ? ' dragging' : ''}`}
      {...listeners}
      {...attributes}
    >
      <div className="emoji">{food.emoji}</div>
      <div className="name">{food.name}</div>
      <div className="meta">
        {food.unit} · from {fmtUSD(lowest)}
      </div>
      <div className={`actions${anchor ? ' pinned' : ''}`}>
        <button
          className="icon-btn"
          title={`Edit ${food.name}`}
          onClick={(e) => {
            e.stopPropagation();
            onEdit(food.id);
          }}
        >
          ✎
        </button>
        <button
          className="icon-btn"
          title={`Add ${food.name} — pick a store price`}
          onClick={(e) => {
            e.stopPropagation();
            setAnchor(e.currentTarget.getBoundingClientRect());
          }}
        >
          +
        </button>
      </div>
      {anchor && (
        <StorePicker
          food={food}
          anchor={anchor}
          cartStore={cartStore}
          onPick={(store) => {
            addItem(food.id, 'Meals', store);
            setAnchor(null);
          }}
          onClose={() => setAnchor(null)}
        />
      )}
    </div>
  );
}

export default function FoodLibrary({
  onEdit,
  onNew,
}: {
  onEdit: (id: string) => void;
  onNew: () => void;
}) {
  const foods = useAppStore((s) => s.foods);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<Category | 'all'>('all');

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return Object.values(foods)
      .filter((f) => (category === 'all' ? true : f.category === category))
      .filter((f) => (q ? f.name.toLowerCase().includes(q) : true))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [foods, search, category]);

  return (
    <div className="card">
      <h2>Food library</h2>
      <p className="sub">
        Hit + to pick which store's price to add at — or drag a food into your week to use the
        cart's store. Prices are estimates; ✎ to edit.
      </p>
      <div className="library-tools">
        <input
          type="search"
          placeholder="Search foods…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <button className="btn" onClick={onNew}>
          + New food
        </button>
      </div>
      <div className="chip-row" style={{ marginBottom: 12 }}>
        <button
          className={`chip${category === 'all' ? ' active' : ''}`}
          onClick={() => setCategory('all')}
        >
          All
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            className={`chip${category === c ? ' active' : ''}`}
            onClick={() => setCategory(c)}
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>
      <div className="food-grid">
        {visible.map((f) => (
          <FoodCard key={f.id} food={f} onEdit={onEdit} />
        ))}
        {visible.length === 0 && <p className="sub">No foods match — try another search.</p>}
      </div>
    </div>
  );
}
