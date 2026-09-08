import { useState } from 'react';
import { selectActiveBasket, useAppStore } from '../state/store';
import type { Basket } from '../types';

/** Next unused "Basket X" letter as a create-time default name. */
function suggestName(baskets: Basket[]): string {
  for (let i = 0; i < 26; i++) {
    const name = `Basket ${String.fromCharCode(65 + i)}`;
    if (!baskets.some((b) => b.name === name)) return name;
  }
  return `Basket ${baskets.length + 1}`;
}

type ModalState = { mode: 'create' } | { mode: 'edit'; basket: Basket } | null;

export default function BasketBar() {
  const baskets = useAppStore((s) => s.baskets);
  const activeId = useAppStore((s) => selectActiveBasket(s).id);
  const setActiveBasket = useAppStore((s) => s.setActiveBasket);

  const [modal, setModal] = useState<ModalState>(null);

  return (
    <div className="filter-row basket-bar">
      <span className="label">Basket</span>
      <div className="chip-row">
        {baskets.map((b) => (
          <div key={b.id} className={`basket-chip${b.id === activeId ? ' active' : ''}`}>
            <button className="basket-select" onClick={() => setActiveBasket(b.id)}>
              {b.name}
            </button>
            {b.id === activeId && (
              <button
                className="basket-edit"
                title="Rename or delete this basket"
                aria-label={`Edit ${b.name}`}
                onClick={() => setModal({ mode: 'edit', basket: b })}
              >
                ✎
              </button>
            )}
          </div>
        ))}
        <button className="chip basket-new" onClick={() => setModal({ mode: 'create' })}>
          + New basket
        </button>
      </div>

      {modal && <BasketModal state={modal} onClose={() => setModal(null)} />}
    </div>
  );
}

function BasketModal({ state, onClose }: { state: Exclude<ModalState, null>; onClose: () => void }) {
  const baskets = useAppStore((s) => s.baskets);
  const addBasket = useAppStore((s) => s.addBasket);
  const renameBasket = useAppStore((s) => s.renameBasket);
  const deleteBasket = useAppStore((s) => s.deleteBasket);

  const isCreate = state.mode === 'create';
  const [name, setName] = useState(isCreate ? suggestName(baskets) : state.basket.name);
  const [from, setFrom] = useState<'empty' | 'active'>('active');

  const canDelete = baskets.length > 1;

  function submit() {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (isCreate) {
      addBasket({ name: trimmed, from });
    } else {
      renameBasket(state.basket.id, trimmed);
    }
    onClose();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal basket-modal" onClick={(e) => e.stopPropagation()}>
        <h2>{isCreate ? 'New basket' : 'Edit basket'}</h2>

        <div className="field">
          <label>Name</label>
          <input
            autoFocus
            value={name}
            placeholder="e.g. High-protein week"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </div>

        {isCreate && (
          <>
            <div className="form-section">Start from</div>
            <div className="period-toggle basket-from">
              <button
                className={from === 'empty' ? 'active' : ''}
                onClick={() => setFrom('empty')}
              >
                Empty basket
              </button>
              <button
                className={from === 'active' ? 'active' : ''}
                onClick={() => setFrom('active')}
              >
                Duplicate current
              </button>
            </div>
          </>
        )}

        <div className="modal-actions">
          {!isCreate && canDelete && (
            <button
              className="btn danger"
              onClick={() => {
                deleteBasket(state.basket.id);
                onClose();
              }}
            >
              Delete basket
            </button>
          )}
          <button className="btn" onClick={onClose}>
            Cancel
          </button>
          <button className="btn primary" onClick={submit} disabled={!name.trim()}>
            {isCreate ? 'Create' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}
