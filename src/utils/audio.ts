import { GunId } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private lastShotAt = 0;
  private lastHitAt = 0;
  private lastSpikeAt = 0;
  private lastExpAt = 0;
  public enabled = true;

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.18, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.82, this.ctx.currentTime);

      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Build reusable white noise buffer (0.6s)
      const sampleRate = this.ctx.sampleRate;
      const len = Math.floor(sampleRate * 0.6);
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

  private getBus(): AudioNode | null {
    const ac = this.ensureCtx();
    if (!ac || !this.compressor) return null;
    return this.compressor;
  }

  private tone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainVal: number,
    slideTo?: number,
    delay = 0
  ) {
    const ac = this.ensureCtx();
    const bus = this.getBus();
    if (!ac || !bus) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(25, freq), t0);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, slideTo), t0 + duration);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal, t0 + Math.min(0.012, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + duration + 0.01);
    } catch {
      // ignore audio context errors
    }
  }

  private noise(
    duration: number,
    gainVal: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    slideFreq?: number,
    delay = 0
  ) {
    const ac = this.ensureCtx();
    const bus = this.getBus();
    if (!ac || !bus || !this.noiseBuffer) return;
    try {
      const t0 = ac.currentTime + delay;
      const src = ac.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ac.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.setValueAtTime(filterFreq, t0);
      if (slideFreq) {
        filter.frequency.exponentialRampToValueAtTime(Math.max(60, slideFreq), t0 + duration);
      }
      filter.Q.setValueAtTime(filterType === 'bandpass' ? 2.2 : 0.9, t0);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(t0);
      src.stop(t0 + Math.min(0.58, duration));
    } catch {
      // ignore
    }
  }

  uiClick() {
    this.tone(560, 'triangle', 0.045, 0.045, 780);
  }

  gunShot(gunId: GunId) {
    const now = performance.now();
    if (now - this.lastShotAt < 38) return;
    this.lastShotAt = now;

    // Epic heavy firearm boom + mechanical recoil crack for every shot
    this.tone(140, 'sawtooth', 0.12, 0.14, 35);
    this.tone(85, 'sine', 0.15, 0.16, 22);
    this.noise(0.13, 0.12, 1100, 'lowpass', 180);

    switch (gunId) {
      case 'pistol_silver':
        this.tone(380, 'square', 0.09, 0.09, 110);
        this.noise(0.06, 0.08, 2200, 'highpass');
        break;
      case 'shotgun_storm':
        this.tone(110, 'sawtooth', 0.18, 0.16, 30);
        this.noise(0.18, 0.15, 800, 'lowpass', 120);
        break;
      case 'smg_viper':
      case 'gatling_vulcan':
        this.tone(280, 'square', 0.06, 0.07, 120);
        this.noise(0.04, 0.06, 2600, 'bandpass');
        break;
      case 'flame_blaster':
      case 'flamethrower_continuous':
        this.noise(0.18, 0.12, 750, 'lowpass', 320);
        this.tone(140, 'sawtooth', 0.14, 0.08, 65);
        break;
      case 'plasma_cannon':
      case 'laser_cannon_super':
        this.tone(820, 'sawtooth', 0.18, 0.12, 220);
        this.tone(1150, 'sine', 0.15, 0.09, 410);
        this.noise(0.12, 0.1, 3800, 'bandpass', 1200);
        break;
      case 'railgun_hyper':
        this.tone(1450, 'sawtooth', 0.18, 0.13, 190);
        this.noise(0.1, 0.1, 4200, 'highpass', 1100);
        break;
      case 'cryo_launcher':
        this.tone(920, 'sine', 0.15, 0.09, 1500);
        this.noise(0.1, 0.07, 3200, 'bandpass', 1600);
        break;
      case 'homing_missile':
        this.noise(0.22, 0.13, 480, 'lowpass', 1900);
        this.tone(180, 'triangle', 0.16, 0.1, 380);
        break;
      case 'tesla_coil':
        this.tone(880, 'square', 0.12, 0.09, 1850);
        this.noise(0.08, 0.08, 4100, 'highpass');
        break;
    }
  }

  spikeCrack() {
    this.tone(95, 'triangle', 0.08, 0.055, 48);
    this.noise(0.08, 0.04, 420, 'lowpass');
  }

  spikeWall() {
    const now = performance.now();
    if (now - this.lastSpikeAt < 90) return;
    this.lastSpikeAt = now;
    // Layer 1: deep earth upheaval thud
    this.tone(115, 'sawtooth', 0.22, 0.1, 38);
    // Layer 2: gravel & rock shattering
    this.noise(0.24, 0.11, 780, 'bandpass', 2200);
    // Layer 3: sharp ascending spike metallic/stone chimes
    this.tone(330, 'triangle', 0.12, 0.06, 660, 0.02);
    this.tone(523, 'square', 0.14, 0.045, 987, 0.06);
  }

  dash() {
    this.noise(0.14, 0.075, 1800, 'bandpass', 480);
    this.tone(360, 'sine', 0.12, 0.065, 760);
  }

  pickupExp() {
    const now = performance.now();
    if (now - this.lastExpAt < 45) return;
    this.lastExpAt = now;
    this.tone(620, 'sine', 0.065, 0.038, 980);
  }

  pickupSkill(starTier = 1) {
    if (starTier >= 5) {
      this.tone(523.25, 'triangle', 0.11, 0.07, 659.25, 0);
      this.tone(659.25, 'triangle', 0.11, 0.07, 783.99, 0.06);
      this.tone(783.99, 'triangle', 0.13, 0.075, 1046.5, 0.12);
      this.tone(1046.5, 'sine', 0.22, 0.08, 1318.5, 0.18);
    } else if (starTier >= 3) {
      this.tone(440, 'triangle', 0.09, 0.065, 587, 0);
      this.tone(659, 'triangle', 0.14, 0.065, 880, 0.065);
    } else {
      this.tone(440, 'triangle', 0.09, 0.055, 660);
      this.tone(660, 'triangle', 0.12, 0.055, 880, 0.065);
    }
  }

  levelUp() {
    this.tone(392, 'triangle', 0.1, 0.07, 440, 0);
    this.tone(523.25, 'triangle', 0.1, 0.07, 587.33, 0.075);
    this.tone(659.25, 'triangle', 0.12, 0.075, 783.99, 0.15);
    this.tone(783.99, 'sine', 0.26, 0.085, 1046.5, 0.23);
  }

  hitEnemy(isCrit = false) {
    const now = performance.now();
    if (now - this.lastHitAt < 42) return;
    this.lastHitAt = now;
    if (isCrit) {
      this.tone(240, 'sawtooth', 0.065, 0.045, 95);
      this.tone(980, 'triangle', 0.07, 0.035, 1420);
    } else {
      this.tone(175, 'sawtooth', 0.045, 0.028, 86);
    }
  }

  playerHurt() {
    this.tone(150, 'sawtooth', 0.18, 0.09, 52);
    this.noise(0.14, 0.08, 360, 'lowpass');
  }

  playerDeathCharge() {
    this.stopBgm();
    // Phase 1 (0 -> 0.85s): Ethereal ascending light choir / beam sweep
    this.tone(260, 'sine', 0.82, 0.065, 620, 0);
    this.tone(390, 'triangle', 0.8, 0.045, 930, 0.04);
    this.noise(0.75, 0.04, 900, 'bandpass', 2400, 0.05);
    // Phase 2 (0.8s -> 1.42s): Intense overload tremble & rising siren before blast
    this.tone(180, 'sawtooth', 0.62, 0.095, 520, 0.8);
    this.tone(120, 'square', 0.6, 0.08, 62, 0.82);
    this.noise(0.58, 0.085, 540, 'bandpass', 1800, 0.82);
  }

  playerExplode() {
    // Sub-bass explosion impact + high-energy blast noise + metallic debris chimes
    this.tone(130, 'sawtooth', 0.58, 0.17, 26, 0);
    this.tone(85, 'sine', 0.68, 0.19, 22, 0.01);
    this.noise(0.7, 0.19, 1300, 'lowpass', 140);
    this.noise(0.35, 0.12, 3600, 'bandpass', 600);
    this.tone(640, 'square', 0.15, 0.06, 180, 0.05);
  }

  upgrade() {
    this.tone(392, 'triangle', 0.1, 0.065, 523.25, 0);
    this.tone(587.33, 'triangle', 0.12, 0.065, 783.99, 0.075);
    this.tone(783.99, 'sine', 0.2, 0.075, 1046.5, 0.15);
  }

  specialSkill() {
    this.tone(220, 'sawtooth', 0.14, 0.08, 520, 0);
    this.tone(440, 'triangle', 0.18, 0.075, 880, 0.055);
    this.noise(0.16, 0.06, 1400, 'bandpass', 2800);
  }

  gunActiveSkill() {
    this.tone(310, 'square', 0.11, 0.065, 740, 0);
    this.tone(620, 'sawtooth', 0.16, 0.06, 1240, 0.05);
    this.noise(0.15, 0.065, 2200, 'bandpass', 900);
  }

  soundFX(kind: 'laser' | 'dragon_roar' | 'hammer_smash' | string) {
    if (kind === 'laser') {
      this.tone(1280, 'sawtooth', 0.055, 0.045, 360);
      this.noise(0.035, 0.025, 4500, 'bandpass');
    } else if (kind === 'dragon_roar') {
      this.tone(165, 'sawtooth', 0.28, 0.08, 62);
      this.noise(0.32, 0.095, 680, 'lowpass', 160);
    } else if (kind === 'hammer_smash') {
      this.tone(115, 'triangle', 0.12, 0.075, 42);
      this.noise(0.1, 0.08, 850, 'lowpass');
    } else {
      this.specialSkill();
    }
  }

  bossSpawn() {
    this.tone(98, 'sawtooth', 0.34, 0.1, 55, 0);
    this.tone(146.8, 'sawtooth', 0.34, 0.07, 82, 0.05);
    this.noise(0.32, 0.09, 320, 'lowpass', 110);
    this.tone(82, 'sawtooth', 0.42, 0.1, 46, 0.26);
  }

  startBgm() {
    if (!this.enabled) return;
    this.ensureCtx();
    if (this.bgmTimer !== null) return;

    // 136 BPM driving retro synth-action groove (16th notes ~ 110ms, 8th notes ~ 220ms)
    const bassSeq = [110, 110, 130.8, 110, 146.8, 130.8, 98, 110, 110, 110, 164.8, 146.8, 130.8, 110, 98, 130.8];
    const leadSeq = [440, 0, 523.25, 587.33, 659.25, 0, 587.33, 523.25, 440, 0, 659.25, 783.99, 659.25, 587.33, 523.25, 392];

    this.bgmTimer = window.setInterval(() => {
      if (!this.enabled) return;
      const ac = this.ctx;
      if (!ac || ac.state !== 'running') return;

      const idx = this.bgmStep % bassSeq.length;
      const bassF = bassSeq[idx];
      const leadF = leadSeq[idx];

      // Warm sub-bass pulse
      this.tone(bassF, 'triangle', 0.16, 0.024, bassF * 0.94);

      // Subtle kick on downbeats & crisp hat on offbeats
      if (idx % 4 === 0) {
        this.tone(92, 'sine', 0.08, 0.032, 36);
      } else if (idx % 2 === 1) {
        this.noise(0.025, 0.012, 5200, 'highpass');
      }

      // Heroic arpeggio lead
      if (leadF > 0 && this.bgmStep % 2 === 0) {
        this.tone(leadF, 'square', 0.12, 0.011, leadF * 1.005);
      }

      this.bgmStep += 1;
    }, 215);
  }

  stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audioEngine = new SoundEngine();
