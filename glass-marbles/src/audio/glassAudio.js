/**
 * Procedural Web Audio Glass Marble Foley & Resonance Synthesizer.
 * Recreates:
 *  - Crisp glass-marble bounce clinks on ceramic/acrylic gallery table
 *  - Crystalline glass-on-glass marble collision clink
 *  - Subtle smooth glass rolling/swirling friction sound
 *  - Delicate warm/ethereal harmonic chimes on Golden Hour, Ad astra & Sunrise reveals
 */
export class GlassAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.unlocked = false;
    this.noiseBuffer = null;
    this.rollGain = null;
    this.rollFilter = null;
    this.rollTarget = 0;
  }

  unlock() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
      this._setupRollLoop();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
  }

  setEnabled(flag) {
    this.enabled = flag;
    if (!flag && this.rollGain && this.ctx) {
      this.rollGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
    }
    if (flag) this.unlock();
  }

  _createNoiseBuffer() {
    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  _setupRollLoop() {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 620;
    bandpass.Q.value = 1.8;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1600;

    const gain = this.ctx.createGain();
    gain.gain.value = 0;

    src.connect(bandpass);
    bandpass.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();

    this.rollGain = gain;
    this.rollFilter = bandpass;
  }

  /**
   * Update subtle rolling/spinning glass friction audio (0..1)
   */
  updateRoll(speed) {
    if (!this.enabled || !this.ctx || !this.rollGain || this.ctx.state !== 'running') return;
    const clamped = Math.min(1, Math.max(0, speed));
    const now = this.ctx.currentTime;
    this.rollGain.gain.setTargetAtTime(clamped * 0.028, now, 0.05);
    this.rollFilter.frequency.setTargetAtTime(380 + clamped * 520, now, 0.06);
  }

  /**
   * Crisp glass marble landing/bouncing on studio tabletop.
   * @param {number} intensity 0.05..1.0
   * @param {number} pitchShift multiplier (0.9..1.15)
   */
  playTableBounce(intensity = 0.7, pitchShift = 1.0) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const amp = Math.min(1, Math.max(0.05, intensity));

    // 1. Short ceramic/glass impact click transient
    if (this.noiseBuffer) {
      const clickSrc = this.ctx.createBufferSource();
      clickSrc.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(3200 * pitchShift, now);
      bp.Q.value = 3.2;

      const clickGain = this.ctx.createGain();
      clickGain.gain.setValueAtTime(0.0001, now);
      clickGain.gain.linearRampToValueAtTime(0.16 * amp, now + 0.0015);
      clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

      clickSrc.connect(bp);
      bp.connect(clickGain);
      clickGain.connect(this.ctx.destination);
      clickSrc.start(now);
      clickSrc.stop(now + 0.03);
    }

    // 2. Modal glass sphere ringing partials (borosilicate marble spectrum)
    const partials = [
      { f: 2480, g: 0.12, d: 0.085 },
      { f: 3890, g: 0.085, d: 0.065 },
      { f: 5640, g: 0.055, d: 0.045 },
      { f: 1120, g: 0.045, d: 0.038 }, // table body thump
    ];

    for (const p of partials) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.f * pitchShift * (0.985 + Math.random() * 0.03), now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(p.g * amp, now + 0.0012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + p.d * (0.65 + amp * 0.55));
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + p.d * 1.4);
    }
  }

  /**
   * Bright crystalline glass-on-glass marble clink!
   * @param {number} intensity 0.1..1.0
   * @param {boolean} magical adds ethereal ringing harmonic for Ad astra pair clink
   */
  playMarbleClink(intensity = 0.85, magical = false) {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const amp = Math.min(1, Math.max(0.08, intensity));

    // Razor-sharp glass-glass impulse
    const modes = [
      { f: 3180, g: 0.14, d: 0.14 },
      { f: 4720, g: 0.11, d: 0.11 },
      { f: 6510, g: 0.075, d: 0.085 },
      { f: 8420, g: 0.04, d: 0.05 },
    ];

    for (const m of modes) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(m.f * (0.99 + Math.random() * 0.02), now);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(m.g * amp, now + 0.0008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + m.d);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + m.d + 0.02);
    }

    // Extra crystal chime resonance for the Ad astra Snowflake + Moon kiss
    if (magical) {
      const chimeFreqs = [1318.5, 1975.5, 2637.0]; // E6, B6, E7 glassy sparkle
      chimeFreqs.forEach((freq, idx) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        const t0 = now + idx * 0.025;
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.045 / (idx + 1), t0 + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.35 - idx * 0.2);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 1.5);
      });
    }
  }

  /**
   * Subtle warm shimmer chord when Golden Hour or Sunrise reveal crystallizes
   */
  playRevealShimmer(kind = 'golden') {
    if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes =
      kind === 'golden'
        ? [523.25, 659.25, 783.99, 1046.5] // Warm Cmaj7 glow
        : [440.0, 554.37, 659.25, 987.77]; // Dreamy twilight Aadd9

    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.018 / (1 + i * 0.25), t + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
      osc.connect(g);
      g.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 2.0);
    });
  }
}
