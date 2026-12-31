"use client";

import { Bell, Check, ChevronRight, MessageCircle, Copy, FileText, Gift, Heart, Share2, Wallet, HelpCircle, Info, MapPin, Pencil, Phone, Plus, Printer, Receipt, RotateCcw, ShoppingBag, Trash2 } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { addAddress, cancelOrder, deleteAddress, fetchPointTransactions, fetchRewards, fetchWalletTransactions, transferPointsToWallet, type Rewards, type Transaction, fetchSupportMessages, fetchTrackedOrder, sendSupportMessage, type TrackedOrder, fetchAddresses, fetchCustomerInfo, fetchOrderDetails, fetchOrders, updateAddress, type Address, type AddressInput, type CustomerInfo, type OrderDetails, type OrderSummary } from "@/lib/api";
import { reorderIntoCart } from "@/lib/reorder";
import { formatOrderDate, formatPrice, pluralize } from "@/lib/format";
import { actions, useStore } from "@/lib/store";
import { AddressFields, EMPTY_ADDRESS, validateAddress } from "./checkout-parts";
import { Chat } from "./chat";
import { LiveOrderPanel, NotifyPrompt, useTrackedOrder } from "./live-order";
import { UpdatesList } from "./updates";
import { RateOrder } from "./reviews";
import { ProductCard } from "./product";
import { useFavourites } from "@/lib/favourites";
import { useLoaderHold } from "@/lib/loader-hold";
import { useBranch, useConfig } from "./config-context";
import { LogoLoader } from "./logo-loader";
import { TopBar } from "./top-bar";
import { Alert, Badge, Button, ButtonLink, IconButton, TextField, type Tone } from "./ui";

const STATUS: Record<string, [string, Tone]> = {
  pending: ["Pending", "neutral"],
  confirmed: ["Confirmed", "info"],
  processing: ["Preparing", "info"],
  cooking: ["Preparing", "info"],
  done: ["Ready", "info"],
  out_for_delivery: ["On the way", "info"],
  delivered: ["Delivered", "success"],
  canceled: ["Cancelled", "danger"],
  cancelled: ["Cancelled", "danger"],
  failed: ["Failed", "danger"],
  returned: ["Returned", "neutral"]
};

export function statusBadge(status: string) {
  const [label, tone] = STATUS[status] ?? [status.replaceAll("_", " "), "neutral" as Tone];
  return <Badge tone={tone}>{label}</Badge>;
}

const ACTIVE = new Set(["pending", "confirmed", "processing", "cooking", "done", "out_for_delivery"]);

/** Redirects to sign-in when there is no session; returns the token once the store has loaded. */
function useAuthToken() {
  const router = useRouter();
  const pathname = usePathname();
  const { token, ready } = useStore();
  useEffect(() => {
    if (ready && !token) router.replace(`/sign-in?next=${encodeURIComponent(pathname)}`);
  }, [ready, token, router, pathname]);
  return ready ? token : null;
}

