"use client";
import { useSyncExternalStore } from "react";
import { useCatalogue } from "@/components/Catalogue";
import { productOf, type Product } from "./catalogue";

/**
 * The bag. It lives in this browser, so it is instant and works for guests. Once someone logs in it belongs to
 * their account (`owner`): changes are marked `dirty`, sent to /api/bag one at a time, and kept until they arrive.
 */
export type Line = { slug: string; colour: string; size: string; qty: number };
export type User = { id: string; email: string; name: string };
type Saved = { lines: Line[]; owner?: string; dirty: string[] };
/** `user` is undefined until the server has said who is logged in. */
type State = Saved & { open: boolean; user?: User | null };

const KEY = "dehri-bag";
const EMPTY: State = { lines: [], dirty: [], open: false };
let state: State | null = null;
const listeners = new Set<() => void>();

const valid = (l: Line) => typeof l?.slug === "string" && typeof l.colour === "string" && typeof l.size === "string" && Number.isInteger(l.qty) && l.qty > 0;
/** A saved line whose product, colour or size is off sale stays saved, but is not shown or counted. */
function onSale(products: Product[], l: Line) {
  const p = productOf(products, l.slug);
  return !!p && p.colours.some((c) => c.id === l.colour) && p.sizes.some((s) => s.label === l.size);
}
function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    const saved = Array.isArray(raw) ? { lines: raw } : raw; // bags from before accounts were a plain list
    return { lines: Array.isArray(saved.lines) ? saved.lines.filter(valid) : [], owner: saved.owner, dirty: Array.isArray(saved.dirty) ? saved.dirty : [] };
  } catch { return { lines: [], dirty: [] }; }
}
const read = () => (state ??= { ...load(), open: false });
function write(next: Partial<State>) {
  state = { ...read(), ...next };
  const { lines, owner, dirty } = state;
  if (next.lines || next.dirty) try { localStorage.setItem(KEY, JSON.stringify({ lines, owner, dirty })); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

/** Calls `f` with the id of whoever is logged in, null for a guest, now if known and each time it changes. */
export function onUser(f: (id: string | null) => void) {
  let last: string | null | undefined;
  const tell = () => { const u = read().user, id = u === undefined ? undefined : (u?.id ?? null); if (id !== last && id !== undefined) f((last = id)); };
  tell();
  return subscribe(tell);
}

export const keyOf = (l: Omit<Line, "qty">) => `${l.slug}|${l.colour}|${l.size}`;
export const unitPrice = (p: Product, l: Line) => p.price + (p.sizes.find((s) => s.label === l.size)?.add ?? 0);

/* Talking to the account. One job at a time, so an old answer never overwrites a newer change. */
let queue = Promise.resolve();
const inTurn = (job: () => Promise<void>) => (queue = queue.then(job).catch(() => { /* offline: tried again on the next change or visit */ }));
const call = (method: string, body?: unknown) =>
  fetch("/api/bag", { method, cache: "no-store", keepalive: method === "PUT", ...(body !== undefined && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }) });

async function send() {
  while (read().owner && read().dirty.length) {
    const { owner, dirty: [key], lines } = read();
    const [slug, colour, ...size] = key.split("|");
    const qtyNow = () => read().lines.find((l) => keyOf(l) === key)?.qty ?? 0;
    const qty = lines.find((l) => keyOf(l) === key)?.qty ?? 0;
    const res = await call("PUT", { owner, slug, colour, size: size.join("|"), qty });
    if (res.status === 401) return check();
    if (!res.ok && res.status !== 409 && res.status !== 400) return;
    if (qtyNow() === qty) write({ dirty: read().dirty.filter((k) => k !== key) });
  }
}
async function check() {
  let res = await call("GET");
  if (!res.ok) return;
  let data: { user: User | null; lines?: Line[] | null } = await res.json();
  if (!data.user) { // a guest, or a login that has ended: its bag is safe in the account
    write(read().owner ? { user: null, owner: undefined, lines: [], dirty: [] } : { user: null });
    return;
  }
  write({ user: data.user });
  if (!data.lines) return;
  const { owner, lines } = read();
  if (owner && owner !== data.user.id) write({ lines: [], dirty: [] });
  else if (!owner) {
    write({ dirty: [] }); // from here on, only what changes while the bag is being merged
    if (lines.length) {
      res = await call("POST", lines.slice(0, 200).map((l) => ({ ...l, qty: Math.min(20, l.qty) })));
      if (!res.ok) return;
      data = await res.json();
      if (!data.user || !data.lines) return;
    }
  }
  const { dirty, lines: now } = read(), changed = new Set(dirty);
  write({ user: data.user, owner: data.user!.id, lines: [...now.filter((l) => changed.has(keyOf(l))), ...data.lines!.filter((l) => !changed.has(keyOf(l)))] });
}
/** Finds out who is logged in and brings their bag here. */
const sync = () => inTurn(async () => { await check(); if (read().dirty.length) await send(); });

function change(key: string, lines: Line[], open = read().open) {
  const { dirty } = read();
  write({ open, lines, dirty: dirty.includes(key) ? dirty : [...dirty, key] });
  if (read().owner) void inTurn(send);
}

export const bag = {
  add(line: Line) {
    const { lines } = read(), key = keyOf(line);
    const hit = lines.some((l) => keyOf(l) === key);
    change(key, hit ? lines.map((l) => (keyOf(l) === key ? { ...l, qty: Math.min(20, l.qty + line.qty) } : l)) : [line, ...lines], true);
  },
  setQty(key: string, qty: number) {
    const { lines } = read();
    change(key, qty < 1 ? lines.filter((l) => keyOf(l) !== key) : lines.map((l) => (keyOf(l) === key ? { ...l, qty: Math.min(20, qty) } : l)));
  },
  open: () => write({ open: true }),
  close: () => write({ open: false }),
  sync,
  /** Sends anything unsaved, logs out, then clears this device's copy so the next person doesn't see it. */
  leave: (logout: () => Promise<void>) => inTurn(async () => {
    await send().catch(() => {});
    await logout();
    write({ user: null, ...(read().owner && { owner: undefined, lines: [], dirty: [] }) });
  }),
  /** Call once, on load. Returns its own clean-up. */
  start() {
    const other = (e: StorageEvent) => { // another tab changed the bag, or logged in or out
      if (e.key !== KEY) return;
      const before = read().owner;
      state = { ...read(), ...load(), owner: load().owner };
      listeners.forEach((f) => f());
      if (state.owner !== before) void sync();
    };
    const online = () => void sync();
    addEventListener("storage", other);
    addEventListener("online", online);
    void sync();
    return () => { removeEventListener("storage", other); removeEventListener("online", online); };
  },
};
export function useBag() {
  const s = useSyncExternalStore(subscribe, read, () => EMPTY);
  const products = useCatalogue();
  const lines = s.lines.filter((l) => onSale(products, l));
  return { open: s.open, user: s.user, saved: !!s.owner, lines, count: lines.reduce((n, l) => n + l.qty, 0), subtotal: lines.reduce((n, l) => n + l.qty * unitPrice(productOf(products, l.slug)!, l), 0) };
}
