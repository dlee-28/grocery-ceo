---
name: verify
description: Build, launch, and drive Grocery CEO (Vite + React SPA) to verify changes end-to-end.
---

# Verifying Grocery CEO

## Build & launch

- `npm run build` — typecheck (`tsc --noEmit`) + vite build. Chunk-size warning from recharts is expected noise.
- `npm run dev -- --port 5199` (background) — dev server; app at http://localhost:5199. Nothing else to configure; state persists in localStorage under key `grocery-ceo-v1`.

## Drive it (Playwright)

No repo-local Playwright. `playwright-core` + the machine's cached browser works:

- Install `playwright-core` in the scratchpad, launch with
  `executablePath: ~/Library/Caches/ms-playwright/chromium-1228/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing`
  (adjust the `chromium-*` revision to whatever is cached).
- Each `chromium.launch()` gets a throwaway profile, so localStorage starts fresh per run — good for testing the seed/starter state.

## Flows worth driving

- Macros tab: donut centers are `.donut-center .big` in order [carbs, fats, protein]. Starter cart should read 1,003g / 103g / 534g.
- Add food: hover a `.food-card`, click `button[title^="Add"]`.
- Drag: dnd-kit PointerSensor has a 6px activation distance — `mouse.down`, `mouse.move(..., { steps: 15 })`, pause, `mouse.up`. Works for library→group, reorder, and cross-group.
- Budget tab: `.hero-cost`, `.store-bar-row`, period toggle `.period-toggle`, store chips in `.filter-row`. Price edit via `.cost-table .price-btn` opens the FoodEditor modal.
- Persistence: `page.reload()` and re-check targets/list/prices.

## Gotchas

- **Never take a `fullPage: true` screenshot mid-drag** — it scrolls the page while the pointer is down and silently breaks the dnd-kit drop (looks like an app bug; it isn't).
- Viewport-only screenshots are fine mid-drag.
