"use client";

import { UpdatesBell } from "./updates";
import { ChevronDown, Loader2, LocateFixed, MapPin, ShoppingBag, User } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getPublicAssetUrl } from "@/lib/api";
import { cartCount, cartTotal } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { currentPosition, rankBranches } from "@/lib/geo";
import { actions, useStore } from "@/lib/store";
import { useBranch, useConfig } from "./config-context";
import { SearchSuggest } from "./search-suggest";
import { Option } from "./ui";

function SearchBox({ className }: { className?: string }) {
  const params = useSearchParams();
  return <SearchSuggest variant="header" className={className} initial={params.get("q") ?? ""} />;
}

function BranchSelect() {
  const config = useConfig();
  const branch = useBranch();
  const { fulfilment, location } = useStore();
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const branches = config?.branches ?? [];
  const canDeliver = config?.delivery !== false;
  const canPickup = config?.selfPickup !== false;
  const ranked = location ? rankBranches(branches, location) : [];
  const kmFor = (id: number) => ranked.find((match) => match.branch.id === id)?.km;

  // Picks the nearest branch whose delivery radius reaches the customer; if none does, says so and offers pickup.
  async function locateMe() {
    setLocating(true);
    setNote(null);
    try {
      const point = await currentPosition();
      actions.setLocation(point);
      const matches = rankBranches(branches, point);
      const best = matches.find((match) => match.covers);
      if (best) {
        actions.setBranch(best.branch.id);
        setNote(`${best.branch.name} delivers to you, about ${best.km.toFixed(1)} km away.`);
      } else if (matches[0]) {
        actions.setBranch(matches[0].branch.id);
        if (canPickup) actions.setFulfilment("take_away");
        setNote(`No branch delivers this far yet. ${matches[0].branch.name} is nearest, ${matches[0].km.toFixed(1)} km away${canPickup ? ", so we switched you to pickup" : ""}.`);
      } else {
        setNote("Branch locations are not set up yet. Pick a branch below.");
      }
    } catch (err) {
      setNote(err instanceof Error ? err.message : "Your location could not be found.");
    } finally {
      setLocating(false);
    }
  }

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent | KeyboardEvent) => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !ref.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  if (!branch) return null;
  return (
    <div className="branch-select" ref={ref}>
      <button type="button" className="branch-select__button" aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((value) => !value)}>
        <MapPin aria-hidden />
        <span className="branch-select__text">
          <span className="branch-select__mode">{fulfilment === "take_away" ? "Pickup" : "Delivery"}</span>
          <span className="branch-select__name">{branch.name}</span>
        </span>
        <ChevronDown aria-hidden />
      </button>
      {open ? (
        <div className="popover" role="dialog" aria-label="Delivery or pickup">
          {canDeliver && canPickup ? (
            <div className="segmented" role="group" aria-label="Delivery or pickup">
              <button type="button" aria-pressed={fulfilment === "delivery"} onClick={() => actions.setFulfilment("delivery")}>Delivery</button>
              <button type="button" aria-pressed={fulfilment === "take_away"} onClick={() => actions.setFulfilment("take_away")}>Pickup</button>
            </div>
          ) : null}
          {branches.some((entry) => entry.latitude != null) ? (
            <div className="stack gap-xs">
              <button type="button" className="btn btn--secondary btn--block" onClick={locateMe} disabled={locating} aria-busy={locating || undefined}>
                {locating ? <Loader2 className="spin" aria-hidden /> : <LocateFixed aria-hidden />}
                {locating ? "Finding you" : "Use my location"}
              </button>
              {note ? <p className="t-body-sm c-secondary" role="status">{note}</p> : null}
            </div>
          ) : null}
          {branches.length > 1 ? (
            <div className="stack gap-sm">
              <p className="t-label-md">Branch</p>
              <div className="option-list">
                {branches.map((entry) => {
                  const km = kmFor(entry.id);
                  const covers = ranked.find((match) => match.branch.id === entry.id)?.covers;
                  const distance = km != null ? `${km.toFixed(1)} km away${covers === false ? ", outside delivery area" : ""}` : undefined;
                  return (
                    <Option key={entry.id} type="radio" name="branch" checked={entry.id === branch.id} title={entry.name} description={distance ?? (entry.address || undefined)}
                      onChange={() => { actions.setBranch(entry.id); setOpen(false); }} />
                  );
                })}
              </div>
              <p className="t-body-sm c-tertiary">Changing branch empties your cart, because menus and prices differ by branch.</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const config = useConfig();
  const { cart, token } = useStore();
  const count = cartCount(cart);
  const logo = getPublicAssetUrl(config?.logoUrl ?? config?.logoPath, config?.baseUrls.restaurant_image_url);
  const name = config?.restaurantName ?? "Ismak Foods";
  const isHome = usePathname() === "/";
  return (
    <header className="site-header" style={{ viewTransitionName: "site-header" }}>
      <div className="container">
        <div className="site-header__bar">
          <Link href="/" className="site-header__logo" aria-label={`${name} menu`}>
            {logo ? <Image src={logo} alt={name}  width={88} height={40} sizes="88px" priority /> : <span className="t-heading-sm">{name}</span>}
          </Link>
          <BranchSelect />
          {isHome ? <span className="site-header__spacer" /> : <SearchBox className="site-header__search site-header__search-desktop" />}
          <div className="site-header__actions">
            <Link href="/menu" className="btn btn--ghost site-header__orders">Menu</Link>
            <Link href={token ? "/account/orders" : "/sign-in?next=/account/orders"} className="btn btn--ghost site-header__orders">Orders</Link>
            <UpdatesBell />
            <Link href={token ? "/account" : "/sign-in?next=/account"} className="icon-btn" aria-label={token ? "Your account" : "Sign in"}><User aria-hidden /></Link>
            <Link href="/cart" className="icon-btn site-header__cart-icon" aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
              <ShoppingBag aria-hidden />
              {count ? <span key={count} className="count-dot bump" aria-hidden>{count}</span> : null}
            </Link>
            <button type="button" className="btn btn--primary cart-button" onClick={() => actions.openCart(true)} aria-label={`Open cart, ${count} item${count === 1 ? "" : "s"}, ${formatPrice(config, cartTotal(cart))}`}>
              <ShoppingBag aria-hidden />
              <span>Cart{count ? <> · <span key={count} className="bump">{count}</span></> : null}</span>
            </button>
          </div>
        </div>
        {isHome ? null : <SearchBox className="site-header__search site-header__search-mobile" />}
      </div>
    </header>
  );
}
