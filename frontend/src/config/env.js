// Environment configuration for ResilientEdge AI frontend.
// Defaults to mock simulation mode until VITE_USE_MOCK="false" is configured.

const isBrowser = typeof window !== 'undefined';
const isLocalDev = !isBrowser || ['localhost', '127.0.0.1'].includes(window.location.hostname);
const originApi = isBrowser ? window.location.origin : 'http://localhost:8000';
const originWs = isBrowser
  ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`
  : 'ws://localhost:8000/ws';

const isVercelStaticHost =
  isBrowser &&
  window.location.hostname.endsWith('.vercel.app') &&
  !import.meta.env.VITE_API_BASE_URL;

export const ENV = {
  API_BASE_URL: (
    isLocalDev
      ? import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
      : import.meta.env.VITE_API_BASE_URL || originApi
  ).replace(/\/$/, ''),
  WS_URL: isLocalDev ? import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws' : originWs,
  USE_MOCK_DEFAULT:
    isVercelStaticHost ||
    String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false',
};

export const RESOURCE_UNITS = {
  medical: 'kits',
  water: 'L',
  power: 'kWh',
};

export const RESOURCE_LABELS = {
  medical: 'Medical supplies',
  water: 'Drinking water',
  power: 'Emergency power',
};

export const STATUS_DISPLAY = {
  stable: { label: 'Safe', key: 'normal', color: '#16A34A' },
  elevated: { label: 'Needs Help Soon', key: 'warning', color: '#EA580C' },
  critical: { label: 'Urgent Help Needed', key: 'critical', color: '#DC2626' },
};

export const NAV_ITEMS = [
  { id: 'overview', label: 'Command Center', icon: 'overview' },
  { id: 'plan', label: 'Delivery Plan', icon: 'plan' },
  { id: 'whatif', label: 'What-If', icon: 'whatif' },
  { id: 'history', label: 'History', icon: 'history' },
];
