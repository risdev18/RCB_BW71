// REST API client strictly adhering to RCB_BW71/API_CONTRACT.md
// Supports all 15 FastAPI endpoints with standard { detail } error parsing.

import { ENV } from '../config/env';

export class ApiError extends Error {
  constructor(message, status = 0, payload = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.payload = payload;
  }
}

async function request(path, options = {}, baseUrl = ENV.API_BASE_URL) {
  const url = `${baseUrl.replace(/\/$/, '')}${path}`;
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 12000);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });

    let data = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await response.json();
    } else {
      const text = await response.text();
      data = text ? { detail: text } : null;
    }

    if (!response.ok) {
      const detail =
        (data && typeof data === 'object' && (data.detail || data.message)) ||
        `Request failed (${response.status})`;
      throw new ApiError(String(detail), response.status, data);
    }

    return data;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err.name === 'AbortError') {
      throw new ApiError('Request timed out. Verify backend is running at ' + baseUrl, 408);
    }
    throw new ApiError(
      err.message || `Unable to reach backend at ${baseUrl}.`,
      0
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export function createApiClient(baseUrl = ENV.API_BASE_URL) {
  return {
    // 1. GET /health
    health: () => request('/health', { method: 'GET', timeoutMs: 4000 }, baseUrl),

    // 2. GET /sectors
    getSectors: () => request('/sectors', { method: 'GET' }, baseUrl),

    // 3. GET /resources
    getResources: () => request('/resources', { method: 'GET' }, baseUrl),

    // 4. GET /vehicles
    getVehicles: () => request('/vehicles', { method: 'GET' }, baseUrl),

    // 5. GET /threats
    getThreats: () => request('/threats', { method: 'GET' }, baseUrl),

    // 6. POST /allocate
    allocate: (body = { trigger: 'manual_allocation' }) =>
      request('/allocate', { method: 'POST', body: JSON.stringify(body) }, baseUrl),

    // 7. POST /threats/update
    updateThreat: (body) =>
      request('/threats/update', { method: 'POST', body: JSON.stringify(body) }, baseUrl),

    // 8. GET /alerts
    getAlerts: () => request('/alerts', { method: 'GET' }, baseUrl),

    // 8b. GET /predictions
    getPredictions: (horizonHours = 12) =>
      request(`/predictions?horizon_hours=${encodeURIComponent(horizonHours)}`, { method: 'GET' }, baseUrl),

    // 9. GET /history
    getHistory: ({ limit = 100, planId } = {}) => {
      const params = new URLSearchParams();
      if (limit) params.set('limit', String(limit));
      if (planId) params.set('plan_id', planId);
      const qs = params.toString();
      return request(`/history${qs ? `?${qs}` : ''}`, { method: 'GET' }, baseUrl);
    },

    // 10. POST /plans/{id}/approve
    approvePlan: (planId, body) =>
      request(
        `/plans/${encodeURIComponent(planId)}/approve`,
        { method: 'POST', body: JSON.stringify(body) },
        baseUrl
      ),

    // 11. POST /plans/{id}/reject
    rejectPlan: (planId, body) =>
      request(
        `/plans/${encodeURIComponent(planId)}/reject`,
        { method: 'POST', body: JSON.stringify(body) },
        baseUrl
      ),

    // 12. POST /plans/{id}/modify
    modifyPlan: (planId, body) =>
      request(
        `/plans/${encodeURIComponent(planId)}/modify`,
        { method: 'POST', body: JSON.stringify(body) },
        baseUrl
      ),

    // 13. POST /simulate
    simulate: (body) =>
      request('/simulate', { method: 'POST', body: JSON.stringify(body) }, baseUrl),

    // 14. POST /deliveries/{id}/advance
    advanceDelivery: (allocationId, body = { actor: 'dispatcher' }) =>
      request(
        `/deliveries/${encodeURIComponent(allocationId)}/advance`,
        { method: 'POST', body: JSON.stringify(body) },
        baseUrl
      ),

    // 14b. POST /plans/{id}/dispatch_all
    dispatchAll: (planId) =>
      request(`/plans/${encodeURIComponent(planId)}/dispatch_all`, { method: 'POST' }, baseUrl),

    // 14c. POST /plans/{id}/deliver_all
    deliverAll: (planId) =>
      request(`/plans/${encodeURIComponent(planId)}/deliver_all`, { method: 'POST' }, baseUrl),

    // 14d. POST /resources/update
    updateResources: (body) =>
      request('/resources/update', { method: 'POST', body: JSON.stringify(body) }, baseUrl),

    // 15. POST /reset
    reset: () => request('/reset', { method: 'POST' }, baseUrl),
  };
}
