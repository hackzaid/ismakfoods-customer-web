"use client";

import { Check, LocateFixed, MapPin, Tag, X } from "lucide-react";
import { useEffect, useState } from "react";
import { applyCoupon, couponDiscount, fetchCoupons, localDate, placeDetails, searchPlaces, type AddressInput, type AppConfig, type Coupon, type PlaceSuggestion } from "@/lib/api";
import { formatPrice } from "@/lib/format";
import { currentPosition } from "@/lib/geo";
import { useConfig } from "./config-context";
import { Alert, Button, TextField } from "./ui";

/* ---------------- Address form ---------------- */

export const EMPTY_ADDRESS: AddressInput = { label: "Home", address: "", contactName: "", contactPhone: "", latitude: null, longitude: null };

/**
 * Address fields with two ways to place the address on the map: search (when the API's map key works) and
 * the phone's own location. Coordinates let us pick the right branch and check the delivery area.
 */
export function AddressFields({ value, onChange }: { value: AddressInput; onChange: (next: AddressInput) => void }) {
  const [query, setQuery] = useState("");
  const [places, setPlaces] = useState<PlaceSuggestion[]>([]);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const pinned = value.latitude != null && value.longitude != null;

  useEffect(() => {
    const term = query.trim();
    if (term.length < 3) return;
    let alive = true;
    const timer = setTimeout(() => { searchPlaces(term).then((found) => alive && setPlaces(found)); }, 300);
    return () => { alive = false; clearTimeout(timer); };
  }, [query]);

  async function pickPlace(place: PlaceSuggestion) {
    setPlaces([]);
    setQuery("");
    const details = await placeDetails(place.placeId);
    onChange({ ...value, address: details?.address || place.label, latitude: details?.latitude ?? null, longitude: details?.longitude ?? null });
  }

  async function useLocation() {
    setLocating(true);
    setLocError(null);
    try {
      const point = await currentPosition();
      onChange({ ...value, latitude: point.latitude, longitude: point.longitude });
    } catch (err) {
      setLocError(err instanceof Error ? err.message : "Your location could not be found.");
    } finally {
      setLocating(false);
    }
  }

  return (
    <div className="stack gap-md">
      <TextField label="Label" value={value.label} onChange={(event) => onChange({ ...value, label: event.target.value })} help="For example: Home or Office" />
      <div className="stack gap-xs">
        <TextField
          label="Address" value={value.address} placeholder="Plot, street and area" autoComplete="street-address"
          onChange={(event) => { onChange({ ...value, address: event.target.value }); setQuery(event.target.value); }}
        />
        {places.length ? (
          <ul className="search-suggest__list" style={{ position: "static", animation: "none" }} role="listbox" aria-label="Matching addresses">
            {places.map((place) => (
              <li key={place.placeId} className="search-suggest__item" role="option" aria-selected={false} onClick={() => void pickPlace(place)}>
                <MapPin aria-hidden /><span>{place.label}</span>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="row" style={{ flexWrap: "wrap" }}>
          <Button type="button" variant="ghost" className="btn--flush" icon={pinned ? Check : LocateFixed} loading={locating} onClick={useLocation}>
            {pinned ? "Location pinned" : "Use my current location"}
          </Button>
          {pinned ? <span className="t-body-sm c-tertiary">Helps the rider find you and confirms we deliver there.</span> : null}
        </div>
        {locError ? <p className="t-body-sm c-danger" role="status">{locError}</p> : null}
      </div>
      <TextField label="Contact name" value={value.contactName} onChange={(event) => onChange({ ...value, contactName: event.target.value })} autoComplete="name" />
      <TextField label="Contact phone" type="tel" value={value.contactPhone} onChange={(event) => onChange({ ...value, contactPhone: event.target.value })} placeholder="07XX XXX XXX" autoComplete="tel" />
    </div>
  );
}

export function validateAddress(value: AddressInput): string | null {
  if (!value.address.trim() || !value.contactName.trim() || !value.contactPhone.trim()) return "Fill in the address, contact name and phone number.";
  return null;
}

/* ---------------- When ---------------- */

export type When = { kind: "asap" } | { kind: "scheduled"; date: string; time: string };

function minutesOf(value?: string | null): number | null {
  if (!value) return null;
  const [h, m] = value.split(":").map(Number);
  return Number.isFinite(h) ? h * 60 + (m || 0) : null;
}

function label(minutes: number) {
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Slot start times within opening hours; today's start at least `leadMinutes` from now. */
export function scheduleSlots(config: AppConfig | null, day: "today" | "tomorrow", now: Date, leadMinutes: number): string[] {
  const step = config?.scheduleSlotMinutes || 0;
  const open = minutesOf(config?.openTime) ?? 8 * 60;
  let close = minutesOf(config?.closeTime) ?? 22 * 60;
  if (close <= open) close = 24 * 60 - 1;
  if (!step) return [];
  const earliest = day === "today" ? now.getHours() * 60 + now.getMinutes() + leadMinutes : 0;
  const slots: string[] = [];
  for (let t = Math.ceil(Math.max(open, earliest) / step) * step; t + step <= close + 1; t += step) slots.push(label(t));
  return slots;
}

export function WhenPicker({ value, onChange, leadMinutes }: { value: When; onChange: (next: When) => void; leadMinutes: number }) {
  const config = useConfig();
  const [now] = useState(() => new Date());
  const [day, setDay] = useState<"today" | "tomorrow">("today");
  const today = scheduleSlots(config, "today", now, leadMinutes);
  const tomorrow = scheduleSlots(config, "tomorrow", now, leadMinutes);
  const slots = day === "today" ? today : tomorrow;
  const date = localDate(day === "today" ? now : new Date(now.getTime() + 864e5));
  if (!config?.scheduleSlotMinutes || (!today.length && !tomorrow.length)) return null;
  return (
    <div className="stack gap-md">
      <div className="option-grid option-grid--2" role="radiogroup" aria-label="When">
        <label className="option option--radio">
          <input type="radio" name="when" checked={value.kind === "asap"} onChange={() => onChange({ kind: "asap" })} />
          <span className="option__control" aria-hidden />
          <span className="option__text"><span className="option__title">As soon as possible</span><span className="option__desc">Prepared right away</span></span>
        </label>
        <label className="option option--radio">
          <input type="radio" name="when" checked={value.kind === "scheduled"} onChange={() => { const first = slots[0] ?? tomorrow[0]; if (first) onChange({ kind: "scheduled", date: slots[0] ? date : localDate(new Date(now.getTime() + 864e5)), time: first }); if (!slots[0]) setDay("tomorrow"); }} />
          <span className="option__control" aria-hidden />
          <span className="option__text"><span className="option__title">Schedule for later</span><span className="option__desc">Pick a {config.scheduleSlotMinutes}-minute slot</span></span>
        </label>
      </div>
      {value.kind === "scheduled" ? (
        <div className="stack gap-sm">
          <div className="segmented" role="group" aria-label="Day" style={{ maxWidth: 320 }}>
            <button type="button" aria-pressed={day === "today"} disabled={!today.length} onClick={() => { setDay("today"); if (today[0]) onChange({ kind: "scheduled", date: localDate(now), time: today[0] }); }}>Today</button>
            <button type="button" aria-pressed={day === "tomorrow"} onClick={() => { setDay("tomorrow"); if (tomorrow[0]) onChange({ kind: "scheduled", date: localDate(new Date(now.getTime() + 864e5)), time: tomorrow[0] }); }}>Tomorrow</button>
          </div>
          <div className="slot-grid" role="group" aria-label="Time slot">
            {slots.map((slot) => (
              <button key={slot} type="button" className="slot" aria-pressed={value.date === date && value.time === slot} onClick={() => onChange({ kind: "scheduled", date, time: slot })}>{slot}</button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ---------------- Coupon ---------------- */

export function CouponBox({ token, subtotal, coupon, onChange }: { token: string; subtotal: number; coupon: Coupon | null; onChange: (next: Coupon | null) => void }) {
  const config = useConfig();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [offers, setOffers] = useState<Coupon[]>([]);

  useEffect(() => {
    let alive = true;
    fetchCoupons(token, subtotal).then((result) => alive && setOffers(result.available)).catch(() => undefined);
    return () => { alive = false; };
  }, [token, subtotal]);

  async function apply(value: string) {
    if (!value.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const found = await applyCoupon(token, value);
      if (subtotal < found.minPurchase) throw new Error(`This code needs an order of at least ${formatPrice(config, found.minPurchase)}.`);
      onChange(found);
      setCode("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code could not be applied.");
    } finally {
      setBusy(false);
    }
  }

  const describe = (c: Coupon) => (c.discountType === "percent" ? `${c.discount}% off${c.maxDiscount ? `, up to ${formatPrice(config, c.maxDiscount)}` : ""}` : `${formatPrice(config, c.discount)} off`);

  if (coupon) {
    const saving = couponDiscount(coupon, subtotal);
    return (
      <div className="coupon-applied" role="status">
        <span className="row"><Tag aria-hidden width={18} />{coupon.code} applied · you save {formatPrice(config, saving)}</span>
        <button type="button" className="icon-btn" aria-label="Remove coupon" onClick={() => onChange(null)}><X aria-hidden /></button>
      </div>
    );
  }
  return (
    <div className="stack gap-md">
      {offers.length ? (
        <div className="coupon-chips" aria-label="Available coupons">
          {offers.slice(0, 4).map((offer) => (
            <button key={offer.code} type="button" className="coupon-chip" onClick={() => void apply(offer.code)} disabled={busy}>
              <strong>{offer.code}</strong><span>{describe(offer)}</span>
            </button>
          ))}
        </div>
      ) : null}
      {/* Not a <form>: this sits inside the checkout form, and forms cannot nest. Enter applies the code. */}
      <div className="coupon-row">
        <TextField
          label="Coupon code" value={code} autoCapitalize="characters"
          onChange={(event) => setCode(event.target.value.toUpperCase())}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void apply(code); } }}
        />
        <Button type="button" variant="secondary" loading={busy} disabled={!code.trim()} onClick={() => void apply(code)}>Apply</Button>
      </div>
      {error ? <Alert tone="danger" title={error} /> : null}
    </div>
  );
}
