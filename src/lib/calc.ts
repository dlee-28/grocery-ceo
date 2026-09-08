import type { BudgetPeriod, Food, ListItem, MacroKey, Macros, StoreChoice, StoreId } from '../types';
import { STORE_IDS } from '../types';

export const DAYS_PER_WEEK = 7;
export const DAYS_PER_MONTH = 30.4375; // 365.25 / 12

/** Serving size for foods that never got one — a round 100g basis. */
export const DEFAULT_SERVING_GRAMS = 100;

/** Grams in one serving of this food. */
export function servingGrams(food: Food): number {
  return food.servingSize && food.servingSize > 0 ? food.servingSize : DEFAULT_SERVING_GRAMS;
}

export function itemGrams(food: Food, item: ListItem): number {
  return servingGrams(food) * item.servings;
}

/**
 * How many purchase units the servings add up to. Prices are per unit, so every cost
 * goes through here, and the list shows it as "how much of a package is this".
 */
export function itemUnits(food: Food, item: ListItem): number {
  return itemGrams(food, item) / food.gramsPerUnit;
}

export function itemMacro(food: Food, item: ListItem, key: MacroKey): number {
  return (itemGrams(food, item) * food.macrosPer100g[key]) / 100;
}

export function cheapestStore(food: Food): StoreId {
  return STORE_IDS.reduce((best, s) => (food.prices[s] < food.prices[best] ? s : best), STORE_IDS[0]);
}

/** The concrete store a choice lands on for this food. */
export function resolveStore(food: Food, store: StoreChoice): StoreId {
  return store === 'cheapest' ? cheapestStore(food) : store;
}

export function unitPrice(food: Food, store: StoreChoice): number {
  return food.prices[resolveStore(food, store)];
}

/** An item pinned to a store keeps that price; otherwise it follows the cart-wide choice. */
export function itemStore(item: ListItem, store: StoreChoice): StoreChoice {
  return item.store ?? store;
}

export function itemCost(food: Food, item: ListItem, store: StoreChoice): number {
  return unitPrice(food, itemStore(item, store)) * itemUnits(food, item);
}

export interface Totals {
  macros: Macros;
  cost: number;
}

/** Cart quantities represent a single day, so these totals are per-day. */
export function cartTotals(
  list: ListItem[],
  foods: Record<string, Food>,
  store: StoreChoice,
): Totals {
  const macros: Macros = { carbs: 0, fat: 0, protein: 0 };
  let cost = 0;
  for (const item of list) {
    const food = foods[item.foodId];
    if (!food) continue;
    macros.carbs += itemMacro(food, item, 'carbs');
    macros.fat += itemMacro(food, item, 'fat');
    macros.protein += itemMacro(food, item, 'protein');
    cost += itemCost(food, item, store);
  }
  return { macros, cost };
}

function daysIn(period: BudgetPeriod): number {
  return period === 'daily' ? 1 : period === 'weekly' ? DAYS_PER_WEEK : DAYS_PER_MONTH;
}

/** Convert a per-day value to the given display period. */
export function dailyToPeriod(dailyValue: number, period: BudgetPeriod): number {
  return dailyValue * daysIn(period);
}

/** The budget amount expressed in the given display period. */
export function budgetInPeriod(
  budget: { amount: number; period: BudgetPeriod },
  viewPeriod: BudgetPeriod,
): number {
  if (budget.period === viewPeriod) return budget.amount;
  const perDay = budget.amount / daysIn(budget.period);
  return perDay * daysIn(viewPeriod);
}

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const usdWhole = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

export function fmtUSD(value: number): string {
  return usd.format(value);
}

export function fmtUSDWhole(value: number): string {
  return usdWhole.format(value);
}

/** Trim a count to at most `places` decimals without leaving trailing zeros: 1.50 -> "1.5". */
export function fmtCount(value: number, places = 2): string {
  return String(Number(value.toFixed(places)));
}

export function fmtGrams(value: number): string {
  return `${Math.round(value).toLocaleString('en-US')}g`;
}
