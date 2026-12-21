class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private noiseBuffer: AudioBuffer | null = null;
  private distCurve: Float32Array<ArrayBuffer> | null = null;

  public setEnabled(value: boolean) {
    this.enabled = value;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 2.5);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private getDistortionCurve(): Float32Array<ArrayBuffer> {
    if (this.distCurve) return this.distCurve;
    const samples = 256;
    const buffer = new ArrayBuffer(samples * 4);
    const curve = new Float32Array(buffer);
    const drive = 3.4;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = Math.tanh(x * drive);
    }
    this.distCurve = curve;
    return curve;
  }

  public unlock() {
    const ctx = this.getContext();
    if (ctx) {
      this.getNoiseBuffer(ctx);
      this.getDistortionCurve();
    }
  }

  public playClick() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(760, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.035);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  /** Mechanical lock-in chime when a fresh bomb arms on the workbench */
  public playBombArm() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [520, 740].forEach((freq, i) => {
      const t = now + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, t);
      gain.gain.setValueAtTime(0.045, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  public playTick(urgent: boolean, critical = false, ratioRemaining = 1) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Gentle pitch slide downward over the bomb life so you hear time draining
    const baseFreq = critical
      ? 1480
      : urgent
        ? 1120
        : 620 + Math.max(0, Math.min(1, ratioRemaining)) * 340;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = critical ? 'sawtooth' : urgent ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(220, baseFreq * (critical ? 0.44 : urgent ? 0.56 : 0.68)),
      now + (urgent ? 0.06 : 0.042)
    );
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(critical ? 3000 : urgent ? 2200 : 1500, now);

    gain.gain.setValueAtTime(critical ? 0.09 : urgent ? 0.068 : 0.042, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + (urgent ? 0.065 : 0.048));
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);

    // Extra descending double-beep under 5 seconds
    if (critical) {
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(1620, now + 0.13);
      osc2.frequency.exponentialRampToValueAtTime(840, now + 0.2);
      gain2.gain.setValueAtTime(0.06, now + 0.13);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.13);
      osc2.stop(now + 0.22);
    }
  }

  /** Soft descending sweep played when entering low-time warning zone (e.g. 5s left) */
  public playTimeDrainWarning() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(780, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.42);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  /** Deep rhythmic heartbeat thump during final seconds */
  public playHeartbeat(intensity = 1) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const beats = [
      { t: 0, peak: 62, vol: 0.24 * intensity },
      { t: 0.17, peak: 52, vol: 0.16 * intensity },
    ];
    beats.forEach(({ t, peak, vol }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(peak, now + t);
      osc.frequency.exponentialRampToValueAtTime(28, now + t + 0.16);
      gain.gain.setValueAtTime(0.001, now + t);
      gain.gain.linearRampToValueAtTime(Math.min(0.32, vol), now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + 0.2);
    });
  }

  public playSnip() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3400, now);
    filter.Q.setValueAtTime(2.6, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.09);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1650, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.045);
    oGain.gain.setValueAtTime(0.16, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(oGain);
    oGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  /**
   * "Tiếng bom xì" — Pressurized fuse hiss + capacitor power-down whine,
   * followed by celebratory fireworks launch & starburst pops!
   */
  public playDefuseFizzAndFireworks(burstCount = 3) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Bomb fuse hiss / pressurized steam venting ("xììì...")
    const hiss = ctx.createBufferSource();
    hiss.buffer = this.getNoiseBuffer(ctx);

    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.setValueAtTime(4800, now + 0.02);
    hissFilter.frequency.exponentialRampToValueAtTime(1100, now + 0.36);
    hissFilter.frequency.exponentialRampToValueAtTime(360, now + 0.72);
    hissFilter.Q.setValueAtTime(1.1, now + 0.02);

    const hissGain = ctx.createGain();
    hissGain.gain.setValueAtTime(0.001, now + 0.02);
    hissGain.gain.linearRampToValueAtTime(0.32, now + 0.07);
    hissGain.gain.exponentialRampToValueAtTime(0.14, now + 0.38);
    hissGain.gain.exponentialRampToValueAtTime(0.001, now + 0.76);

    hiss.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(ctx.destination);
    hiss.start(now + 0.02);
    hiss.stop(now + 0.78);

    // 2. Electronic power-down whine ("oeeuuu...")
    const whine = ctx.createOscillator();
    const whineGain = ctx.createGain();
    whine.type = 'sine';
    whine.frequency.setValueAtTime(920, now + 0.02);
    whine.frequency.exponentialRampToValueAtTime(90, now + 0.56);
    whineGain.gain.setValueAtTime(0.001, now + 0.02);
    whineGain.gain.linearRampToValueAtTime(0.09, now + 0.05);
    whineGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    whine.connect(whineGain);
    whineGain.connect(ctx.destination);
    whine.start(now + 0.02);
    whine.stop(now + 0.6);

    // 3. Soft emerald "safe" double chime right as hiss settles
    [659.25, 987.77].forEach((freq, i) => {
      const t = now + 0.32 + i * 0.09;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });

    // 4. Staggered Fireworks launches & bursts!
    for (let b = 0; b < burstCount; b++) {
      const launchAt = 0.45 + b * 0.28;
      this.scheduleFireworkSound(ctx, now + launchAt);
    }
  }

  private scheduleFireworkSound(ctx: AudioContext, start: number) {
    // Rising whistle before pop
    const whistle = ctx.createOscillator();
    const wGain = ctx.createGain();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(420 + Math.random() * 180, start);
    whistle.frequency.exponentialRampToValueAtTime(1450 + Math.random() * 350, start + 0.2);
    wGain.gain.setValueAtTime(0.001, start);
    wGain.gain.linearRampToValueAtTime(0.04, start + 0.04);
    wGain.gain.exponentialRampToValueAtTime(0.001, start + 0.21);
    whistle.connect(wGain);
    wGain.connect(ctx.destination);
    whistle.start(start);
    whistle.stop(start + 0.22);

    // Crisp firework burst pop
    const popTime = start + 0.21;
    const pop = ctx.createBufferSource();
    pop.buffer = this.getNoiseBuffer(ctx);
    const popFilter = ctx.createBiquadFilter();
    popFilter.type = 'bandpass';
    popFilter.frequency.setValueAtTime(980 + Math.random() * 650, popTime);
    popFilter.Q.setValueAtTime(0.85, popTime);
    const popGain = ctx.createGain();
    popGain.gain.setValueAtTime(0.24, popTime);
    popGain.gain.exponentialRampToValueAtTime(0.001, popTime + 0.19);
    pop.connect(popFilter);
    popFilter.connect(popGain);
    popGain.connect(ctx.destination);
    pop.start(popTime);
    pop.stop(popTime + 0.21);

    // Gentle thump under the pop
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(150, popTime);
    thump.frequency.exponentialRampToValueAtTime(48, popTime + 0.14);
    tGain.gain.setValueAtTime(0.14, popTime);
    tGain.gain.exponentialRampToValueAtTime(0.001, popTime + 0.16);
    thump.connect(tGain);
    tGain.connect(ctx.destination);
    thump.start(popTime);
    thump.stop(popTime + 0.18);

    // Sparkling crackle glitter tail
    [0.08, 0.16, 0.24, 0.33].forEach((offset, idx) => {
      const crk = ctx.createBufferSource();
      crk.buffer = this.getNoiseBuffer(ctx);
      const cf = ctx.createBiquadFilter();
      cf.type = 'highpass';
      cf.frequency.setValueAtTime(2800 + idx * 500, popTime + offset);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.055 - idx * 0.01, popTime + offset);
      cg.gain.exponentialRampToValueAtTime(0.001, popTime + offset + 0.045);
      crk.connect(cf);
      cf.connect(cg);
      cg.connect(ctx.destination);
      crk.start(popTime + offset);
      crk.stop(popTime + offset + 0.055);
    });
  }

  public playFreeze() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [880, 1174.66, 1567.98];
    notes.forEach((freq, i) => {
      const start = now + i * 0.04;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, start + 0.36);
      gain.gain.setValueAtTime(0.085, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.42);
    });
  }

  public playProbe() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(1400, now + 0.14);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playExplosion() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.95, now);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, now);
    compressor.knee.setValueAtTime(14, now);
    compressor.ratio.setValueAtTime(6, now);
    compressor.attack.setValueAtTime(0.003, now);
    compressor.release.setValueAtTime(0.18, now);

    master.connect(compressor);
    compressor.connect(ctx.destination);

    // 1. Sharp metallic detonation crack
    const crackSrc = ctx.createBufferSource();
    crackSrc.buffer = this.getNoiseBuffer(ctx);
    const crackFilter = ctx.createBiquadFilter();
    crackFilter.type = 'highpass';
    crackFilter.frequency.setValueAtTime(900, now);
    const crackGain = ctx.createGain();
    crackGain.gain.setValueAtTime(0.82, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    crackSrc.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(master);
    crackSrc.start(now);
    crackSrc.stop(now + 0.11);

    // 2. Heavy saturated sub-bass impact drop
    const subOsc = ctx.createOscillator();
    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(170, now);
    subOsc.frequency.exponentialRampToValueAtTime(22, now + 1.0);

    const shaper = ctx.createWaveShaper();
    shaper.curve = this.getDistortionCurve();

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.98, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    subOsc.connect(shaper);
    shaper.connect(subGain);
    subGain.connect(master);
    subOsc.start(now);
    subOsc.stop(now + 1.25);

    // 2b. Mid-low punch body
    const bodyOsc = ctx.createOscillator();
    bodyOsc.type = 'sawtooth';
    bodyOsc.frequency.setValueAtTime(98, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(28, now + 0.45);
    const bodyFilter = ctx.createBiquadFilter();
    bodyFilter.type = 'lowpass';
    bodyFilter.frequency.setValueAtTime(300, now);
    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.54, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    bodyOsc.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(master);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.52);

    // 3. Long booming fireball roar
    const roarSrc = ctx.createBufferSource();
    roarSrc.buffer = this.getNoiseBuffer(ctx);
    const roarFilter = ctx.createBiquadFilter();
    roarFilter.type = 'lowpass';
    roarFilter.frequency.setValueAtTime(2300, now);
    roarFilter.frequency.exponentialRampToValueAtTime(420, now + 0.48);
    roarFilter.frequency.exponentialRampToValueAtTime(90, now + 1.65);

    const roarGain = ctx.createGain();
    roarGain.gain.setValueAtTime(0.01, now);
    roarGain.gain.linearRampToValueAtTime(0.9, now + 0.018);
    roarGain.gain.exponentialRampToValueAtTime(0.32, now + 0.38);
    roarGain.gain.exponentialRampToValueAtTime(0.001, now + 1.75);

    roarSrc.connect(roarFilter);
    roarFilter.connect(roarGain);
    roarGain.connect(master);
    roarSrc.start(now);
    roarSrc.stop(now + 1.8);

    // 4. Flying debris pops
    [0.08, 0.17, 0.29, 0.45].forEach((offset, i) => {
      const pop = ctx.createBufferSource();
      pop.buffer = this.getNoiseBuffer(ctx);
      const popFilter = ctx.createBiquadFilter();
      popFilter.type = 'bandpass';
      popFilter.frequency.setValueAtTime(1400 + i * 380, now + offset);
      popFilter.Q.setValueAtTime(1.8, now + offset);
      const popGain = ctx.createGain();
      popGain.gain.setValueAtTime(0.24 - i * 0.035, now + offset);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);
      pop.connect(popFilter);
      popFilter.connect(popGain);
      popGain.connect(master);
      pop.start(now + offset);
      pop.stop(now + offset + 0.14);
    });

    // 5. Subtle pressure ring tail
    const ringOsc = ctx.createOscillator();
    ringOsc.type = 'sine';
    ringOsc.frequency.setValueAtTime(2450, now + 0.05);
    const ringGain = ctx.createGain();
    ringGain.gain.setValueAtTime(0.001, now + 0.05);
    ringGain.gain.linearRampToValueAtTime(0.018, now + 0.14);
    ringGain.gain.exponentialRampToValueAtTime(0.0005, now + 1.15);
    ringOsc.connect(ringGain);
    ringGain.connect(compressor);
    ringOsc.start(now + 0.05);
    ringOsc.stop(now + 1.2);
  }

  public playVictory() {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const fanfare = [
      { freq: 523.25, t: 0, d: 0.24 },
      { freq: 659.25, t: 0.12, d: 0.24 },
      { freq: 783.99, t: 0.24, d: 0.26 },
      { freq: 1046.5, t: 0.38, d: 0.65 },
      { freq: 783.99, t: 0.38, d: 0.65 },
      { freq: 659.25, t: 0.38, d: 0.65 },
    ];
    fanfare.forEach(({ freq, t, d }) => {
      const start = now + t;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.1, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + d + 0.05);
    });

    // Grand finale fireworks salvo!
    for (let i = 0; i < 5; i++) {
      this.scheduleFireworkSound(ctx, now + 0.3 + i * 0.34);
    }
  }
}

export const soundEngine = new SoundEngine();
