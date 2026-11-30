"use client";

import { Bell, ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect } from "react";
import { fetchOrders } from "@/lib/api";
import { formatOrderDate } from "@/lib/format";
import { markAllRead, recordStatus, UPDATE_TEXT, useOrderUpdates } from "@/lib/order-updates";
import { usePolling } from "@/lib/polling";
import { useStore } from "@/lib/store";

/**
 * Keeps an eye on the customer's orders from any page, once a minute while the tab is visible, so a status
 * change shows up even when they are browsing the menu. Stops checking when no order is active.
 */
export function OrderWatcher() {
  const { token, ready } = useStore();
  const onOrderPage = usePathname().startsWith("/account/orders/");
  const check = useCallback(async () => {
    if (!token) return;
    const orders = await fetchOrders(token).catch(() => []);
    orders.forEach((order) => recordStatus(order.id, order.status));
  }, [token]);
  // The order page follows its own order closely; elsewhere, a gentle background check.
  usePolling(check, ready && token && !onOrderPage ? 60000 : null);
  return null;
}

/** Header bell with the number of unread order updates. */
export function UpdatesBell() {
  const { token } = useStore();
  const { unread } = useOrderUpdates();
  if (!token) return null;
  return (
    <Link href="/account/updates" className="icon-btn site-header__bell" aria-label={unread ? `Updates, ${unread} new` : "Updates"}>
      <Bell aria-hidden />
      {unread ? <span key={unread} className="count-dot bump" aria-hidden>{unread}</span> : null}
    </Link>
  );
}

export function UpdatesList() {
  const { log } = useOrderUpdates();
  useEffect(() => {
    // Seen once on screen; a short delay keeps the "new" markers visible for a moment.
    const timer = window.setTimeout(markAllRead, 1500);
    return () => window.clearTimeout(timer);
  }, [log.length]);

  if (!log.length) {
    return (
      <div className="empty">
        <Bell aria-hidden />
        <p className="t-heading-sm">No updates yet</p>
        <p className="c-secondary">When one of your orders moves to the next step, it appears here.</p>
      </div>
    );
  }
  return (
    <section className="card card--tight card--flat-mobile">
      {log.map((entry) => (
        <Link key={entry.id} href={`/account/orders/${entry.orderId}`} className={`order-row ${entry.read ? "" : "order-row--unread"}`}>
          <div className="order-row__text">
            <span className="t-strong">{UPDATE_TEXT[entry.status] ?? "Your order was updated"}</span>
            <span className="t-body-sm c-secondary">Order #{entry.orderId} · {formatOrderDate(entry.at)}</span>
          </div>
          <ChevronRight aria-hidden />
        </Link>
      ))}
    </section>
  );
}
