// Maps planar km coordinates { x, y } around the Central Relief Depot (0, 0)
// to geographic [lat, lng] coordinates centered on Raigad District, Maharashtra, India (18.9894° N, 73.1175° E)
// for clearly simulated village locations while preserving exact backend km distances.

export const DEPOT_CENTER = {
  lat: 18.9894,
  lng: 73.1175,
};

const KM_PER_DEG_LAT = 110.574;
const KM_PER_DEG_LNG = 111.32 * Math.cos((DEPOT_CENTER.lat * Math.PI) / 180);
const MAP_SCALE = 0.65;

export function kmToLatLng(coords) {
  if (!coords) return [DEPOT_CENTER.lat, DEPOT_CENTER.lng];
  const lat = DEPOT_CENTER.lat + (coords.y * MAP_SCALE) / KM_PER_DEG_LAT;
  const lng = DEPOT_CENTER.lng + (coords.x * MAP_SCALE) / KM_PER_DEG_LNG;
  return [lat, lng];
}

export function kmRadiusToMeters(radiusKm) {
  return Math.max(250, radiusKm * MAP_SCALE * 1000);
}

export const SAFE_ZONES = [];

export function getStatusMeta(status) {
  switch (status) {
    case 'critical':
      return { label: 'Urgent', short: 'URGENT', tone: 'critical', color: '#DC2626' };
    case 'elevated':
    case 'warning':
      return { label: 'Soon', short: 'SOON', tone: 'warning', color: '#EA580C' };
    case 'stable':
    case 'normal':
    default:
      return { label: 'Safe', short: 'SAFE', tone: 'normal', color: '#16A34A' };
  }
}

export function formatUtcTime(date = new Date()) {
  const ist = new Date(date.getTime() + 5.5 * 3600 * 1000);
  const h = String(ist.getUTCHours()).padStart(2, '0');
  const m = String(ist.getUTCMinutes()).padStart(2, '0');
  const s = String(ist.getUTCSeconds()).padStart(2, '0');
  return `${h}:${m}:${s} IST`;
}

export function formatShortTime(isoString) {
  if (!isoString) return '—';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '—';
  const ist = new Date(d.getTime() + 5.5 * 3600 * 1000);
  const h = String(ist.getUTCHours()).padStart(2, '0');
  const m = String(ist.getUTCMinutes()).padStart(2, '0');
  const s = String(ist.getUTCSeconds()).padStart(2, '0');
  return `${h}:${m}:${s} IST`;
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
