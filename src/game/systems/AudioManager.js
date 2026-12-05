/**
 * Procedural arcade audio (WebAudio). All sounds and music are synthesized at
 * runtime, so there are no third-party audio assets to license.
 *
 * Audio starts DISABLED; it is only created/resumed after the player
 * explicitly turns it on (a user gesture), as browsers require.
 */
import { createRng, hashString } from "./rng.js";

const STORAGE_KEY = "tr_audio_v1";
const DEFAULTS = { enabled: false, master: 0.8, music: 0.45, sfx: 0.8 };

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);

const THEMES = {
  menu: { tempo: 104, root: 57, scale: [0, 3, 5, 7, 10], prog: [0, 5, 3, 4], lead: 0.5 },
  world1: { tempo: 112, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 6, 4], lead: 0.6 },
  world2: { tempo: 122, root: 52, scale: [0, 3, 5, 7, 10], prog: [0, 2, 3, 1], lead: 0.65, sparkle: true },
  world3: { tempo: 96, root: 48, scale: [0, 1, 3, 5, 7, 8, 10], prog: [0, 1, 5, 4], lead: 0.45 },
  endless: { tempo: 152, root: 57, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], lead: 0.75 },
};

class AudioManagerImpl {
  constructor() {
    this.ctx = null;
    this.settings = { ...DEFAULTS };
    this.listeners = new Set();
    this.musicTheme = null;
    this.requestedTheme = null;
    this.timer = null;
    this.step = 0;
    this.nextTime = 0;
    this.noiseBuffer = null;
    this.loaded = false;
  }

