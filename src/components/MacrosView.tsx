import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useMemo, useState } from 'react';
import { itemMacro } from '../lib/calc';
import { selectActiveBasket, useAppStore } from '../state/store';
import { foodColorSlots, useChartTheme } from '../theme';
import type { MacroKey } from '../types';
import { MACRO_KEYS } from '../types';
import FoodLibrary from './FoodLibrary';
import MacroDonut, { type DonutSlice, type MacroPeriod } from './MacroDonut';
import WeekList from './WeekList';

const MAX_SLICES = 5; // top foods per donut; the rest folds into "Other"
const DAYS_PER_WEEK = 7;

export default function MacrosView({
  onEdit,
  onNew,
}: {
  onEdit: (id: string) => void;
  onNew: () => void;
}) {
  const list = useAppStore((s) => selectActiveBasket(s).list);
  const foods = useAppStore((s) => s.foods);
  const targets = useAppStore((s) => s.settings.weeklyTargets);
  const setTargets = useAppStore((s) => s.setTargets);
  const addItem = useAppStore((s) => s.addItem);
  const moveItem = useAppStore((s) => s.moveItem);
  const theme = useChartTheme();

  const [dragged, setDragged] = useState<{ emoji: string; name: string } | null>(null);
  const [period, setPeriod] = useState<MacroPeriod>('daily');
  // Cart quantities represent a single day; weekly view scales that up by 7.
  const factor = period === 'weekly' ? DAYS_PER_WEEK : 1;
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const slots = useMemo(() => foodColorSlots(list), [list]);

  const donuts = useMemo(() => {
    const result = {} as Record<MacroKey, { slices: DonutSlice[]; total: number }>;
    for (const macro of MACRO_KEYS) {
      const byFood = new Map<string, number>();
      let total = 0;
      for (const item of list) {
        const food = foods[item.foodId];
        if (!food) continue;
        const g = itemMacro(food, item, macro);
        total += g;
        byFood.set(item.foodId, (byFood.get(item.foodId) ?? 0) + g);
      }
      const entries = [...byFood.entries()].filter(([, g]) => g >= 0.5);
      const colored = entries.filter(([id]) => slots.has(id)).sort((a, b) => b[1] - a[1]);
      const top = colored.slice(0, MAX_SLICES);
      const otherG =
        colored.slice(MAX_SLICES).reduce((sum, [, g]) => sum + g, 0) +
        entries.filter(([id]) => !slots.has(id)).reduce((sum, [, g]) => sum + g, 0);
      const slices: DonutSlice[] = top.map(([id, g]) => ({
        name: foods[id].name,
        emoji: foods[id].emoji,
        value: g,
        color: theme.categorical[slots.get(id)!],
      }));
      if (otherG >= 0.5) {
        slices.push({ name: 'Other foods', emoji: '🧺', value: otherG, color: theme.other });
      }
      result[macro] = { slices, total };
    }
    return result;
  }, [list, foods, slots, theme]);

  const legendFoods = useMemo(
    () =>
      [...slots.entries()]
        .filter(([id]) => foods[id])
        .map(([id, slot]) => ({ food: foods[id], color: theme.categorical[slot] })),
    [slots, foods, theme],
  );
  const legendHasOther = MACRO_KEYS.some((m) =>
    donuts[m].slices.some((s) => s.color === theme.other),
  );

  function handleDragStart(e: DragStartEvent) {
    const data = e.active.data.current;
    if (data?.type === 'food') {
      const f = foods[data.foodId as string];
      if (f) setDragged({ emoji: f.emoji, name: f.name });
    } else {
      const item = list.find((i) => i.id === e.active.id);
      const f = item ? foods[item.foodId] : undefined;
      if (f) setDragged({ emoji: f.emoji, name: f.name });
    }
  }

  function handleDragEnd(e: DragEndEvent) {
    setDragged(null);
    const { active, over } = e;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    const overGroup = overId.startsWith('group:')
      ? overId.slice(6)
      : list.find((i) => i.id === overId)?.group;

    if (activeId.startsWith('lib:')) {
      addItem(activeId.slice(4), overGroup ?? 'Meals');
    } else if (overId.startsWith('group:')) {
      moveItem(activeId, { group: overId.slice(6) });
    } else if (overId !== activeId) {
      moveItem(activeId, { itemId: overId });
    }
  }

  return (
    <div>
      <div className="filter-row">
        <span className="label">Macro totals</span>
        <div className="period-toggle">
          <button
            className={period === 'weekly' ? 'active' : ''}
            onClick={() => setPeriod('weekly')}
          >
            Weekly
          </button>
          <button className={period === 'daily' ? 'active' : ''} onClick={() => setPeriod('daily')}>
            Daily
          </button>
        </div>
      </div>
      <div className="donut-row">
        {MACRO_KEYS.map((macro) => {
          const { slices, total } = donuts[macro];
          const scaledSlices =
            factor === 1 ? slices : slices.map((s) => ({ ...s, value: s.value * factor }));
          return (
            <MacroDonut
              key={macro}
              macro={macro}
              period={period}
              slices={scaledSlices}
              totalG={total * factor}
              targetG={(targets[macro] / DAYS_PER_WEEK) * factor}
              onTargetChange={(g) => setTargets({ [macro]: (g * DAYS_PER_WEEK) / factor })}
            />
          );
        })}
      </div>
      {(legendFoods.length > 0 || legendHasOther) && (
        <div className="food-legend">
          {legendFoods.map(({ food, color }) => (
            <span key={food.id} className="key">
              <span className="swatch" style={{ background: color }} />
              {food.emoji} {food.name}
            </span>
          ))}
          {legendHasOther && (
            <span className="key">
              <span className="swatch" style={{ background: theme.other }} />
              🧺 Other foods
            </span>
          )}
        </div>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDragged(null)}
      >
        <div className="planner">
          <FoodLibrary onEdit={onEdit} onNew={onNew} />
          <WeekList />
        </div>
        <DragOverlay>
          {dragged && (
            <div className="drag-overlay-card">
              <span>{dragged.emoji}</span> {dragged.name}
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
