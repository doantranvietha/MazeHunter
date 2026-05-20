// ============================================================
// audio-manager.ts — Procedural Web Audio engine for Maze Hunter
// All sounds are synthesised at runtime (no external audio files).
// ============================================================

import type { BiomeId } from '../core/types.js';

// ── Types ────────────────────────────────────────────────────

export type SfxName =
  | 'move'
  | 'move_mud'
  | 'crystal_pickup'
  | 'freeze_pickup'
  | 'bomb_pickup'
  | 'bomb_place'
  | 'hit'
  | 'game_over'
  | 'round_complete'
  | 'round_intro'
  | 'power_expire'
  | 'volatile_explode'
  | 'aoe_warning'
  | 'aoe_explode'
  | 'stealth_enter'
  | 'conveyor_boost'
  | 'enemy_eat'
  | 'wall_bomb_use';

// ── Utility helpers ──────────────────────────────────────────

function clamp(v: number, lo: number, hi: number) {
  return Math.max(lo, Math.min(hi, v));
}

// ── AudioManager ─────────────────────────────────────────────

class AudioManager {
  private _ctx: AudioContext | null = null;
  private _masterGain: GainNode | null = null;
  private _musicGain: GainNode | null = null;
  private _sfxGain: GainNode | null = null;

  private _musicNodes: AudioNode[] = [];
  /** All pending recursive-scheduler timeout IDs — cleared on stopMusic(). */
  private _pendingTimers: ReturnType<typeof setTimeout>[] = [];
  private _currentBiome: string | null = null;
  /** Biome to start once AudioContext is un-suspended (browser autoplay policy). */
  private _pendingBiome: string | null = null;

  private _enabled = true;
  private _sfxVolume = 0.6;
  private _musicVolume = 0.35;

  // ── Context init (called on first user gesture) ──────────────

  private _init() {
    if (this._ctx) return;
    try {
      this._ctx = new AudioContext();

      this._masterGain = this._ctx.createGain();
      this._masterGain.gain.value = 1;
      this._masterGain.connect(this._ctx.destination);

      this._musicGain = this._ctx.createGain();
      this._musicGain.gain.value = this._musicVolume;
      this._musicGain.connect(this._masterGain);

      this._sfxGain = this._ctx.createGain();
      this._sfxGain.gain.value = this._sfxVolume;
      this._sfxGain.connect(this._masterGain);
    } catch {
      // Audio not available
    }
  }

  private get ctx(): AudioContext | null { return this._ctx; }
  private get sfxOut(): AudioNode | null  { return this._sfxGain; }
  private get musicOut(): AudioNode | null { return this._musicGain; }

  // ── Scheduler helper — tracks ALL timers for clean teardown ──

  private _scheduleTimer(fn: () => void, delayMs: number) {
    const id = setTimeout(() => {
      this._pendingTimers = this._pendingTimers.filter(x => x !== id);
      fn();
    }, delayMs);
    this._pendingTimers.push(id);
  }

  // ── Public API ───────────────────────────────────────────────

  setEnabled(v: boolean) {
    this._enabled = v;
    if (!this._ctx || !this._masterGain) return;
    this._masterGain.gain.setTargetAtTime(v ? 1 : 0, this._ctx.currentTime, 0.05);
    if (!v) this.stopMusic();
    else if (this._currentBiome) this.startMusic(this._currentBiome);
  }

  setSfxVolume(v: number) {
    this._sfxVolume = clamp(v, 0, 1);
    if (this._sfxGain && this._ctx)
      this._sfxGain.gain.setTargetAtTime(this._sfxVolume, this._ctx.currentTime, 0.05);
  }

  setMusicVolume(v: number) {
    this._musicVolume = clamp(v, 0, 1);
    if (this._musicGain && this._ctx)
      this._musicGain.gain.setTargetAtTime(this._musicVolume, this._ctx.currentTime, 0.05);
  }

  getEnabled()     { return this._enabled; }
  getSfxVolume()   { return this._sfxVolume; }
  getMusicVolume() { return this._musicVolume; }
  hasMusicPlaying(){ return this._musicNodes.length > 0; }

  // ── SFX dispatcher ───────────────────────────────────────────

