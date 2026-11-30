"use client";

import { useSyncExternalStore } from "react";
import { actions } from "./store";

/**
 * Order status changes the site has seen, kept in this browser. The first time an order is seen its status is
 * only remembered; every later change is logged, shown as a toast and, if the customer allowed it, as a
 * browser notification. Works while any page of the site is open; it is not push.
 */

export type OrderUpdate = { id: string; orderId: number; status: string; at: string; read: boolean };
type State = { seen: Record<string, string>; log: OrderUpdate[] };

const KEY = "ismakfoods.customer.order-updates";
const EMPTY: State = { seen: {}, log: [] };
const MAX = 30;

export const UPDATE_TEXT: Record<string, string> = {
  confirmed: "The branch confirmed your order",
  processing: "The kitchen is preparing your order",
  cooking: "The kitchen is preparing your order",
  done: "Your order is ready",
  out_for_delivery: "Your order is on the way",
  delivered: "Your order was delivered. Enjoy your meal",
  canceled: "Your order was cancelled",
  cancelled: "Your order was cancelled",
  failed: "Your order could not be completed",
  returned: "Your order was returned"
};

let state: State = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw && typeof raw === "object" && raw.seen && Array.isArray(raw.log)) state = raw as State;
  } catch {
    state = EMPTY;
  }
  window.addEventListener("storage", (event) => {
    if (event.key !== KEY) return;
    try {
      state = JSON.parse(event.newValue ?? "null") ?? EMPTY;
    } catch {
      state = EMPTY;
    }
    listeners.forEach((listener) => listener());
  });
}

function save(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Private mode or full storage: updates still work for this visit.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useOrderUpdates() {
  const current = useSyncExternalStore(subscribe, () => (load(), state), () => EMPTY);
  return { log: current.log, unread: current.log.filter((entry) => !entry.read).length };
}

function notifyBrowser(update: OrderUpdate) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  try {
    const notice = new Notification(`Order #${update.orderId}`, { body: UPDATE_TEXT[update.status] ?? "Your order was updated", tag: `order-${update.orderId}` });
    notice.onclick = () => {
      window.focus();
      // Outside React (a browser notification), so a plain navigation.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign(`/account/orders/${update.orderId}`);
      notice.close();
    };
  } catch {
    // Some browsers only allow notifications from a service worker; the toast still shows.
  }
}

/** Remembers an order's status; logs and announces it when it changed since the site last saw it. */
export function recordStatus(orderId: number, status: string) {
  load();
  const key = String(orderId);
  const before = state.seen[key];
  if (before === status) return;
  const seen = { ...state.seen, [key]: status };
  if (!before || !UPDATE_TEXT[status]) {
    save({ ...state, seen });
    return;
  }
  const update: OrderUpdate = { id: `${orderId}-${status}-${Date.now()}`, orderId, status, at: new Date().toISOString(), read: false };
  save({ seen, log: [update, ...state.log].slice(0, MAX) });
  actions.showToast(`Order #${orderId}: ${UPDATE_TEXT[status]}`);
  notifyBrowser(update);
}

export function markAllRead() {
  load();
  if (!state.log.some((entry) => !entry.read)) return;
  save({ ...state, log: state.log.map((entry) => ({ ...entry, read: true })) });
}

export function clearUpdates() {
  load();
  save({ ...state, log: [] });
}
