"use client";

import { useEffect, useSyncExternalStore } from "react";
import { addToWishlist, fetchWishlist, removeFromWishlist, type AppConfig, type Product } from "./api";
import { actions } from "./store";

/**
 * The signed-in customer's favourite dishes, loaded once per session and shared by every heart on the page.
 * Toggling is optimistic: the heart changes at once and reverts with a message if the API refuses.
 */

type State = { token: string | null; loading: boolean; loaded: boolean; products: Product[]; ids: Set<number> };

const EMPTY: State = { token: null, loading: false, loaded: false, products: [], ids: new Set() };
/** Signed in, but the first load has not started yet: "loading", so an empty list is never shown too early. */
const PENDING: State = { ...EMPTY, loading: true };
let state: State = EMPTY;
const listeners = new Set<() => void>();

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

async function load(token: string, config: AppConfig, branchId?: number | null) {
  if (state.token === token && (state.loading || state.loaded)) return;
  set({ ...EMPTY, token, loading: true });
  try {
    const products = await fetchWishlist(token, config, branchId);
    if (state.token === token) set({ products, ids: new Set(products.map((product) => product.id)), loading: false, loaded: true });
  } catch {
    if (state.token === token) set({ loading: false });
  }
}

export function useFavourites(token: string | null, config: AppConfig | null, branchId?: number | null) {
  const current = useSyncExternalStore(subscribe, () => state, () => EMPTY);
  useEffect(() => {
    if (!token) {
      if (state.token) set(EMPTY);
      return;
    }
    if (config) void load(token, config, branchId);
  }, [token, config, branchId]);
  if (!token) return EMPTY;
  if (current.token === token) return current;
  return config ? PENDING : EMPTY;
}

export async function toggleFavourite(token: string, product: Product) {
  const had = state.ids.has(product.id);
  const ids = new Set(state.ids);
  if (had) ids.delete(product.id);
  else ids.add(product.id);
  const products = had ? state.products.filter((entry) => entry.id !== product.id) : [product, ...state.products];
  const before = { ids: state.ids, products: state.products };
  set({ ids, products });
  try {
    if (had) await removeFromWishlist(token, product.id);
    else await addToWishlist(token, product.id);
    actions.showToast(had ? `${product.name} removed from favourites` : `${product.name} saved to favourites`);
  } catch {
    set(before);
    actions.showToast("Favourites could not be updated. Please try again.");
  }
}
