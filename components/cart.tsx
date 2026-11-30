"use client";

import { CheckCircle2, ShoppingBag, Trash2, X } from "lucide-react";
import { SmoothImage } from "./smooth-image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { cartCount, cartTotal, lineUnitPrice, selectionSummary, type CartLine } from "@/lib/cart";
import { formatPrice, pluralize } from "@/lib/format";
import { actions, useStore } from "@/lib/store";
import { useConfig } from "./config-context";
import { ButtonLink, IconButton, QuantityStepper } from "./ui";

export function CartLineItem({ line, readOnly }: { line: CartLine; readOnly?: boolean }) {
  const config = useConfig();
  const options = selectionSummary(line.selections);
  return (
    <div className="cart-line">
      {line.product.imageUrl ? <SmoothImage className="cart-line__image" src={line.product.imageUrl} alt="" width={64} height={64} sizes="64px" /> : <span className="cart-line__image" />}
      <div className="cart-line__body">
        <div className="cart-line__top">
          <p className="t-body-md t-strong">{readOnly ? `${line.quantity} × ` : ""}{line.product.name}</p>
          <p className="t-body-md t-strong">{formatPrice(config, lineUnitPrice(line) * line.quantity)}</p>
        </div>
        {options ? <p className="t-body-sm c-secondary">{options}</p> : null}
        {readOnly ? null : (
          <div className="cart-line__controls">
            <QuantityStepper size="sm" value={line.quantity} label={line.product.name} onChange={(value) => actions.setQuantity(line.key, value)} />
            <IconButton icon={Trash2} label={`Remove ${line.product.name}`} onClick={() => actions.removeLine(line.key)} />
          </div>
        )}
      </div>
    </div>
  );
}

export function OrderSummary({ count, subtotal, delivery, total }: { count: number; subtotal: number; delivery: string; total: number }) {
  const config = useConfig();
  return (
    <section className="summary" aria-label="Order summary">
      <h2 className="t-heading-sm">Order summary</h2>
      <dl>
        <div className="summary__row"><dt>Subtotal ({pluralize(count, "item")})</dt><dd>{formatPrice(config, subtotal)}</dd></div>
        <div className="summary__row"><dt>Delivery</dt><dd>{delivery}</dd></div>
      </dl>
      <div className="summary__divider" />
      <div className="summary__total"><span>Total</span><span className="t-price-lg">{formatPrice(config, total)}</span></div>
    </section>
  );
}

export function EmptyCart() {
  return (
    <div className="empty">
      <ShoppingBag aria-hidden />
      <p className="t-heading-sm">Your cart is empty</p>
      <p className="c-secondary">Add something from the menu to get started.</p>
      <ButtonLink href="/menu" variant="secondary">Browse the menu</ButtonLink>
    </div>
  );
}

export function CartDrawer() {
  const config = useConfig();
  const { cart, cartOpen } = useStore();
  const pathname = usePathname();
  const count = cartCount(cart);
  const subtotal = cartTotal(cart);

  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => { actions.openCart(false); }, [pathname]);
  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && actions.openCart(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus({ preventScroll: true });
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [cartOpen]);

  // Always mounted so it can slide in and out; inert and hidden from assistive tech while closed.
  return (
    <div className="drawer-root" data-open={cartOpen} inert={!cartOpen}>
      <div className="drawer-scrim" onClick={() => actions.openCart(false)} aria-hidden />
      <aside className="drawer" role="dialog" aria-modal="true" aria-label="Your cart" aria-hidden={!cartOpen}>
        <div className="drawer__head">
          <h2 className="t-heading-md">Your cart{count ? ` (${count})` : ""}</h2>
          <IconButton ref={closeRef} icon={X} label="Close cart" onClick={() => actions.openCart(false)} />
        </div>
        <div className="drawer__body">
          {cart.length ? (
            <>
              <div>{cart.map((line) => <CartLineItem key={line.key} line={line} />)}</div>
              <OrderSummary count={count} subtotal={subtotal} delivery="Calculated at checkout" total={subtotal} />
            </>
          ) : <EmptyCart />}
        </div>
        {cart.length ? (
          <div className="drawer__foot">
            <ButtonLink href="/checkout" size="lg" block>Go to checkout · {formatPrice(config, subtotal)}</ButtonLink>
          </div>
        ) : null}
      </aside>
    </div>
  );
}

/** Pages where browsing happens; the bar stays out of the way on cart, checkout and account pages. */
const BROWSE_PATHS = [/^\/$/, /^\/menu/, /^\/search/, /^\/product\//, /^\/catering/];

/**
 * Sticky bottom bar on phones while browsing, once the cart has items. It lives in the layout so it
 * slides up once when the cart fills, instead of re-animating on every page.
 */
export function MobileCartBar() {
  const config = useConfig();
  const pathname = usePathname();
  const { cart } = useStore();
  const count = cartCount(cart);
  if (!count || !BROWSE_PATHS.some((pattern) => pattern.test(pathname))) return null;
  return (
    <div className="mobile-cart-bar" style={{ viewTransitionName: "cart-bar" }}>
      <Link href="/cart" className="btn btn--primary btn--lg btn--block btn--split">
        <span className="row"><ShoppingBag aria-hidden /> View cart · <span key={count} className="bump">{pluralize(count, "item")}</span></span>
        <span className="t-price-md">{formatPrice(config, cartTotal(cart))}</span>
      </Link>
    </div>
  );
}

/** Warms the cart and checkout pages as soon as there is something to buy. */
export function CartPrefetch() {
  const router = useRouter();
  const { cart } = useStore();
  const hasItems = cart.length > 0;
  useEffect(() => {
    if (!hasItems) return;
    router.prefetch("/cart");
    router.prefetch("/checkout");
  }, [hasItems, router]);
  return null;
}

/** Always mounted so it can fade out as smoothly as it came in. */
export function Toast() {
  const { toast } = useStore();
  return (
    <div className="toast" role="status" aria-live="polite" data-visible={Boolean(toast?.visible)} aria-hidden={!toast?.visible}>
      <CheckCircle2 aria-hidden />
      <span>{toast?.message}</span>
      <Link href="/cart" className="text-link" tabIndex={toast?.visible ? 0 : -1}>View cart</Link>
    </div>
  );
}
