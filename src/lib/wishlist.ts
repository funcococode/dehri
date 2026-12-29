"use client";
import { useSyncExternalStore } from "react";
import { useCatalogue } from "@/components/Catalogue";
import { bag, onUser } from "./bag";
import { productOf } from "./catalogue";

/**
 * The wishlist: a product in one colour, newest first. Kept like the bag: in this browser for guests, and in the
 * account (`owner`) after login. The bag finds out who is logged in; this follows it. `dirty` is what is still to be sent.
 */
export type Wish = { slug: string; colour: string };
type State = { items: Wish[]; owner?: string; dirty: string[] };

const KEY = "dehri-wishlist";
const EMPTY: State = { items: [], owner: undefined, dirty: [] };
let state: State | null = null;
let user: string | undefined; // who is logged in, once known
const listeners = new Set<() => void>();

export const wishKey = (w: Wish) => `${w.slug}|${w.colour}`;
const has = (key: string) => read().items.some((w) => wishKey(w) === key);

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return {
      items: Array.isArray(s.items) ? s.items.filter((w: Wish) => typeof w?.slug === "string" && typeof w.colour === "string") : [],
      owner: typeof s.owner === "string" ? s.owner : undefined,
      dirty: Array.isArray(s.dirty) ? s.dirty.filter((k: unknown) => typeof k === "string") : [],
    };
  } catch { return EMPTY; }
}
const read = () => (state ??= load());
function write(next: Partial<State>) {
  state = { ...read(), ...next };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
  listeners.forEach((f) => f());
}
function subscribe(f: () => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

/* One job at a time, so an old answer never overwrites a newer change. */
let queue = Promise.resolve();
const inTurn = (job: () => Promise<void>) => (queue = queue.then(job).catch(() => { /* offline: tried again on the next change or visit */ }));

async function send() {
  while (read().owner && read().dirty.length) {
    const { owner, dirty: [key] } = read(), saved = has(key), [slug, colour] = key.split("|");
    const res = await fetch("/api/wishlist", { method: "PUT", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ owner, slug, colour, saved }) });
    if (res.status === 401) return void bag.sync(); // the login has ended, or is someone else's now
    if (!res.ok && res.status !== 409 && res.status !== 400) return;
    if (has(key) === saved) write({ dirty: read().dirty.filter((k) => k !== key) });
  }
}
/** Brings the account's wishlist here. One made before logging in is added to it. */
async function pull() {
  const res = await fetch("/api/wishlist", { cache: "no-store" });
  if (!res.ok) return;
  const { owner, items }: { owner: string | null; items: Wish[] | null } = await res.json();
  if (!owner || !items || owner !== user) return; // logged out meanwhile, or can't be read: this device keeps its own copy
  const mine = read();
  const dirty = mine.owner === owner ? mine.dirty : mine.owner ? [] : mine.items.map(wishKey);
  const waiting = new Set(dirty);
  write({ owner, dirty, items: [...mine.items.filter((w) => waiting.has(wishKey(w))), ...items.filter((w) => !waiting.has(wishKey(w)))] });
  await send();
}

export const wishlist = {
  toggle(w: Wish) {
    const key = wishKey(w), { items, owner, dirty } = read();
    write({ items: has(key) ? items.filter((x) => wishKey(x) !== key) : [{ slug: w.slug, colour: w.colour }, ...items], dirty: owner && !dirty.includes(key) ? [...dirty, key] : dirty });
    if (owner) void inTurn(send);
  },
  /** Sends anything unsaved. Call before logging out. */
  flush: () => inTurn(send),
  /** Call once, on load. Returns its own clean-up. */
  start() {
    const stop = onUser((id) => {
      user = id ?? undefined;
      if (id) void inTurn(pull);
      else if (id === null && read().owner) write(EMPTY); // logged out: it is safe in the account
    });
    const other = (e: StorageEvent) => { if (e.key === KEY) { state = load(); listeners.forEach((f) => f()); } };
    const online = () => { if (user) void inTurn(pull); };
    addEventListener("storage", other);
    addEventListener("online", online);
    return () => { stop(); removeEventListener("storage", other); removeEventListener("online", online); };
  },
};
/** What is saved and still on sale. */
export function useWishlist() {
  const s = useSyncExternalStore(subscribe, read, () => EMPTY);
  const products = useCatalogue();
  const items = s.items.filter((w) => productOf(products, w.slug)?.colours.some((c) => c.id === w.colour));
  return { items, count: items.length, saved: !!s.owner };
}
export const useWished = (w: Wish) => useSyncExternalStore(subscribe, () => has(wishKey(w)), () => false);