  load() {
    if (this.loaded || typeof window === "undefined") return;
    this.loaded = true;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) this.settings = { ...DEFAULTS, ...JSON.parse(raw), enabled: false };
      // Even if previously enabled, we wait for a fresh gesture each visit.
      const prev = raw ? JSON.parse(raw) : null;
      this.wantsEnabled = !!prev?.enabled;
    } catch {
      this.settings = { ...DEFAULTS };
    }
    document.addEventListener("visibilitychange", () => {
      if (!this.ctx) return;
      if (document.hidden) this.ctx.suspend();
      else if (this.settings.enabled) this.ctx.resume();
    });
  }

  persist() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
    } catch {
      /* storage unavailable */
    }
  }

  subscribe(fn) {
    this.load();
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  getSettings() {
    this.load();
    return this.settings;
  }

  notify() {
    this.settings = { ...this.settings };
    for (const l of this.listeners) l();
  }

  ensureContext() {
    if (this.ctx || typeof window === "undefined") return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.musicGain = ctx.createGain();
    this.sfxGain = ctx.createGain();
    this.musicGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(ctx.destination);
    const len = ctx.sampleRate * 0.5;
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.applyVolumes();
    return ctx;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const on = this.settings.enabled ? 1 : 0;
    this.master.gain.setTargetAtTime(this.settings.master * on, t, 0.02);
    this.musicGain.gain.setTargetAtTime(this.settings.music * 0.55, t, 0.02);
    this.sfxGain.gain.setTargetAtTime(this.settings.sfx * 0.7, t, 0.02);
  }

  /** Must be called from a user gesture (click / key press) to enable. */
  setEnabled(enabled) {
    this.load();
    this.settings.enabled = !!enabled;
    if (enabled) {
      const ctx = this.ensureContext();
      ctx?.resume();
      if (this.requestedTheme) this.playMusic(this.requestedTheme);
    } else {
      this.stopMusicInternal();
    }
    this.applyVolumes();
    this.persist();
    this.notify();
  }

  toggle() {
    this.setEnabled(!this.settings.enabled);
  }

  setVolume(kind, value) {
    this.load();
    if (!["master", "music", "sfx"].includes(kind)) return;
    this.settings[kind] = Math.max(0, Math.min(1, Number(value) || 0));
    this.applyVolumes();
    this.persist();
    this.notify();
  }

  /* ------------------------------------------------------------ sfx */

  tone({ type = "square", from, to = from, dur = 0.1, vol = 0.3, delay = 0, dest }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(dest || this.sfxGain);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise({ dur = 0.1, vol = 0.2, delay = 0, freq = 2000, dest }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest || this.sfxGain);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  play(name) {
    if (!this.settings.enabled || !this.ctx || this.ctx.state !== "running") return;
    switch (name) {
      case "click":
        this.tone({ from: 880, dur: 0.05, vol: 0.15 });
        break;
      case "select":
        this.tone({ from: 660, to: 990, dur: 0.08, vol: 0.18 });
        break;
      case "move":
        this.noise({ dur: 0.07, vol: 0.06, freq: 1400 });
        break;
      case "bump":
        this.tone({ type: "triangle", from: 140, to: 80, dur: 0.08, vol: 0.25 });
        this.noise({ dur: 0.05, vol: 0.08, freq: 600 });
        break;
      case "coin":
        this.tone({ from: 988, dur: 0.05, vol: 0.13 });
        this.tone({ from: 1319, dur: 0.09, vol: 0.13, delay: 0.05 });
        break;
      case "orb":
        this.tone({ type: "sine", from: 600, to: 1400, dur: 0.22, vol: 0.25 });
        break;
      case "secret":
        [784, 988, 1175, 1568].forEach((f, i) => this.tone({ type: "triangle", from: f, dur: 0.12, vol: 0.2, delay: i * 0.07 }));
        break;
      case "powerup":
        [523, 659, 784, 1047].forEach((f, i) => this.tone({ from: f, dur: 0.07, vol: 0.15, delay: i * 0.05 }));
        break;
      case "shield":
        this.tone({ type: "sine", from: 300, to: 900, dur: 0.25, vol: 0.25 });
        break;
      case "door":
        this.tone({ from: 300, to: 600, dur: 0.2, vol: 0.2 });
        this.noise({ dur: 0.25, vol: 0.1, freq: 500 });
        break;
      case "enemy":
        this.tone({ type: "sawtooth", from: 220, to: 110, dur: 0.25, vol: 0.12 });
        break;
      case "pulse":
        this.tone({ type: "sine", from: 220, to: 40, dur: 0.4, vol: 0.4 });
        this.noise({ dur: 0.3, vol: 0.15, freq: 900 });
        break;
      case "hurt":
        this.noise({ dur: 0.35, vol: 0.25, freq: 1200 });
        this.tone({ from: 420, to: 60, dur: 0.5, vol: 0.2 });
        break;
      case "complete":
        [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone({ from: f, dur: 0.14, vol: 0.17, delay: i * 0.09 }));
        break;
      case "gameover":
        [392, 330, 262, 196].forEach((f, i) => this.tone({ type: "triangle", from: f, dur: 0.25, vol: 0.22, delay: i * 0.18 }));
        break;
      default:
        break;
    }
  }

  /* ---------------------------------------------------------- music */

  playMusic(theme) {
    this.requestedTheme = theme;
    if (!this.settings.enabled || !this.ctx) return;
    if (this.musicTheme === theme && this.timer) return;
    this.stopMusicInternal();
    const cfg = THEMES[theme] || THEMES.menu;
    this.musicTheme = theme;
    this.music = this.buildSong(theme, cfg);
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.05;
    this.timer = setInterval(() => this.schedule(), 25);
  }

  stopMusic() {
    this.requestedTheme = null;
    this.stopMusicInternal();
  }

  stopMusicInternal() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.musicTheme = null;
  }

  buildSong(theme, cfg) {
    const rng = createRng(hashString(theme));
    const scale = cfg.scale;
    const lead = [];
    for (let bar = 0; bar < 4; bar++) {
      for (let s = 0; s < 16; s++) {
        const play = s % 2 === 0 ? rng.chance(cfg.lead) : rng.chance(cfg.lead * 0.3);
        lead.push(play ? scale[rng.int(0, scale.length - 1)] + 12 * rng.int(1, 2) : null);
      }
    }
    return { cfg, lead, stepDur: 60 / cfg.tempo / 4 };
  }

  schedule() {
    const ctx = this.ctx;
    if (!ctx || !this.music) return;
    const { cfg, lead, stepDur } = this.music;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const s = this.step % 64;
      const bar = Math.floor(s / 16);
      const inBar = s % 16;
      const chordRoot = cfg.root + cfg.scale[cfg.prog[bar] % cfg.scale.length];
      const t = this.nextTime - ctx.currentTime;
      const dest = this.musicGain;
      if (inBar % 4 === 0) this.tone({ type: "triangle", from: NOTE(chordRoot - 12), dur: stepDur * 3.5, vol: 0.32, delay: t, dest });
      if (inBar % 2 === 1) {
        const arp = [0, 7, 12, 7][(inBar >> 1) % 4];
        this.tone({ type: "square", from: NOTE(chordRoot + arp + 12), dur: stepDur * 0.9, vol: cfg.sparkle ? 0.07 : 0.05, delay: t, dest });
      }
      const n = lead[s];
      if (n !== null && n !== undefined) this.tone({ type: "square", from: NOTE(cfg.root + n), dur: stepDur * 1.6, vol: 0.08, delay: t, dest });
      if (inBar % 8 === 0) this.tone({ type: "sine", from: 140, to: 45, dur: 0.12, vol: 0.5, delay: t, dest });
      if (inBar % 8 === 4) this.noise({ dur: 0.1, vol: 0.12, freq: 3000, delay: t, dest });
      if (inBar % 2 === 0) this.noise({ dur: 0.03, vol: 0.04, freq: 8000, delay: t, dest });
      this.nextTime += stepDur;
      this.step++;
    }
  }
}

let instance = null;
export function getAudio() {
  if (!instance) instance = new AudioManagerImpl();
  return instance;
}
