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
  stable: { label: 'Normal', key: 'normal', color: '#82977D' },
  elevated: { label: 'Warning', key: 'warning', color: '#D7A344' },
  critical: { label: 'Critical', key: 'critical', color: '#C94C4C' },
};

export const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: 'overview', targetId: 'section-overview' },
  { id: 'forecast', label: 'Resource Forecast', icon: 'forecast', targetId: 'section-forecast', badgeKey: 'imminentForecasts' },
  { id: 'sectors', label: 'Sector Intelligence', icon: 'sectors', targetId: 'section-sectors' },
  { id: 'inventory', label: 'Resource Inventory', icon: 'inventory', targetId: 'section-inventory' },
  { id: 'fleet', label: 'Fleet & Logistics', icon: 'fleet', targetId: 'section-fleet' },
  { id: 'threats', label: 'Threat Monitoring', icon: 'threats', targetId: 'section-threats', badgeKey: 'criticalAlerts' },
  { id: 'ai', label: 'AI Decisions', icon: 'ai', targetId: 'section-ai' },
  { id: 'history', label: 'Crisis Timeline', icon: 'history', targetId: 'section-history' },
  { id: 'simulator', label: 'Scenario Simulator', icon: 'simulator', targetId: 'section-simulator' },
];
