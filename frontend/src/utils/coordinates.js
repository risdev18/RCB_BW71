// Maps API_CONTRACT.md planar km coordinates { x, y } around the Central Relief Depot (0, 0)
// to geographic [lat, lng] coordinates centered on San Francisco (37.7749° N, 122.4194° W)
// to match the Framer tactical map HUD while preserving exact backend km distances.

export const DEPOT_CENTER = {
  lat: 37.7749,
  lng: -122.4194,
};

// Approx km per degree at 37.77° latitude
const KM_PER_DEG_LAT = 110.574;
const KM_PER_DEG_LNG = 111.32 * Math.cos((DEPOT_CENTER.lat * Math.PI) / 180);

// Scale slightly so all 8 sectors fit comfortably in the SF tactical bay viewport (~16km radius)
const MAP_SCALE = 0.24;

export function kmToLatLng(coords) {
  if (!coords) return [DEPOT_CENTER.lat, DEPOT_CENTER.lng];
  const lat = DEPOT_CENTER.lat + (coords.y * MAP_SCALE) / KM_PER_DEG_LAT;
  const lng = DEPOT_CENTER.lng + (coords.x * MAP_SCALE) / KM_PER_DEG_LNG;
  return [lat, lng];
}

export function kmRadiusToMeters(radiusKm) {
  return Math.max(150, radiusKm * MAP_SCALE * 1000);
}

// Safe zones derived relative to the depot corridor (km coords mapped to SF area)
export const SAFE_ZONES = [
  {
    id: 'SZ-A',
    name: 'Safe Zone A',
    subtitle: 'EVAC POINT · PRESIDIO',
    center: { x: -4.5, y: 12.5 },
    radius_km: 2.3,
    capacity: 4500,
    type: 'evacuation',
  },
  {
    id: 'SZ-B',
    name: 'Safe Zone B',
    subtitle: 'FIELD HOSPITAL · BAYSIDE',
    center: { x: 4.5, y: -11.0 },
    radius_km: 2.1,
    capacity: 3200,
    type: 'field_hospital',
  },
];

// Map backend status -> UI display label & tone
export function getStatusMeta(status) {
  switch (status) {
    case 'critical':
      return { label: 'Critical', short: 'CRITICAL', tone: 'critical', color: '#f47573' };
    case 'elevated':
    case 'warning':
      return { label: 'Warning', short: 'WARNING', tone: 'warning', color: '#e5b65e' };
    case 'stable':
    case 'normal':
    default:
      return { label: 'Normal', short: 'NORMAL', tone: 'normal', color: '#7cde98' };
  }
}

export function formatUtcTime(date = new Date()) {
  const h = String(date.getUTCHours()).padStart(2, '0');
  const m = String(date.getUTCMinutes()).padStart(2, '0');
  const s = String(date.getUTCSeconds()).padStart(2, '0');
  return `${h}:${m}:${s} UTC`;
}

export function formatShortTime(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  const h = String(d.getUTCHours()).padStart(2, '0');
  const m = String(d.getUTCMinutes()).padStart(2, '0');
  const s = String(d.getUTCSeconds()).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export function formatRelativeTime(isoString, nowMs = Date.now()) {
  if (!isoString) return 'just now';
  const diffSec = Math.max(0, Math.floor((nowMs - new Date(isoString).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function cargoUnitsForResource(resource, amount) {
  if (resource === 'water') {
    return Math.ceil(amount / 10);
  }
  return amount;
}

export function getFulfillmentPct(current, target) {
  if (!target || target <= 0) return 100;
  return Math.round(Math.min(100, Math.max(0, (current / target) * 100)));
}
