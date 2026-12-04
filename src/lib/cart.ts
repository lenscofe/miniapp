import { useSyncExternalStore } from "react";
import type { CatalogProduct } from "../api/types";
import {
  addLine,
  cartTotals,
  reconcile,
  sanitizeLines,
  setLineQuantity,
  type CartItem,
  type CartLine,
} from "./cart-core";

/**
 * The bag: a tiny external store persisted to localStorage and kept in sync across tabs.
 * Same storage key as the old monolith, so bags survive the migration.
 */
export const STORAGE_KEY = "lens.bag.v1";
const EMPTY: readonly CartLine[] = Object.freeze([]);

let lines: readonly CartLine[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function storage(): Storage | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // Access can throw when storage is disabled.
    return null;
  }
}

function read(): readonly CartLine[] {
  try {
    const raw = storage()?.getItem(STORAGE_KEY);
    return raw ? sanitizeLines(JSON.parse(raw)) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function load() {
  if (loaded) return;
  loaded = true;
  lines = read();
  globalThis.addEventListener?.("storage", (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY && e.key !== null) return;
    lines = read();
    emit();
  });
}

function emit() {
  for (const listener of listeners) listener();
}

function commit(next: readonly CartLine[]) {
  if (next === lines) return;
  lines = next;
  try {
    storage()?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode or quota: the bag still works for this session.
  }
  emit();
}

function snapshot(): readonly CartLine[] {
  load();
  return lines;
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const cart = {
  add(item: CartItem, quantity = 1) {
    commit(addLine(snapshot(), item, quantity));
  },
  setQuantity(variantId: string, quantity: number) {
    commit(setLineQuantity(snapshot(), variantId, quantity));
  },
  /** Refresh prices and drop unavailable sizes once the live catalogue is known. */
  reconcile(products: readonly CatalogProduct[]) {
    commit(reconcile(snapshot(), products));
  },
  clear() {
    commit(EMPTY);
  },
  snapshot,
  subscribe,
};

export function useCart() {
  const current = useSyncExternalStore(subscribe, snapshot, () => EMPTY);
  return { lines: current, ...cartTotals(current) };
}

export type { CartItem, CartLine };
