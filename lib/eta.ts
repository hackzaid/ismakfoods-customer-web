import type { GeoPoint, TrackedOrder } from "./api";
import { distanceKm } from "./geo";

/** City riding in Kampala: roads run about a third longer than the straight line, at roughly 18 km/h door to door. */
const ROAD_FACTOR = 1.35;
const RIDER_KMH = 18;
/** Parking, finding the gate, handing over. */
const HANDOVER_MIN = 3;

export type Eta = { label: string; at: Date | null; note?: string };

export function travelMinutes(from: GeoPoint, to: GeoPoint) {
  return Math.round((distanceKm(from, to) * ROAD_FACTOR * 60) / RIDER_KMH) + HANDOVER_MIN;
}

export function clockTime(date: Date) {
  return new Intl.DateTimeFormat("en-UG", { hour: "numeric", minute: "2-digit" }).format(date);
}

function hasPoint(value: Partial<GeoPoint> | null | undefined): value is GeoPoint {
  return !!value && typeof value.latitude === "number" && typeof value.longitude === "number";
}

/** When the customer asked for it, if they scheduled the order for later. */
function scheduledFor(order: TrackedOrder): Date | null {
  if (!order.deliveryDate || !order.deliveryTime) return null;
  const at = new Date(`${order.deliveryDate}T${order.deliveryTime.slice(0, 5)}:00`);
  if (Number.isNaN(at.getTime()) || !order.createdAt) return null;
  const placed = new Date(order.createdAt);
  // A schedule close to placement time is just "as soon as possible".
  return at.getTime() - placed.getTime() > (order.preparationMinutes + 20) * 60000 ? at : null;
}

/**
 * An honest estimate from the branch's own preparation time and real distances, never a made-up countdown.
 * Returns null when there is nothing worth estimating (finished, cancelled, or missing data).
 */
export function estimate(order: TrackedOrder, rider: GeoPoint | null, now = new Date()): Eta | null {
  const delivery = order.orderType === "delivery";
  const scheduled = scheduledFor(order);
  if (["delivered", "canceled", "cancelled", "failed", "returned"].includes(order.status)) return null;

  if (order.status === "out_for_delivery" && delivery) {
    const from = hasPoint(rider) ? rider : hasPoint(order.branch) ? order.branch : null;
    if (!from || !hasPoint(order.address)) return { label: "On the way to you", at: null };
    const at = new Date(now.getTime() + travelMinutes(from, order.address) * 60000);
    return { label: `Arriving around ${clockTime(at)}`, at, note: hasPoint(rider) ? "From the rider's last reported position" : "From the branch, until the rider's position comes in" };
  }

  if (scheduled) return { label: `${delivery ? "Delivery" : "Pickup"} scheduled for ${clockTime(scheduled)}`, at: scheduled };
  if (!order.createdAt) return null;

  const placed = new Date(order.createdAt);
  const ready = new Date(placed.getTime() + order.preparationMinutes * 60000);
  if (order.status === "done" && !delivery) return { label: "Ready for collection", at: null };

  const late = ready.getTime() < now.getTime();
  if (!delivery) return late ? { label: "Ready any minute now", at: null } : { label: `Ready around ${clockTime(ready)}`, at: ready };

  const start = late ? now : ready;
  const travel = hasPoint(order.branch) && hasPoint(order.address) ? travelMinutes(order.branch, order.address) : null;
  if (travel === null) return late ? { label: "Leaving the kitchen soon", at: null } : { label: `Ready around ${clockTime(ready)}`, at: ready };
  const arrive = new Date(start.getTime() + travel * 60000);
  return { label: `Arriving around ${clockTime(arrive)}`, at: arrive, note: late ? "Updated as the kitchen finishes your order" : `Ready around ${clockTime(ready)}, then about ${travel} minutes on the road` };
}
