"use client";

import { Bell, BellRing, Clock, MessageCircle, Phone, Star } from "lucide-react";
import dynamic from "next/dynamic";
import { useCallback, useState, useSyncExternalStore } from "react";
import { fetchOrderMessages, fetchRiderLocation, fetchTrackedOrder, sendOrderMessage, type GeoPoint, type TrackedOrder } from "@/lib/api";
import { estimate } from "@/lib/eta";
import { recordStatus } from "@/lib/order-updates";
import { usePolling } from "@/lib/polling";
import { Chat } from "./chat";
import { Button } from "./ui";

const LiveMap = dynamic(() => import("./live-map").then((module) => module.LiveMap), {
  ssr: false,
  loading: () => <div className="live-map live-map--loading" aria-hidden />
});

export const ACTIVE_STATUSES = new Set(["pending", "confirmed", "processing", "cooking", "done", "out_for_delivery"]);

function point(value: Partial<GeoPoint> | null | undefined): GeoPoint | null {
  return value && typeof value.latitude === "number" && typeof value.longitude === "number" ? { latitude: value.latitude, longitude: value.longitude } : null;
}

/** Follows an order while it is active: every 15 s on screen, paused in background tabs, stopped once finished. */
export function useTrackedOrder(token: string | null, orderId: number) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [failed, setFailed] = useState(false);
  const active = !order || ACTIVE_STATUSES.has(order.status);
  const poll = useCallback(async () => {
    if (!token) return;
    try {
      const next = await fetchTrackedOrder(token, orderId);
      setOrder(next);
      setFailed(false);
      recordStatus(next.id, next.status);
    } catch {
      setFailed(true);
    }
  }, [token, orderId]);
  usePolling(poll, token && active ? 15000 : null);
  return { order, failed };
}

/** The rider's position while the order is out, every 12 s. */
function useRiderPosition(token: string, order: TrackedOrder | null) {
  const [position, setPosition] = useState<GeoPoint | null>(null);
  const live = order?.status === "out_for_delivery" && order.orderType === "delivery" && order.rider;
  const orderId = order?.id;
  const riderId = order?.rider?.id;
  const poll = useCallback(async () => {
    if (!orderId || !riderId) return;
    const next = await fetchRiderLocation(token, orderId, riderId).catch(() => null);
    if (next) setPosition({ latitude: next.latitude, longitude: next.longitude });
  }, [token, orderId, riderId]);
  usePolling(poll, live ? 12000 : null);
  return live ? position : null;
}

/** ETA, map and rider for an active order. Renders nothing once the order is finished. */
export function LiveOrderPanel({ token, order }: { token: string; order: TrackedOrder }) {
  const rider = useRiderPosition(token, order);
  const eta = estimate(order, rider);
  const [chatOpen, setChatOpen] = useState(false);
  if (!ACTIVE_STATUSES.has(order.status)) return null;
  const destination = point(order.address);
  const showMap = order.status === "out_for_delivery" && order.orderType === "delivery" && (destination || rider);
  const canChat = !!order.rider;

  return (
    <div className="live-order">
      {eta ? (
        <div className="eta">
          <Clock aria-hidden />
          <div className="stack gap-xs">
            <p className="t-heading-sm">{eta.label}</p>
            {eta.note ? <p className="t-body-sm c-secondary">{eta.note}</p> : null}
          </div>
        </div>
      ) : null}

      {showMap ? <LiveMap branch={point(order.branch)} destination={destination} rider={rider} label="Map showing your rider and delivery address" /> : null}

      {order.rider ? (
        <div className="rider">
          {/* eslint-disable-next-line @next/next/no-img-element -- a 48 px photo from the API; not worth the image optimiser */}
          {order.rider.imageUrl ? <img className="rider__photo" src={order.rider.imageUrl} alt="" width={48} height={48} /> : <span className="rider__photo rider__photo--initial" aria-hidden>{order.rider.name.charAt(0)}</span>}
          <div className="rider__text">
            <span className="t-strong">{order.rider.name}</span>
            <span className="t-body-sm c-secondary">
              Your rider{order.rider.rating ? <> · <Star aria-hidden className="rider__star" /> {order.rider.rating}</> : null}
            </span>
          </div>
          <div className="rider__actions">
            {order.rider.phone ? <a className="icon-btn" href={`tel:${order.rider.phone.replace(/\s+/g, "")}`} aria-label={`Call ${order.rider.name}`}><Phone aria-hidden /></a> : null}
            {canChat ? <button type="button" className="icon-btn" aria-expanded={chatOpen} aria-label={`Message ${order.rider.name}`} onClick={() => setChatOpen(!chatOpen)}><MessageCircle aria-hidden /></button> : null}
          </div>
        </div>
      ) : null}

      {canChat && chatOpen ? (
        <Chat
          label={`Messages with ${order.rider?.name ?? "your rider"}`}
          load={() => fetchOrderMessages(token, order.id)}
          send={(message, images) => sendOrderMessage(token, order.id, message, images)}
          empty="Send your rider a note, like a gate code or a landmark."
          placeholder={`Message ${order.rider?.name.split(" ")[0] ?? "your rider"}`}
        />
      ) : null}
    </div>
  );
}

const subscribeNothing = () => () => undefined;

/** Offers browser notifications once, after an order exists. Honest about the limit: the site must be open. */
export function NotifyPrompt() {
  const supported = useSyncExternalStore(subscribeNothing, () => typeof Notification !== "undefined", () => false);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const current = permission ?? (supported ? Notification.permission : "denied");
  if (!supported || current === "denied") return null;
  if (current === "granted") {
    return <p className="t-body-sm c-secondary row gap-xs"><BellRing aria-hidden className="icon-sm" /> We will notify you in this browser when your order changes, while the site is open in a tab.</p>;
  }
  return (
    <div className="notify-prompt">
      <Bell aria-hidden />
      <p className="t-body-sm">Get a notification in this browser when your order moves to the next step.</p>
      <Button variant="secondary" onClick={async () => setPermission(await Notification.requestPermission())}>Turn on</Button>
    </div>
  );
}
