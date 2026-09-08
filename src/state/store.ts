import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Basket, BudgetPeriod, Food, ListItem, Macros, Settings, StoreChoice } from '../types';
import { seedFoods } from '../data/seedFoods';
import { servingGrams } from '../lib/calc';

/**
 * Bump when the seeded food numbers are corrected. A save carrying an older revision
 * drops its copies of the seed foods and takes the new ones (custom foods are kept),
 * so fixes to macros or prices actually reach people who already have a save.
 */
const SEED_REV = 2;

interface AppState {
  foods: Record<string, Food>;
  baskets: Basket[];
  activeBasketId: string;
  settings: Settings;
  /** Which revision of the seed food data this state was built from. */
  seedRev: number;

  addItem: (foodId: string, group?: string, store?: StoreChoice) => void;
  removeItem: (itemId: string) => void;
  setServings: (itemId: string, servings: number) => void;
  /** Pin a list item to one store's price, or pass undefined to follow the cart-wide choice. */
  setItemStore: (itemId: string, store: StoreChoice | undefined) => void;
  /** Move a list item next to another item, or to the end of a group. */
  moveItem: (itemId: string, target: { itemId: string } | { group: string }) => void;
  upsertFood: (food: Food) => void;
  deleteFood: (foodId: string) => void;
  setTargets: (targets: Partial<Macros>) => void;
  setBudget: (amount: number, period: BudgetPeriod) => void;
  setStore: (store: StoreChoice) => void;

  setActiveBasket: (id: string) => void;
  addBasket: (opts: { name: string; from: 'empty' | 'active' }) => void;
  renameBasket: (id: string, name: string) => void;
  deleteBasket: (id: string) => void;
}

/** Read the active basket, falling back to the first if the id ever dangles. */
export const selectActiveBasket = (s: AppState): Basket =>
  s.baskets.find((b) => b.id === s.activeBasketId) ?? s.baskets[0];

const defaultSettings: Settings = {
  weeklyTargets: { carbs: 1750, fat: 490, protein: 1050 },
  budget: { amount: 20, period: 'daily' },
  store: 'traderjoes',
};

// A small starter cart (one day of eating) so the dashboard has something to show on first launch.
const starterList: ListItem[] = [
  { id: 'starter-1', foodId: 'chicken-breast', servings: 2, group: 'Meals' }, // ~226g
  { id: 'starter-2', foodId: 'white-rice', servings: 4, group: 'Meals' }, // 180g dry
  { id: 'starter-3', foodId: 'broccoli', servings: 2, group: 'Meals' }, // 182g
  { id: 'starter-4', foodId: 'eggs', servings: 2, group: 'Staples' }, // 2 eggs
  { id: 'starter-5', foodId: 'greek-yogurt', servings: 1, group: 'Snacks' }, // 170g
  { id: 'starter-6', foodId: 'bananas', servings: 1, group: 'Snacks' }, // 1 banana
];

const starterBasketId = 'basket-a';

const defaultBaskets: Basket[] = [{ id: starterBasketId, name: 'Basket A', list: starterList }];

