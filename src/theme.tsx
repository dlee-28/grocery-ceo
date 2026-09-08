import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { ListItem } from './types';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'theme-mode';

function systemPrefersDark() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

interface ThemeContextValue {
  mode: ThemeMode;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'light' || stored === 'dark') return stored;
    return systemPrefersDark() ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    localStorage.setItem(STORAGE_KEY, mode);
  }, [mode]);

  const value = useMemo(
    () => ({
      mode,
      toggle: () => setMode((m) => (m === 'light' ? 'dark' : 'light')),
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}

// Chart colors from the validated reference palette (see dataviz skill).
// CSS handles chrome/text via custom properties; recharts needs raw hex, so the
// same values live here keyed by mode.

export interface ChartTheme {
  categorical: string[];
  other: string;
  accent: string;
  /** Unfilled meter/ring track — a lighter step of the accent's own ramp */
  track: string;
  critical: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  muted: string;
  grid: string;
  deemphasis: string;
}

export const LIGHT: ChartTheme = {
  categorical: ['#2a78d6', '#008300', '#e87ba4', '#eda100', '#1baf7a', '#eb6834', '#4a3aa7', '#e34948'],
  other: '#898781',
  accent: '#2a78d6',
  track: '#cde2fb',
  critical: '#d03b3b',
  surface: '#fcfcfb',
  textPrimary: '#0b0b0b',
  textSecondary: '#52514e',
  muted: '#898781',
  grid: '#e1e0d9',
  deemphasis: '#c3c2b7',
};

export const DARK: ChartTheme = {
  categorical: ['#3987e5', '#008300', '#d55181', '#c98500', '#199e70', '#d95926', '#9085e9', '#e66767'],
  other: '#898781',
  accent: '#3987e5',
  track: '#104281',
  critical: '#d03b3b',
  surface: '#1a1a19',
  textPrimary: '#ffffff',
  textSecondary: '#c3c2b7',
  muted: '#898781',
  grid: '#2c2c2a',
  deemphasis: '#52514e',
};

export function useChartTheme(): ChartTheme {
  const { mode } = useTheme();
  return mode === 'dark' ? DARK : LIGHT;
}

/**
 * Stable food → categorical-slot assignment, by order of first appearance in
 * the list. Color follows the entity: the same food gets the same hue in every
 * chart, and removing a food never repaints the others within a session.
 * Foods beyond the 8 slots return -1 (rendered as "Other" gray).
 */
export function foodColorSlots(list: ListItem[]): Map<string, number> {
  const slots = new Map<string, number>();
  for (const item of list) {
    if (!slots.has(item.foodId) && slots.size < 8) {
      slots.set(item.foodId, slots.size);
    }
  }
  return slots;
}
