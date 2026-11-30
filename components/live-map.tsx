"use client";

import "leaflet/dist/leaflet.css";
import type { LatLngExpression, Map as LeafletMap, Marker } from "leaflet";
import { useEffect, useRef } from "react";
import type { GeoPoint } from "@/lib/api";

type Props = { branch?: GeoPoint | null; destination?: GeoPoint | null; rider?: GeoPoint | null; label?: string };

const pin = (kind: "branch" | "home" | "rider") => `<span class="map-pin map-pin--${kind}" aria-hidden="true"></span>`;

/**
 * The order on a map: the branch, the delivery address and, once out, the rider. Uses OpenStreetMap data
 * (no API key). The rider's marker glides between reported positions instead of jumping.
 */
export function LiveMap({ branch, destination, rider, label = "Map of your delivery" }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<LeafletMap | null>(null);
  const riderMarker = useRef<Marker | null>(null);
  const L = useRef<typeof import("leaflet") | null>(null);
  const fitted = useRef(false);
  const latest = useRef<Props>({});

  // Create the map once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const leaflet = await import("leaflet");
      if (cancelled || !box.current || map.current) return;
      L.current = leaflet;
      const instance = leaflet.map(box.current, { zoomControl: true, attributionControl: true, scrollWheelZoom: false });
      leaflet.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(instance);
      map.current = instance;
      draw();
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      riderMarker.current = null;
      fitted.current = false;
    };
  }, []);

  function draw() {
    const leaflet = L.current, instance = map.current;
    if (!leaflet || !instance) return;
    const { branch, destination, rider } = latest.current;
    const icon = (kind: "branch" | "home" | "rider") => leaflet.divIcon({ html: pin(kind), className: `map-marker map-marker--${kind}`, iconSize: [36, 36], iconAnchor: [18, 18] });
    const points: LatLngExpression[] = [];
    if (!fitted.current) {
      if (branch) { leaflet.marker([branch.latitude, branch.longitude], { icon: icon("branch"), title: "Branch", keyboard: false }).addTo(instance); points.push([branch.latitude, branch.longitude]); }
      if (destination) { leaflet.marker([destination.latitude, destination.longitude], { icon: icon("home"), title: "Delivery address", keyboard: false }).addTo(instance); points.push([destination.latitude, destination.longitude]); }
    }
    if (rider) {
      if (riderMarker.current) riderMarker.current.setLatLng([rider.latitude, rider.longitude]);
      else riderMarker.current = leaflet.marker([rider.latitude, rider.longitude], { icon: icon("rider"), title: "Rider", keyboard: false, zIndexOffset: 1000 }).addTo(instance);
      points.push([rider.latitude, rider.longitude]);
    }
    if (!fitted.current && points.length) {
      if (points.length === 1) instance.setView(points[0], 15);
      else instance.fitBounds(leaflet.latLngBounds(points), { padding: [40, 40], maxZoom: 16 });
      fitted.current = true;
    }
  }

  // Keep the latest positions for the map and move the rider as new ones arrive.
  useEffect(() => {
    latest.current = { branch, destination, rider };
    draw();
  }, [branch?.latitude, branch?.longitude, destination?.latitude, destination?.longitude, rider?.latitude, rider?.longitude]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={box} className="live-map" role="img" aria-label={label} />;
}
