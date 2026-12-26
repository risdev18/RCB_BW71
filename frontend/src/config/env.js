// Environment configuration for ResilientEdge AI frontend.
// Defaults to mock simulation mode until VITE_USE_MOCK="false" is configured.

export const ENV = {
  API_BASE_URL: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, ''),
  WS_URL: import.meta.env.VITE_WS_URL || 'ws://localhost:8000/ws',
  USE_MOCK_DEFAULT: String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false',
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
