import { useState } from 'react';
import { DEFAULT_SERVING_GRAMS } from '../lib/calc';
import { useAppStore } from '../state/store';
import type { Category, Food, MacroKey, Macros } from '../types';
import { CATEGORIES, CATEGORY_LABELS, MACRO_KEYS, STORE_IDS, STORE_NAMES } from '../types';

/** How the user is typing macros in. Storage is always per 100g. */
type Basis = 'serving' | '100g';

const MACRO_FIELD_LABELS: Record<MacroKey, string> = {
  carbs: 'Carbs (g)',
  fat: 'Fat (g)',
  protein: 'Protein (g)',
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Convert the numbers currently on screen into the canonical per-100g basis. */
function toPer100g(input: Macros, basis: Basis, serving: number): Macros {
  if (basis === '100g' || serving <= 0) return { ...input };
  const factor = 100 / serving;
  return {
    carbs: input.carbs * factor,
    fat: input.fat * factor,
    protein: input.protein * factor,
  };
}

/** Convert canonical per-100g values back into the basis being displayed. */
function fromPer100g(per100g: Macros, basis: Basis, serving: number): Macros {
  if (basis === '100g' || serving <= 0) return { ...per100g };
  const factor = serving / 100;
  return {
    carbs: round2(per100g.carbs * factor),
    fat: round2(per100g.fat * factor),
    protein: round2(per100g.protein * factor),
  };
}

const emptyFood = (): Food => ({
  id: `custom-${crypto.randomUUID().slice(0, 8)}`,
  name: '',
  emoji: '🍽️',
  category: 'pantry',
  unit: 'each',
  gramsPerUnit: 100,
  servingSize: 100,
  macrosPer100g: { carbs: 0, fat: 0, protein: 0 },
  prices: { traderjoes: 0, target: 0, costco: 0, albertsons: 0, ralphs: 0 },
  isCustom: true,
});

export default function FoodEditor({
  foodId,
  onClose,
}: {
  foodId: string | 'new';
  onClose: () => void;
}) {
  const foods = useAppStore((s) => s.foods);
  const upsertFood = useAppStore((s) => s.upsertFood);
  const deleteFood = useAppStore((s) => s.deleteFood);
  const [draft, setDraft] = useState<Food>(() =>
    foodId === 'new' ? emptyFood() : structuredClone(foods[foodId]),
  );

  const isNew = foodId === 'new';
  const [serving, setServing] = useState(() => draft.servingSize ?? DEFAULT_SERVING_GRAMS);
  // Every food carries a serving size now, so open on the basis a label prints; per-100g
  // is one click away for anyone copying a USDA-style table instead.
  const [basis, setBasis] = useState<Basis>('serving');
  // The macro inputs live in the displayed basis; `draft.macrosPer100g` stays canonical.
  // Keeping them separate stops a per-serving round trip from smearing float dust into
  // the boxes the user is typing in.
  const [macroInput, setMacroInput] = useState<Macros>(() =>
    fromPer100g(draft.macrosPer100g, 'serving', draft.servingSize ?? DEFAULT_SERVING_GRAMS),
  );

  const num = (v: string) => Math.max(0, Number(v) || 0);
  // A serving size is always needed now: list quantities are counted in servings.
  const servingMissing = serving <= 0;

  function setMacro(key: MacroKey, value: number) {
    const next = { ...macroInput, [key]: value };
    setMacroInput(next);
    setDraft((d) => ({ ...d, macrosPer100g: toPer100g(next, basis, serving) }));
  }

  function setServingSize(grams: number) {
    setServing(grams);
    setDraft((d) => ({ ...d, macrosPer100g: toPer100g(macroInput, basis, grams) }));
  }

  function switchBasis(next: Basis) {
    if (next === basis) return;
    setBasis(next);
    setMacroInput(fromPer100g(draft.macrosPer100g, next, serving));
  }

  function save() {
    if (!draft.name.trim() || servingMissing) return;
    const per100g = toPer100g(macroInput, basis, serving);
    upsertFood({ ...draft, name: draft.name.trim(), macrosPer100g: per100g, servingSize: serving });
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{isNew ? 'New food' : `Edit ${draft.name}`}</h2>
        <div className="form-grid">
          <div className="field">
            <label>Emoji</label>
            <input
              value={draft.emoji}
              onChange={(e) => setDraft({ ...draft, emoji: e.target.value })}
            />
          </div>
          <div className="field wide">
            <label>Name</label>
            <input
              value={draft.name}
              placeholder="e.g. Rotisserie chicken"
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Category</label>
            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value as Category })}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>Purchase unit</label>
            <input
              value={draft.unit}
              placeholder="banana, lb, dozen"
              onChange={(e) => setDraft({ ...draft, unit: e.target.value })}
            />
          </div>
          <div className="field">
            <label>Grams per unit</label>
            <input
              type="number"
              min={1}
              value={draft.gramsPerUnit}
              onChange={(e) => setDraft({ ...draft, gramsPerUnit: num(e.target.value) })}
            />
          </div>
          <div className="field">
            <label>Serving size (g)</label>
            <input
              type="number"
              min={1}
              step={1}
              value={serving || ''}
              placeholder="e.g. 170"
              onChange={(e) => setServingSize(num(e.target.value))}
            />
          </div>
        </div>
        {servingMissing ? (
          <p className="sub hint warn">
            Enter the serving size in grams — cart quantities are counted in servings.
          </p>
        ) : (
          <p className="sub hint">
            One {draft.unit || 'unit'} is{' '}
            {round2((draft.gramsPerUnit || 0) / serving).toLocaleString('en-US')} servings.
          </p>
        )}

        <div className="form-section">Macros</div>
        <div className="macro-basis">
          <div className="period-toggle">
            <button
              className={basis === 'serving' ? 'active' : ''}
              onClick={() => switchBasis('serving')}
            >
              Per serving
            </button>
            <button className={basis === '100g' ? 'active' : ''} onClick={() => switchBasis('100g')}>
              Per 100g
            </button>
          </div>
          {basis === 'serving' && !servingMissing && (
            <span className="sub serving-note">per {serving}g serving</span>
          )}
        </div>
        <div className="form-grid">
          {MACRO_KEYS.map((m) => (
            <div key={m} className="field">
              <label>{MACRO_FIELD_LABELS[m]}</label>
              <input
                type="number"
                min={0}
                step={0.1}
                value={macroInput[m]}
                onChange={(e) => setMacro(m, num(e.target.value))}
              />
            </div>
          ))}
        </div>
        {basis === 'serving' && !servingMissing && (
          <p className="sub hint">
            Copy the label as printed. Stored as {round2(draft.macrosPer100g.carbs)}g carbs ·{' '}
            {round2(draft.macrosPer100g.fat)}g fat · {round2(draft.macrosPer100g.protein)}g protein
            per 100g.
          </p>
        )}

        <div className="form-section">Price per {draft.unit || 'unit'}</div>
        <div className="form-grid">
          {STORE_IDS.map((s) => (
            <div key={s} className="field">
              <label>{STORE_NAMES[s]}</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={draft.prices[s]}
                onChange={(e) =>
                  setDraft({ ...draft, prices: { ...draft.prices, [s]: num(e.target.value) } })
                }
              />
            </div>
          ))}
        </div>

        <div className="modal-actions">
          {!isNew && draft.isCustom && (
            <button
              className="btn danger"
              onClick={() => {
                deleteFood(draft.id);
                onClose();
              }}
            >
              Delete
            </button>
          )}
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn primary"
            onClick={save}
            disabled={!draft.name.trim() || servingMissing}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
