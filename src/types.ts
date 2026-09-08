export type StoreId = 'traderjoes' | 'target' | 'costco' | 'albertsons' | 'ralphs';

export const STORE_IDS: StoreId[] = ['traderjoes', 'target', 'costco', 'albertsons', 'ralphs'];

export const STORE_NAMES: Record<StoreId, string> = {
  traderjoes: "Trader Joe's",
  target: 'Target',
  costco: 'Costco',
  albertsons: 'Albertsons',
  ralphs: 'Ralphs',
};

export const STORE_SHORT: Record<StoreId, string> = {
  traderjoes: 'TJ',
  target: 'Tgt',
  costco: 'Cost',
  albertsons: 'Alb',
  ralphs: 'Rlp',
};

export type StoreChoice = StoreId | 'cheapest';

export type Category = 'protein' | 'produce' | 'grains' | 'dairy' | 'pantry' | 'snacks';

export const CATEGORIES: Category[] = ['protein', 'produce', 'grains', 'dairy', 'pantry', 'snacks'];

export const CATEGORY_LABELS: Record<Category, string> = {
  protein: 'Protein',
  produce: 'Produce',
  grains: 'Grains',
  dairy: 'Dairy',
  pantry: 'Pantry',
  snacks: 'Snacks',
};

export interface Macros {
  carbs: number;
  fat: number;
  protein: number;
}

export type MacroKey = keyof Macros;

export const MACRO_KEYS: MacroKey[] = ['carbs', 'fat', 'protein'];

export const MACRO_LABELS: Record<MacroKey, string> = {
  carbs: 'Carbs',
  fat: 'Fats',
  protein: 'Protein',
};

export interface Food {
  id: string;
  name: string;
  emoji: string;
  category: Category;
  /** What one purchase unit is, e.g. "banana", "lb", "dozen" */
  unit: string;
  /** Edible grams in one purchase unit */
  gramsPerUnit: number;
  /**
   * Macros are always stored per 100g so foods stay comparable regardless of how a
   * label chooses to portion them. The editor converts label values on the way in.
   */
  macrosPer100g: Macros;
  /**
   * Grams in one serving. List quantities are counted in servings, and label-style
   * macro entry converts against this. Unset falls back to DEFAULT_SERVING_GRAMS.
   */
  servingSize?: number;
  /** Price per purchase unit, per store */
  prices: Record<StoreId, number>;
  isCustom?: boolean;
}

export interface ListItem {
  id: string;
  foodId: string;
  /** Number of servings (see `Food.servingSize`) */
  servings: number;
  group: string;
  /** Price this item at a specific store, ignoring the cart-wide choice. Unset = follow the cart. */
  store?: StoreChoice;
}

/** A named weekly food combination. Users keep several and switch between them. */
export interface Basket {
  id: string;
  name: string;
  list: ListItem[];
}

export type BudgetPeriod = 'daily' | 'weekly' | 'monthly';

export interface Settings {
  /** Weekly gram targets per macro */
  weeklyTargets: Macros;
  budget: { amount: number; period: BudgetPeriod };
  store: StoreChoice;
}

export const GROUPS = ['Meals', 'Snacks', 'Staples'] as const;
