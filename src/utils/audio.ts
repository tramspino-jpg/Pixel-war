import { GunId } from '../types/game';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private saturation: WaveShaperNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private delayNodeL: DelayNode | null = null;
  private delayNodeR: DelayNode | null = null;
  private delayFeedbackGain: GainNode | null = null;
  private delayFilter: BiquadFilterNode | null = null;
  private reverbSendGain: GainNode | null = null;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private lastShotAt = 0;
  private lastHitAt = 0;
  private lastSpikeAt = 0;
  private lastExpAt = 0;
  private lastRoarAt = 0;
  private lastHurtAt = 0;
  public enabled = true;

  private makeDistortionCurve(amount = 24): Float32Array {
    const k = amount;
    const n = 44100;
    const curve = new Float32Array(n);
    const deg = Math.PI / 180;
    for (let i = 0; i < n; ++i) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private ensureCtx(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // Master Saturation WaveShaper for punchy tube overdrive and rich sub-bass harmonics
      this.saturation = this.ctx.createWaveShaper();
      this.saturation.curve = this.makeDistortionCurve(16) as any;
      this.saturation.oversample = '2x';

      // Master Compressor for maximum punch, loud punchy attack and zero clipping
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(10, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.002, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.16, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(1.15, this.ctx.currentTime);

      // Battlefield Stereo Reverb / Echo Delay Loop (creates huge cavernous boom tail)
      this.delayNodeL = this.ctx.createDelay();
      this.delayNodeL.delayTime.setValueAtTime(0.088, this.ctx.currentTime);
      this.delayNodeR = this.ctx.createDelay();
      this.delayNodeR.delayTime.setValueAtTime(0.142, this.ctx.currentTime);

      this.delayFeedbackGain = this.ctx.createGain();
      this.delayFeedbackGain.gain.setValueAtTime(0.38, this.ctx.currentTime);

      this.delayFilter = this.ctx.createBiquadFilter();
      this.delayFilter.type = 'lowpass';
      this.delayFilter.frequency.setValueAtTime(1750, this.ctx.currentTime);

      this.reverbSendGain = this.ctx.createGain();
      this.reverbSendGain.gain.setValueAtTime(0.42, this.ctx.currentTime);

      // Route delay loop: send -> delayL -> filter -> delayR -> feedback -> delayL
      this.reverbSendGain.connect(this.delayNodeL);
      this.delayNodeL.connect(this.delayFilter);
      this.delayFilter.connect(this.delayNodeR);
      this.delayNodeR.connect(this.delayFeedbackGain);
      this.delayFeedbackGain.connect(this.delayNodeL);

      // Connect reverb out to compressor
      this.delayNodeL.connect(this.compressor);
      this.delayNodeR.connect(this.compressor);

      // Master pipeline: dry inputs -> saturation -> compressor -> masterGain -> destination
      this.saturation.connect(this.compressor);
      this.compressor.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      // Build reusable white noise buffer (1.2s for long rolling explosions)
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

  private getBus(): AudioNode | null {
    const ac = this.ensureCtx();
    if (!ac || !this.saturation) return null;
    return this.saturation;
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

  /**
   * Powerful tone generator with steep pitch envelope and sub-bass harmonics
   */
  private tone(
    freq: number,
    type: OscillatorType,
    duration: number,
    gainVal: number,
    slideTo?: number,
    delay = 0,
    withReverb = false
  ) {
    const ac = this.ensureCtx();
    const bus = this.getBus();
    if (!ac || !bus) return;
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
      gain.gain.linearRampToValueAtTime(gainVal * 1.35, t0 + Math.min(0.008, duration * 0.15));
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + duration);
      osc.connect(gain);
      gain.connect(bus);
      if (withReverb) this.sendToReverb(gain);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // ignore
    }
  }

  /**
   * Seismic Sub-Bass Thump Generator (25Hz - 70Hz) for deep chest vibrations
   */
  private subBassPunch(startFreq = 65, endFreq = 24, duration = 0.22, gainVal = 0.35, delay = 0) {
    const ac = this.ensureCtx();
    const bus = this.getBus();
    if (!ac || !bus) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(18, endFreq), t0 + duration);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(gainVal * 1.45, t0 + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0006, t0 + duration);
      osc.connect(gain);
      gain.connect(bus);
      this.sendToReverb(gain);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {
      // ignore
    }
  }

  /**
   * Realistic Muzzle Crack / Noise Burst Generator
   */
  private noise(
    duration: number,
    gainVal: number,
    filterFreq: number,
    filterType: BiquadFilterType = 'bandpass',
    slideFreq?: number,
    delay = 0,
    withReverb = true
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
        filter.frequency.exponentialRampToValueAtTime(Math.max(40, slideFreq), t0 + duration);
      }
      filter.Q.setValueAtTime(filterType === 'bandpass' ? 2.6 : 1.2, t0);

      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(gainVal * 1.35, t0 + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0005, t0 + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      if (withReverb) this.sendToReverb(gain);
      src.start(t0);
      src.stop(t0 + Math.min(1.18, duration));
    } catch {
      // ignore
    }
  }

  uiClick() {
    this.tone(620, 'triangle', 0.045, 0.06, 920);
  }

  /**
   * REALISTIC AUTHENTIC GUNFIRE:
   * Multi-layered physical acoustic profile:
   * 1. Supersonic mechanical transient crack (high-pass snap)
   * 2. Propellant explosive burst (resonant low-pass sweep)
   * 3. Heavy Sub-Bass thump (sub 30Hz-70Hz sine)
   * 4. Cavernous reverberation echo tail across the battlefield
   */
  gunShot(gunId: GunId) {
    const now = performance.now();
    if (now - this.lastShotAt < 34) return;
    this.lastShotAt = now;

    // Foundation: Heavy Sub-Bass Punch on EVERY shot
    this.subBassPunch(68, 26, 0.2, 0.28);
    // Foundation: Supersonic Muzzle Crack
    this.noise(0.04, 0.16, 4200, 'highpass', 1200, 0, false);
    // Foundation: Main chamber explosion with echo
    this.noise(0.18, 0.22, 1400, 'lowpass', 140, 0.003, true);

    switch (gunId) {
      case 'pistol_silver':
        // High caliber silver magnum: crisp supersonic crack + heavy chamber recoil
        this.tone(420, 'sawtooth', 0.11, 0.16, 85, 0, true);
        this.tone(190, 'square', 0.08, 0.12, 50, 0.005);
        this.noise(0.12, 0.16, 2600, 'bandpass', 400, 0, true);
        break;

      case 'shotgun_storm':
        // Colossal 5-barrel tactical shotgun: double-barrel cannon blast + earthquake sub-bass
        this.subBassPunch(85, 20, 0.32, 0.42);
        this.tone(135, 'sawtooth', 0.24, 0.26, 22, 0, true);
        this.noise(0.28, 0.32, 950, 'lowpass', 85, 0, true);
        this.noise(0.12, 0.22, 3800, 'highpass', 900, 0);
        break;

      case 'smg_viper':
        // Rapid 9mm armor-piercing SMG: snappy military crack with sharp echo
        this.tone(310, 'square', 0.07, 0.11, 110, 0);
        this.noise(0.06, 0.12, 3200, 'bandpass', 600, 0, true);
        break;

      case 'gatling_vulcan':
        // Heavy 6-barrel rotary minigun: terrifying military chaingun thumping staccato
        this.subBassPunch(75, 28, 0.14, 0.3);
        this.tone(220, 'sawtooth', 0.1, 0.18, 55, 0, true);
        this.tone(140, 'square', 0.08, 0.14, 42, 0.003);
        this.noise(0.08, 0.16, 1800, 'lowpass', 240, 0, true);
        break;

      case 'flame_blaster':
      case 'flamethrower_continuous':
        // Pressurized napalm jet flame: massive combustive roaring whoosh
        this.subBassPunch(55, 22, 0.25, 0.25);
        this.noise(0.26, 0.24, 850, 'lowpass', 180, 0, true);
        this.tone(120, 'sawtooth', 0.18, 0.14, 45, 0, true);
        break;

      case 'plasma_cannon':
        // High-voltage electromagnetic plasma blast: sci-fi charge crack + heavy thunder thud
        this.subBassPunch(90, 24, 0.28, 0.38);
        this.tone(960, 'sawtooth', 0.2, 0.18, 160, 0, true);
        this.tone(1400, 'sine', 0.16, 0.14, 280, 0.005);
        this.noise(0.2, 0.22, 3600, 'bandpass', 750, 0, true);
        break;

      case 'laser_cannon_super':
        // Super Hyper Destruction Laser: blinding optical photon crackle + colossal quantum boom
        this.subBassPunch(110, 20, 0.35, 0.45);
        this.tone(1680, 'sawtooth', 0.24, 0.22, 180, 0, true);
        this.tone(2400, 'sine', 0.18, 0.18, 360, 0.004);
        this.noise(0.24, 0.25, 4800, 'bandpass', 1100, 0, true);
        break;

      case 'railgun_hyper':
        // Hypersonic Railgun: Mach-7 sonic boom crack followed by deep seismic reverberation
        this.subBassPunch(120, 22, 0.32, 0.42);
        this.tone(1950, 'sawtooth', 0.22, 0.24, 140, 0, true);
        this.noise(0.18, 0.26, 5200, 'highpass', 950, 0, true);
        this.noise(0.26, 0.22, 1200, 'lowpass', 120, 0.02, true);
        break;

      case 'cryo_launcher':
        // Permafrost Crystal Cannon: sub-zero shatter impact + deep air compression
        this.subBassPunch(70, 24, 0.22, 0.3);
        this.tone(1180, 'sine', 0.18, 0.14, 1800, 0, true);
        this.noise(0.16, 0.18, 3800, 'bandpass', 1400, 0, true);
        break;

      case 'homing_missile':
        // Anti-armor guided rocket: rocket propellant roar + catastrophic launch tube slam
        this.subBassPunch(95, 20, 0.34, 0.4);
        this.noise(0.3, 0.25, 620, 'lowpass', 2400, 0, true);
        this.tone(160, 'triangle', 0.2, 0.18, 480, 0.01, true);
        break;

      case 'tesla_coil':
        // Megavolt Tesla Discharge: high-energy ion spark crack + electric humming thunder
        this.subBassPunch(80, 24, 0.22, 0.3);
        this.tone(1250, 'square', 0.16, 0.16, 2200, 0, true);
        this.tone(620, 'sawtooth', 0.18, 0.14, 180, 0.008);
        this.noise(0.12, 0.18, 5600, 'highpass', 2100, 0, true);
        break;

      case 'abyss_reaper_cannon':
        // Cursed Dread Cannon of the Abyss Sovereign: apocalyptic 20Hz hell rumble + skull-shattering boom
        this.subBassPunch(75, 18, 0.42, 0.52);
        this.tone(62, 'sawtooth', 0.34, 0.32, 18, 0, true);
        this.tone(260, 'square', 0.22, 0.22, 42, 0.005, true);
        this.noise(0.32, 0.28, 1100, 'bandpass', 160, 0, true);
        break;
    }
  }

  spikeCrack() {
    this.subBassPunch(60, 22, 0.14, 0.18);
    this.tone(110, 'triangle', 0.09, 0.09, 42);
    this.noise(0.09, 0.08, 620, 'lowpass');
  }

  spikeWall() {
    const now = performance.now();
    if (now - this.lastSpikeAt < 80) return;
    this.lastSpikeAt = now;
    this.subBassPunch(75, 20, 0.28, 0.32);
    this.tone(130, 'sawtooth', 0.26, 0.18, 34, 0, true);
    this.noise(0.28, 0.2, 920, 'bandpass', 2400, 0, true);
    this.tone(360, 'triangle', 0.14, 0.1, 720, 0.02);
  }

  dash() {
    this.subBassPunch(70, 30, 0.16, 0.22);
    this.noise(0.16, 0.14, 2200, 'bandpass', 360, 0, true);
    this.tone(420, 'sine', 0.14, 0.12, 880);
  }

  pickupExp() {
    const now = performance.now();
    if (now - this.lastExpAt < 40) return;
    this.lastExpAt = now;
    this.tone(680, 'sine', 0.065, 0.05, 1100);
  }

  /**
   * 5★ - 10★ High-Tier Skill Acquisition Fanfare (Heavy bass, majestic roaring brass chord)
   */
  heavyTierSkill(starTier = 5) {
    const scale = Math.min(2.0, 1 + (Math.max(5, starTier) - 5) * 0.15);
    this.subBassPunch(80, 18, 0.6, 0.45 * scale);
    this.tone(110, 'sawtooth', 0.45, 0.28 * scale, 24, 0, true);
    this.tone(55, 'sine', 0.6, 0.32 * scale, 18, 0.01, true);
    this.noise(0.42, 0.26 * scale, 1800, 'lowpass', 140, 0, true);
    this.tone(220, 'sawtooth', 0.32, 0.16 * scale, 440, 0.03, true);
    this.tone(329.6, 'square', 0.28, 0.12 * scale, 659.2, 0.07, true);
    if (starTier >= 8) {
      this.tone(523.25, 'triangle', 0.35, 0.16, 1046.5, 0.11, true);
      this.noise(0.3, 0.18, 4200, 'bandpass', 850, 0.08, true);
    }
    if (starTier >= 10) {
      this.tone(1318.5, 'sine', 0.52, 0.2, 1760, 0.16, true);
      this.tone(65.4, 'sawtooth', 0.7, 0.35, 20, 0.2, true);
    }
  }

  /**
   * CATASTROPHIC NUCLEAR DETONATION / GIGANTIC EXPLOSION:
   * Super heavy, earth-shaking, reverberating explosion with sub-bass drop and rolling shockwave
   */
  nukeBlast() {
    this.subBassPunch(110, 16, 1.1, 0.65);
    this.tone(85, 'sawtooth', 0.95, 0.42, 18, 0, true);
    this.tone(42, 'sine', 1.2, 0.48, 16, 0.02, true);
    this.noise(0.85, 0.45, 1800, 'lowpass', 70, 0, true);
    this.noise(0.55, 0.32, 4500, 'bandpass', 320, 0.05, true);
    this.tone(240, 'square', 0.4, 0.18, 35, 0.07, true);
  }

  explosion(scale = 1.0) {
    this.subBassPunch(80, 20, 0.38 * scale, 0.38 * scale);
    this.tone(115, 'sawtooth', 0.32 * scale, 0.25 * scale, 24, 0, true);
    this.noise(0.35 * scale, 0.28 * scale, 1200, 'lowpass', 95, 0, true);
  }

  sonicWave() {
    this.subBassPunch(95, 22, 0.5, 0.4);
    this.tone(210, 'sine', 0.48, 0.26, 42, 0, true);
    this.tone(420, 'triangle', 0.42, 0.18, 85, 0.02, true);
    this.noise(0.35, 0.2, 2200, 'bandpass', 280, 0, true);
  }

  deathRayBeam() {
    this.subBassPunch(85, 24, 0.55, 0.38);
    this.tone(135, 'sawtooth', 0.52, 0.24, 55, 0, true);
    this.tone(780, 'sawtooth', 0.45, 0.16, 240, 0.02, true);
    this.noise(0.42, 0.18, 3600, 'bandpass', 1100, 0, true);
  }

  abyssCast() {
    this.subBassPunch(70, 16, 0.65, 0.46);
    this.tone(58, 'sawtooth', 0.58, 0.28, 20, 0, true);
    this.tone(145, 'square', 0.42, 0.18, 38, 0.04, true);
    this.tone(480, 'triangle', 0.34, 0.12, 190, 0.08, true);
    this.noise(0.38, 0.22, 1400, 'lowpass', 120, 0.02, true);
  }

  gunShockwave() {
    this.subBassPunch(85, 26, 0.22, 0.28);
    this.tone(150, 'sine', 0.2, 0.18, 30, 0, true);
    this.noise(0.16, 0.15, 1200, 'bandpass', 210, 0, true);
  }

  bossHealSound() {
    // Divine/Dark Runic Healing Pulse
    this.tone(330, 'triangle', 0.32, 0.14, 523, 0, true);
    this.tone(523, 'sine', 0.45, 0.16, 784, 0.05, true);
    this.tone(784, 'triangle', 0.52, 0.15, 1046, 0.1, true);
    this.noise(0.25, 0.09, 2400, 'bandpass', 4800, 0, true);
  }

  hiHuHa() {
    this.subBassPunch(110, 30, 0.35, 0.38);
    this.tone(260, 'square', 0.28, 0.22, 180, 0, true);
    this.tone(380, 'sawtooth', 0.25, 0.2, 280, 0.08, true);
    this.tone(520, 'triangle', 0.3, 0.25, 340, 0.16, true);
    this.noise(0.3, 0.18, 1200, 'bandpass', 600, 0, true);
  }

  bossShieldSound() {
    // Heavy metallic / energy shield activation
    this.subBassPunch(95, 28, 0.3, 0.35);
    this.tone(180, 'square', 0.28, 0.2, 520, 0, true);
    this.tone(520, 'triangle', 0.35, 0.16, 1200, 0.04, true);
    this.noise(0.2, 0.18, 3400, 'highpass', 900, 0, true);
  }

  bossDashSound() {
    // Supersonic boss lunge
    this.subBassPunch(90, 25, 0.35, 0.4);
    this.noise(0.35, 0.28, 2600, 'bandpass', 320, 0, true);
    this.tone(260, 'sawtooth', 0.28, 0.22, 60, 0, true);
  }

  boss10StarAura() {
    // Cataclysmic 10★ Cosmic Chant / Apocalyptic hum
    this.subBassPunch(115, 16, 1.2, 0.6);
    this.tone(55, 'sawtooth', 0.9, 0.35, 22, 0, true);
    this.tone(110, 'sine', 0.95, 0.3, 38, 0.05, true);
    this.tone(440, 'triangle', 0.7, 0.18, 880, 0.1, true);
    this.noise(0.8, 0.35, 1900, 'bandpass', 240, 0.02, true);
  }

  pickupSkill(starTier = 1) {
    if (starTier >= 5) {
      this.heavyTierSkill(starTier);
      this.tone(523.25, 'triangle', 0.18, 0.12, 659.25, 0.02, true);
      this.tone(783.99, 'triangle', 0.2, 0.13, 1046.5, 0.09, true);
      this.tone(1046.5, 'sine', 0.32, 0.15, 1567.98, 0.16, true);
    } else if (starTier >= 3) {
      this.subBassPunch(65, 30, 0.18, 0.18);
      this.tone(440, 'triangle', 0.12, 0.09, 587, 0, true);
      this.tone(659, 'triangle', 0.18, 0.095, 880, 0.065, true);
    } else {
      this.tone(440, 'triangle', 0.11, 0.08, 660);
      this.tone(660, 'triangle', 0.14, 0.08, 880, 0.065);
    }
  }

  levelUp() {
    this.subBassPunch(70, 28, 0.3, 0.28);
    this.tone(392, 'triangle', 0.12, 0.1, 440, 0, true);
    this.tone(523.25, 'triangle', 0.14, 0.11, 587.33, 0.075, true);
    this.tone(659.25, 'triangle', 0.16, 0.12, 783.99, 0.15, true);
    this.tone(783.99, 'sine', 0.35, 0.15, 1046.5, 0.23, true);
  }

  hitEnemy(isCrit = false) {
    const now = performance.now();
    if (now - this.lastHitAt < 38) return;
    this.lastHitAt = now;
    if (isCrit) {
      this.subBassPunch(60, 26, 0.1, 0.16);
      this.tone(280, 'sawtooth', 0.08, 0.09, 95);
      this.tone(1180, 'triangle', 0.08, 0.07, 1620);
    } else {
      this.tone(195, 'sawtooth', 0.055, 0.05, 86);
    }
  }

  playerHurt() {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastHurtAt < 80) return;
    this.lastHurtAt = now;
    this.subBassPunch(80, 24, 0.22, 0.26);
    this.tone(160, 'sawtooth', 0.22, 0.16, 45, 0, true);
    this.noise(0.18, 0.14, 480, 'lowpass');
  }

  playerDeathCharge() {
    this.stopBgm();
    this.subBassPunch(85, 20, 0.9, 0.35);
    this.tone(280, 'sine', 0.85, 0.12, 680, 0, true);
    this.tone(420, 'triangle', 0.82, 0.08, 980, 0.04, true);
    this.noise(0.8, 0.09, 1100, 'bandpass', 2600, 0.05, true);
    this.tone(190, 'sawtooth', 0.65, 0.16, 560, 0.8, true);
    this.tone(130, 'square', 0.62, 0.14, 55, 0.82, true);
  }

  playerExplode() {
    this.nukeBlast();
  }

  upgrade() {
    this.subBassPunch(65, 25, 0.2, 0.22);
    this.tone(392, 'triangle', 0.12, 0.1, 523.25, 0, true);
    this.tone(587.33, 'triangle', 0.14, 0.11, 783.99, 0.075, true);
    this.tone(783.99, 'sine', 0.28, 0.13, 1046.5, 0.15, true);
  }

  specialSkill() {
    this.subBassPunch(80, 22, 0.26, 0.3);
    this.tone(240, 'sawtooth', 0.18, 0.14, 580, 0, true);
    this.tone(480, 'triangle', 0.22, 0.12, 940, 0.055, true);
    this.noise(0.2, 0.12, 1600, 'bandpass', 3200, 0, true);
  }

  gunActiveSkill() {
    this.subBassPunch(85, 24, 0.24, 0.32);
    this.tone(340, 'square', 0.15, 0.12, 820, 0, true);
    this.tone(680, 'sawtooth', 0.2, 0.11, 1380, 0.05, true);
    this.noise(0.2, 0.12, 2400, 'bandpass', 950, 0, true);
  }

  soundFX(kind: 'laser' | 'dragon_roar' | 'hammer_smash' | string) {
    if (kind === 'laser') {
      this.tone(1480, 'sawtooth', 0.07, 0.08, 380, 0, true);
      this.noise(0.05, 0.06, 4800, 'bandpass');
    } else if (kind === 'dragon_roar') {
      const now = performance.now();
      if (now - this.lastRoarAt < 120) return;
      this.lastRoarAt = now;
      this.subBassPunch(95, 20, 0.42, 0.42);
      this.tone(180, 'sawtooth', 0.35, 0.2, 55, 0, true);
      this.noise(0.38, 0.22, 750, 'lowpass', 140, 0, true);
    } else if (kind === 'hammer_smash') {
      this.subBassPunch(80, 20, 0.26, 0.32);
      this.tone(125, 'triangle', 0.16, 0.14, 38, 0, true);
      this.noise(0.16, 0.15, 950, 'lowpass');
    } else {
      this.specialSkill();
    }
  }

  bossSpawn() {
    this.subBassPunch(110, 18, 0.85, 0.55);
    this.tone(98, 'sawtooth', 0.48, 0.26, 45, 0, true);
    this.tone(146.8, 'sawtooth', 0.45, 0.18, 72, 0.05, true);
    this.noise(0.48, 0.25, 420, 'lowpass', 90, 0, true);
    this.tone(82, 'sawtooth', 0.58, 0.24, 38, 0.26, true);
  }

  /**
   * Cảnh báo Boss chuyển Mạng 2: Âm trầm ngân dài, uy nghi, cùng 1 âm điệu duy nhất (C2 drone horn)
   */
  bossPhase2Alarm() {
    if (!this.enabled) return;
    this.ensureCtx();
    const ac = this.ctx;
    const outNode = this.saturation || this.masterGain;
    if (!ac || ac.state !== 'running' || !outNode) return;

    const now = ac.currentTime;
    const dur = 3.15;
    const f0 = 65.41; // C2 steady deep pitch

    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    lp.frequency.linearRampToValueAtTime(520, now + 0.55);
    lp.frequency.exponentialRampToValueAtTime(175, now + dur);
    lp.Q.value = 3.2;

    const masterEnv = ac.createGain();
    masterEnv.gain.setValueAtTime(0.001, now);
    masterEnv.gain.linearRampToValueAtTime(0.42, now + 0.16);
    masterEnv.gain.setValueAtTime(0.4, now + 1.25);
    masterEnv.gain.exponentialRampToValueAtTime(0.001, now + dur);

    lp.connect(masterEnv);
    masterEnv.connect(outNode);
    if (this.reverbSendGain) masterEnv.connect(this.reverbSendGain);

    // Layer 1: Pure deep sub-bass fundamental (32.7Hz) & C2 core (65.41Hz)
    const subOsc = ac.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(f0 * 0.5, now);
    const subG = ac.createGain();
    subG.gain.value = 0.65;
    subOsc.connect(subG);
    subG.connect(masterEnv);

    // Layer 2: Twin detuned dark-horn sawtooth oscillators locked on the exact same pitch
    for (const detuneCents of [-5, 5]) {
      const horn = ac.createOscillator();
      horn.type = 'sawtooth';
      horn.frequency.setValueAtTime(f0, now);
      horn.detune.setValueAtTime(detuneCents, now);
      const hg = ac.createGain();
      hg.gain.value = 0.34;
      horn.connect(hg);
      hg.connect(lp);
      horn.start(now);
      horn.stop(now + dur + 0.05);
    }

    // Layer 3: Resonant octave + soft fifth overtone (130.81Hz & 196.0Hz) giving majestic war-horn sustain
    const octOsc = ac.createOscillator();
    octOsc.type = 'triangle';
    octOsc.frequency.setValueAtTime(f0 * 2, now);
    const octG = ac.createGain();
    octG.gain.setValueAtTime(0.26, now);
    octG.gain.exponentialRampToValueAtTime(0.08, now + dur);
    octOsc.connect(octG);
    octG.connect(lp);

    const fifthOsc = ac.createOscillator();
    fifthOsc.type = 'sine';
    fifthOsc.frequency.setValueAtTime(f0 * 3, now);
    const fifthG = ac.createGain();
    fifthG.gain.setValueAtTime(0.12, now);
    fifthG.gain.exponentialRampToValueAtTime(0.01, now + dur * 0.85);
    fifthOsc.connect(fifthG);
    fifthG.connect(lp);

    // Subtle slow breathy pulse tremolo on the same single pitch
    const lfo = ac.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(3.2, now);
    const lfoGain = ac.createGain();
    lfoGain.gain.setValueAtTime(45, now);
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);

    subOsc.start(now);
    subOsc.stop(now + dur + 0.05);
    octOsc.start(now);
    octOsc.stop(now + dur + 0.05);
    fifthOsc.start(now);
    fifthOsc.stop(now + dur + 0.05);
    lfo.start(now);
    lfo.stop(now + dur + 0.05);
  }

  /**
   * Bia mộ rơi đập xuống đất cực nặng & vỡ vụn đá
   */
  tombstoneSlam() {
    // Massive earth-shaking sub-bass slam
    this.subBassPunch(64, 14, 0.95, 0.88);
    this.tone(92, 'triangle', 0.45, 0.42, 22, 0, true);
    this.tone(58, 'sawtooth', 0.38, 0.28, 19, 0.01, true);
    // Primary heavy granite smash
    this.noise(0.42, 0.65, 360, 'lowpass', 95, 0, true);
    // Sharp rock crack / shatter transients
    this.noise(0.16, 0.48, 2200, 'bandpass', 620, 0, true);
    this.noise(0.22, 0.36, 1350, 'bandpass', 380, 0.03, true);
    // Secondary cracking & stone debris scatter
    this.tone(185, 'square', 0.07, 0.14, 72, 0.02, false);
    this.noise(0.18, 0.28, 1800, 'highpass', 740, 0.07, true);
    this.noise(0.24, 0.22, 620, 'bandpass', 190, 0.14, true);
    this.noise(0.22, 0.14, 980, 'bandpass', 260, 0.22, true);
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