/** Immutably replace the active basket's list via `fn`. */
function updateActiveList(s: AppState, fn: (list: ListItem[]) => ListItem[]): Partial<AppState> {
  return {
    baskets: s.baskets.map((b) => (b.id === s.activeBasketId ? { ...b, list: fn(b.list) } : b)),
  };
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      foods: seedFoods,
      baskets: defaultBaskets,
      activeBasketId: starterBasketId,
      settings: defaultSettings,
      seedRev: SEED_REV,

      addItem: (foodId, group = 'Meals', store) =>
        set((s) =>
          updateActiveList(s, (list) => [
            ...list,
            { id: crypto.randomUUID(), foodId, servings: 1, group, ...(store ? { store } : {}) },
          ]),
        ),

      removeItem: (itemId) =>
        set((s) => updateActiveList(s, (list) => list.filter((i) => i.id !== itemId))),

      setItemStore: (itemId, store) =>
        set((s) =>
          updateActiveList(s, (list) =>
            list.map((i) => {
              if (i.id !== itemId) return i;
              const { store: _drop, ...rest } = i;
              return store ? { ...rest, store } : rest;
            }),
          ),
        ),

      setServings: (itemId, servings) =>
        set((s) =>
          updateActiveList(s, (list) =>
            servings <= 0
              ? list.filter((i) => i.id !== itemId)
              : list.map((i) => (i.id === itemId ? { ...i, servings } : i)),
          ),
        ),

      moveItem: (itemId, target) =>
        set((s) =>
          updateActiveList(s, (list) => {
            const moving = list.find((i) => i.id === itemId);
            if (!moving) return list;
            const rest = list.filter((i) => i.id !== itemId);
            if ('group' in target) {
              return [...rest, { ...moving, group: target.group }];
            }
            const overIndex = rest.findIndex((i) => i.id === target.itemId);
            if (overIndex === -1) return list;
            const overGroup = rest[overIndex].group;
            const next = [...rest];
            next.splice(overIndex, 0, { ...moving, group: overGroup });
            return next;
          }),
        ),

      upsertFood: (food) => set((s) => ({ foods: { ...s.foods, [food.id]: food } })),

      deleteFood: (foodId) =>
        set((s) => {
          const foods = { ...s.foods };
          delete foods[foodId];
          return {
            foods,
            baskets: s.baskets.map((b) => ({
              ...b,
              list: b.list.filter((i) => i.foodId !== foodId),
            })),
          };
        }),

      setTargets: (targets) =>
        set((s) => ({
          settings: { ...s.settings, weeklyTargets: { ...s.settings.weeklyTargets, ...targets } },
        })),

      setBudget: (amount, period) =>
        set((s) => ({ settings: { ...s.settings, budget: { amount, period } } })),

      setStore: (store) => set((s) => ({ settings: { ...s.settings, store } })),

      setActiveBasket: (id) =>
        set((s) => (s.baskets.some((b) => b.id === id) ? { activeBasketId: id } : s)),

      addBasket: ({ name, from }) =>
        set((s) => {
          const id = crypto.randomUUID();
          const source = from === 'active' ? selectActiveBasket(s)?.list ?? [] : [];
          // Fresh item ids so dnd-kit never sees a duplicate across baskets.
          const list = source.map((i) => ({ ...i, id: crypto.randomUUID() }));
          return { baskets: [...s.baskets, { id, name, list }], activeBasketId: id };
        }),

      renameBasket: (id, name) =>
        set((s) => ({ baskets: s.baskets.map((b) => (b.id === id ? { ...b, name } : b)) })),

      deleteBasket: (id) =>
        set((s) => {
          if (s.baskets.length <= 1) return s; // never delete the last basket
          const baskets = s.baskets.filter((b) => b.id !== id);
          const activeBasketId = s.activeBasketId === id ? baskets[0].id : s.activeBasketId;
          return { baskets, activeBasketId };
        }),
    }),
    {
      name: 'grocery-ceo-v1',
      // Keep user edits, but let newly seeded foods appear for returning users, and
      // migrate pre-baskets saves (which stored a single `list`) into one basket.
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<AppState> & { list?: ListItem[] };

        // Repair persisted foods that predate the current schema so an old save can't
        // crash the app. A valid food has both `gramsPerUnit` and `macrosPer100g`;
        // otherwise fall back to the seed (known ids) or a safe 100g basis (custom foods).
        // An out-of-date save keeps only its custom foods; the seeded ones come back
        // fresh so corrected macros and prices land.
        const staleSeed = p.seedRev !== SEED_REV;
        const foods: Record<string, Food> = { ...current.foods };
        for (const [id, raw] of Object.entries(p.foods ?? {})) {
          const f = raw as Partial<Food> & { macrosPerUnit?: Macros };
          if (staleSeed && current.foods[id]) {
            foods[id] = current.foods[id];
          } else if (f.macrosPer100g && typeof f.gramsPerUnit === 'number') {
            // Saves from before servings existed carry no serving size; take the seed's
            // when there is one, so quantities land on real portions instead of 100g.
            foods[id] = { ...(f as Food), servingSize: f.servingSize ?? current.foods[id]?.servingSize };
          } else if (current.foods[id]) {
            foods[id] = current.foods[id]; // seed food — drop the stale persisted copy
          } else if (f.macrosPerUnit) {
            // Legacy per-unit custom food: a 100g basis reproduces the same macro math.
            foods[id] = {
              id: f.id ?? id,
              name: f.name ?? id,
              emoji: f.emoji ?? '🍽️',
              category: f.category ?? 'pantry',
              unit: f.unit ?? 'each',
              gramsPerUnit: 100,
              macrosPer100g: f.macrosPerUnit,
              prices: f.prices ?? { traderjoes: 0, target: 0, costco: 0, albertsons: 0, ralphs: 0 },
              isCustom: true,
            };
          }
        }

        /**
         * Items used to be counted in purchase units. Re-express an old `quantity` as
         * servings of the same food so a returning cart keeps the exact grams it had.
         */
        const migrateList = (list: ListItem[]): ListItem[] =>
          list.map((raw) => {
            const item = raw as ListItem & { quantity?: number };
            if (typeof item.servings === 'number') return item;
            const { quantity, ...rest } = item;
            const food = foods[item.foodId];
            const grams = (quantity ?? 1) * (food?.gramsPerUnit ?? 100);
            return { ...rest, servings: food ? grams / servingGrams(food) : (quantity ?? 1) };
          });

        let baskets: Basket[];
        let activeBasketId: string;
        if (p.baskets && p.baskets.length > 0) {
          baskets = p.baskets.map((b) => ({ ...b, list: migrateList(b.list ?? []) }));
          activeBasketId = p.baskets.some((b) => b.id === p.activeBasketId)
            ? (p.activeBasketId as string)
            : p.baskets[0].id;
        } else if (p.list) {
          baskets = [{ id: starterBasketId, name: 'Basket A', list: migrateList(p.list) }];
          activeBasketId = starterBasketId;
        } else {
          baskets = current.baskets;
          activeBasketId = current.activeBasketId;
        }

        return {
          ...current,
          ...p,
          foods,
          seedRev: SEED_REV,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          baskets,
          activeBasketId,
        };
      },
    },
  ),
);
