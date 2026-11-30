"use client";

import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { fetchOrderDetails, fetchOrders, type OrderDetails } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { reorderIntoCart } from "@/lib/reorder";
import { useStore } from "@/lib/store";
import { useConfig } from "./config-context";
import { Button } from "./ui";

const DONE = new Set(["delivered", "completed", "done"]);

/** Names the dishes in a short line: "Rolex, Chips and 2 more". */
function summarise(items: OrderDetails["items"]) {
  const names = items.map((item) => (item.quantity > 1 ? `${item.quantity} × ${item.name}` : item.name));
  if (names.length <= 2) return names.join(" and ");
  return `${names.slice(0, 2).join(", ")} and ${names.length - 2} more`;
}

/**
 * For signed-in customers: their last completed order, one tap from the cart. Renders nothing for guests,
 * new customers, or when the order history cannot be loaded, so the homepage never shows an error for it.
 */
export function UsualCard() {
  const config = useConfig();
  const router = useRouter();
  const { token, ready, branchId } = useStore();
  const [order, setOrder] = useState<OrderDetails | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!ready || !token) return;
    let cancelled = false;
    (async () => {
      try {
        const orders = await fetchOrders(token);
        const last = orders.find((entry) => DONE.has(entry.status.toLowerCase()));
        if (!last) return;
        const details = await fetchOrderDetails(token, last.id);
        if (!cancelled && details.items.length) setOrder(details);
      } catch {
        // The card is a shortcut, not a feature the page depends on.
      }
    })();
    return () => { cancelled = true; };
  }, [ready, token]);

  if (!token || !order || !config) return null;

  async function again() {
    if (!token || !order || !config) return;
    setBusy(true);
    try {
      const { added } = await reorderIntoCart(token, order.id, config, branchId);
      if (added) router.push("/cart");
    } catch {
      router.push(`/account/orders/${order.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="container home-section home-section--tight" aria-labelledby="usual-title">
      <div className="usual">
        <div className="usual__text">
          <h2 id="usual-title" className="t-heading-sm">Order your usual</h2>
          <p className="c-secondary">{summarise(order.items)} · {formatPrice(config, order.totalAmount)} last time</p>
        </div>
        <Button icon={RotateCcw} onClick={again} loading={busy}>Order again</Button>
      </div>
    </section>
  );
}