function useLoad<T>(token: string | null, load: (token: string) => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<{ data: T | null; error: string | null; key: string | null }>({ data: null, error: null, key: null });
  const key = token ? JSON.stringify([token, ...deps]) : null;
  useEffect(() => {
    if (!token || !key) return;
    let alive = true;
    load(token)
      .then((data) => alive && setState({ data, error: null, key }))
      .catch((err) => {
        if (!alive) return;
        if (err?.status === 401) actions.setToken(null);
        setState({ data: null, error: err instanceof Error ? err.message : "This could not be loaded.", key });
      });
    return () => { alive = false; };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = !!key && state.key === key;
  const loading = useLoaderHold(!current);
  return { data: loading ? null : state.data, error: loading ? null : state.error, loading };
}

const NAV = [
  { href: "/account/orders", label: "My orders" },
  { href: "/account/updates", label: "Updates" },
  { href: "/account/messages", label: "Messages" },
  { href: "/account/favourites", label: "Favourites" },
  { href: "/account/rewards", label: "Rewards" },
  { href: "/account/addresses", label: "Saved addresses" },
  { href: "/account", label: "Account details" },
  { href: "/contact", label: "Help and contact" }
];

function rewardsRunning(config: ReturnType<typeof useConfig>) {
  return !!config && (config.wallet || config.loyalty.on || config.referral.on);
}

function AccountShell({ title, mobileTitle, backHref, children }: { title: string; mobileTitle?: string; backHref?: string; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const config = useConfig();
  const rewardsOn = rewardsRunning(config);
  return (
    <div className="page page--subtle">
      <TopBar title={mobileTitle ?? title} backHref={backHref} />
      <div className="container">
        <div className="account">
          <nav className="account-nav" aria-label="Account">
            <p className="t-heading-md" style={{ marginBottom: 12 }}>Account</p>
            {NAV.filter((item) => item.href !== "/account/rewards" || rewardsOn).map((item) => (
              <Link key={item.href} href={item.href} aria-current={pathname === item.href || (item.href === "/account/orders" && pathname.startsWith("/account/orders/")) ? "page" : undefined}>{item.label}</Link>
            ))}
            <button type="button" className="text-link" style={{ alignSelf: "flex-start", marginTop: 16, padding: "0 12px" }} onClick={() => { actions.setToken(null); router.push("/"); }}>Sign out</button>
          </nav>
          <div className="stack gap-2xl" style={{ paddingTop: 0 }}>{children}</div>
        </div>
      </div>
    </div>
  );
}

/** Between account pages: the menu stays put and the loader sits where the section will appear. */
export function AccountLoading() {
  return <AccountShell title="Account"><LogoLoader /></AccountShell>;
}

/* ---------------- Orders ---------------- */

function OrderRow({ order }: { order: OrderSummary }) {
  const config = useConfig();
  const meta = [formatOrderDate(order.createdAt), order.itemCount ? pluralize(order.itemCount, "item") : null, formatPrice(config, order.amount)].filter(Boolean).join(" · ");
  return (
    <Link href={`/account/orders/${order.id}`} className="order-row">
      <div className="order-row__text">
        <div className="row"><span className="t-strong">Order #{order.id}</span>{statusBadge(order.status)}</div>
        <span className="t-body-sm c-secondary">{meta}</span>
      </div>
      <ChevronRight aria-hidden />
    </Link>
  );
}

export function OrdersView() {
  const token = useAuthToken();
  const { data, error, loading } = useLoad(token, fetchOrders);
  const active = (data ?? []).filter((order) => ACTIVE.has(order.status));
  const past = (data ?? []).filter((order) => !ACTIVE.has(order.status));
  return (
    <AccountShell title="My orders" backHref="/account">
      <h1 className="t-heading-xl desktop-only">My orders</h1>
      {loading || !token ? <LogoLoader label="Loading your orders" /> : null}
      {error ? <Alert tone="danger" title="Your orders could not be loaded">{error}</Alert> : null}
      {data && !data.length ? (
        <div className="empty">
          <Receipt aria-hidden />
          <p className="t-heading-sm">No orders yet</p>
          <p className="c-secondary">When you place an order it will appear here.</p>
          <ButtonLink href="/menu" variant="secondary">Browse the menu</ButtonLink>
        </div>
      ) : null}
      {[["Active", active], ["Past orders", past]].map(([label, list]) =>
        (list as OrderSummary[]).length ? (
          <section key={label as string} className="card card--tight card--flat-mobile">
            <h2 className="t-label-sm c-tertiary" style={{ textTransform: "uppercase", paddingTop: 8 }}>{label as string}</h2>
            {(list as OrderSummary[]).map((order) => <OrderRow key={order.id} order={order} />)}
          </section>
        ) : null
      )}
    </AccountShell>
  );
}

const STEPS: { label: string; reached: string[] }[] = [
  { label: "Order placed", reached: ["pending", "confirmed", "processing", "cooking", "done", "out_for_delivery", "delivered"] },
  { label: "Confirmed", reached: ["confirmed", "processing", "cooking", "done", "out_for_delivery", "delivered"] },
  { label: "Preparing", reached: ["processing", "cooking", "done", "out_for_delivery", "delivered"] },
  { label: "On the way", reached: ["out_for_delivery", "delivered"] },
  { label: "Delivered", reached: ["delivered"] }
];

function Timeline({ status }: { status: string }) {
  const lastReached = STEPS.reduce((last, step, index) => (step.reached.includes(status) ? index : last), -1);
  return (
    <ol className="timeline">
      {STEPS.map((step, index) => {
        const state = index < lastReached || status === "delivered" ? "done" : index === lastReached ? "current" : "upcoming";
        return (
          <li key={step.label} className={`timeline__step timeline__step--${state}`} aria-current={state === "current" ? "step" : undefined}>
            <div className="timeline__rail">
              <span className="timeline__dot">{state === "done" ? <Check aria-hidden strokeWidth={3} /> : null}</span>
              {index < STEPS.length - 1 ? <span className="timeline__line" /> : null}
            </div>
            <div className="timeline__text"><span className="timeline__title t-strong">{step.label}</span></div>
          </li>
        );
      })}
    </ol>
  );
}

const HEADLINE: Record<string, string> = {
  pending: "Waiting for the branch to confirm",
  confirmed: "Your order is confirmed",
  processing: "Preparing your order",
  cooking: "Preparing your order",
  done: "Your order is ready",
  out_for_delivery: "Your order is on the way",
  delivered: "Delivered. Enjoy your meal",
  canceled: "This order was cancelled",
  cancelled: "This order was cancelled",
  failed: "This order could not be completed"
};

/** Order again, and cancel while the branch has not accepted the order yet. */
function OrderActions({ token, order, onChanged }: { token: string; order: OrderDetails; onChanged: () => void }) {
  const config = useConfig();
  const branch = useBranch();
  const router = useRouter();
  const [busy, setBusy] = useState<"reorder" | "cancel" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reorder() {
    if (!config) return;
    setBusy("reorder");
    setError(null);
    try {
      const result = await reorderIntoCart(token, order.id, config, branch?.id);
      if (result.added) router.push("/cart");
      else setError(result.message);
    } catch {
      setError("This order could not be added to your cart. Please try again.");
    } finally {
      setBusy(null);
    }
  }

  async function cancel() {
    setBusy("cancel");
    setError(null);
    try {
      await cancelOrder(token, order.id);
      setConfirming(false);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The order could not be cancelled. Please call the branch.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack gap-sm">
      <div className="row" style={{ flexWrap: "wrap" }}>
        <Button icon={RotateCcw} loading={busy === "reorder"} onClick={reorder}>Order again</Button>
        {order.status === "pending" && !confirming ? <Button variant="ghost" onClick={() => setConfirming(true)}>Cancel order</Button> : null}
      </div>
      {confirming ? (
        <Alert tone="warning" title="Cancel this order?">
          The branch has not started it yet.{order.paymentStatus === "paid" ? " Contact the branch about your refund." : ""}
          <span className="row gap-md" style={{ flexWrap: "wrap", marginTop: 8 }}>
            <Button variant="secondary" loading={busy === "cancel"} onClick={cancel}>Yes, cancel it</Button>
            <Button variant="ghost" onClick={() => setConfirming(false)}>Keep my order</Button>
          </span>
        </Alert>
      ) : null}
      {error ? <Alert tone="danger" title={error} /> : null}
    </div>
  );
}

export function OrderDetailView({ orderId }: { orderId: number }) {
  const config = useConfig();
  const params = useSearchParams();
  const token = useAuthToken();
  const [version, setVersion] = useState(0);
  const { data: details, error, loading } = useLoad<OrderDetails>(token, (t) => fetchOrderDetails(t, orderId), [orderId, version]);
  const { order: tracked } = useTrackedOrder(token, orderId);
  // The live status wins over the one loaded with the items.
  const data = details && tracked ? { ...details, status: tracked.status, paymentStatus: tracked.paymentStatus, paymentMethod: tracked.paymentMethod ?? details.paymentMethod } : details;
  const stopped = data && ["canceled", "cancelled", "failed", "returned"].includes(data.status);
  return (
    <AccountShell title={`Order #${orderId}`} backHref="/account/orders">
      {params.get("placed") ? <Alert tone="success" title="Order placed">Thank you. The branch has received your order.</Alert> : null}
      <div className="row gap-md desktop-only"><h1 className="t-heading-xl">Order #{orderId}</h1>{data ? statusBadge(data.status) : null}</div>
      {loading || !token ? <LogoLoader label="Loading your order" /> : null}
      {error ? <Alert tone="danger" title="This order could not be loaded">{error}</Alert> : null}
      {data ? (
        <div className="two-col two-col--order">
          <section className="card card--flat-mobile">
            <div className="stack gap-xs">
              <h2 className="t-heading-md">{HEADLINE[data.status] ?? "Order update"}</h2>
              <p className="c-secondary">Payment: {data.paymentMethod ? data.paymentMethod.replaceAll("_", " ") : "not set"} · {data.paymentStatus === "paid" ? "Paid" : "Not paid yet"}</p>
            </div>
            {token && tracked ? <LiveOrderPanel token={token} order={tracked} /> : null}
            {stopped ? null : <Timeline status={data.status} />}
            {ACTIVE.has(data.status) ? <NotifyPrompt /> : null}
            {token ? <OrderActions token={token} order={data} onChanged={() => setVersion((value) => value + 1)} /> : null}
            {config?.phone ? <a href={`tel:${config.phone.replace(/\s+/g, "")}`} className="btn btn--secondary" style={{ alignSelf: "flex-start" }}><Phone aria-hidden />Call {config.phone}</a> : null}
          </section>
          <aside className="two-col__aside card card--flat-mobile">
            <h2 className="t-heading-sm">Items</h2>
            <div>
              {data.items.map((item, index) => (
                <div className="cart-line" key={index}>
                  <div className="cart-line__body">
                    <div className="cart-line__top"><span className="t-strong">{item.quantity} × {item.name}</span><span className="t-strong">{formatPrice(config, item.totalPrice)}</span></div>
                    {item.variations.length ? <span className="t-body-sm c-secondary">{item.variations.join(", ")}</span> : null}
                  </div>
                </div>
              ))}
            </div>
            <div className="summary__total"><span>Total</span><span className="t-price-lg">{formatPrice(config, data.totalAmount)}</span></div>
            <ButtonLink href={`/account/orders/${orderId}/receipt`} variant="secondary" icon={FileText}>View receipt</ButtonLink>
          </aside>
        </div>
      ) : null}
      {data && token && data.status === "delivered" ? <RateOrder token={token} orderId={orderId} items={data.items} /> : null}
    </AccountShell>
  );
}

/* ---------------- Account and addresses ---------------- */

export function AccountView() {
  const token = useAuthToken();
  const router = useRouter();
  const config = useConfig();
  const { data, error, loading } = useLoad<CustomerInfo>(token, fetchCustomerInfo);
  const rows = [
    { href: "/account/orders", icon: ShoppingBag, title: "My orders" },
    { href: "/account/updates", icon: Bell, title: "Updates" },
    { href: "/account/messages", icon: MessageCircle, title: "Messages" },
    { href: "/account/favourites", icon: Heart, title: "Favourites" },
    ...(rewardsRunning(config) ? [{ href: "/account/rewards", icon: Gift, title: "Rewards" }] : []),
    { href: "/account/addresses", icon: MapPin, title: "Saved addresses" },
    { href: "/contact", icon: HelpCircle, title: "Help and contact" },
    { href: "/terms", icon: Info, title: "Terms and privacy" }
  ];
  return (
    <AccountShell title="Account details" mobileTitle="Account" backHref="/">
      <h1 className="t-heading-xl desktop-only">Account details</h1>
      <section className="card card--flat-mobile account-details">
        {loading ? <LogoLoader label="Loading your account" size={64} /> : !data ? <Alert tone="danger" title="Your details could not be loaded">{error}</Alert> : (
          <div className="stack gap-xs">
            <p className="t-heading-md">{data.name || "Your account"}</p>
            {data.phone ? <p className="c-secondary">{data.phone}</p> : null}
            {data.email ? <p className="c-secondary">{data.email}</p> : null}
          </div>
        )}
      </section>
      {/* On desktop the menu beside this page has these links and Sign out. */}
      <nav className="card card--tight card--flat-mobile mobile-only" aria-label="Account shortcuts">
        {rows.map((row) => (
          <Link key={row.href} href={row.href} className="list-row">
            <row.icon aria-hidden />
            <span className="list-row__text t-strong">{row.title}</span>
            <ChevronRight aria-hidden />
          </Link>
        ))}
      </nav>
      <Button variant="secondary" size="lg" block className="mobile-only" onClick={() => { actions.setToken(null); router.push("/"); }}>Sign out</Button>
    </AccountShell>
  );
}

function AddressEditor({ token, initial, id, onDone, onCancel }: { token: string; initial: AddressInput; id?: number; onDone: () => void; onCancel: () => void }) {
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    const problem = validateAddress(form);
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    try {
      if (id) await updateAddress(token, id, form);
      else await addAddress(token, form);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The address could not be saved.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="card" style={{ gap: 16 }}>
      <p className="t-heading-sm">{id ? "Edit address" : "New address"}</p>
      <AddressFields value={form} onChange={setForm} />
      {error ? <Alert tone="danger" title={error} /> : null}
      <div className="row">
        <Button onClick={save} loading={busy}>Save address</Button>
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

export function AddressesView() {
  const token = useAuthToken();
  const [version, setVersion] = useState(0);
  const { data, error, loading } = useLoad<Address[]>(token, fetchAddresses, [version]);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const reload = () => { setEditing(null); setVersion((value) => value + 1); };
  const toInput = (address: Address): AddressInput => ({ label: address.label, address: address.address, contactName: address.contactName, contactPhone: address.contactPhone, latitude: address.latitude, longitude: address.longitude });

  async function remove(address: Address) {
    if (!token) return;
    setBusyId(address.id);
    setActionError(null);
    try {
      await deleteAddress(token, address.id);
      reload();
    } catch {
      setActionError("That address could not be removed. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function makeDefault(address: Address) {
    if (!token) return;
    setBusyId(address.id);
    setActionError(null);
    try {
      await updateAddress(token, address.id, { ...toInput(address), makeDefault: true });
      reload();
    } catch {
      setActionError("The default address could not be changed. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AccountShell title="Saved addresses" backHref="/account">
      <h1 className="t-heading-xl desktop-only">Saved addresses</h1>
      {loading || !token ? <LogoLoader label="Loading your addresses" /> : null}
      {error ? <Alert tone="danger" title="Your addresses could not be loaded">{error}</Alert> : null}
      {actionError ? <Alert tone="danger" title={actionError} /> : null}
      {data && !data.length && editing !== "new" ? <div className="empty"><MapPin aria-hidden /><p className="t-heading-sm">No saved addresses</p><p className="c-secondary">Save one now, or at checkout.</p></div> : null}
      {data?.length ? (
        <section className="card card--tight card--flat-mobile">
          {data.map((address) => (
            editing === address.id && token ? (
              <div key={address.id} style={{ padding: "16px 0" }}>
                <AddressEditor token={token} id={address.id} initial={toInput(address)} onDone={reload} onCancel={() => setEditing(null)} />
              </div>
            ) : (
              <div className="list-row list-row--top" key={address.id}>
                <MapPin aria-hidden />
                <div className="list-row__text">
                  <span className="row t-strong">{address.label}{address.isDefault ? <Badge>Default</Badge> : null}</span>
                  <span className="t-body-sm c-secondary">{[address.address, address.contactName, address.contactPhone].filter(Boolean).join(" · ")}</span>
                  {!address.isDefault ? <button type="button" className="text-link t-body-sm" style={{ alignSelf: "flex-start" }} disabled={busyId === address.id} onClick={() => void makeDefault(address)}>Make default</button> : null}
                </div>
                <IconButton icon={Pencil} label={`Edit ${address.label}`} onClick={() => setEditing(address.id)} />
                <IconButton icon={Trash2} label={`Remove ${address.label}`} disabled={busyId === address.id} onClick={() => void remove(address)} />
              </div>
            )
          ))}
        </section>
      ) : null}
      {editing === "new" && token ? (
        <AddressEditor token={token} initial={EMPTY_ADDRESS} onDone={reload} onCancel={() => setEditing(null)} />
      ) : data ? (
        <div><Button variant="secondary" icon={Plus} onClick={() => setEditing("new")}>Add an address</Button></div>
      ) : null}
    </AccountShell>
  );
}

/* ---------------- Updates, messages, receipt (Phase 3) ---------------- */

export function UpdatesView() {
  const token = useAuthToken();
  return (
    <AccountShell title="Updates" backHref="/account">
      <div className="stack gap-xs">
        <h1 className="t-heading-xl desktop-only">Updates</h1>
        <p className="c-secondary">Changes to your orders seen in this browser.</p>
      </div>
      {token ? <UpdatesList /> : <LogoLoader label="Loading your updates" />}
    </AccountShell>
  );
}

export function MessagesView() {
  const token = useAuthToken();
  const config = useConfig();
  return (
    <AccountShell title="Messages" backHref="/account">
      <div className="stack gap-xs">
        <h1 className="t-heading-xl desktop-only">Messages</h1>
        <p className="c-secondary">Write to the {config?.restaurantName ?? "Ismak Foods"} team about an order, a refund or anything else. We reply here.</p>
      </div>
      {token ? (
        <section className="card card--flat-mobile">
          <Chat
            label="Messages with the team"
            load={() => fetchSupportMessages(token)}
            send={(message, images) => sendSupportMessage(token, message, images)}
            everyMs={15000}
            empty="No messages yet. Tell us how we can help, and include your order number if it is about an order."
          />
        </section>
      ) : <LogoLoader label="Loading messages" />}
    </AccountShell>
  );
}

function ReceiptRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className={`receipt__row ${strong ? "receipt__row--total" : ""}`}><span>{label}</span><span>{value}</span></div>;
}

export function ReceiptView({ orderId }: { orderId: number }) {
  const config = useConfig();
  const token = useAuthToken();
  const { data, error, loading } = useLoad<[OrderDetails, TrackedOrder]>(token, (t) => Promise.all([fetchOrderDetails(t, orderId), fetchTrackedOrder(t, orderId)]), [orderId]);
  const [details, order] = data ?? [null, null];
  const itemsTotal = details?.items.reduce((sum, item) => sum + item.totalPrice, 0) ?? 0;
  const placed = order?.createdAt ? new Date(order.createdAt) : null;
  const paid = order?.paymentStatus === "paid";

  return (
    <div className="page page--subtle receipt-page">
      <TopBar title="Receipt" backHref={`/account/orders/${orderId}`} />
      <div className="container">
        <div className="receipt-actions no-print">
          <ButtonLink href={`/account/orders/${orderId}`} variant="ghost" className="desktop-only">Back to order</ButtonLink>
          <Button icon={Printer} onClick={() => window.print()} disabled={!data}>Print or save as PDF</Button>
        </div>
        {loading || !token ? <LogoLoader label="Loading your receipt" /> : null}
        {error ? <Alert tone="danger" title="This receipt could not be loaded">{error}</Alert> : null}
        {details && order ? (
          <article className="receipt card" aria-label={`Receipt for order ${orderId}`}>
            <header className="receipt__head">
              <div>
                <p className="t-heading-md">{config?.restaurantName ?? "Ismak Foods"}</p>
                {order.branch ? <p className="t-body-sm c-secondary">{order.branch.name}{order.branch.address ? ` · ${order.branch.address}` : ""}</p> : null}
                {config?.phone ? <p className="t-body-sm c-secondary">{config.phone}</p> : null}
              </div>
              <div className="receipt__meta">
                <p className="t-strong">Receipt · Order #{order.id}</p>
                {placed ? <p className="t-body-sm c-secondary">{placed.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</p> : null}
                <p className="t-body-sm c-secondary">{order.orderType === "delivery" ? "Delivery" : "Pickup"}</p>
              </div>
            </header>
            {order.address && order.orderType === "delivery" ? (
              <p className="t-body-sm"><span className="c-secondary">Deliver to: </span>{[order.address.contactName, order.address.address, order.address.contactPhone].filter(Boolean).join(" · ")}</p>
            ) : null}
            <div className="receipt__items">
              {details.items.map((item, index) => (
                <div key={index} className="receipt__row receipt__row--item">
                  <span>
                    {item.quantity} × {item.name}
                    {item.variations.length ? <span className="t-body-sm c-secondary"><br />{item.variations.join(", ")}</span> : null}
                  </span>
                  <span>{formatPrice(config, item.totalPrice)}</span>
                </div>
              ))}
            </div>
            <div className="receipt__totals">
              <ReceiptRow label="Items" value={formatPrice(config, itemsTotal)} />
              {order.couponDiscount ? <ReceiptRow label={`Coupon${order.couponCode ? ` (${order.couponCode})` : ""}`} value={`− ${formatPrice(config, order.couponDiscount)}`} /> : null}
              {order.extraDiscount ? <ReceiptRow label="Discount" value={`− ${formatPrice(config, order.extraDiscount)}`} /> : null}
              {order.tax ? <ReceiptRow label="Tax" value={formatPrice(config, order.tax)} /> : null}
              {order.orderType === "delivery" ? <ReceiptRow label="Delivery" value={order.deliveryCharge ? formatPrice(config, order.deliveryCharge) : "Free"} /> : null}
              <ReceiptRow label="Total" value={formatPrice(config, order.amount + order.deliveryCharge)} strong />
            </div>
            <div className="receipt__payment">
              <ReceiptRow label="Payment" value={order.paymentMethod ? order.paymentMethod.replaceAll("_", " ") : "Not set"} />
              <ReceiptRow label="Status" value={paid ? "Paid" : "Not paid"} />
              {order.transactionReference ? <ReceiptRow label="Reference" value={order.transactionReference} /> : null}
            </div>
            <footer className="receipt__foot t-body-sm c-secondary">Thank you for ordering with {config?.restaurantName ?? "Ismak Foods"}.</footer>
          </article>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Favourites and rewards (Phase 4) ---------------- */

export function FavouritesView() {
  const token = useAuthToken();
  const config = useConfig();
  const branch = useBranch();
  const { products, loading } = useFavourites(token, config, branch?.id);
  const busy = useLoaderHold(!token || (loading && !products.length));
  return (
    <AccountShell title="Favourites" backHref="/account">
      <h1 className="t-heading-xl desktop-only">Favourites</h1>
      {busy ? <LogoLoader label="Loading your favourites" /> : null}
      {!busy && !products.length ? (
        <div className="empty">
          <Heart aria-hidden />
          <p className="t-heading-sm">No favourites yet</p>
          <p className="c-secondary">Tap the heart on any dish to save it here.</p>
          <ButtonLink href="/menu" variant="secondary">Browse the menu</ButtonLink>
        </div>
      ) : null}
      {!busy && products.length ? <div className="product-grid product-grid--account">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div> : null}
    </AccountShell>
  );
}

function TransactionList({ items, unit }: { items: Transaction[]; unit: (value: number) => string }) {
  if (!items.length) return <p className="t-body-sm c-secondary">No activity yet.</p>;
  return (
    <div>
      {items.map((item) => (
        <div key={item.id} className="list-row">
          <div className="list-row__text">
            <span className="t-strong">{item.label}</span>
            <span className="t-body-sm c-secondary">{formatOrderDate(item.at)}</span>
          </div>
          <span className={`t-strong ${item.credit > 0 ? "c-success" : ""}`}>{item.credit > 0 ? `+ ${unit(item.credit)}` : `− ${unit(item.debit)}`}</span>
        </div>
      ))}
    </div>
  );
}

function PointsCard({ token, rewards, onChanged }: { token: string; rewards: Rewards; onChanged: () => void }) {
  const config = useConfig();
  const loyalty = config?.loyalty;
  const [history, setHistory] = useState<Transaction[] | null>(null);
  const busyHistory = useLoaderHold(!history);
  const [amount, setAmount] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "success" | "danger"; text: string } | null>(null);
  useEffect(() => {
    fetchPointTransactions(token).then(setHistory).catch(() => setHistory([]));
  }, [token, rewards.points]);
  if (!loyalty) return null;
  const rate = loyalty.exchangeRate > 0 ? loyalty.exchangeRate : null;
  const worth = rate ? rewards.points / rate : 0;
  const points = Number(amount);

  async function convert() {
    if (!Number.isFinite(points) || points <= 0) return setMessage({ tone: "danger", text: "Enter how many points to convert." });
    if (points < loyalty!.minimum) return setMessage({ tone: "danger", text: `Convert at least ${loyalty!.minimum.toLocaleString("en-UG")} points at a time.` });
    if (points > rewards.points) return setMessage({ tone: "danger", text: "You don't have that many points." });
    setBusy(true);
    setMessage(null);
    try {
      await transferPointsToWallet(token, points);
      setAmount("");
      setMessage({ tone: "success", text: `${points.toLocaleString("en-UG")} points converted to wallet credit.` });
      onChanged();
    } catch (err) {
      setMessage({ tone: "danger", text: err instanceof Error ? err.message : "Points could not be converted." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card card--flat-mobile stack gap-lg" aria-labelledby="points-title">
      <div className="reward-head">
        <Gift aria-hidden />
        <div className="stack gap-xs">
          <h2 id="points-title" className="t-heading-sm">Loyalty points</h2>
          <p className="t-body-sm c-secondary">Earn {loyalty.earnPercent}% of every order back as points once it&apos;s delivered.</p>
        </div>
        <div className="reward-head__value">
          <span className="t-heading-lg">{rewards.points.toLocaleString("en-UG")}</span>
          {rate ? <span className="t-body-sm c-secondary">worth {formatPrice(config, worth)}</span> : null}
        </div>
      </div>
      {config?.wallet && rate ? (
        <div className="stack gap-sm">
          <div className="row gap-sm" style={{ alignItems: "flex-end", flexWrap: "wrap" }}>
            <div style={{ flex: "1 1 180px" }}>
              <TextField label="Points to convert" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value.replace(/\D/g, ""))} placeholder={`At least ${loyalty.minimum.toLocaleString("en-UG")}`} />
            </div>
            <Button variant="secondary" loading={busy} onClick={convert}>Convert to wallet credit</Button>
          </div>
          <p className="t-body-sm c-tertiary">{rate.toLocaleString("en-UG")} points = {formatPrice(config, 1)} of wallet credit.</p>
          {message ? <Alert tone={message.tone} title={message.text} /> : null}
        </div>
      ) : null}
      {busyHistory || !history ? <LogoLoader label="Loading points activity" size={64} /> : <TransactionList items={history} unit={(value) => `${value.toLocaleString("en-UG")} pts`} />}
    </section>
  );
}

function WalletCard({ token, rewards }: { token: string; rewards: Rewards }) {
  const config = useConfig();
  const [history, setHistory] = useState<Transaction[] | null>(null);
  const busyHistory = useLoaderHold(!history);
  useEffect(() => {
    fetchWalletTransactions(token).then(setHistory).catch(() => setHistory([]));
  }, [token, rewards.walletBalance]);
  return (
    <section className="card card--flat-mobile stack gap-lg" aria-labelledby="wallet-title">
      <div className="reward-head">
        <Wallet aria-hidden />
        <div className="stack gap-xs">
          <h2 id="wallet-title" className="t-heading-sm">Wallet</h2>
          <p className="t-body-sm c-secondary">Use your balance to pay at checkout. Refunds and rewards land here.</p>
        </div>
        <div className="reward-head__value"><span className="t-heading-lg">{formatPrice(config, rewards.walletBalance)}</span></div>
      </div>
      {busyHistory || !history ? <LogoLoader label="Loading wallet activity" size={64} /> : <TransactionList items={history} unit={(value) => formatPrice(config, value)} />}
    </section>
  );
}

function ReferralCard({ code }: { code: string }) {
  const config = useConfig();
  const [copied, setCopied] = useState(false);
  const name = config?.restaurantName ?? "Ismak Foods";
  const reward = config?.referral.friendDiscount
    ? config.referral.friendDiscountType === "percent" ? `${config.referral.friendDiscount}% off` : `${formatPrice(config, config.referral.friendDiscount)} off`
    : null;
  const message = `Order from ${name} and use my code ${code} when you create your account${reward ? ` to get ${reward} your first order` : ""}.`;
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section className="card card--flat-mobile stack gap-lg" aria-labelledby="refer-title">
      <div className="reward-head">
        <Share2 aria-hidden />
        <div className="stack gap-xs">
          <h2 id="refer-title" className="t-heading-sm">Refer a friend</h2>
          <p className="t-body-sm c-secondary">Share your code. When a friend signs up with it and their first order is delivered, you both get the reward {name} has set{reward ? `; they get ${reward}` : ""}.</p>
        </div>
      </div>
      <div className="refer-code">
        <span className="refer-code__value" aria-label={`Your code, ${code}`}>{code}</span>
        <Button variant="secondary" icon={copied ? Check : Copy} onClick={copy}>{copied ? "Copied" : "Copy code"}</Button>
        {canShare ? <Button variant="ghost" icon={Share2} onClick={() => navigator.share({ title: name, text: message, url: window.location.origin }).catch(() => undefined)}>Share</Button> : null}
      </div>
    </section>
  );
}

export function RewardsView() {
  const token = useAuthToken();
  const config = useConfig();
  const [version, setVersion] = useState(0);
  const { data, error, loading } = useLoad<Rewards>(token, fetchRewards, [version]);
  const on = rewardsRunning(config);
  return (
    <AccountShell title="Rewards" backHref="/account">
      <h1 className="t-heading-xl desktop-only">Rewards</h1>
      {!on ? (
        <div className="empty">
          <Gift aria-hidden />
          <p className="t-heading-sm">No rewards running right now</p>
          <p className="c-secondary">Loyalty points, wallet credit and referral rewards will show here when {config?.restaurantName ?? "Ismak Foods"} turns them on.</p>
        </div>
      ) : null}
      {on && (loading || !token) ? <LogoLoader label="Loading your rewards" /> : null}
      {error ? <Alert tone="danger" title="Your rewards could not be loaded">{error}</Alert> : null}
      {on && data && token ? (
        <>
          {config?.loyalty.on ? <PointsCard token={token} rewards={data} onChanged={() => setVersion((value) => value + 1)} /> : null}
          {config?.wallet ? <WalletCard token={token} rewards={data} /> : null}
          {config?.referral.on && data.referCode ? <ReferralCard code={data.referCode} /> : null}
        </>
      ) : null}
    </AccountShell>
  );
}
