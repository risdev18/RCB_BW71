// Pure Web Audio API Emergency Command Center Sound Engine
// Sound is OFF by default until the user explicitly enables it.
// Zero external or copyrighted audio files; strict anti-overlap cooldowns.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.ambientGain = null;
    this.ambientTimer = null;
    this.muted = true; // OFF by default
    this.sfxEnabled = true;
    this.ambienceEnabled = false;
    this.volume = 0.45;
    this.lastPlayed = {};
  }

  _ensureCtx() {
    if (typeof window === 'undefined') return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxEnabled ? 1 : 0;
      this.sfxGain.connect(this.masterGain);

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambienceEnabled ? 0.12 : 0;
      this.ambientGain.connect(this.masterGain);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _canPlay(key, cooldownMs = 300) {
    if (this.muted || !this.sfxEnabled) return false;
    const nowMs = Date.now();
    if (this.lastPlayed[key] && nowMs - this.lastPlayed[key] < cooldownMs) {
      return false;
    }
    this.lastPlayed[key] = nowMs;
    return this._ensureCtx();
  }

  _tone(freq, startOffset, duration, { type = 'sine', gain = 0.12, freqEnd = null, bus = 'sfx' } = {}) {
    if (!this.ctx) return;
    const t0 = this.ctx.currentTime + startOffset;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + Math.min(0.04, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(bus === 'ambient' ? this.ambientGain : this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this._ensureCtx() && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (this.muted) {
      this.stopAmbience();
    } else {
      this.playStartup();
      if (this.ambienceEnabled) {
        this.startMissionAudio();
      }
    }
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  setSfxEnabled(enabled) {
    this.sfxEnabled = Boolean(enabled);
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 1 : 0, this.ctx.currentTime, 0.03);
    }
  }

  setAmbienceEnabled(enabled) {
    this.ambienceEnabled = Boolean(enabled);
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(this.ambienceEnabled ? 0.12 : 0, this.ctx.currentTime, 0.08);
    }
    if (!this.ambienceEnabled || this.muted) {
      this.stopAmbience();
    } else {
      this.startMissionAudio();
    }
  }

  startMissionAudio() {
    if (this.muted || !this.ambienceEnabled || this.ambientTimer || !this._ensureCtx()) return;
    const pulse = () => {
      if (!this.ctx || this.muted || !this.ambienceEnabled) return;
      [110, 164.81, 220].forEach((freq) => {
        this._tone(freq, 0, 2.8, { type: 'sine', gain: 0.035, bus: 'ambient' });
      });
    };
    pulse();
    this.ambientTimer = window.setInterval(pulse, 3600);
  }

  stopAmbience() {
    if (this.ambientTimer) {
      window.clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  // 1. Website initialization: Soft cinematic startup sound
  playStartup() {
    if (!this._canPlay('startup', 800)) return;
    [220, 329.63, 440].forEach((f, i) => {
      this._tone(f, i * 0.07, 0.55, { type: 'sine', gain: 0.08 });
    });
  }

  // 2. Radar scanning: Subtle electronic radar sweep
  playRadarSweep() {
    if (!this._canPlay('radar', 600)) return;
    this._tone(420, 0, 0.28, { type: 'sine', gain: 0.09, freqEnd: 880 });
  }

  // 3. Disaster detection: Short, serious emergency alert
  playDisasterAlert() {
    if (!this._canPlay('disaster', 1200)) return;
    this._tone(540, 0, 0.16, { type: 'triangle', gain: 0.12 });
    this._tone(420, 0.18, 0.22, { type: 'triangle', gain: 0.12 });
  }

  // 4. Critical village selection: Short electronic confirmation beep
  playVillageSelect() {
    if (!this._canPlay('select', 180)) return;
    this._tone(740, 0, 0.07, { type: 'sine', gain: 0.08, freqEnd: 880 });
  }

  // 5. AI analysis: Subtle futuristic computing ambience
  playAiAnalysis() {
    if (!this._canPlay('ai', 700)) return;
    [520, 660, 780].forEach((f, i) => {
      this._tone(f, i * 0.06, 0.14, { type: 'sine', gain: 0.06 });
    });
  }

  // 6. AI plan completion: Pleasant success chime
  playPlanReady() {
    if (!this._canPlay('planReady', 600)) return;
    [440, 554.37, 659.25].forEach((f, i) => {
      this._tone(f, i * 0.07, 0.34, { type: 'sine', gain: 0.11 });
    });
  }

  // 7. Human approval: Professional confirmation sound
  playApproval() {
    if (!this._canPlay('approval', 500)) return;
    this._tone(523.25, 0, 0.14, { type: 'sine', gain: 0.11 });
    this._tone(783.99, 0.11, 0.28, { type: 'sine', gain: 0.12 });
  }

  // 8. Resource dispatch: Short radio communication beep
  playDispatch() {
    if (!this._canPlay('dispatch', 500)) return;
    this._tone(1180, 0, 0.06, { type: 'sine', gain: 0.08 });
    this._tone(880, 0.08, 0.11, { type: 'sine', gain: 0.09 });
  }

  // 9. Delivery completion: Positive completion chime
  playDeliveryComplete() {
    if (!this._canPlay('delivery', 800)) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this._tone(f, i * 0.08, 0.38, { type: 'sine', gain: 0.11 });
    });
  }

  // 10. Critical emergency: Distinct two-tone warning
  playCriticalEmergency() {
    if (!this._canPlay('emergency', 1500)) return;
    this._tone(680, 0, 0.22, { type: 'triangle', gain: 0.13 });
    this._tone(480, 0.24, 0.28, { type: 'triangle', gain: 0.13 });
  }

  // Backward-compatible aliases
  playClick() {
    this.playVillageSelect();
  }
  playSuccess() {
    this.playDeliveryComplete();
  }
  playAlertSiren() {
    this.playCriticalEmergency();
  }
}

export const soundEngine = new SoundEngine();
