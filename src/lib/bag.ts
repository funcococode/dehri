"use client";
import { useSyncExternalStore } from "react";
import { productOf } from "./catalogue";

export type Line = { slug: string; colour: string; size: string; qty: number };
type State = { lines: Line[]; open: boolean };

const KEY = "dehri-bag";
const EMPTY: State = { lines: [], open: false };
let state: State | null = null;
const listeners = new Set<() => void>();

function valid(l: Line) {
  const p = productOf(l?.slug);
  return !!p && p.colours.some((c) => c.id === l.colour) && p.sizes.some((s) => s.label === l.size) && Number.isInteger(l.qty) && l.qty > 0;
}
function load(): Line[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter(valid) : [];
  } catch { return []; }
}
const read = () => (state ??= { lines: load(), open: false });
function write(next: Partial<State>) {
  state = { ...read(), ...next };
  if (next.lines) try { localStorage.setItem(KEY, JSON.stringify(state.lines)); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  const sync = (e: StorageEvent) => { if (e.key === KEY) { state = { ...read(), lines: load() }; f(); } };
  listeners.add(f);
  window.addEventListener("storage", sync);
  return () => { listeners.delete(f); window.removeEventListener("storage", sync); };
}

export const keyOf = (l: Omit<Line, "qty">) => `${l.slug}|${l.colour}|${l.size}`;
export const unitPrice = (l: Line) => {
  const p = productOf(l.slug)!;
  return p.price + (p.sizes.find((s) => s.label === l.size)?.add ?? 0);
};
export const bag = {
  add(line: Line) {
    const { lines } = read();
    const hit = lines.some((l) => keyOf(l) === keyOf(line));
    write({ open: true, lines: hit ? lines.map((l) => (keyOf(l) === keyOf(line) ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l)) : [line, ...lines] });
  },
  setQty(key: string, qty: number) {
    const { lines } = read();
    write({ lines: qty < 1 ? lines.filter((l) => keyOf(l) !== key) : lines.map((l) => (keyOf(l) === key ? { ...l, qty: Math.min(20, qty) } : l)) });
  },
  open: () => write({ open: true }),
  close: () => write({ open: false }),
};
export function useBag() {
  const s = useSyncExternalStore(subscribe, read, () => EMPTY);
  return { ...s, count: s.lines.reduce((n, l) => n + l.qty, 0), subtotal: s.lines.reduce((n, l) => n + l.qty * unitPrice(l), 0) };
}
