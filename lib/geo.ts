import type { Branch } from "./api";

export type Point = { latitude: number; longitude: number };

/** Straight-line distance in kilometres (haversine). Roads add some; good enough to compare branches. */
export function distanceKm(a: Point, b: Point): number {
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude), dLng = rad(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

function branchPoint(branch: Branch): Point | null {
  return branch.latitude != null && branch.longitude != null ? { latitude: branch.latitude, longitude: branch.longitude } : null;
}

export type BranchMatch = { branch: Branch; km: number; covers: boolean };

/** Every branch with coordinates, nearest first, each marked with whether its delivery radius reaches the point. */
export function rankBranches(branches: Branch[], point: Point): BranchMatch[] {
  return branches
    .map((branch) => {
      const at = branchPoint(branch);
      if (!at) return null;
      const km = distanceKm(point, at);
      return { branch, km, covers: branch.coverageKm == null || km <= branch.coverageKm };
    })
    .filter((match): match is BranchMatch => Boolean(match))
    .sort((a, b) => Number(b.covers) - Number(a.covers) || a.km - b.km);
}

/** Distance from a branch to a point, when both have coordinates. */
export function branchDistance(branch: Branch | null, point: Point | null): number | null {
  const at = branch ? branchPoint(branch) : null;
  return at && point ? distanceKm(at, point) : null;
}

export function currentPosition(): Promise<Point> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("Location is not available on this device."));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      (error) => reject(new Error(error.code === error.PERMISSION_DENIED ? "Location permission was not given. You can pick a branch instead." : "Your location could not be found. Try again, or pick a branch.")),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });
}
