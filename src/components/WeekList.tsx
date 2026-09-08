import { useDndContext, useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  fmtCount,
  fmtGrams,
  fmtUSD,
  itemCost,
  itemGrams,
  itemStore,
  itemUnits,
  resolveStore,
  servingGrams,
} from '../lib/calc';
import { selectActiveBasket, useAppStore } from '../state/store';
import type { Food, ListItem, StoreChoice } from '../types';
import { GROUPS, STORE_IDS, STORE_NAMES, STORE_SHORT } from '../types';

function ItemRow({ item, food }: { item: ListItem; food: Food }) {
  const setServings = useAppStore((s) => s.setServings);
  const removeItem = useAppStore((s) => s.removeItem);
  const setItemStore = useAppStore((s) => s.setItemStore);
  const store = useAppStore((s) => s.settings.store);
  const pricedAt = resolveStore(food, itemStore(item, store));
  // How the servings measure up against one purchase unit — the bar fills as the cart
  // approaches a whole package, so "3 servings" reads as "most of a bag" at a glance.
  const units = itemUnits(food, item);
  const servingsPerUnit = food.gramsPerUnit / servingGrams(food);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    data: { type: 'item' },
  });

  return (
    <div
      ref={setNodeRef}
      className={`list-item${isDragging ? ' dragging' : ''}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <span className="grip" {...listeners} {...attributes} title="Drag to reorder">
        ⠿
      </span>
      <span className="li-emoji">{food.emoji}</span>
      <span className="li-name">
        {food.name}
        <span className="li-detail">
          {fmtGrams(servingGrams(food))} serving · {fmtGrams(itemGrams(food, item))}
        </span>
      </span>
      <span className="stepper">
        <button
          onClick={() => setServings(item.id, Math.ceil(item.servings) - 1)}
          title="One serving less"
        >
          −
        </button>
        <span className="qty" title={`${fmtCount(item.servings)} servings`}>
          {fmtCount(item.servings)}
        </span>
        <button
          onClick={() => setServings(item.id, Math.floor(item.servings) + 1)}
          title="One serving more"
        >
          +
        </button>
      </span>
      <span
        className={`unit-meter${units > 1 ? ' over' : ''}`}
        title={`${fmtCount(units)} × ${food.unit} — one ${food.unit} is ${fmtCount(
          servingsPerUnit,
          1,
        )} servings`}
      >
        <span className="unit-bar">
          <i style={{ width: `${Math.min(units, 1) * 100}%` }} />
        </span>
        <span className="unit-label">
          {fmtCount(units)} × {food.unit}
        </span>
      </span>
      <select
        className={`store-select${item.store ? ' pinned' : ''}`}
        value={item.store ?? 'cart'}
        title={`Priced at ${STORE_NAMES[pricedAt]}${item.store ? '' : ' (following the cart)'}`}
        aria-label={`Store price for ${food.name}`}
        onChange={(e) => {
          const v = e.target.value;
          setItemStore(item.id, v === 'cart' ? undefined : (v as StoreChoice));
        }}
      >
        <option value="cart">Cart · {STORE_SHORT[pricedAt]}</option>
        {STORE_IDS.map((s) => (
          <option key={s} value={s}>
            {STORE_NAMES[s]}
          </option>
        ))}
        <option value="cheapest">Cheapest</option>
      </select>
      <span className="li-cost">{fmtUSD(itemCost(food, item, store))}</span>
      <button className="remove" onClick={() => removeItem(item.id)} title="Remove">
        ×
      </button>
    </div>
  );
}

function Group({ name, items, foods }: { name: string; items: ListItem[]; foods: Record<string, Food> }) {
  const { setNodeRef, isOver } = useDroppable({ id: `group:${name}`, data: { type: 'group' } });
  // Also light up when hovering over one of this group's items, not just its empty space
  const { over, active } = useDndContext();
  const overItem = !!over && items.some((i) => i.id === over.id && i.id !== active?.id);
  return (
    <div ref={setNodeRef} className={`group${isOver || overItem ? ' drop-target' : ''}`}>
      <h3>{name}</h3>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        {items.map((item) =>
          foods[item.foodId] ? <ItemRow key={item.id} item={item} food={foods[item.foodId]} /> : null,
        )}
      </SortableContext>
      {items.length === 0 && <div className="empty-hint">Drop foods here</div>}
    </div>
  );
}

export default function WeekList() {
  const basket = useAppStore(selectActiveBasket);
  const foods = useAppStore((s) => s.foods);
  const list = basket.list;

  return (
    <div className="card">
      <h2>{basket.name}</h2>
      <p className="sub">
        Everything you plan to eat in a day. Drag between groups; quantities are servings, and the
        bar shows how much of one purchase unit that adds up to.
      </p>
      {GROUPS.map((g) => (
        <Group key={g} name={g} items={list.filter((i) => i.group === g)} foods={foods} />
      ))}
    </div>
  );
}