  playSfx(name: SfxName) {
    this._init();
    if (!this._enabled || !this.ctx || !this.sfxOut) return;
    try {
      switch (name) {
        case 'move':             this._sfxMove();          break;
        case 'move_mud':         this._sfxMoveMud();       break;
        case 'crystal_pickup':   this._sfxCrystal();       break;
        case 'freeze_pickup':    this._sfxFreeze();        break;
        case 'bomb_pickup':      this._sfxBombPickup();    break;
        case 'bomb_place':       this._sfxBombPlace();     break;
        case 'wall_bomb_use':    this._sfxWallBomb();      break;
        case 'hit':              this._sfxHit();           break;
        case 'game_over':        this._sfxGameOver();      break;
        case 'round_complete':   this._sfxRoundComplete(); break;
        case 'round_intro':      this._sfxRoundIntro();    break;
        case 'power_expire':     this._sfxPowerExpire();   break;
        case 'volatile_explode': this._sfxVolatile();      break;
        case 'aoe_warning':      this._sfxAoeWarning();    break;
        case 'aoe_explode':      this._sfxAoeExplode();    break;
        case 'stealth_enter':    this._sfxStealth();       break;
        case 'conveyor_boost':   this._sfxConveyor();      break;
        case 'enemy_eat':        this._sfxEnemyEat();      break;
      }
    } catch { /* silent fail */ }
  }

  // ── Music ────────────────────────────────────────────────────

  startMusic(biome: BiomeId | string) {
    this._init();
    const resolved = biome === 'shuffle' ? 'data_jungle' : biome;
    if (this._currentBiome === resolved && this._musicNodes.length > 0) return;
    this.stopMusic();
    this._currentBiome = resolved;
    if (!this._enabled || !this.ctx || !this.musicOut) return;

    // Browser autoplay policy: AudioContext may be suspended until user gesture.
    // Store the requested biome and defer playback to resumeAndStartPending().
    if (this.ctx.state === 'suspended') {
      this._pendingBiome = resolved;
      return;
    }
    this._pendingBiome = null;

    try {
      switch (resolved) {
        case 'data_jungle': this._musicDataJungle(); break;
        case 'cooling_sea': this._musicCoolingSea(); break;
        case 'lava_core':   this._musicLavaCore();   break;
        default:            this._musicMenu();        break;
      }
    } catch { /* silent fail */ }
  }

  /**
   * Call this on the first user gesture (click / keydown / touchstart).
   * Resumes a suspended AudioContext, then starts any pending music.
   */
  resumeAndStartPending() {
    if (!this._ctx) {
      // AudioContext not yet created — if there is a pending biome, create it now
      if (this._pendingBiome) {
        const b = this._pendingBiome;
        this._pendingBiome = null;
        this._currentBiome = null; // force startMusic to re-enter
        this.startMusic(b);
      }
      return;
    }
    if (this._ctx.state === 'suspended') {
      this._ctx.resume().then(() => {
        if (this._pendingBiome) {
          const b = this._pendingBiome;
          this._pendingBiome = null;
          this._currentBiome = null;
          this.startMusic(b);
        }
      }).catch(() => { /* ignore */ });
    }
  }

  stopMusic() {
    // Cancel all pending scheduled timers
    for (const id of this._pendingTimers) clearTimeout(id);
    this._pendingTimers = [];
    // Stop and disconnect all oscillators / sources
    for (const node of this._musicNodes) {
      try { (node as OscillatorNode).stop?.(); } catch { /* already stopped */ }
      try { node.disconnect(); } catch { /* already disconnected */ }
    }
    this._musicNodes = [];
  }

  // ── SFX Implementations ──────────────────────────────────────

