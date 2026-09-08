import type { Food, Category, Macros, StoreId } from '../types';

// Serving sizes are the portion a label (or a normal plate) would call one serving —
// list quantities are counted in these, so they are what a step of "+1" adds.
//
// Macros are per 100g of the edible portion (USDA / label values) on the same basis as
// the weight you buy: meat and fish RAW, grains and pasta DRY, canned goods as packed
// (tuna drained, since the water is poured off). gramsPerUnit nets out inedible parts,
// so a pound of oranges is 331g of fruit.
//
// Prices are per purchase unit in USD, Los Angeles, August 2026. Trader Joe's figures
// marked with a checkmark below were taken from a published TJ price list; the rest of
// TJ and all of Target are estimates. All of it is editable in the app.
// TJ verified: salmon, tofu, bacon, spinach, potatoes, avocado, butter, olive oil,
// peanut butter, almonds.

type Row = [
  id: string,
  name: string,
  emoji: string,
  category: Category,
  unit: string,
  gramsPerUnit: number,
  serving: number,
  carbs: number,
  fat: number,
  protein: number,
  traderjoes: number,
  target: number,
  costco: number,
  albertsons: number,
  ralphs: number,
];

const rows: Row[] = [
  // Protein
  ['chicken-breast', 'Chicken breast', '🍗', 'protein', 'lb', 454, 113, 0, 2.6, 22.5, 6.49, 4.99, 3.99, 5.49, 5.29],
  ['chicken-thigh', 'Chicken thigh', '🍗', 'protein', 'lb', 454, 113, 0, 15, 18, 3.99, 3.49, 2.99, 4.29, 4.19],
  ['ground-beef', 'Ground beef 85%', '🥩', 'protein', 'lb', 454, 113, 0, 15, 18.6, 6.49, 5.99, 4.49, 5.99, 5.79],
  ['extra-lean-ground-beef', 'Extra lean ground beef', '🥩', 'protein', 'lb', 454, 113, 0, 5, 21, 6.99, 6.49, 5.99, 7.49, 7.29],
  ['ground-turkey', 'Ground turkey', '🦃', 'protein', 'lb', 454, 113, 0, 8, 19, 4.99, 4.99, 3.79, 4.99, 4.79],
  ['salmon', 'Salmon fillet', '🐟', 'protein', 'lb', 454, 113, 0, 13, 20, 9.99, 11.99, 8.99, 11.99, 10.99],
  ['eggs', 'Eggs', '🥚', 'protein', 'dozen', 600, 50, 0.7, 9.5, 12.6, 3.49, 2.99, 2.19, 3.99, 3.79],
  ['egg-whites', 'Egg whites', '🥚', 'protein', '16 oz carton', 454, 46, 0.7, 0.2, 11, 3.49, 3.79, 2.99, 4.49, 4.29],
  ['shrimp', 'Shrimp', '🦐', 'protein', 'lb', 454, 113, 0.2, 1.7, 20, 10.99, 9.99, 7.49, 10.99, 9.99],
  ['tofu', 'Tofu, firm', '🧊', 'protein', '14 oz block', 397, 85, 2.4, 5, 10, 1.99, 2.79, 2.49, 2.79, 2.69],
  ['canned-tuna', 'Canned tuna', '🐠', 'protein', '5 oz can', 113, 56, 0, 0.9, 23, 1.99, 1.29, 0.99, 1.49, 1.39],
  ['pork-chops', 'Pork chops', '🥓', 'protein', 'lb', 454, 113, 0, 7, 21, 5.99, 4.99, 3.99, 5.49, 5.29],
  ['deli-turkey', 'Deli turkey', '🥪', 'protein', '9 oz pack', 255, 56, 2.5, 1.5, 19, 5.49, 4.99, 3.36, 4.77, 4.49],
  ['bacon', 'Bacon', '🥓', 'protein', '12 oz pack', 340, 34, 0.4, 20, 15, 6.49, 5.99, 4.99, 6.49, 6.29],
  // Produce
  ['bananas', 'Bananas', '🍌', 'produce', 'banana', 118, 118, 23, 0.3, 1.1, 0.18, 0.15, 0.13, 0.21, 0.18],
  ['apples', 'Apples', '🍎', 'produce', 'lb', 454, 182, 14, 0.2, 0.3, 2.29, 1.99, 1.49, 2.29, 1.99],
  ['strawberries', 'Strawberries', '🍓', 'produce', '16 oz box', 454, 144, 7.7, 0.3, 0.7, 3.99, 3.99, 2.99, 4.49, 3.99],
  ['blueberries', 'Blueberries', '🫐', 'produce', 'pint', 340, 148, 14.5, 0.3, 0.7, 3.99, 4.49, 3.49, 4.99, 4.49],
  ['spinach', 'Spinach', '🥬', 'produce', '6 oz bag', 170, 85, 3.6, 0.4, 2.9, 2.29, 2.99, 1.38, 1.98, 1.80],
  ['broccoli', 'Broccoli', '🥦', 'produce', 'lb', 454, 91, 7, 0.4, 2.8, 2.49, 2.49, 1.49, 2.29, 1.99],
  ['carrots', 'Carrots', '🥕', 'produce', '2 lb bag', 907, 85, 9.6, 0.2, 0.9, 1.99, 2.19, 1.49, 2.19, 1.99],
  ['potatoes', 'Potatoes', '🥔', 'produce', '3 lb bag', 1361, 173, 17, 0.1, 2, 3.99, 3.99, 2.09, 2.99, 2.69],
  ['sweet-potatoes', 'Sweet potatoes', '🍠', 'produce', 'lb', 454, 130, 20, 0.1, 1.6, 1.49, 1.49, 0.99, 1.49, 1.39],
  ['onions', 'Onions', '🧅', 'produce', 'lb', 454, 110, 9.3, 0.1, 1.1, 1.49, 1.29, 0.79, 1.19, 1.09],
  ['avocados', 'Avocado', '🥑', 'produce', 'each', 136, 68, 8.5, 14.7, 2, 1.49, 1.49, 0.99, 1.79, 1.69],
  ['bell-peppers', 'Bell pepper', '🫑', 'produce', 'each', 119, 119, 6, 0.3, 1, 1.49, 1.49, 0.99, 1.49, 1.39],
  ['tomatoes', 'Tomatoes', '🍅', 'produce', 'lb', 454, 123, 3.9, 0.2, 0.9, 2.29, 1.99, 1.49, 2.29, 2.19],
  ['cucumbers', 'Cucumber', '🥒', 'produce', 'each', 300, 100, 3.6, 0.1, 0.7, 1.29, 0.99, 0.79, 1.19, 1.09],
  ['grapes', 'Grapes', '🍇', 'produce', 'lb', 454, 151, 18, 0.2, 0.7, 2.99, 2.99, 1.99, 2.99, 2.79],
  ['oranges', 'Oranges', '🍊', 'produce', 'lb', 331, 131, 12, 0.1, 0.9, 1.49, 1.79, 1.19, 1.69, 1.59],
  // Grains
  ['white-rice', 'White rice', '🍚', 'grains', '2 lb bag', 907, 45, 80, 0.6, 7, 3.49, 2.99, 1.99, 3.29, 2.99],
  ['brown-rice', 'Brown rice', '🍘', 'grains', '2 lb bag', 907, 45, 76, 2.7, 7.5, 3.49, 2.99, 2.29, 3.59, 3.29],
  ['oats', 'Rolled oats', '🥣', 'grains', '32 oz canister', 907, 40, 66, 7, 17, 2.99, 3.29, 3.04, 4.18, 4.03],
  ['pasta', 'Pasta', '🍝', 'grains', '16 oz box', 454, 56, 75, 1.5, 13, 1.29, 1.19, 0.99, 1.49, 1.39],
  ['bread', 'Whole wheat bread', '🍞', 'grains', 'loaf', 567, 43, 43, 4, 13, 2.99, 2.49, 2.49, 3.79, 3.69],
  ['tortillas', 'Flour tortillas', '🌮', 'grains', '10 count', 640, 64, 52, 7, 8, 2.79, 3.29, 2.49, 3.59, 3.49],
  ['quinoa', 'Quinoa', '🌾', 'grains', '16 oz bag', 454, 45, 64, 6, 14, 4.49, 4.29, 3.49, 4.99, 4.79],
  ['bagels', 'Bagels', '🥯', 'grains', '6 count', 600, 100, 53, 1.7, 10.5, 2.99, 2.99, 2.29, 3.29, 3.19],
  // Dairy
  ['milk', 'Milk 2%', '🥛', 'dairy', 'gallon', 3785, 244, 4.8, 2, 3.3, 4.29, 3.99, 3.29, 4.29, 4.19],
  ['greek-yogurt', 'Greek yogurt', '🍦', 'dairy', '32 oz tub', 907, 170, 3.6, 0.4, 10, 5.49, 4.99, 4.49, 5.99, 5.79],
  ['cheddar', 'Cheddar cheese', '🧀', 'dairy', '16 oz block', 454, 28, 1.3, 33, 25, 5.49, 5.29, 4.99, 6.49, 6.29],
  ['butter', 'Butter', '🧈', 'dairy', '16 oz', 454, 14, 0.1, 81, 0.9, 2.99, 4.29, 3.99, 5.49, 5.29],
  ['cottage-cheese', 'Cottage cheese', '🥛', 'dairy', '16 oz tub', 454, 113, 3.4, 4.3, 11, 2.99, 3.29, 2.20, 2.86, 2.80],
  ['mozzarella', 'Mozzarella, shredded', '🧀', 'dairy', '16 oz bag', 454, 28, 2.2, 22, 22, 4.99, 4.49, 3.99, 5.49, 5.29],
  ['cream-cheese', 'Cream cheese', '🥯', 'dairy', '8 oz', 227, 30, 4, 34, 6, 1.99, 2.29, 1.79, 2.79, 2.69],
  // Pantry
  ['olive-oil', 'Olive oil', '🫒', 'pantry', 'liter', 920, 14, 0, 100, 0, 10.99, 12.99, 11.98, 17.98, 16.98],
  ['peanut-butter', 'Peanut butter', '🥜', 'pantry', '16 oz jar', 454, 32, 22, 50, 22, 2.49, 2.49, 2.79, 3.99, 3.79],
  ['black-beans', 'Black beans', '🫘', 'pantry', '15 oz can', 425, 130, 14, 0.4, 5.4, 0.99, 0.99, 0.89, 1.39, 1.29],
  ['chickpeas', 'Chickpeas', '🫛', 'pantry', '15 oz can', 425, 130, 16, 1.7, 5.3, 0.99, 0.99, 0.89, 1.39, 1.29],
  ['almonds', 'Almonds', '🌰', 'pantry', '16 oz bag', 454, 28, 22, 50, 21, 5.49, 7.49, 5.99, 8.99, 8.49],
  ['honey', 'Honey', '🍯', 'pantry', '12 oz jar', 340, 21, 82, 0, 0.3, 3.99, 3.79, 3.49, 4.99, 4.79],
  ['salsa', 'Salsa', '🌶️', 'pantry', '16 oz jar', 454, 30, 7, 0.2, 1.5, 2.99, 2.79, 2.29, 3.29, 3.19],
  ['canned-tomatoes', 'Canned tomatoes', '🥫', 'pantry', '28 oz can', 794, 121, 4.1, 0.2, 0.9, 2.49, 1.99, 1.79, 2.59, 2.49],
  ['protein-powder', 'Whey protein', '💪', 'pantry', '2 lb tub', 907, 32, 8, 5, 75, 29.99, 34.99, 24.99, 32.99, 31.99],
  // Snacks
  ['tortilla-chips', 'Tortilla chips', '🟡', 'snacks', '13 oz bag', 369, 28, 66, 23, 7, 2.99, 2.79, 2.79, 3.99, 3.79],
  ['granola-bars', 'Granola bars', '🍫', 'snacks', '12 count', 300, 25, 70, 14, 4.5, 3.99, 4.29, 3.49, 4.99, 4.79],
  ['dark-chocolate', 'Dark chocolate', '🍫', 'snacks', '3.5 oz bar', 100, 34, 46, 43, 7.9, 2.29, 2.99, 1.99, 2.99, 2.89],
  ['popcorn', 'Popcorn kernels', '🍿', 'snacks', '30 oz jar', 850, 30, 78, 4.5, 12, 2.99, 3.79, 2.49, 3.29, 3.19],
  ['string-cheese', 'String cheese', '🧀', 'snacks', '12 count', 336, 28, 2, 21, 22, 4.49, 4.29, 3.99, 5.49, 5.29],
  ['hummus', 'Hummus', '🫓', 'snacks', '10 oz tub', 283, 30, 14, 18, 7, 3.49, 4.29, 2.99, 4.29, 4.19],
];

function toFood(row: Row): Food {
  const [id, name, emoji, category, unit, gramsPerUnit, serving, carbs, fat, protein, tj, tg, co, al, ra] = row;
  const macrosPer100g: Macros = { carbs, fat, protein };
  const prices: Record<StoreId, number> = { traderjoes: tj, target: tg, costco: co, albertsons: al, ralphs: ra };
  return { id, name, emoji, category, unit, gramsPerUnit, servingSize: serving, macrosPer100g, prices };
}

export const seedFoods: Record<string, Food> = Object.fromEntries(
  rows.map((row) => [row[0], toFood(row)]),
);
