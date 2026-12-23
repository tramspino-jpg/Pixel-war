import { GunId } from '../types/game';

type BusKind = 'fx' | 'clean' | 'bgm' | 'gunshots' | 'ui';
export type BgmMode = 'normal' | 'boss' | 'phase2';

const AUDIO_PREFS_KEY = 'lob_audio_prefs_v1';

interface AudioPrefs {
  enabled: boolean;
  masterVolume: number;
  sfxVolume: number;
  bgmVolume: number;
  gunshotsVolume: number;
  uiVolume: number;
}

function loadAudioPrefs(): AudioPrefs {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(AUDIO_PREFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
        return {
          enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
          masterVolume:
            typeof parsed.masterVolume === 'number' && Number.isFinite(parsed.masterVolume)
              ? Math.min(1, Math.max(0, parsed.masterVolume))
              : 0.95,
          sfxVolume:
            typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
              ? Math.min(1, Math.max(0, parsed.sfxVolume))
              : 0.9,
          bgmVolume:
            typeof parsed.bgmVolume === 'number' && Number.isFinite(parsed.bgmVolume)
              ? Math.min(1, Math.max(0, parsed.bgmVolume))
              : 0.6,
          gunshotsVolume:
            typeof parsed.gunshotsVolume === 'number' && Number.isFinite(parsed.gunshotsVolume)
              ? Math.min(1, Math.max(0, parsed.gunshotsVolume))
              : 0.9,
          uiVolume:
            typeof parsed.uiVolume === 'number' && Number.isFinite(parsed.uiVolume)
              ? Math.min(1, Math.max(0, parsed.uiVolume))
              : 0.9,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return { enabled: true, masterVolume: 0.95, sfxVolume: 0.9, bgmVolume: 0.6, gunshotsVolume: 0.9, uiVolume: 0.9 };
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private saturation: WaveShaperNode | null = null;

  private sfxMasterGain: GainNode | null = null;
  private fxBus: GainNode | null = null;
  private cleanBus: GainNode | null = null;
  private gunshotsGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private bgmBus: GainNode | null = null;
  private bgmDuckGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;

  private delayNodeL: DelayNode | null = null;
  private delayNodeR: DelayNode | null = null;
  private delayPanL: StereoPannerNode | null = null;
  private delayPanR: StereoPannerNode | null = null;
  private delayFeedbackGain: GainNode | null = null;
  private reverbHpf: BiquadFilterNode | null = null;
  private reverbLpf: BiquadFilterNode | null = null;
  private reverbSendGain: GainNode | null = null;

  private bgmTimer: number | null = null;
  private nextBgmNoteTime = 0;
  private bgmStep = 0;
  private bgmMode: BgmMode = 'normal';
  private visibilityBound = false;

  private activeVoices = 0;
  private readonly maxRegularVoices = 34;
  private readonly maxCriticalVoices = 48;

  private lastShotAt = 0;
  private lastHitAt = 0;
  private lastSpikeAt = 0;
  private lastExpAt = 0;
  private lastRoarAt = 0;
  private lastHurtAt = 0;
  private lastExplosionAt = 0;
  private lastNukeAt = 0;
  private lastBeamAt = 0;
  private lastWaveAt = 0;
  private lastHeavySkillAt = 0;
  private lastLaserFxAt = 0;

  public enabled = true;
  private masterVolume = 0.95;
  private sfxVolume = 0.9;
  private bgmVolume = 0.6;
  private gunshotsVolume = 0.9;
  private uiVolume = 0.9;

  constructor() {
    const prefs = loadAudioPrefs();
    this.enabled = prefs.enabled;
    this.masterVolume = prefs.masterVolume;
    this.sfxVolume = prefs.sfxVolume;
    this.bgmVolume = prefs.bgmVolume;
    this.gunshotsVolume = prefs.gunshotsVolume;
    this.uiVolume = prefs.uiVolume;
    this.bindVisibilityHandler();
  }

  private savePrefs() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(
          AUDIO_PREFS_KEY,
          JSON.stringify({
            enabled: this.enabled,
            masterVolume: this.masterVolume,
            sfxVolume: this.sfxVolume,
            bgmVolume: this.bgmVolume,
            gunshotsVolume: this.gunshotsVolume,
            uiVolume: this.uiVolume,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
  }

  private bindVisibilityHandler() {
    if (this.visibilityBound || typeof document === 'undefined') return;
    this.visibilityBound = true;
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        if (this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (this.enabled && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
        this.nextBgmNoteTime = this.ctx.currentTime + 0.05;
      }
    });
  }

  public getEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean) {
    this.enabled = Boolean(next);
    this.savePrefs();
    if (!this.enabled) {
      this.stopBgm();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.03);
      }
    } else {
      const ac = this.ensureCtx();
      if (ac && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.masterVolume, ac.currentTime, 0.03);
      }
    }
  }

  public getMasterVolume(): number {
    return this.masterVolume;
  }

  public setMasterVolume(val: number) {
    this.masterVolume = Math.min(1, Math.max(0, Number.isFinite(val) ? val : 0.95));
    this.savePrefs();
    if (this.ctx && this.masterGain && this.enabled) {
      this.masterGain.gain.setTargetAtTime(this.masterVolume, this.ctx.currentTime, 0.025);
    }
  }

  public getSfxVolume(): number {
    return this.sfxVolume;
  }

  public setSfxVolume(val: number) {
    this.sfxVolume = Math.min(1, Math.max(0, Number.isFinite(val) ? val : 0.9));
    this.savePrefs();
    if (this.ctx && this.sfxMasterGain) {
      this.sfxMasterGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.025);
    }
  }

  public getBgmVolume(): number {
    return this.bgmVolume;
  }

  public setBgmVolume(val: number) {
    this.bgmVolume = Math.min(1, Math.max(0, Number.isFinite(val) ? val : 0.6));
    this.savePrefs();
    if (this.ctx && this.bgmBus) {
      this.bgmBus.gain.setTargetAtTime(this.bgmVolume, this.ctx.currentTime, 0.04);
    }
  }

  public getGunshotsVolume(): number {
    return this.gunshotsVolume;
  }

  public setGunshotsVolume(val: number) {
    this.gunshotsVolume = Math.min(1, Math.max(0, Number.isFinite(val) ? val : 0.9));
    this.savePrefs();
    if (this.ctx && this.gunshotsGain) {
      this.gunshotsGain.gain.setTargetAtTime(this.gunshotsVolume, this.ctx.currentTime, 0.025);
    }
  }

  public getUiVolume(): number {
    return this.uiVolume;
  }

  public setUiVolume(val: number) {
    this.uiVolume = Math.min(1, Math.max(0, Number.isFinite(val) ? val : 0.9));
    this.savePrefs();
    if (this.ctx && this.uiGain) {
      this.uiGain.gain.setTargetAtTime(this.uiVolume, this.ctx.currentTime, 0.025);
    }
  }

  public setBgmMode(mode: BgmMode) {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
  }

  public getBgmMode(): BgmMode {
    return this.bgmMode;
  }

  private makeWarmSaturationCurve(amount = 5.2): Float32Array {
    const k = amount;
    const n = 16384;
    const curve = new Float32Array(n);
    const norm = Math.tanh(k * 0.5) || 1;
    for (let i = 0; i < n; ++i) {
      const x = (i * 2) / n - 1;
      curve[i] = Math.tanh(k * 0.5 * x) / norm;
    }
    return curve;
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof document !== 'undefined' && document.hidden) return null;

    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      const now = this.ctx.currentTime;

      // Dual-SFX + Dedicated BGM Mixing Architecture:
      // fxBus -> subtle warm analog saturation -> sfxMasterGain -> compressor -> limiter -> master
      // cleanBus ------------------------------> sfxMasterGain -> compressor -> limiter -> master
      // bgmBus -> bgmDuckGain (sidechain) ----------------------> compressor -> limiter -> master
      this.sfxMasterGain = this.ctx.createGain();
      this.sfxMasterGain.gain.setValueAtTime(this.sfxVolume, now);

      this.fxBus = this.ctx.createGain();
      this.fxBus.gain.setValueAtTime(0.95, now);

      this.cleanBus = this.ctx.createGain();
      this.cleanBus.gain.setValueAtTime(0.94, now);

      this.gunshotsGain = this.ctx.createGain();
      this.gunshotsGain.gain.setValueAtTime(this.gunshotsVolume, now);

      this.uiGain = this.ctx.createGain();
      this.uiGain.gain.setValueAtTime(this.uiVolume, now);

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.setValueAtTime(this.bgmVolume, now);

      this.bgmDuckGain = this.ctx.createGain();
      this.bgmDuckGain.gain.setValueAtTime(1.0, now);

      this.saturation = this.ctx.createWaveShaper();
      this.saturation.curve = this.makeWarmSaturationCurve(6.8) as unknown as Float32Array<ArrayBuffer>;
      this.saturation.oversample = '2x';

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-18, now);
      this.compressor.knee.setValueAtTime(12, now);
      this.compressor.ratio.setValueAtTime(6.2, now);
      this.compressor.attack.setValueAtTime(0.0025, now);
      this.compressor.release.setValueAtTime(0.16, now);

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.setValueAtTime(-0.8, now);
      this.limiter.knee.setValueAtTime(0, now);
      this.limiter.ratio.setValueAtTime(20, now);
      this.limiter.attack.setValueAtTime(0.001, now);
      this.limiter.release.setValueAtTime(0.055, now);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.masterVolume, now);

      // Deep Spatial Canyon Ping-Pong Reverb/Echo (160Hz HPF + 3100Hz LPF for booming echoing impact)
      this.reverbSendGain = this.ctx.createGain();
      this.reverbSendGain.gain.setValueAtTime(0.48, now);

      this.reverbHpf = this.ctx.createBiquadFilter();
      this.reverbHpf.type = 'highpass';
      this.reverbHpf.frequency.setValueAtTime(160, now);

      this.reverbLpf = this.ctx.createBiquadFilter();
      this.reverbLpf.type = 'lowpass';
      this.reverbLpf.frequency.setValueAtTime(3100, now);

      this.delayNodeL = this.ctx.createDelay();
      this.delayNodeL.delayTime.setValueAtTime(0.105, now);

      this.delayNodeR = this.ctx.createDelay();
      this.delayNodeR.delayTime.setValueAtTime(0.162, now);

      this.delayFeedbackGain = this.ctx.createGain();
      this.delayFeedbackGain.gain.setValueAtTime(0.42, now);

      this.reverbSendGain.connect(this.reverbHpf);
      this.reverbHpf.connect(this.delayNodeL);
      this.delayNodeL.connect(this.reverbLpf);
      this.reverbLpf.connect(this.delayNodeR);
      this.delayNodeR.connect(this.delayFeedbackGain);
      this.delayFeedbackGain.connect(this.delayNodeL);

      if (typeof this.ctx.createStereoPanner === 'function') {
        this.delayPanL = this.ctx.createStereoPanner();
        this.delayPanL.pan.setValueAtTime(-0.74, now);
        this.delayPanR = this.ctx.createStereoPanner();
        this.delayPanR.pan.setValueAtTime(0.74, now);
        this.delayNodeL.connect(this.delayPanL);
        this.delayNodeR.connect(this.delayPanR);
        this.delayPanL.connect(this.compressor);
        this.delayPanR.connect(this.compressor);
      } else {
        this.delayNodeL.connect(this.compressor);
        this.delayNodeR.connect(this.compressor);
      }

      this.gunshotsGain.connect(this.fxBus);
      this.uiGain.connect(this.cleanBus);
      this.fxBus.connect(this.saturation);
      this.saturation.connect(this.sfxMasterGain);
      this.cleanBus.connect(this.sfxMasterGain);
      this.sfxMasterGain.connect(this.compressor);

      this.bgmBus.connect(this.bgmDuckGain);
      this.bgmDuckGain.connect(this.compressor);

      this.compressor.connect(this.limiter);
      this.limiter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Reusable 1.2s white noise buffer
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 1.2);
      this.noiseBuffer = this.ctx.createBuffer(1, len, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private sidechainDuck(dipGain = 0.38, holdSec = 0.45) {
    const ac = this.ctx;
    if (!ac || !this.bgmDuckGain) return;
    try {
      const now = ac.currentTime;
      const g = this.bgmDuckGain.gain;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(Math.max(0.15, Math.min(1, dipGain)), now, 0.025);
      g.setTargetAtTime(1.0, now + holdSec, 0.22);
    } catch {
      // ignore
    }
  }

  private canAllocateVoice(critical = false): boolean {
    const cap = critical ? this.maxCriticalVoices : this.maxRegularVoices;
    return this.activeVoices < cap;
  }

  private trackVoice(node: AudioScheduledSourceNode) {
    this.activeVoices += 1;
    node.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    };
  }

  private getTargetBus(bus: BusKind): AudioNode | null {
    const ac = this.ensureCtx();
    if (!ac) return null;
    if (bus === 'bgm') return this.bgmBus;
    if (bus === 'gunshots') return this.gunshotsGain;
    if (bus === 'ui') return this.uiGain;
    return bus === 'clean' ? this.cleanBus : this.fxBus;
  }

  private connectWithOptionalPan(ac: AudioContext, srcGain: AudioNode, out: AudioNode, pan = 0) {
    if (Math.abs(pan) > 0.03 && typeof ac.createStereoPanner === 'function') {
      const panner = ac.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.88, Math.min(0.88, pan)), ac.currentTime);
      srcGain.connect(panner);
      panner.connect(out);
    } else {
      srcGain.connect(out);
    }
  }

  private sendToReverb(node: AudioNode) {
    if (this.reverbSendGain) {
      try {
        node.connect(this.reverbSendGain);
      } catch {
        // ignore
      }
    }
  }

  private tone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainVal: number,
    slideTo?: number,
    delay = 0,
    withReverb = false,
    bus: BusKind = 'fx',
    critical = false,
    pan = 0
  ) {
    const ac = this.ensureCtx();
    const out = this.getTargetBus(bus);
    if (!ac || !out || !this.canAllocateVoice(critical)) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.008, duration * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.0004, t0 + duration);
      osc.connect(gain);
      this.connectWithOptionalPan(ac, gain, out, pan);
      if (withReverb) this.sendToReverb(gain);
      this.trackVoice(osc);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // ignore
    }
  }

  private filteredTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainVal: number,
    cutoffStart: number,
    cutoffEnd: number,
    delay = 0,
    bus: BusKind = 'clean',
    withReverb = true,
    critical = false,
    pan = 0
  ) {
    const ac = this.ensureCtx();
    const out = this.getTargetBus(bus);
    if (!ac || !out || !this.canAllocateVoice(critical)) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const lp = ac.createBiquadFilter();
      const gain = ac.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);

      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.max(60, cutoffStart), t0);
      lp.frequency.exponentialRampToValueAtTime(Math.max(60, cutoffEnd), t0 + duration);
      lp.Q.setValueAtTime(1.4, t0);

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.014, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0004, t0 + duration);

      osc.connect(lp);
      lp.connect(gain);
      this.connectWithOptionalPan(ac, gain, out, pan);
      if (withReverb) this.sendToReverb(gain);
      this.trackVoice(osc);
      osc.start(t0);
      osc.stop(t0 + duration + 0.025);
    } catch {
      // ignore
    }
  }

  private subBassPunch(
    startFreq = 66,
    endFreq = 26,
    duration = 0.2,
    gainVal = 0.34,
    delay = 0,
    critical = false,
    bus: BusKind = 'fx'
  ) {
    const ac = this.ensureCtx();
    const out = this.getTargetBus(bus);
    if (!ac || !out || !this.canAllocateVoice(critical)) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, endFreq), t0 + duration);
      gain.gain.setValueAtTime(0.0005, t0);
      gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0004, t0 + duration);
      osc.connect(gain);
      gain.connect(out);
      this.trackVoice(osc);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // ignore
    }
  }

  private noise(
    duration: number,
    gainVal: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    slideFreq?: number,
    delay = 0,
    withReverb = true,
    bus: BusKind = 'fx',
    critical = false,
    pan = 0
  ) {
    const ac = this.ensureCtx();
    const out = this.getTargetBus(bus);
    if (!ac || !out || !this.noiseBuffer || !this.canAllocateVoice(critical)) return;
    try {
      const t0 = ac.currentTime + delay;
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ac.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, t0);
      if (slideFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideFreq), t0 + duration);
      }
      filter.Q.setValueAtTime(filterType === 'bandpass' ? 2.1 : 1.0, t0);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0004, t0 + duration);

      src.connect(filter);
      filter.connect(gain);
      this.connectWithOptionalPan(ac, gain, out, pan);
      if (withReverb) this.sendToReverb(gain);
      this.trackVoice(src);
      src.start(t0);
      src.stop(t0 + Math.min(1.18, duration));
    } catch {
      // ignore
    }
  }

  private jitter(base: number, spread = 0.03): number {
    return base * (1 + (Math.random() * 2 - 1) * spread);
  }

  private stereoSpread(spread = 0.16): number {
    return (Math.random() * 2 - 1) * spread;
  }

  // ==================== UI & MENU FEEDBACK ====================

  uiClick() {
    this.tone(760, 'sine', 0.036, 0.068, 1140, 0, false, 'ui', true, -0.1);
    this.tone(1520, 'triangle', 0.025, 0.024, 1880, 0.005, false, 'ui', true, 0.14);
  }

  equip() {
    this.subBassPunch(95, 38, 0.09, 0.15, 0, true, 'ui');
    this.tone(523.25, 'triangle', 0.085, 0.095, 659.25, 0, true, 'ui', true, -0.25);
    this.tone(1046.5, 'sine', 0.17, 0.1, 1318.5, 0.045, true, 'ui', true, 0.28);
  }

  uiError() {
    this.tone(210, 'triangle', 0.08, 0.11, 165, 0, false, 'ui', true, -0.18);
    this.tone(160, 'triangle', 0.12, 0.11, 118, 0.075, false, 'ui', true, 0.18);
  }

  forgeCrash() {
    this.subBassPunch(84, 24, 0.22, 0.26, 0, true);
    this.tone(260, 'sawtooth', 0.16, 0.14, 72, 0, true, 'fx', true, -0.22);
    this.noise(0.18, 0.16, 1650, 'bandpass', 420, 0.01, true, 'fx', true, 0.22);
  }

  gachaTick() {
    this.tone(this.jitter(980, 0.02), 'triangle', 0.026, 0.06, 1340, 0, false, 'ui', true, this.stereoSpread(0.24));
  }

  gachaWin(rare = false) {
    this.sidechainDuck(0.32, 0.75);
    this.subBassPunch(88, 28, 0.3, rare ? 0.36 : 0.24, 0, true, 'ui');
    const notes = rare ? [523.25, 659.25, 783.99, 1046.5, 1318.5] : [440, 554.37, 659.25, 880];
    notes.forEach((n, idx) => {
      const pan = -0.45 + (idx / Math.max(1, notes.length - 1)) * 0.9;
      this.tone(n, 'triangle', 0.24, 0.115, n * 1.01, idx * 0.062, true, 'ui', true, pan);
    });
    if (rare) {
      this.noise(0.3, 0.13, 4200, 'highpass', 1800, 0.05, true, 'ui', true, 0.15);
    }
  }

  // ==================== WEAPONS (ALL 16 GUNS) ====================

  gunShot(gunId: GunId, pan = 0) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastShotAt < 44) return;
    this.lastShotAt = now;
    const p = pan !== 0 ? Math.max(-0.75, Math.min(0.75, pan)) : this.stereoSpread(0.12);

    switch (gunId) {
      case 'pistol_silver':
        this.subBassPunch(76, 28, 0.16, 0.24, 0, false, 'gunshots');
        this.tone(this.jitter(390), 'sawtooth', 0.09, 0.14, 88, 0, true, 'gunshots', false, p);
        this.noise(0.08, 0.18, 2900, 'bandpass', 520, 0, true, 'gunshots', false, -p);
        break;

      case 'shotgun_storm':
        this.subBassPunch(108, 18, 0.34, 0.52, 0, false, 'gunshots');
        this.tone(this.jitter(155), 'sawtooth', 0.24, 0.28, 22, 0, true, 'gunshots', false, p);
        this.noise(0.3, 0.34, 1180, 'lowpass', 88, 0, true, 'gunshots', false, -0.22);
        this.noise(0.11, 0.24, 4200, 'highpass', 1050, 0, true, 'gunshots', false, 0.26);
        break;

      case 'smg_viper':
        this.subBassPunch(70, 28, 0.1, 0.2, 0, false, 'gunshots');
        this.tone(this.jitter(325), 'square', 0.068, 0.11, 108, 0, true, 'gunshots', false, p);
        this.noise(0.055, 0.16, 3500, 'bandpass', 680, 0, true, 'gunshots', false, -p);
        break;

      case 'gatling_vulcan':
        this.subBassPunch(86, 24, 0.13, 0.3, 0, false, 'gunshots');
        this.tone(this.jitter(228), 'sawtooth', 0.095, 0.19, 54, 0, true, 'gunshots', false, p);
        this.noise(0.08, 0.2, 2200, 'lowpass', 280, 0, true, 'gunshots', false, -p);
        break;

      case 'flame_blaster':
      case 'flamethrower_continuous':
        this.subBassPunch(64, 22, 0.24, 0.25, 0, false, 'gunshots');
        this.noise(0.25, 0.24, 960, 'lowpass', 190, 0, true, 'gunshots', false, p);
        this.tone(this.jitter(130), 'sawtooth', 0.18, 0.13, 42, 0, true, 'gunshots', false, -p);
        break;

      case 'plasma_cannon':
        this.subBassPunch(110, 20, 0.32, 0.44, 0, false, 'gunshots');
        this.tone(this.jitter(940), 'sawtooth', 0.22, 0.2, 145, 0, true, 'gunshots', false, -0.25);
        this.tone(this.jitter(1480), 'sine', 0.18, 0.16, 290, 0.005, true, 'gunshots', false, 0.26);
        this.noise(0.22, 0.24, 3800, 'bandpass', 640, 0, true, 'gunshots', false, p);
        break;

      case 'laser_cannon_super':
        this.subBassPunch(122, 18, 0.36, 0.48, 0, false, 'gunshots');
        this.tone(this.jitter(1760), 'sawtooth', 0.24, 0.22, 180, 0, true, 'gunshots', false, -0.28);
        this.tone(this.jitter(2520), 'sine', 0.19, 0.18, 380, 0.004, true, 'gunshots', false, 0.28);
        this.noise(0.24, 0.26, 4800, 'bandpass', 1050, 0, true, 'gunshots', false, p);
        break;

      case 'railgun_hyper':
        this.sidechainDuck(0.55, 0.26);
        this.subBassPunch(136, 18, 0.38, 0.52, 0, false, 'gunshots');
        this.tone(this.jitter(2080), 'sawtooth', 0.22, 0.24, 120, 0, true, 'gunshots', false, 0.24);
        this.noise(0.18, 0.28, 5600, 'highpass', 980, 0, true, 'gunshots', false, -0.32);
        this.noise(0.3, 0.26, 1450, 'lowpass', 110, 0.012, true, 'gunshots', false, 0.32);
        break;

      case 'cryo_launcher':
        this.subBassPunch(80, 22, 0.24, 0.32, 0, false, 'gunshots');
        this.tone(this.jitter(1240), 'sine', 0.19, 0.15, 1920, 0, true, 'gunshots', false, p);
        this.noise(0.18, 0.18, 4200, 'bandpass', 1450, 0, true, 'gunshots', false, -p);
        break;

      case 'cryo_laser_beam':
        this.subBassPunch(86, 22, 0.26, 0.32, 0, false, 'gunshots');
        this.tone(this.jitter(1460), 'triangle', 0.21, 0.16, 2220, 0, true, 'gunshots', false, -0.28);
        this.tone(this.jitter(720), 'sine', 0.19, 0.13, 450, 0.01, true, 'gunshots', false, 0.28);
        this.noise(0.18, 0.18, 4800, 'bandpass', 1800, 0, true, 'gunshots', false, p);
        break;

      case 'homing_missile':
        this.subBassPunch(112, 18, 0.36, 0.46, 0, false, 'gunshots');
        this.noise(0.32, 0.28, 720, 'lowpass', 2600, 0, true, 'gunshots', false, p);
        this.tone(this.jitter(175), 'triangle', 0.22, 0.2, 520, 0.01, true, 'gunshots', false, -p);
        break;

      case 'tesla_coil':
        this.subBassPunch(88, 22, 0.24, 0.34, 0, false, 'gunshots');
        this.tone(this.jitter(1280), 'square', 0.16, 0.14, 2320, 0, true, 'gunshots', false, -0.38);
        this.tone(this.jitter(640), 'sawtooth', 0.18, 0.14, 170, 0.006, true, 'gunshots', false, 0.38);
        this.noise(0.14, 0.2, 5800, 'highpass', 2100, 0, true, 'gunshots', false, p);
        break;

      case 'shock_baton':
        this.subBassPunch(90, 26, 0.16, 0.26, 0, false, 'gunshots');
        this.tone(this.jitter(820), 'square', 0.11, 0.13, 1580, 0, true, 'gunshots', false, -0.26);
        this.noise(0.1, 0.18, 4400, 'highpass', 1700, 0, true, 'gunshots', false, 0.26);
        break;

      case 'void_katana':
        this.subBassPunch(84, 20, 0.22, 0.32, 0, false, 'gunshots');
        this.noise(0.17, 0.24, 4800, 'bandpass', 880, 0, true, 'gunshots', false, -0.38);
        this.tone(this.jitter(620), 'sawtooth', 0.15, 0.17, 150, 0, true, 'gunshots', false, 0.34);
        this.tone(this.jitter(1180), 'sine', 0.15, 0.12, 720, 0.01, true, 'gunshots', false, -0.18);
        break;

      case 'abyss_reaper_cannon':
        this.sidechainDuck(0.42, 0.38);
        this.subBassPunch(96, 15, 0.52, 0.62, 0, false, 'gunshots');
        this.tone(this.jitter(68), 'sawtooth', 0.42, 0.32, 17, 0, true, 'gunshots', false, -0.28);
        this.tone(this.jitter(275), 'square', 0.24, 0.2, 38, 0.005, true, 'gunshots', false, 0.28);
        this.noise(0.38, 0.32, 1280, 'bandpass', 140, 0, true, 'gunshots', false, p);
        break;
    }
  }

  // ==================== COMBAT & SKILLS ====================

  spikeCrack() {
    this.subBassPunch(62, 22, 0.13, 0.18);
    this.tone(115, 'triangle', 0.08, 0.09, 44, 0, false, 'fx', false, this.stereoSpread(0.3));
    this.noise(0.08, 0.08, 660, 'lowpass', undefined, 0, true, 'fx', false, this.stereoSpread(0.3));
  }

  spikeWall() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastSpikeAt < 95) return;
    this.lastSpikeAt = now;
    this.subBassPunch(75, 20, 0.26, 0.3);
    this.tone(132, 'sawtooth', 0.24, 0.16, 36, 0, true, 'fx', false, -0.24);
    this.noise(0.24, 0.18, 960, 'bandpass', 2400, 0, true, 'fx', false, 0.24);
    this.tone(360, 'triangle', 0.13, 0.1, 720, 0.02, false, 'clean');
  }

  dash() {
    if (!this.enabled) return;
    this.subBassPunch(72, 30, 0.15, 0.22);
    this.noise(0.14, 0.14, 2400, 'bandpass', 380, 0, true, 'fx', false, -0.28);
    this.tone(440, 'sine', 0.12, 0.12, 920, 0, false, 'clean', false, 0.28);
  }

  pickupExp() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastExpAt < 55) return;
    this.lastExpAt = now;
    this.tone(this.jitter(760, 0.05), 'sine', 0.06, 0.048, 1180, 0, false, 'clean', false, this.stereoSpread(0.32));
  }

  heavyTierSkill(starTier = 5) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastHeavySkillAt < 100) return;
    this.lastHeavySkillAt = now;
    const scale = Math.min(1.55, 1 + (Math.max(5, starTier) - 5) * 0.1);
    this.sidechainDuck(0.32, 0.65);
    this.subBassPunch(102, 16, 0.68, 0.54 * scale, 0, true);
    this.tone(118, 'sawtooth', 0.5, 0.28 * scale, 22, 0, true, 'fx', true);
    this.noise(0.46, 0.3 * scale, 2000, 'lowpass', 110, 0, true, 'fx', true);
    this.tone(261.63, 'triangle', 0.34, 0.17 * scale, 523.25, 0.03, true, 'clean', true, -0.36);
    this.tone(392.0, 'triangle', 0.34, 0.15 * scale, 783.99, 0.07, true, 'clean', true, 0.36);
    if (starTier >= 8) {
      this.tone(523.25, 'sine', 0.42, 0.18, 1046.5, 0.11, true, 'clean', true, -0.2);
      this.noise(0.34, 0.2, 4600, 'bandpass', 820, 0.08, true, 'clean', true, 0.2);
    }
    if (starTier >= 10) {
      this.subBassPunch(76, 15, 0.72, 0.48, 0.12, true);
      this.tone(1318.5, 'sine', 0.56, 0.22, 1760, 0.16, true, 'clean', true, 0);
    }
  }

  nukeBlast() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastNukeAt < 115) return;
    this.lastNukeAt = now;
    this.sidechainDuck(0.18, 1.15);
    // Double-impact earth-shattering sub-bass "ĐÙNG!!" shockwave
    this.subBassPunch(128, 14, 1.18, 0.72, 0, true);
    this.subBassPunch(84, 14, 0.96, 0.58, 0.07, true);
    this.tone(96, 'sawtooth', 1.0, 0.42, 16, 0, true, 'fx', true);
    this.noise(0.95, 0.48, 2200, 'lowpass', 62, 0, true, 'fx', true, -0.32);
    this.noise(0.14, 0.38, 5200, 'highpass', 950, 0, true, 'fx', true, 0);
    this.noise(0.62, 0.32, 3600, 'bandpass', 240, 0.06, true, 'fx', true, 0.32);
    this.tone(240, 'square', 0.42, 0.18, 30, 0.08, true, 'fx', true);
  }

  explosion(scale = 1.0, pan = 0) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastExplosionAt < 55 && scale <= 1.2) return;
    this.lastExplosionAt = now;
    const s = Math.min(1.85, Math.max(0.55, scale));
    const p = pan !== 0 ? pan : this.stereoSpread(0.28);
    if (s >= 0.9) this.sidechainDuck(0.45, 0.38);
    // Deep booming cannon punch + crisp crack transient + echoing canyon rumble
    this.subBassPunch(116, 16, 0.56 * s, 0.62 * s, 0, s >= 1.0);
    this.tone(this.jitter(132), 'sawtooth', 0.44 * s, 0.34 * s, 19, 0, true, 'fx', true, p);
    this.noise(0.11, 0.34 * Math.min(1.4, s), 5200, 'highpass', 780, 0, true, 'fx', false, 0);
    this.noise(0.48 * s, 0.4 * s, 1650, 'lowpass', 64, 0, true, 'fx', true, -p);
  }

  sonicWave() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastWaveAt < 95) return;
    this.lastWaveAt = now;
    this.subBassPunch(95, 22, 0.45, 0.36);
    this.tone(220, 'sine', 0.44, 0.22, 44, 0, true, 'clean', false, -0.35);
    this.tone(440, 'triangle', 0.38, 0.15, 88, 0.02, true, 'clean', false, 0.35);
    this.noise(0.32, 0.18, 2200, 'bandpass', 290, 0, true);
  }

  deathRayBeam() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastBeamAt < 100) return;
    this.lastBeamAt = now;
    this.subBassPunch(85, 24, 0.5, 0.34);
    this.tone(135, 'sawtooth', 0.46, 0.2, 56, 0, true, 'fx', false, -0.24);
    this.tone(780, 'triangle', 0.4, 0.14, 250, 0.02, true, 'clean', false, 0.24);
    this.noise(0.36, 0.16, 3600, 'bandpass', 1100, 0, true);
  }

  abyssCast() {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastNukeAt < 110) return;
    this.lastNukeAt = now;
    this.subBassPunch(72, 16, 0.6, 0.4, 0, true);
    this.tone(60, 'sawtooth', 0.52, 0.22, 21, 0, true, 'fx', false, -0.28);
    this.tone(148, 'square', 0.36, 0.14, 40, 0.04, true, 'fx', false, 0.28);
    this.tone(480, 'triangle', 0.3, 0.11, 195, 0.08, true, 'clean');
    this.noise(0.32, 0.18, 1400, 'lowpass', 120, 0.02, true);
  }

  gunShockwave() {
    this.subBassPunch(85, 26, 0.2, 0.24);
    this.tone(155, 'sine', 0.18, 0.16, 32, 0, true);
    this.noise(0.14, 0.14, 1200, 'bandpass', 220, 0, true);
  }

  bossHealSound() {
    this.tone(330, 'triangle', 0.3, 0.12, 523.25, 0, true, 'clean', true, -0.3);
    this.tone(523.25, 'sine', 0.4, 0.14, 783.99, 0.05, true, 'clean', true, 0);
    this.tone(783.99, 'triangle', 0.45, 0.13, 1046.5, 0.1, true, 'clean', true, 0.3);
    this.noise(0.22, 0.08, 2400, 'bandpass', 4800, 0, true, 'clean', true);
  }

  hiHuHa() {
    this.subBassPunch(110, 30, 0.32, 0.34, 0, true);
    this.tone(260, 'square', 0.24, 0.17, 180, 0, true, 'fx', false, -0.25);
    this.tone(380, 'sawtooth', 0.22, 0.16, 280, 0.08, true, 'fx', false, 0.25);
    this.tone(520, 'triangle', 0.26, 0.2, 340, 0.16, true, 'clean');
    this.noise(0.26, 0.15, 1200, 'bandpass', 600, 0, true);
  }

  bossShieldSound() {
    this.subBassPunch(95, 28, 0.28, 0.32, 0, true);
    this.tone(180, 'square', 0.26, 0.16, 520, 0, true, 'clean', true, -0.28);
    this.tone(520, 'triangle', 0.32, 0.14, 1200, 0.04, true, 'clean', true, 0.28);
    this.noise(0.18, 0.15, 3400, 'highpass', 900, 0, true);
  }

  bossDashSound() {
    this.subBassPunch(90, 25, 0.32, 0.36, 0, true);
    this.noise(0.3, 0.24, 2600, 'bandpass', 320, 0, true, 'fx', false, -0.25);
    this.tone(260, 'sawtooth', 0.24, 0.18, 60, 0, true, 'fx', false, 0.25);
  }

  boss10StarAura() {
    this.sidechainDuck(0.28, 0.9);
    this.subBassPunch(115, 16, 1.05, 0.52, 0, true);
    this.tone(55, 'sawtooth', 0.85, 0.28, 22, 0, true, 'fx', true, -0.2);
    this.tone(110, 'sine', 0.9, 0.24, 38, 0.05, true, 'clean', true, 0.2);
    this.tone(440, 'triangle', 0.65, 0.15, 880, 0.1, true, 'clean', true);
    this.noise(0.7, 0.28, 1900, 'bandpass', 240, 0.02, true);
  }

  pickupSkill(starTier = 1) {
    if (starTier >= 5) {
      this.heavyTierSkill(starTier);
      this.tone(523.25, 'triangle', 0.18, 0.12, 659.25, 0.02, true, 'clean', true, -0.32);
      this.tone(783.99, 'triangle', 0.2, 0.13, 1046.5, 0.09, true, 'clean', true, 0);
      this.tone(1046.5, 'sine', 0.32, 0.15, 1567.98, 0.16, true, 'clean', true, 0.32);
    } else if (starTier >= 3) {
      this.subBassPunch(65, 30, 0.18, 0.18, 0, true);
      this.tone(440, 'triangle', 0.12, 0.09, 587, 0, true, 'clean', true, -0.22);
      this.tone(659, 'triangle', 0.18, 0.095, 880, 0.065, true, 'clean', true, 0.22);
    } else {
      this.tone(440, 'triangle', 0.11, 0.08, 660, 0, false, 'clean', true, -0.15);
      this.tone(660, 'triangle', 0.14, 0.08, 880, 0.065, false, 'clean', true, 0.15);
    }
  }

  levelUp() {
    this.sidechainDuck(0.35, 0.65);
    this.subBassPunch(72, 28, 0.28, 0.26, 0, true);
    this.tone(392, 'triangle', 0.12, 0.11, 440, 0, true, 'clean', true, -0.4);
    this.tone(523.25, 'triangle', 0.14, 0.12, 587.33, 0.075, true, 'clean', true, -0.14);
    this.tone(659.25, 'triangle', 0.16, 0.13, 783.99, 0.15, true, 'clean', true, 0.14);
    this.tone(783.99, 'sine', 0.36, 0.16, 1046.5, 0.23, true, 'clean', true, 0.36);
  }

  hitEnemy(isCrit = false, pan = 0) {
    if (!this.enabled) return;
    const now = performance.now();
    if (now - this.lastHitAt < 48) return;
    this.lastHitAt = now;
    const p = pan !== 0 ? pan : this.stereoSpread(0.28);
    if (isCrit) {
      this.subBassPunch(62, 26, 0.09, 0.14);
      this.tone(this.jitter(290, 0.04), 'sawtooth', 0.075, 0.085, 95, 0, false, 'fx', false, p);
      this.tone(this.jitter(1220, 0.04), 'triangle', 0.075, 0.068, 1660, 0, false, 'clean', false, -p);
    } else {
      this.tone(this.jitter(200, 0.05), 'triangle', 0.05, 0.052, 88, 0, false, 'fx', false, p);
    }
  }

  playerHurt() {
    if (!this.enabled) return;
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastHurtAt < 90) return;
    this.lastHurtAt = now;
    this.subBassPunch(80, 24, 0.2, 0.24, 0, true);
    this.tone(160, 'sawtooth', 0.2, 0.15, 45, 0, true, 'fx', true);
    this.noise(0.16, 0.13, 480, 'lowpass', undefined, 0, false, 'fx', true);
  }

  playerDeathCharge() {
    this.stopBgm();
    if (!this.enabled) return;
    this.subBassPunch(85, 20, 0.85, 0.34, 0, true);
    this.tone(280, 'sine', 0.8, 0.12, 680, 0, true, 'clean', true, -0.25);
    this.tone(420, 'triangle', 0.78, 0.08, 980, 0.04, true, 'clean', true, 0.25);
    this.noise(0.75, 0.09, 1100, 'bandpass', 2600, 0.05, true, 'fx', true);
    this.tone(190, 'sawtooth', 0.6, 0.15, 560, 0.78, true, 'fx', true);
    this.tone(130, 'square', 0.58, 0.13, 55, 0.8, true, 'fx', true);
  }

  playerExplode() {
    this.nukeBlast();
  }

  upgrade() {
    if (!this.enabled) return;
    this.subBassPunch(65, 25, 0.18, 0.2, 0, true);
    this.tone(392, 'triangle', 0.12, 0.1, 523.25, 0, true, 'clean', true, -0.28);
    this.tone(587.33, 'triangle', 0.14, 0.11, 783.99, 0.075, true, 'clean', true, 0);
    this.tone(783.99, 'sine', 0.28, 0.14, 1046.5, 0.15, true, 'clean', true, 0.28);
  }

  specialSkill() {
    if (!this.enabled) return;
    this.subBassPunch(80, 22, 0.24, 0.28, 0, true);
    this.tone(240, 'sawtooth', 0.16, 0.13, 580, 0, true, 'fx', false, -0.22);
    this.tone(480, 'triangle', 0.2, 0.12, 940, 0.05, true, 'clean', false, 0.22);
    this.noise(0.18, 0.11, 1600, 'bandpass', 3200, 0, true);
  }

  gunActiveSkill() {
    if (!this.enabled) return;
    this.subBassPunch(85, 24, 0.22, 0.28, 0, true);
    this.tone(340, 'square', 0.14, 0.11, 820, 0, true, 'clean', false, -0.2);
    this.tone(680, 'sawtooth', 0.18, 0.1, 1380, 0.045, true, 'fx', false, 0.2);
    this.noise(0.18, 0.11, 2400, 'bandpass', 950, 0, true);
  }

  soundFX(kind: 'laser' | 'dragon_roar' | 'hammer_smash' | 'explosion' | string) {
    if (!this.enabled) return;
    if (kind === 'laser') {
      const now = performance.now();
      if (now - this.lastLaserFxAt < 65) return;
      this.lastLaserFxAt = now;
      this.tone(this.jitter(1480), 'sawtooth', 0.07, 0.08, 380, 0, true, 'clean', false, this.stereoSpread(0.3));
      this.noise(0.05, 0.06, 4800, 'bandpass');
    } else if (kind === 'dragon_roar') {
      const now = performance.now();
      if (now - this.lastRoarAt < 120) return;
      this.lastRoarAt = now;
      this.subBassPunch(95, 20, 0.42, 0.38, 0, true);
      this.tone(180, 'sawtooth', 0.34, 0.18, 55, 0, true, 'fx', true, -0.2);
      this.noise(0.36, 0.2, 750, 'lowpass', 140, 0, true, 'fx', true, 0.2);
    } else if (kind === 'hammer_smash') {
      this.subBassPunch(80, 20, 0.24, 0.3, 0, true);
      this.tone(125, 'triangle', 0.15, 0.13, 38, 0, true);
      this.noise(0.15, 0.14, 950, 'lowpass');
    } else if (kind === 'explosion') {
      this.explosion(1.1);
    } else {
      this.specialSkill();
    }
  }

  bossSpawn() {
    this.sidechainDuck(0.25, 1.0);
    this.subBassPunch(110, 18, 0.85, 0.5, 0, true);
    this.tone(98, 'sawtooth', 0.45, 0.22, 45, 0, true, 'fx', true, -0.25);
    this.tone(146.8, 'sawtooth', 0.42, 0.16, 72, 0.05, true, 'fx', true, 0.25);
    this.noise(0.45, 0.22, 420, 'lowpass', 90, 0, true, 'fx', true);
    this.tone(82, 'sawtooth', 0.55, 0.2, 38, 0.26, true, 'fx', true);
  }

  /**
   * Cảnh báo Boss chuyển Mạng 2: Âm trầm ngân dài, uy nghi, có quản lý voice & sidechain ducking
   */
  bossPhase2Alarm() {
    if (!this.enabled) return;
    const ac = this.ensureCtx();
    const outNode = this.fxBus || this.sfxMasterGain || this.masterGain;
    if (!ac || ac.state !== 'running' || !outNode || !this.canAllocateVoice(true)) return;

    try {
      this.sidechainDuck(0.2, 3.1);
      const now = ac.currentTime;
      const dur = 3.15;
      const f0 = 65.41;

      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, now);
      lp.frequency.linearRampToValueAtTime(520, now + 0.55);
      lp.frequency.exponentialRampToValueAtTime(175, now + dur);
      lp.Q.value = 3.0;

      const masterEnv = ac.createGain();
      masterEnv.gain.setValueAtTime(0.001, now);
      masterEnv.gain.linearRampToValueAtTime(0.38, now + 0.16);
      masterEnv.gain.setValueAtTime(0.36, now + 1.25);
      masterEnv.gain.exponentialRampToValueAtTime(0.001, now + dur);

      lp.connect(masterEnv);
      masterEnv.connect(outNode);
      if (this.reverbSendGain) masterEnv.connect(this.reverbSendGain);

      const subOsc = ac.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(f0 * 0.5, now);
      const subG = ac.createGain();
      subG.gain.value = 0.62;
      subOsc.connect(subG);
      subG.connect(masterEnv);
      this.trackVoice(subOsc);

      for (const detuneCents of [-6, 6]) {
        const horn = ac.createOscillator();
        horn.type = 'sawtooth';
        horn.frequency.setValueAtTime(f0, now);
        horn.detune.setValueAtTime(detuneCents, now);
        const hg = ac.createGain();
        hg.gain.value = 0.32;
        horn.connect(hg);
        this.connectWithOptionalPan(ac, hg, lp, detuneCents < 0 ? -0.35 : 0.35);
        this.trackVoice(horn);
        horn.start(now);
        horn.stop(now + dur + 0.05);
      }

      const octOsc = ac.createOscillator();
      octOsc.type = 'triangle';
      octOsc.frequency.setValueAtTime(f0 * 2, now);
      const octG = ac.createGain();
      octG.gain.setValueAtTime(0.24, now);
      octG.gain.exponentialRampToValueAtTime(0.07, now + dur);
      octOsc.connect(octG);
      octG.connect(lp);
      this.trackVoice(octOsc);

      const fifthOsc = ac.createOscillator();
      fifthOsc.type = 'sine';
      fifthOsc.frequency.setValueAtTime(f0 * 3, now);
      const fifthG = ac.createGain();
      fifthG.gain.setValueAtTime(0.11, now);
      fifthG.gain.exponentialRampToValueAtTime(0.01, now + dur * 0.85);
      fifthOsc.connect(fifthG);
      fifthG.connect(lp);
      this.trackVoice(fifthOsc);

      const lfo = ac.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(3.2, now);
      const lfoGain = ac.createGain();
      lfoGain.gain.setValueAtTime(42, now);
      lfo.connect(lfoGain);
      lfoGain.connect(lp.frequency);
      this.trackVoice(lfo);

      subOsc.start(now);
      subOsc.stop(now + dur + 0.05);
      octOsc.start(now);
      octOsc.stop(now + dur + 0.05);
      fifthOsc.start(now);
      fifthOsc.stop(now + dur + 0.05);
      lfo.start(now);
      lfo.stop(now + dur + 0.05);
    } catch {
      // ignore
    }
  }

  /**
   * Bia mộ rơi đập xuống đất cực nặng & vỡ vụn đá
   */
  tombstoneSlam() {
    this.sidechainDuck(0.35, 0.55);
    this.subBassPunch(64, 14, 0.9, 0.72, 0, true);
    this.tone(92, 'triangle', 0.42, 0.34, 22, 0, true, 'fx', true, -0.2);
    this.tone(58, 'sawtooth', 0.35, 0.22, 19, 0.01, true, 'fx', true, 0.2);
    this.noise(0.4, 0.52, 360, 'lowpass', 95, 0, true, 'fx', true);
    this.noise(0.16, 0.4, 2200, 'bandpass', 620, 0, true, 'fx', true, -0.35);
    this.noise(0.2, 0.3, 1350, 'bandpass', 380, 0.03, true, 'fx', true, 0.35);
    this.tone(185, 'square', 0.07, 0.12, 72, 0.02, false, 'fx', true);
    this.noise(0.18, 0.24, 1800, 'highpass', 740, 0.07, true, 'fx', true);
    this.noise(0.22, 0.18, 620, 'bandpass', 190, 0.14, true, 'fx', true);
  }

  // ==================== ADAPTIVE 32-STEP DARK-FANTASY BGM ====================

  private scheduleBgmStep(step: number, when: number) {
    const ac = this.ctx;
    if (!ac || !this.bgmBus || this.bgmVolume <= 0.005) return;
    const delay = Math.max(0, when - ac.currentTime);
    const mode = this.bgmMode;

    // 32-step (4 bars of 8th notes): Am -> F -> G -> Em progression
    const bassSeq = [
      110.0, 110.0, 130.81, 110.0, 146.83, 130.81, 110.0, 98.0,
      87.31, 87.31, 110.0, 130.81, 146.83, 130.81, 110.0, 87.31,
      98.0, 98.0, 123.47, 146.83, 164.81, 146.83, 123.47, 98.0,
      82.41, 82.41, 110.0, 123.47, 164.81, 146.83, 130.81, 98.0,
    ];
    const leadSeq = [
      440, 0, 523.25, 0, 587.33, 659.25, 0, 523.25,
      349.23, 0, 440, 0, 523.25, 587.33, 440, 0,
      392.0, 0, 493.88, 0, 587.33, 659.25, 783.99, 587.33,
      329.63, 0, 440, 493.88, 659.25, 587.33, 523.25, 493.88,
    ];
    const arpSeq = [
      880, 1046.5, 1318.5, 1046.5, 880, 1046.5, 1318.5, 1567.98,
      698.46, 880, 1046.5, 880, 698.46, 880, 1046.5, 1318.5,
      783.99, 987.77, 1174.66, 987.77, 783.99, 987.77, 1174.66, 1567.98,
      659.25, 783.99, 987.77, 1174.66, 1318.5, 1174.66, 987.77, 783.99,
    ];
    const padChords = [
      [220.0, 261.63, 329.63], // Am
      [174.61, 220.0, 261.63], // F
      [196.0, 246.94, 293.66], // G
      [164.81, 196.0, 246.94], // Em
    ];

    const idx = step % 32;
    const bassF = bassSeq[idx];
    const leadF = leadSeq[idx];

    // Warm dark-synth bassline with intensity scaling during Boss / Phase 2
    const bassCutoff = mode === 'phase2' ? 920 : mode === 'boss' ? 760 : 620;
    const bassGain = mode === 'phase2' ? 0.05 : mode === 'boss' ? 0.042 : 0.036;
    this.filteredTone(bassF, 'sawtooth', 0.17, bassGain, bassCutoff, 180, delay, 'bgm', false);
    if (idx % 2 === 0 || mode !== 'normal') {
      this.tone(bassF * 0.5, 'sine', 0.16, mode === 'phase2' ? 0.048 : 0.038, bassF * 0.49, delay, false, 'bgm');
    }

    // Tight rhythmic drum groove (intensifies on Boss / Phase 2)
    if (idx % 4 === 0 || (mode === 'phase2' && idx % 8 === 6)) {
      this.tone(mode === 'phase2' ? 116 : 106, 'sine', 0.095, mode === 'phase2' ? 0.068 : 0.056, 38, delay, false, 'bgm');
    } else if (idx % 4 === 2) {
      this.noise(0.068, mode === 'phase2' ? 0.028 : 0.021, 2300, 'bandpass', 920, delay, true, 'bgm');
    }
    if (idx % 2 === 1 || mode === 'phase2') {
      this.noise(0.022, mode === 'phase2' ? 0.015 : 0.012, 6800, 'highpass', 5200, delay, false, 'bgm', false, idx % 2 === 0 ? -0.25 : 0.25);
    }

    // Atmospheric dark pad swell on bar downbeats
    if (idx % 8 === 0) {
      const chord = padChords[Math.floor(idx / 8) % padChords.length];
      chord.forEach((note, nIdx) => {
        const pan = nIdx === 0 ? -0.35 : nIdx === 2 ? 0.35 : 0;
        this.filteredTone(
          note,
          mode === 'phase2' ? 'sawtooth' : 'triangle',
          0.95,
          mode === 'normal' ? 0.013 : 0.016,
          mode === 'phase2' ? 980 : 780,
          310,
          delay,
          'bgm',
          true,
          false,
          pan
        );
      });
    }

    // Heroic melody lead (alternates gentle L/R stereo width)
    if (leadF > 0) {
      const leadPan = (idx % 4) < 2 ? -0.22 : 0.22;
      this.filteredTone(
        leadF,
        mode === 'phase2' ? 'sawtooth' : 'triangle',
        0.19,
        mode === 'normal' ? 0.028 : 0.036,
        2850,
        1140,
        delay,
        'bgm',
        true,
        false,
        leadPan
      );
    }

    // Boss & Phase 2 high-energy stereo dark bell arpeggio
    if (mode !== 'normal' && (mode === 'phase2' || idx % 2 === 0)) {
      const arpNote = arpSeq[idx];
      const arpPan = idx % 2 === 0 ? -0.45 : 0.45;
      this.filteredTone(
        arpNote,
        'triangle',
        0.11,
        mode === 'phase2' ? 0.014 : 0.01,
        3200,
        1200,
        delay,
        'bgm',
        true,
        false,
        arpPan
      );
    }
  }

  startBgm() {
    if (!this.enabled) return;
    const ac = this.ensureCtx();
    if (!ac || this.bgmTimer !== null) return;

    const eighthSec = 60 / 136 / 2; // 136 BPM 8th note (~0.2206s)
    this.nextBgmNoteTime = ac.currentTime + 0.04;

    this.bgmTimer = window.setInterval(() => {
      if (!this.enabled) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const audioCtx = this.ctx;
      if (!audioCtx || audioCtx.state !== 'running') return;

      // Recover smoothly if tab was backgrounded
      if (this.nextBgmNoteTime < audioCtx.currentTime - 0.35) {
        this.nextBgmNoteTime = audioCtx.currentTime + 0.04;
      }

      while (this.nextBgmNoteTime < audioCtx.currentTime + 0.12) {
        this.scheduleBgmStep(this.bgmStep, this.nextBgmNoteTime);
        this.nextBgmNoteTime += eighthSec;
        this.bgmStep += 1;
      }
    }, 45);
  }

  comicPageFlip(direction: 'next' | 'prev' = 'next') {
    if (!this.enabled) return;
    const isNext = direction === 'next';
    const panStart = isNext ? -0.32 : 0.32;
    const panEnd = isNext ? 0.32 : -0.32;

    // 1. Finger thumb-lift tick off parchment corner
    this.tone(isNext ? 480 : 410, 'triangle', 0.028, 0.032, isNext ? 640 : 320, 0, false, 'clean', true, panStart);
    // 2. Crisp paper brush sweep across stereo field
    this.noise(
      0.11,
      0.048,
      isNext ? 1550 : 2800,
      'bandpass',
      isNext ? 3400 : 1250,
      0.014,
      true,
      'clean',
      true,
      panStart * 0.4
    );
    this.noise(
      0.075,
      0.026,
      isNext ? 4200 : 2100,
      'highpass',
      isNext ? 2400 : 1100,
      0.045,
      false,
      'clean',
      false,
      panEnd * 0.5
    );
    // 3. Soft vellum page settle thump on opposite side
    this.filteredTone(isNext ? 290 : 250, 'triangle', 0.07, 0.036, 1300, 380, 0.088, 'clean', true, true, panEnd);
  }

  comicMysteryWhisper() {
    if (!this.enabled) return;
    this.subBassPunch(76, 32, 0.35, 0.16, 0, true);
    this.noise(0.32, 0.035, 2200, 'bandpass', 4200, 0, true, 'clean', true, -0.25);
    const notes = [587.33, 698.46, 880, 1174.66];
    notes.forEach((f, idx) => {
      this.filteredTone(
        f,
        'sine',
        0.48,
        0.042,
        2800,
        900,
        0.03 + idx * 0.065,
        'clean',
        true,
        true,
        (idx - 1.5) * 0.3
      );
    });
  }

  comicSfxPop() {
    if (!this.enabled) return;
    this.tone(660, 'triangle', 0.05, 0.05, 1120, 0, false, 'clean', true, -0.18);
    this.tone(990, 'sine', 0.06, 0.04, 1480, 0.02, true, 'clean', true, 0.18);
  }

  comicSceneCue(
    kind:
      | 'thunder'
      | 'slash'
      | 'explosion'
      | 'magic'
      | 'roar'
      | 'mystery'
      | 'divine'
      | 'gunfire'
      | 'forge'
      | 'jackpot'
  ) {
    if (!this.enabled) return;
    switch (kind) {
      case 'thunder':
        this.sidechainDuck(0.72, 0.28);
        this.subBassPunch(108, 18, 0.72, 0.44, 0, true);
        this.noise(0.14, 0.26, 3800, 'highpass', 920, 0, true, 'fx', true, -0.35);
        this.noise(0.68, 0.22, 680, 'lowpass', 110, 0.06, true, 'fx', true, 0.28);
        this.subBassPunch(76, 16, 0.56, 0.26, 0.14, true);
        break;
      case 'slash':
        this.noise(0.16, 0.22, 5200, 'bandpass', 1100, 0, true, 'fx', true, -0.45);
        this.tone(1120, 'sawtooth', 0.12, 0.14, 240, 0.01, true, 'fx', true, 0.38);
        this.filteredTone(2180, 'triangle', 0.22, 0.12, 4800, 1400, 0.02, 'clean', true, true, 0.25);
        this.subBassPunch(140, 42, 0.14, 0.24, 0.01, true);
        break;
      case 'explosion':
        this.explosion(1.28, 0);
        this.subBassPunch(118, 16, 0.58, 0.38, 0.11, true);
        break;
      case 'magic':
        this.subBassPunch(96, 34, 0.28, 0.22, 0, true);
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          this.filteredTone(
            f,
            'triangle',
            0.34,
            0.075,
            3800,
            1100,
            idx * 0.04,
            'clean',
            true,
            true,
            (idx - 2) * 0.26
          );
        });
        this.noise(0.32, 0.08, 3600, 'bandpass', 5200, 0.02, true, 'fx', true, 0);
        break;
      case 'roar':
        this.sidechainDuck(0.7, 0.26);
        this.subBassPunch(94, 16, 0.68, 0.46, 0, true);
        this.tone(152, 'sawtooth', 0.56, 0.2, 42, 0, true, 'fx', true, -0.3);
        this.tone(112, 'square', 0.48, 0.13, 32, 0.05, true, 'fx', true, 0.3);
        this.noise(0.54, 0.22, 760, 'lowpass', 120, 0.02, true, 'fx', true, 0);
        break;
      case 'mystery':
        this.comicMysteryWhisper();
        break;
      case 'divine':
        this.subBassPunch(110, 46, 0.34, 0.18, 0, true);
        this.noise(0.4, 0.055, 4200, 'highpass', 2200, 0, true, 'clean', true, 0);
        [392, 493.88, 587.33, 783.99, 987.77].forEach((f, idx) => {
          this.filteredTone(
            f,
            'triangle',
            0.65,
            0.068,
            3600,
            1100,
            idx * 0.05,
            'clean',
            true,
            true,
            (idx - 2) * 0.28
          );
        });
        break;
      case 'gunfire':
        for (let i = 0; i < 6; i++) {
          const d = i * 0.06;
          this.subBassPunch(124, 24, 0.09, 0.24, d, true);
          this.noise(0.06, 0.2, 2800, 'bandpass', 480, d, true, 'fx', true, i % 2 === 0 ? -0.38 : 0.38);
        }
        break;
      case 'forge':
        this.subBassPunch(118, 26, 0.28, 0.32, 0, true);
        this.tone(920, 'triangle', 0.48, 0.14, 880, 0, true, 'clean', true, -0.25);
        this.tone(1840, 'sine', 0.52, 0.095, 1805, 0.005, true, 'clean', true, 0.28);
        this.noise(0.32, 0.1, 4400, 'bandpass', 1800, 0.1, true, 'clean', true, 0);
        break;
      case 'jackpot':
        this.subBassPunch(130, 55, 0.18, 0.2, 0, true);
        [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, idx) => {
          this.tone(f, 'triangle', 0.24, 0.095, f * 1.01, idx * 0.05, true, 'clean', true, (idx - 2) * 0.28);
        });
        break;
    }
  }

  comicPortalFlash() {
    if (!this.enabled) return;
    this.sidechainDuck(0.28, 1.35);
    // Heartbeat pulse + rising portal energy vortex during final page zoom
    this.subBassPunch(72, 26, 0.45, 0.32, 0, true);
    this.subBassPunch(88, 30, 0.42, 0.36, 0.32, true);
    this.tone(175, 'sawtooth', 0.68, 0.055, 780, 0, true, 'fx', true, -0.15);
    this.filteredTone(350, 'triangle', 0.68, 0.06, 850, 3600, 0.02, 'clean', true, true, 0.15);
    // Bright radiant white-flash burst & triumphant celestial chord at ~0.64s
    this.subBassPunch(112, 24, 0.75, 0.44, 0.62, true);
    this.noise(0.65, 0.11, 3800, 'highpass', 1100, 0.62, true, 'clean', true, 0);
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((f, idx) => {
      this.filteredTone(
        f,
        'triangle',
        1.1,
        0.052,
        4200,
        1100,
        0.64 + idx * 0.022,
        'clean',
        true,
        true,
        (idx - 2) * 0.25
      );
    });
  }

  armorSteelClang(intensity = 1.0) {
    if (!this.enabled) return;
    const s = Math.min(1.5, Math.max(0.5, intensity));
    const p = this.stereoSpread(0.35);
    // Crisp metallic ricochet ping + ringing armor plate overtone + low steel thud
    this.subBassPunch(165, 62, 0.16 * s, 0.28 * s, 0, false);
    this.tone(this.jitter(920), 'square', 0.12 * s, 0.18 * s, 610, 0, true, 'fx', false, p);
    this.tone(this.jitter(1480), 'triangle', 0.22 * s, 0.14 * s, 980, 0.01, true, 'clean', false, -p);
    this.noise(0.06, 0.22 * s, 3800, 'bandpass', 1600, 0, true, 'fx', false, p);
  }

  heavyCannonBlast(scale = 1.15) {
    if (!this.enabled) return;
    const s = Math.min(1.8, Math.max(0.7, scale));
    this.sidechainDuck(0.5, 0.28);
    this.subBassPunch(108, 18, 0.42 * s, 0.58 * s, 0, true);
    this.tone(this.jitter(145), 'sawtooth', 0.28 * s, 0.36 * s, 26, 0, true, 'fx', true, 0);
    this.noise(0.08, 0.36 * s, 5800, 'highpass', 1100, 0, true, 'fx', false, 0);
    this.noise(0.36 * s, 0.38 * s, 1400, 'lowpass', 72, 0, true, 'fx', true, 0);
  }

  skyLightningStrike() {
    if (!this.enabled) return;
    this.sidechainDuck(0.4, 0.42);
    this.subBassPunch(92, 16, 0.65, 0.56, 0, true);
    this.noise(0.16, 0.42, 6200, 'highpass', 1200, 0, true, 'fx', true, 0);
    this.noise(0.72, 0.36, 1200, 'lowpass', 62, 0.06, true, 'fx', true, 0);
    this.tone(1850, 'sawtooth', 0.18, 0.22, 140, 0, true, 'fx', false, -0.35);
    this.tone(1240, 'triangle', 0.24, 0.18, 95, 0.03, true, 'clean', false, 0.35);
  }

  skyMeteorRain() {
    if (!this.enabled) return;
    this.sidechainDuck(0.42, 0.5);
    for (let i = 0; i < 4; i++) {
      const t = i * 0.11;
      this.tone(820 - i * 60, 'sawtooth', 0.18, 0.14, 180, t, true, 'fx', false, (i % 2 === 0 ? -1 : 1) * 0.35);
      this.subBassPunch(110, 18, 0.34, 0.42, t + 0.14, true);
      this.noise(0.28, 0.28, 1800, 'lowpass', 90, t + 0.14, true, 'fx', true, (i % 2 === 0 ? 1 : -1) * 0.3);
    }
  }

  skyBeamPillar() {
    if (!this.enabled) return;
    this.sidechainDuck(0.35, 0.65);
    this.subBassPunch(96, 15, 0.85, 0.62, 0, true);
    this.tone(240, 'sawtooth', 0.72, 0.28, 52, 0, true, 'fx', true, -0.2);
    this.tone(480, 'triangle', 0.68, 0.22, 120, 0.02, true, 'clean', true, 0.2);
    this.noise(0.65, 0.32, 4200, 'bandpass', 580, 0, true, 'fx', true, 0);
  }

  ultraSpecialBlast() {
    if (!this.enabled) return;
    this.sidechainDuck(0.25, 1.15);
    this.skyBeamPillar();
    this.skyLightningStrike();
    [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, idx) => {
      this.filteredTone(f, 'sawtooth', 0.9, 0.055, 3600, 900, 0.08 + idx * 0.04, 'clean', true, true, (idx - 2) * 0.25);
    });
  }

  phase2TransformBoom() {
    if (!this.enabled) return;
    this.sidechainDuck(0.22, 1.45);
    this.tone(190, 'sawtooth', 0.7, 0.16, 980, 0, true, 'fx', true, 0);
    this.filteredTone(380, 'triangle', 0.75, 0.12, 900, 4200, 0.04, 'clean', true, true, -0.25);
    this.subBassPunch(125, 15, 0.95, 0.68, 0.68, true);
    this.noise(0.8, 0.42, 4600, 'lowpass', 72, 0.68, true, 'fx', true, 0);
    [293.66, 440, 587.33, 880, 1174.66].forEach((f, idx) => {
      this.filteredTone(f, 'triangle', 1.25, 0.06, 4400, 1200, 0.72 + idx * 0.03, 'clean', true, true, (idx - 2) * 0.22);
    });
  }

  corpseEatCrunch() {
    if (!this.enabled) return;
    this.noise(0.08, 0.28, 1600, 'bandpass', 520, 0, true, 'fx', false, 0);
    this.noise(0.09, 0.24, 1900, 'bandpass', 480, 0.11, true, 'fx', false, 0);
    this.filteredTone(523.25, 'triangle', 0.26, 0.08, 2800, 900, 0.16, 'clean', true, true, 0);
    this.filteredTone(659.25, 'triangle', 0.32, 0.08, 3200, 1100, 0.22, 'clean', true, true, 0.2);
  }

  corpseThrowWhoosh() {
    if (!this.enabled) return;
    this.noise(0.18, 0.26, 2600, 'bandpass', 420, 0, true, 'fx', false, 0);
    this.tone(360, 'sine', 0.16, 0.18, 92, 0, true, 'fx', false, 0);
  }

  crateBreak(kind: 'crate' | 'barrel' | 'crystal' | 'treasure_chest' = 'crate') {
    if (!this.enabled) return;
    const p = this.stereoSpread(0.32);
    if (kind === 'crystal') {
      this.tone(this.jitter(1180), 'triangle', 0.14, 0.18, 2240, 0, true, 'clean', true, p);
      this.tone(this.jitter(1680), 'sine', 0.22, 0.14, 920, 0.03, true, 'clean', true, -p);
      this.noise(0.08, 0.14, 4800, 'highpass', 1800, 0, true, 'fx', false, p);
    } else if (kind === 'barrel') {
      this.subBassPunch(125, 28, 0.26, 0.36, 0, false);
      this.noise(0.22, 0.28, 1800, 'lowpass', 140, 0, true, 'fx', true, p);
      this.tone(180, 'sawtooth', 0.18, 0.22, 42, 0, true, 'fx', false, p);
    } else {
      this.noise(0.09, 0.26, 1450, 'bandpass', 420, 0, true, 'fx', false, p);
      this.tone(this.jitter(220), 'square', 0.07, 0.12, 85, 0, true, 'fx', false, p);
      this.tone(this.jitter(340), 'triangle', 0.09, 0.1, 140, 0.025, true, 'fx', false, -p);
    }
  }

  treasureOpen() {
    if (!this.enabled) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    notes.forEach((f, idx) => {
      this.filteredTone(f, 'triangle', 0.34, 0.095, 4200, 1200, idx * 0.055, 'clean', true, true, (idx - 2) * 0.22);
    });
    this.noise(0.18, 0.09, 5200, 'highpass', 2200, 0.05, true, 'clean', true, 0);
  }

  petSkillCast(kind?: string) {
    if (!this.enabled) return;
    const p = this.stereoSpread(0.25);
    if (kind === 'frost_nova') {
      this.tone(920, 'triangle', 0.28, 0.18, 220, 0, true, 'clean', true, p);
      this.noise(0.24, 0.16, 4600, 'bandpass', 1400, 0, true, 'clean', true, -p);
    } else if (kind === 'abyss_vortex') {
      this.subBassPunch(95, 22, 0.42, 0.38, 0, true);
      this.tone(180, 'sawtooth', 0.36, 0.2, 62, 0, true, 'fx', true, 0);
    } else if (kind === 'armor_bastion') {
      this.tone(360, 'triangle', 0.24, 0.16, 720, 0, true, 'clean', true, -0.2);
      this.tone(540, 'triangle', 0.3, 0.14, 1080, 0.05, true, 'clean', true, 0.2);
    } else if (kind === 'solar_flare') {
      this.subBassPunch(115, 28, 0.34, 0.36, 0, true);
      this.filteredTone(660, 'sawtooth', 0.32, 0.14, 3800, 900, 0, 'clean', true, true, 0);
    } else {
      this.tone(520, 'sawtooth', 0.18, 0.16, 980, 0, true, 'fx', false, p);
      this.tone(780, 'triangle', 0.22, 0.14, 340, 0.05, true, 'clean', true, -p);
    }
  }

  bossTelegraphWarn() {
    if (!this.enabled) return;
    this.tone(240, 'sawtooth', 0.11, 0.12, 165, 0, true, 'fx', false, 0);
    this.tone(480, 'triangle', 0.1, 0.09, 320, 0.06, true, 'clean', false, 0);
  }

  weatherAmbientPulse(biome: string) {
    if (!this.enabled) return;
    if (biome === 'inferno' || biome === 'abyss_sanctum') {
      this.noise(0.55, 0.04, 520, 'lowpass', 140, 0, true, 'fx', true, this.stereoSpread(0.5));
    } else if (biome === 'ice' || biome === 'desert') {
      this.noise(0.65, 0.045, 2400, 'bandpass', 720, 0, true, 'fx', true, this.stereoSpread(0.6));
    } else {
      this.tone(680 + Math.random() * 260, 'sine', 0.26, 0.025, 520, 0, true, 'clean', true, this.stereoSpread(0.6));
    }
  }

  bossFogSummon() {
    if (!this.enabled) return;
    this.sidechainDuck(0.35, 0.9);
    this.subBassPunch(70, 22, 0.6, 0.34, 0, true);
    this.noise(0.95, 0.22, 540, 'bandpass', 180, 0, true, 'fx', true, -0.3);
    this.noise(0.9, 0.16, 1200, 'lowpass', 260, 0.08, true, 'fx', true, 0.3);
    this.filteredTone(110, 'sawtooth', 0.85, 0.12, 340, 120, 0.04, 'fx', true, true, 0);
  }

  bossReflectClang() {
    if (!this.enabled) return;
    const p = this.stereoSpread(0.35);
    this.tone(this.jitter(1180), 'triangle', 0.14, 0.2, 1840, 0, true, 'clean', true, p);
    this.tone(this.jitter(760), 'square', 0.09, 0.14, 1320, 0.01, true, 'fx', false, -p);
    this.noise(0.06, 0.14, 4200, 'bandpass', 1800, 0, true, 'fx', false, p);
  }

  bossLaserCharge() {
    if (!this.enabled) return;
    this.sidechainDuck(0.3, 1.9);
    this.subBassPunch(58, 130, 1.85, 0.34, 0, true);
    this.tone(110, 'sawtooth', 1.85, 0.14, 620, 0, true, 'fx', true, -0.2);
    this.filteredTone(220, 'triangle', 1.85, 0.14, 420, 2800, 0.05, 'clean', true, true, 0.2);
    this.noise(1.75, 0.12, 620, 'bandpass', 3400, 0.05, true, 'fx', true, 0);
  }

  bossLaserFireBoom() {
    if (!this.enabled) return;
    this.sidechainDuck(0.18, 1.35);
    this.subBassPunch(125, 16, 1.25, 0.72, 0, true);
    this.tone(180, 'sawtooth', 1.2, 0.28, 42, 0, true, 'fx', true, -0.25);
    this.tone(90, 'square', 1.15, 0.22, 28, 0.02, true, 'fx', true, 0.25);
    this.noise(1.2, 0.42, 2800, 'lowpass', 140, 0, true, 'fx', true, 0);
    this.noise(0.32, 0.34, 5200, 'highpass', 1400, 0, true, 'fx', false, 0);
  }

  perfectDodgeCounter() {
    if (!this.enabled) return;
    this.tone(880, 'triangle', 0.14, 0.22, 1760, 0, true, 'clean', true, -0.2);
    this.tone(1320, 'sine', 0.22, 0.18, 2240, 0.04, true, 'clean', true, 0.2);
    this.noise(0.11, 0.18, 4200, 'highpass', 1800, 0, true, 'fx', false, 0);
  }

  comboFinisherBoom() {
    if (!this.enabled) return;
    this.sidechainDuck(0.22, 0.85);
    this.subBassPunch(120, 18, 0.65, 0.68, 0, true);
    this.tone(330, 'sawtooth', 0.36, 0.22, 85, 0, true, 'fx', true, -0.25);
    this.tone(660, 'triangle', 0.42, 0.18, 1320, 0.03, true, 'clean', true, 0.25);
    this.noise(0.42, 0.34, 2400, 'lowpass', 160, 0, true, 'fx', true, 0);
  }

  bossSignatureSpawn(variant: string) {
    if (!this.enabled) return;
    this.sidechainDuck(0.22, 1.25);
    if (variant === 'demon_king') {
      this.subBassPunch(90, 14, 1.1, 0.65, 0, true);
      this.tone(65.4, 'sawtooth', 0.9, 0.26, 32, 0, true, 'fx', true, -0.35);
      this.tone(98.0, 'sawtooth', 0.85, 0.22, 48, 0.08, true, 'fx', true, 0.35);
      this.noise(0.75, 0.32, 420, 'lowpass', 80, 0, true, 'fx', true, 0);
    } else if (variant === 'sky_dragon' || variant === 'boss_fire_dragon') {
      this.subBassPunch(115, 22, 0.8, 0.52, 0, true);
      this.tone(240, 'sawtooth', 0.6, 0.2, 62, 0, true, 'fx', true, -0.2);
      this.noise(0.65, 0.3, 1800, 'bandpass', 320, 0, true, 'fx', true, 0.2);
      this.tone(420, 'triangle', 0.4, 0.14, 110, 0.15, true, 'clean', true, 0);
    } else if (variant.includes('ice') || variant.includes('frost')) {
      this.subBassPunch(110, 26, 0.7, 0.42, 0, true);
      [1046.5, 1318.5, 1568.0, 2093.0].forEach((f, idx) => {
        this.tone(f, 'triangle', 0.45, 0.11, f * 0.65, idx * 0.04, true, 'clean', true, (idx - 1.5) * 0.25);
      });
      this.noise(0.4, 0.2, 4800, 'highpass', 1800, 0, true, 'fx', true, 0);
    } else if (variant.includes('golem') || variant.includes('treant') || variant.includes('titan')) {
      this.subBassPunch(68, 14, 1.0, 0.62, 0, true);
      this.noise(0.55, 0.38, 360, 'lowpass', 72, 0, true, 'fx', true, 0);
      this.tone(92, 'square', 0.42, 0.18, 36, 0.05, true, 'fx', true, 0);
    } else {
      this.bossSpawn();
    }
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audioEngine = new SoundEngine();