  private _sfxMove() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.04);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + 0.05);
  }

  private _sfxMoveMud() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const buf = this._makeNoise(0.07), src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 300;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t); src.stop(t + 0.08);
  }

  private _sfxCrystal() {
    const ctx = this.ctx!, out = this.sfxOut!;
    [523, 659, 784, 1047, 1319].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.07;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.19);
    });
  }

  private _sfxFreeze() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(900, t); osc.frequency.exponentialRampToValueAtTime(200, t + 0.35);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(4000, t); flt.frequency.exponentialRampToValueAtTime(400, t + 0.35);
    g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    osc.connect(flt); flt.connect(g); g.connect(out);
    osc.start(t); osc.stop(t + 0.36);
  }

  private _sfxBombPickup() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(300, t); osc.frequency.exponentialRampToValueAtTime(120, t + 0.12);
    g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.13);
  }

  private _sfxBombPlace() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'square'; osc.frequency.setValueAtTime(440, t);
    g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.06);
  }

  private _sfxWallBomb() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const buf = this._makeNoise(0.4), src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 800; flt.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.5, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    src.connect(flt); flt.connect(ng); ng.connect(out); src.start(t);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(100, t); osc.frequency.exponentialRampToValueAtTime(30, t + 0.3);
    g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.35);
  }

  private _sfxHit() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, t); osc.frequency.exponentialRampToValueAtTime(55, t + 0.5);
    g.gain.setValueAtTime(0.4, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.56);
    const buf = this._makeNoise(0.1), ns = ctx.createBufferSource();
    ns.buffer = buf;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.3, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    ns.connect(ng); ng.connect(out); ns.start(t);
  }

  private _sfxGameOver() {
    const ctx = this.ctx!, out = this.sfxOut!;
    [392, 349, 294, 247, 196].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.18;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'square'; osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.26);
    });
  }

  private _sfxRoundComplete() {
    const ctx = this.ctx!, out = this.sfxOut!;
    [523, 659, 784, 1047].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.1;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.23);
    });
    const t2 = ctx.currentTime + 0.45;
    const o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o2.type = 'sine'; o2.frequency.setValueAtTime(2093, t2);
    g2.gain.setValueAtTime(0.2, t2); g2.gain.exponentialRampToValueAtTime(0.001, t2 + 0.3);
    o2.connect(g2); g2.connect(out); o2.start(t2); o2.stop(t2 + 0.31);
  }

  private _sfxRoundIntro() {
    const ctx = this.ctx!, out = this.sfxOut!;
    [0, 0.12, 0.24].forEach(delay => {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'square'; osc.frequency.setValueAtTime(880, t);
      g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.09);
    });
  }

  private _sfxPowerExpire() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(660, t); osc.frequency.exponentialRampToValueAtTime(220, t + 0.4);
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.41);
  }

  private _sfxVolatile() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const buf = this._makeNoise(0.6), src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 1200;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.7, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    src.connect(flt); flt.connect(ng); ng.connect(out); src.start(t);
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(80, t); osc.frequency.exponentialRampToValueAtTime(20, t + 0.5);
    g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.55);
  }

  private _sfxAoeWarning() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine'; osc.frequency.setValueAtTime(1400, t);
    g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.13);
  }

  private _sfxAoeExplode() { this._sfxVolatile(); }

  private _sfxStealth() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const buf = this._makeNoise(0.15), src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass';
    flt.frequency.setValueAtTime(600, t); flt.frequency.exponentialRampToValueAtTime(100, t + 0.15);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
    src.connect(flt); flt.connect(g); g.connect(out); src.start(t); src.stop(t + 0.16);
  }

  private _sfxConveyor() {
    const ctx = this.ctx!, out = this.sfxOut!, t = ctx.currentTime;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t); osc.frequency.exponentialRampToValueAtTime(880, t + 0.1);
    g.gain.setValueAtTime(0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.11);
  }

  private _sfxEnemyEat() {
    const ctx = this.ctx!, out = this.sfxOut!;
    [784, 988, 1319].forEach((freq, i) => {
      const t = ctx.currentTime + i * 0.06;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'square'; osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.11);
    });
  }

  // ── Music Implementations ────────────────────────────────────

  /**
   * DATA JUNGLE — Cyberpunk ambient drone.
   * Two detuned saws + mid pad + sparse glitch beeps.
   */
  private _musicDataJungle() {
    const ctx = this.ctx!, out = this.musicOut!, t = ctx.currentTime;

    for (const freq of [55, 55.3]) {
      const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      osc.type = 'sawtooth'; osc.frequency.value = freq;
      flt.type = 'lowpass'; flt.frequency.value = 280;
      g.gain.value = 0.18;
      osc.connect(flt); flt.connect(g); g.connect(out); osc.start(t);
      this._musicNodes.push(osc, g);
    }

    const pad = ctx.createOscillator(), padFlt = ctx.createBiquadFilter(), padG = ctx.createGain();
    pad.type = 'sine'; pad.frequency.value = 110;
    padFlt.type = 'lowpass'; padFlt.frequency.value = 600;
    padG.gain.value = 0.06;
    pad.connect(padFlt); padFlt.connect(padG); padG.connect(out); pad.start(t);
    this._musicNodes.push(pad);

    this._scheduleGlitchBeeps(out, [523, 659, 784, 1047], 2500, 5500);
  }

  /**
   * COOLING SEA — Ocean Waves.
   * Layered procedural ocean sound:
   *   1. Continuous undertow: very-low-pass noise with slow volume swell
   *   2. Wave crashes: filtered noise with build → peak → recede envelope
   *   3. Foam hiss: short high-pass noise bursts near the wave peaks
   */
  private _musicCoolingSea() {
    const ctx = this.ctx!, out = this.musicOut!, t = ctx.currentTime;

    // ── 1. Constant deep undertow ─────────────────────────────────────
    // Two overlapping noise sources with different LFO depths create the
    // sense of water that is always moving beneath the waves.
    for (let i = 0; i < 2; i++) {
      const buf = this._makeNoise(8.0);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = 0;
      src.loopEnd = 8.0;

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 180 + i * 60; // 180 Hz / 240 Hz

      // Slow amplitude LFO: one wave per ~12 s, offset between the two layers
      const lfo = ctx.createOscillator();
      const lfoG = ctx.createGain();
      lfo.type = 'sine';
      lfo.frequency.value = 1 / (11 + i * 3); // 11 s and 14 s cycles
      lfoG.gain.value = 0.055;

      const dcOffset = ctx.createConstantSource?.();
      const baseG = ctx.createGain();
      baseG.gain.value = 0.065;

      lfo.connect(lfoG); lfoG.connect(baseG.gain);
      src.connect(flt); flt.connect(baseG); baseG.connect(out);

      src.start(t + i * 1.5); // stagger start
      lfo.start(t);

      this._musicNodes.push(src as unknown as AudioNode, lfo);
    }

    // ── 2 & 3: Rhythmic wave crashes + foam hiss (schedulers) ─────────
    this._scheduleCoolingWave(out);
    this._scheduleCoolingFoam(out);
  }

  /**
   * LAVA CORE — Molten Depths.
   * Deep pulsing sub bass with slow LFO wobble + ominous Phrygian pings.
   * NO square waves, NO busy percussion — atmospheric and threatening.
   */
  private _musicLavaCore() {
    const ctx = this.ctx!, out = this.musicOut!, t = ctx.currentTime;

    // Deep sub bass: two slightly detuned sines create slow beating
    const sub1 = ctx.createOscillator(), sub2 = ctx.createOscillator();
    const subG = ctx.createGain();
    sub1.type = 'sine'; sub1.frequency.value = 41.2; // E1
    sub2.type = 'sine'; sub2.frequency.value = 43.6; // beats against E1 → slow throb
    subG.gain.value = 0.22;
    sub1.connect(subG); sub2.connect(subG); subG.connect(out);
    sub1.start(t); sub2.start(t);
    this._musicNodes.push(sub1, sub2);

    // Very slow LFO that modulates volume (slow breathing feel)
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.type = 'sine'; lfo.frequency.value = 0.06; // one breath per ~17 s
    lfoG.gain.value = 0.08;
    lfo.connect(lfoG); lfoG.connect(subG.gain as unknown as AudioNode);
    lfo.start(t);
    this._musicNodes.push(lfo);

    // Mid triangle drone (E2) — low and filtered
    const mid = ctx.createOscillator(), midFlt = ctx.createBiquadFilter(), midG = ctx.createGain();
    mid.type = 'triangle'; mid.frequency.value = 82.4; // E2
    midFlt.type = 'lowpass'; midFlt.frequency.value = 350;
    midG.gain.value = 0.1;
    mid.connect(midFlt); midFlt.connect(midG); midG.connect(out); mid.start(t);
    this._musicNodes.push(mid);

    // Two slow scheduler loops: low rumble + ominous pings
    this._scheduleLavaRumble(out);
    this._scheduleLavaPings(out, 0);
  }

  /**
   * MENU — Void Whisper.
   * Eerie tritone drone (F + B = "diabolus in musica") + ghost pings.
   * Unsettling and atmospheric, not annoying.
   */
  private _musicMenu() {
    const ctx = this.ctx!, out = this.musicOut!, t = ctx.currentTime;

    // Tritone foundation: F1 + B1 (43.65 Hz + 61.74 Hz) — deeply unsettling interval
    for (const freq of [43.65, 61.74, 87.3, 123.5]) {
      const osc = ctx.createOscillator(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = freq;
      flt.type = 'lowpass'; flt.frequency.value = 350;
      g.gain.value = freq < 80 ? 0.09 : 0.04;
      osc.connect(flt); flt.connect(g); g.connect(out); osc.start(t);
      this._musicNodes.push(osc);
    }

    // Very slow tremolo: LFO on musicGain amplitude
    const trem = ctx.createOscillator(), tremG = ctx.createGain();
    trem.type = 'sine'; trem.frequency.value = 0.12; // once per ~8 s
    tremG.gain.value = 0.04;
    trem.connect(tremG);
    // connect to masterGain gain param as AM (subtle volume pulse)
    if (this._musicGain) trem.connect(tremG); // just run the oscillator
    trem.start(t);
    this._musicNodes.push(trem);

    // Two concurrent scheduler loops
    this._scheduleMenuRumble(out);
    this._scheduleMenuGhostPings(out);
  }

  // ── Music Schedulers ─────────────────────────────────────────

  /**
   * DATA JUNGLE: Sparse glitch beeps (random interval).
   */
  private _scheduleGlitchBeeps(out: AudioNode, pool: number[], minMs: number, maxMs: number) {
    if (!this._enabled || this._currentBiome !== 'data_jungle') return;
    const ctx = this.ctx!;
    const delay = minMs + Math.random() * (maxMs - minMs);

    this._scheduleTimer(() => {
      if (!this._enabled || this._currentBiome !== 'data_jungle') return;
      const freq = pool[Math.floor(Math.random() * pool.length)];
      const t = ctx.currentTime;
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'square'; osc.frequency.value = freq;
      g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(g); g.connect(out); osc.start(t); osc.stop(t + 0.09);
      this._musicNodes.push(osc);
      this._scheduleGlitchBeeps(out, pool, minMs, maxMs);
    }, delay);
  }

  /**
   * COOLING SEA: Main wave crash.
   * Each call renders one wave: noise → LPF → build/peak/recede gain envelope.
   * Waves are staggered: next wave starts ~0.5 s before the current one ends.
   */
  private _scheduleCoolingWave(out: AudioNode) {
    if (!this._enabled || this._currentBiome !== 'cooling_sea') return;
    const ctx = this.ctx!, t = ctx.currentTime;

    const waveDur = 4.5 + Math.random() * 2.0; // 4.5 – 6.5 s per wave
    const buildFrac  = 0.28; // 28% of duration — wave builds
    const peakFrac   = 0.40; // 40%             — crash peak
    const recedeFrac = 1.0;  // rest             — water recedes

    const buf = this._makeNoise(waveDur);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    // Bandpass centred ~500 Hz gives the rolling "shhhh" of breaking water
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 500;
    flt.Q.value = 0.4;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001,                  t);
    g.gain.linearRampToValueAtTime(0.18,          t + waveDur * buildFrac); // swell
    g.gain.linearRampToValueAtTime(0.24,          t + waveDur * peakFrac);  // crash
    g.gain.exponentialRampToValueAtTime(0.001,    t + waveDur * recedeFrac); // recede

    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t);

    // Overlap: next wave starts while current one is still receding
    const overlapMs = (waveDur - 1.2) * 1000;
    this._scheduleTimer(() => this._scheduleCoolingWave(out), overlapMs);
  }

  /**
   * COOLING SEA: Foam hiss.
   * Short high-pass noise bursts that mimic seafoam and water droplets.
   */
  private _scheduleCoolingFoam(out: AudioNode) {
    if (!this._enabled || this._currentBiome !== 'cooling_sea') return;
    const ctx = this.ctx!, t = ctx.currentTime;

    const foamDur = 0.6 + Math.random() * 0.8; // 0.6 – 1.4 s
    const buf = this._makeNoise(foamDur);
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const flt = ctx.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.value = 3500 + Math.random() * 1500; // 3.5–5 kHz shimmer

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001,         t);
    g.gain.linearRampToValueAtTime(0.07, t + foamDur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.001, t + foamDur);

    src.connect(flt); flt.connect(g); g.connect(out);
    src.start(t);

    // Foam appears every 1.5 – 3.5 s (tied to wave cycle)
    const delayMs = 1500 + Math.random() * 2000;
    this._scheduleTimer(() => this._scheduleCoolingFoam(out), delayMs);
  }

  /**
   * LAVA CORE: Low-frequency rumble loop (every ~1.8 s).
   * Filtered noise at sub-bass frequencies.
   */
  private _scheduleLavaRumble(out: AudioNode) {
    if (!this._enabled || this._currentBiome !== 'lava_core') return;
    const ctx = this.ctx!, t = ctx.currentTime;

    const buf = this._makeNoise(1.8), src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.4);
    g.gain.linearRampToValueAtTime(0.04, t + 1.4);
    g.gain.linearRampToValueAtTime(0, t + 1.8);
    src.connect(flt); flt.connect(g); g.connect(out); src.start(t);

    this._scheduleTimer(() => this._scheduleLavaRumble(out), 1600);
  }

  /**
   * LAVA CORE: Slow Phrygian pings (E2, F2, G2, D2) — ominous, spaced 1.5–3 s apart.
   */
  private _scheduleLavaPings(out: AudioNode, step: number) {
    if (!this._enabled || this._currentBiome !== 'lava_core') return;
    const ctx = this.ctx!;

    const scale = [82.4, 87.3, 98.0, 110, 82.4, 73.4]; // E2 F2 G2 A2 E2 D2
    const freq  = scale[step % scale.length];
    const t     = ctx.currentTime;

    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.type = 'triangle'; osc.frequency.value = freq;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.16, t + 0.12);
    env.gain.exponentialRampToValueAtTime(0.001, t + 1.8);
    osc.connect(env); env.connect(out); osc.start(t); osc.stop(t + 1.9);
    this._musicNodes.push(osc);

    const delay = 1400 + Math.random() * 1800;
    this._scheduleTimer(() => this._scheduleLavaPings(out, step + 1), delay);
  }

  /**
   * MENU: Low atmospheric rumble loop — very filtered noise that fades in/out slowly.
   */
  private _scheduleMenuRumble(out: AudioNode) {
    if (!this._enabled || this._currentBiome !== 'menu') return;
    const ctx = this.ctx!, t = ctx.currentTime;

    const buf = this._makeNoise(3.5), src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = 70; flt.Q.value = 0.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.07, t + 1.0);
    g.gain.linearRampToValueAtTime(0.03, t + 2.5);
    g.gain.linearRampToValueAtTime(0, t + 3.5);
    src.connect(flt); flt.connect(g); g.connect(out); src.start(t);

    this._scheduleTimer(() => this._scheduleMenuRumble(out), 3200);
  }

  /**
   * MENU: Ghost pings — eerie high sine notes that slowly materialise and fade.
   * Uses unsettling intervals: B4, F#4, Ab4, Eb4.
   */
  private _scheduleMenuGhostPings(out: AudioNode) {
    if (!this._enabled || this._currentBiome !== 'menu') return;
    const ctx = this.ctx!, t = ctx.currentTime;

    // Deliberately dissonant/eerie pitches
    const ghostFreqs = [493.88, 369.99, 415.3, 311.13, 554.37]; // B4, F#4, Ab4, Eb4, C#5
    const freq = ghostFreqs[Math.floor(Math.random() * ghostFreqs.length)];
    const duration = 2.0 + Math.random() * 2.5;

    const osc = ctx.createOscillator(), env = ctx.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.055, t + duration * 0.35); // slow materialise
    env.gain.linearRampToValueAtTime(0, t + duration);            // slow fade
    osc.connect(env); env.connect(out); osc.start(t); osc.stop(t + duration + 0.1);
    this._musicNodes.push(osc);

    const delay = 2200 + Math.random() * 4500;
    this._scheduleTimer(() => this._scheduleMenuGhostPings(out), delay);
  }

  // ── Noise buffer ─────────────────────────────────────────────

  private _makeNoise(durationSec: number): AudioBuffer {
    const ctx = this.ctx!, sampleRate = ctx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buf = ctx.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }
}

// ── Singleton export ─────────────────────────────────────────
export const audioManager = new AudioManager();
