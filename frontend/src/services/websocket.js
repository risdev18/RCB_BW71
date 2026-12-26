// Auto-reconnecting WebSocket client implementing API_CONTRACT.md WS /ws envelope:
// { event: "<event_name>", timestamp: "...", data: {} }
// Events: connected | pong | alert | plan_created | plan_updated | threat_updated | delivery_updated

import { ENV } from '../config/env';

export class ResilientEdgeSocket {
  constructor({ url = ENV.WS_URL, onEvent, onStatusChange } = {}) {
    this.url = url;
    this.onEvent = onEvent;
    this.onStatusChange = onStatusChange;
    this.ws = null;
    this.pingTimer = null;
    this.reconnectTimer = null;
    this.reconnectAttempts = 0;
    this.manuallyClosed = false;
  }

  connect() {
    this.manuallyClosed = false;
    this._clearTimers();
    this._setStatus('connecting');

    try {
      this.ws = new WebSocket(this.url);
    } catch {
      this._setStatus('disconnected');
      this._scheduleReconnect();
      return;
    }

    this.ws.onopen = () => {
      this.reconnectAttempts = 0;
      this._setStatus('connected');
      this.pingTimer = window.setInterval(() => {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
          this.ws.send('ping');
        }
      }, 25000);
    };

    this.ws.onmessage = (evt) => {
      try {
        const message = JSON.parse(evt.data);
        if (message && message.event && this.onEvent) {
          this.onEvent(message);
        }
      } catch {
        // Ignore malformed payloads
      }
    };

    this.ws.onerror = () => {
      this._setStatus('error');
    };

    this.ws.onclose = () => {
      this._clearTimers();
      if (!this.manuallyClosed) {
        this._setStatus('disconnected');
        this._scheduleReconnect();
      } else {
        this._setStatus('closed');
      }
    };
  }

  disconnect() {
    this.manuallyClosed = true;
    this._clearTimers();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // noop
      }
      this.ws = null;
    }
    this._setStatus('closed');
  }

  _scheduleReconnect() {
    const delay = Math.min(15000, 1500 * Math.pow(1.6, this.reconnectAttempts));
    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => this.connect(), delay);
  }

  _clearTimers() {
    if (this.pingTimer) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
  }

  _setStatus(status) {
    if (this.onStatusChange) this.onStatusChange(status);
  }
}
