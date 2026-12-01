/**
 * Motor de Sound Design Cinematográfico & Foley Físico (Web Audio API)
 * Inclui barramento master com compressor dinâmico, reverb espacial estéreo (ConvolverNode),
 * espacialização estéreo (StereoPannerNode), sintetizador contínuo para o vórtice do buraco negro
 * e camadas de foley tátil para cera, papel, vento orbital e interface.
 */

type UnlockListener = (unlocked: boolean) => void;

class MagicalSoundEngine {
  private ctx: AudioContext | null = null;
  private dryBus: GainNode | null = null;
  private reverbBus: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private crispNoiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private unlocked = false;
  private listeners = new Set<UnlockListener>();

  // Continuous Black Hole Vortex Nodes
  private vortexActive = false;
  private vortexSubOsc: OscillatorNode | null = null;
  private vortexMidOsc: OscillatorNode | null = null;
  private vortexLfo: OscillatorNode | null = null;
  private vortexNoise: AudioBufferSourceNode | null = null;
  private vortexFilter: BiquadFilterNode | null = null;
  private vortexMasterGain: GainNode | null = null;
  private vortexStopTimer: number | null = null;

  // Throttles for continuous movement foley
  private lastHoverEnvAt = 0;
  private lastUiHoverAt = 0;
  private lastOrbitWhooshAt = 0;
  private lastZoomAt = 0;
  private lastParallaxAt = 0;
  private lastPaperTiltAt = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const autoUnlock = () => {
        this.unlock();
      };
      window.addEventListener('pointerdown', autoUnlock, { passive: true });
      window.addEventListener('keydown', autoUnlock, { passive: true });
      window.addEventListener('touchstart', autoUnlock, { passive: true });
    }
  }

  public onUnlockChange(fn: UnlockListener): () => void {
    this.listeners.add(fn);
    fn(this.unlocked);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private notifyUnlock(state: boolean) {
    if (this.unlocked === state) return;
    this.unlocked = state;
    this.listeners.forEach((fn) => fn(state));
  }

  public isUnlocked(): boolean {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(val: boolean): void {
    this.muted = val;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(val ? 0.0001 : 0.95, this.ctx.currentTime, 0.04);
    }
    if (val) {
      this.stopBlackHoleVortex();
    }
  }

  private initGraph(ctx: AudioContext) {
    if (this.masterGain) return;

    // Dynamics Compressor keeps quiet foley crisp & audible while preventing loud bursts from clipping
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 18;
    compressor.ratio.value = 4.5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0.0001 : 0.95;

    this.dryBus = ctx.createGain();
    this.dryBus.gain.value = 1.0;

    // Procedural Stereo Cosmic Hall Impulse Response (1.65s)
    const irDuration = 1.65;
    const irLen = Math.floor(ctx.sampleRate * irDuration);
    const irBuffer = ctx.createBuffer(2, irLen, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const data = irBuffer.getChannelData(ch);
      for (let i = 0; i < irLen; i++) {
        const decay = Math.pow(1 - i / irLen, 2.6);
        data[i] = (Math.random() * 2 - 1) * decay * 0.55;
      }
    }

    const convolver = ctx.createConvolver();
    convolver.buffer = irBuffer;

    const reverbWet = ctx.createGain();
    reverbWet.gain.value = 0.36;

    this.reverbBus = ctx.createGain();
    this.reverbBus.gain.value = 1.0;

    this.dryBus.connect(this.masterGain);
    this.reverbBus.connect(convolver);
    convolver.connect(reverbWet);
    reverbWet.connect(this.masterGain);

    this.masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    // Pre-build reusable organic Pink Noise & Crisp White/Band Noise buffers (3s looping)
    const nLen = Math.floor(ctx.sampleRate * 3.0);
    this.pinkNoiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const pData = this.pinkNoiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < nLen; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.099046;
      b1 = 0.96300 * b1 + w * 0.2965164;
      b2 = 0.57000 * b2 + w * 1.0526913;
      pData[i] = (b0 + b1 + b2 + w * 0.1848) * 0.24;
    }

    this.crispNoiseBuffer = ctx.createBuffer(1, nLen, ctx.sampleRate);
    const cData = this.crispNoiseBuffer.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      cData[i] = (Math.random() * 2 - 1) * 0.65;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.initGraph(this.ctx);
      this.ctx.onstatechange = () => {
        this.notifyUnlock(this.ctx?.state === 'running');
      };
    }
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.notifyUnlock(this.ctx?.state === 'running');
        })
        .catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.notifyUnlock(true);
    }
    if (this.muted) return null;
    return this.ctx;
  }

  public unlock(playWelcome = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    // Play a 1-sample silent buffer to force immediate hardware unlock across all browsers
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore
    }

    if (ctx.state === 'running') {
      this.notifyUnlock(true);
      if (playWelcome) this.playWelcomeAwakening();
    } else {
      ctx
        .resume()
        .then(() => {
          this.notifyUnlock(ctx.state === 'running');
          if (playWelcome && ctx.state === 'running') {
            this.playWelcomeAwakening();
          }
        })
        .catch(() => {});
    }
  }

  private connectPanned(
    ctx: AudioContext,
    node: AudioNode,
    pan = 0,
    reverbSendAmount = 0.25,
  ) {
    if (!this.dryBus || !this.reverbBus) return;
    const clampedPan = Math.max(-0.95, Math.min(0.95, pan));
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clampedPan, ctx.currentTime);
      node.connect(panner);
      panner.connect(this.dryBus);
      if (reverbSendAmount > 0) {
        const send = ctx.createGain();
        send.gain.value = reverbSendAmount;
        panner.connect(send);
        send.connect(this.reverbBus);
      }
    } else {
      node.connect(this.dryBus);
      if (reverbSendAmount > 0) {
        const send = ctx.createGain();
        send.gain.value = reverbSendAmount;
        node.connect(send);
        send.connect(this.reverbBus);
      }
    }
  }

  /** 1. Acorde Cósmico de Despertar ao liberar o áudio na tela inicial */
  public playWelcomeAwakening(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    // Deep warm sub-swell
    const sub = ctx.createOscillator();
    const subG = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(65.41, t); // C2
    sub.frequency.exponentialRampToValueAtTime(130.81, t + 0.65);
    subG.gain.setValueAtTime(0.0001, t);
    subG.gain.linearRampToValueAtTime(0.22, t + 0.12);
    subG.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    sub.connect(subG);
    this.connectPanned(ctx, subG, 0, 0.5);
    sub.start(t);
    sub.stop(t + 1.15);

    // Shimmering Lydian Triad
    const notes = [523.25, 659.25, 783.99, 1174.66];
    notes.forEach((freq, i) => {
      const st = t + i * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.09 / (1 + i * 0.15), st + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 1.1);
      osc.connect(g);
      this.connectPanned(ctx, g, (i - 1.5) * 0.25, 0.75);
      osc.start(st);
      osc.stop(st + 1.15);
    });
  }

  /** 2. Sopro sutil ao mover o mouse na foto da Squad (Paralaxe viva) */
  public playSquadParallaxBreath(speed: number, pan: number): void {
    const now = performance.now();
    if (now - this.lastParallaxAt < 180 || speed < 18) return;
    this.lastParallaxAt = now;

    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    src.loop = true;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.8;
    const f = Math.min(900, 260 + speed * 4.5);
    bp.frequency.setValueAtTime(f, t);
    bp.frequency.exponentialRampToValueAtTime(f * 0.65, t + 0.24);

    const g = ctx.createGain();
    const vol = Math.min(0.075, 0.02 + speed * 0.0006);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);

    src.connect(bp);
    bp.connect(g);
    this.connectPanned(ctx, g, pan, 0.35);
    src.start(t, Math.random() * 1.5);
    src.stop(t + 0.28);
  }

  /**
   * 3. Motor Contínuo em Tempo Real do Vórtice do Buraco Negro!
   * Responde diretamente à profundidade (`progress`: 0..1) e à velocidade do scroll (`velocity`)
   */
  public updateBlackHoleVortex(progress: number, velocity: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    if (!this.vortexActive) {
      this.vortexActive = true;

      this.vortexMasterGain = ctx.createGain();
      this.vortexMasterGain.gain.setValueAtTime(0.0001, t);
      this.connectPanned(ctx, this.vortexMasterGain, 0, 0.55);

      // Deep Gravitational Sub-Bass (95Hz -> 30Hz)
      this.vortexSubOsc = ctx.createOscillator();
      this.vortexSubOsc.type = 'sine';
      this.vortexSubOsc.frequency.setValueAtTime(88, t);
      const subGain = ctx.createGain();
      subGain.gain.value = 0.52;
      this.vortexSubOsc.connect(subGain);
      subGain.connect(this.vortexMasterGain);

      // Relativistic Harmonic Drone (Sawtooth through warm resonant lowpass)
      this.vortexMidOsc = ctx.createOscillator();
      this.vortexMidOsc.type = 'sawtooth';
      this.vortexMidOsc.frequency.setValueAtTime(110, t);
      const midLp = ctx.createBiquadFilter();
      midLp.type = 'lowpass';
      midLp.Q.value = 4.2;
      midLp.frequency.setValueAtTime(240, t);
      const midGain = ctx.createGain();
      midGain.gain.value = 0.18;
      this.vortexMidOsc.connect(midLp);
      midLp.connect(midGain);
      midGain.connect(this.vortexMasterGain);

      // Swirling Accretion Plasma Wind with Doppler LFO Wobble
      this.vortexNoise = ctx.createBufferSource();
      this.vortexNoise.buffer = this.pinkNoiseBuffer;
      this.vortexNoise.loop = true;

      this.vortexFilter = ctx.createBiquadFilter();
      this.vortexFilter.type = 'bandpass';
      this.vortexFilter.Q.value = 2.4;
      this.vortexFilter.frequency.setValueAtTime(320, t);

      this.vortexLfo = ctx.createOscillator();
      this.vortexLfo.type = 'sine';
      this.vortexLfo.frequency.setValueAtTime(2.5, t);
      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 180;
      this.vortexLfo.connect(lfoDepth);
      lfoDepth.connect(this.vortexFilter.frequency);

      const windGain = ctx.createGain();
      windGain.gain.value = 0.65;
      this.vortexNoise.connect(this.vortexFilter);
      this.vortexFilter.connect(windGain);
      windGain.connect(this.vortexMasterGain);

      this.vortexSubOsc.start(t);
      this.vortexMidOsc.start(t);
      this.vortexLfo.start(t);
      this.vortexNoise.start(t);
    }

    // Modulate frequencies & volume dynamically with Black Hole suction!
    const p = Math.max(0, Math.min(1, progress));
    const speedBoost = Math.min(1, Math.abs(velocity) * 28);
    const targetGain = Math.min(0.42, 0.14 + p * 0.22 + speedBoost * 0.12);

    this.vortexMasterGain?.gain.setTargetAtTime(targetGain, t, 0.04);
    // Sub drops down into abyssal sub-bass as hole widens, while plasma filter & spin speed climb!
    this.vortexSubOsc?.frequency.setTargetAtTime(92 - p * 56, t, 0.05);
    this.vortexMidOsc?.frequency.setTargetAtTime(98 + p * 165, t, 0.05);
    this.vortexFilter?.frequency.setTargetAtTime(240 + p * 1850 + speedBoost * 420, t, 0.05);
    this.vortexLfo?.frequency.setTargetAtTime(2.2 + p * 11.5, t, 0.05);

    // Auto-fade smoothly when user pauses scrolling
    if (this.vortexStopTimer !== null) {
      window.clearTimeout(this.vortexStopTimer);
    }
    this.vortexStopTimer = window.setTimeout(() => {
      if (this.vortexMasterGain && this.ctx) {
        this.vortexMasterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.14);
      }
    }, 180);
  }

  public stopBlackHoleVortex(): void {
    if (this.vortexStopTimer !== null) {
      window.clearTimeout(this.vortexStopTimer);
      this.vortexStopTimer = null;
    }
    if (!this.vortexActive || !this.ctx) return;
    const t = this.ctx.currentTime;
    try {
      this.vortexMasterGain?.gain.setTargetAtTime(0.0001, t, 0.06);
      const sub = this.vortexSubOsc;
      const mid = this.vortexMidOsc;
      const lfo = this.vortexLfo;
      const ns = this.vortexNoise;
      window.setTimeout(() => {
        try {
          sub?.stop();
          mid?.stop();
          lfo?.stop();
          ns?.stop();
        } catch {
          // Ignore already stopped
        }
      }, 220);
    } catch {
      // Ignore
    }
    this.vortexActive = false;
    this.vortexSubOsc = null;
    this.vortexMidOsc = null;
    this.vortexLfo = null;
    this.vortexNoise = null;
    this.vortexFilter = null;
    this.vortexMasterGain = null;
  }

  /** 4. Explosão Gravitacional ao Atravessar o Horizonte de Eventos! */
  public playSingularityBreakthrough(): void {
    this.stopBlackHoleVortex();
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer) return;
    const t = ctx.currentTime;

    // 1. Massive Gargantua Sub-Drop Impact
    const boom = ctx.createOscillator();
    const bGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(145, t);
    boom.frequency.exponentialRampToValueAtTime(30, t + 0.95);
    bGain.gain.setValueAtTime(0.45, t);
    bGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
    boom.connect(bGain);
    this.connectPanned(ctx, bGain, 0, 0.45);
    boom.start(t);
    boom.stop(t + 1.08);

    // 2. Superluminal Shockwave Whoosh
    const wave = ctx.createBufferSource();
    wave.buffer = this.crispNoiseBuffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'bandpass';
    lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(2800, t);
    lp.frequency.exponentialRampToValueAtTime(220, t + 0.85);
    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.28, t);
    wGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.88);
    wave.connect(lp);
    lp.connect(wGain);
    this.connectPanned(ctx, wGain, 0, 0.65);
    wave.start(t);
    wave.stop(t + 0.9);

    // 3. Radiant Celestial Emergence Chord
    const chord = [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.51];
    chord.forEach((f, idx) => {
      const start = t + 0.06 + idx * 0.045;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.11 / (1 + idx * 0.12), start + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.85);
      osc.connect(g);
      this.connectPanned(ctx, g, ((idx % 3) - 1) * 0.45, 0.85);
      osc.start(start);
      osc.stop(start + 1.9);
    });
  }

  /** 5. Chegada de cada Carta Voando pelo Espaço (Rasante de Cometa em Estéreo!) */
  public playCometArrival(delaySec = 0, pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime + delaySec;

    // Aerodynamic comet pass-by whoosh
    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.6;
    filter.frequency.setValueAtTime(280, t);
    filter.frequency.exponentialRampToValueAtTime(2400, t + 0.34);
    filter.frequency.exponentialRampToValueAtTime(420, t + 0.78);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(0.16, t + 0.28);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);

    noise.connect(filter);
    filter.connect(nGain);
    this.connectPanned(ctx, nGain, pan, 0.4);
    noise.start(t, (delaySec * 0.37) % 1.8);
    noise.stop(t + 0.82);

    // Sparkling star bell per arriving envelope
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 987.77, 1174.66, 1318.51];
    const noteIdx = Math.round(Math.abs(delaySec * 7)) % scale.length;
    const freq = scale[noteIdx];

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t + 0.22);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.008, t + 0.95);
    oGain.gain.setValueAtTime(0.0001, t + 0.22);
    oGain.gain.linearRampToValueAtTime(0.095, t + 0.26);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);

    osc.connect(oGain);
    this.connectPanned(ctx, oGain, pan, 0.7);
    osc.start(t + 0.22);
    osc.stop(t + 1.08);
  }

  /** 6. Vento Espacial ao Girar/Arrastar o Universo 3D com o Mouse ou Dedo */
  public playOrbitDragWhoosh(speed: number, pan: number): void {
    const now = performance.now();
    if (now - this.lastOrbitWhooshAt < 95 || speed < 4) return;
    this.lastOrbitWhooshAt = now;

    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.2;
    const centerF = Math.min(1400, 220 + speed * 22);
    bp.frequency.setValueAtTime(centerF * 0.8, t);
    bp.frequency.exponentialRampToValueAtTime(centerF * 1.2, t + 0.12);
    bp.frequency.exponentialRampToValueAtTime(centerF * 0.65, t + 0.28);

    const g = ctx.createGain();
    const vol = Math.min(0.16, 0.035 + speed * 0.004);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);

    src.connect(bp);
    bp.connect(g);
    this.connectPanned(ctx, g, pan, 0.35);
    src.start(t, Math.random() * 1.5);
    src.stop(t + 0.32);
  }

  /** 7. Pulso de Zoom ao aproximar ou afastar a câmera no espaço */
  public playZoomPulse(zoomingIn: boolean): void {
    const now = performance.now();
    if (now - this.lastZoomAt < 130) return;
    this.lastZoomAt = now;

    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(zoomingIn ? 140 : 230, t);
    osc.frequency.exponentialRampToValueAtTime(zoomingIn ? 250 : 125, t + 0.18);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.075, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);

    osc.connect(g);
    this.connectPanned(ctx, g, 0, 0.3);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  /** 8. Passar o Mouse por Cima de uma Carta 3D (Toque Físico em Papel + Harpa Estelar) */
  public playHoverShimmer(pan = 0): void {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverEnvAt < 110) return;
    this.lastHoverEnvAt = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer) return;
    const t = ctx.currentTime;

    // 1. Subtle tactile cotton-paper brush
    const paper = ctx.createBufferSource();
    paper.buffer = this.crispNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.6;
    bp.frequency.setValueAtTime(1450, t);
    bp.frequency.exponentialRampToValueAtTime(2600, t + 0.08);
    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.0001, t);
    pGain.gain.linearRampToValueAtTime(0.085, t + 0.015);
    pGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    paper.connect(bp);
    bp.connect(pGain);
    this.connectPanned(ctx, pGain, pan, 0.15);
    paper.start(t, Math.random());
    paper.stop(t + 0.12);

    // 2. Clear celestial harp harmonic
    const notes = [659.25, 783.99, 987.77, 1174.66, 1318.51, 1567.98];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.005, t + 0.45);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.11, t + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

    osc.connect(gain);
    this.connectPanned(ctx, gain, pan, 0.65);
    osc.start(t);
    osc.stop(t + 0.58);
  }

  /** 9. Sons de Interface (Hover & Click em Botões da HUD e Gaveta) */
  public playUiHover(): void {
    const now = performance.now();
    if (now - this.lastUiHoverAt < 85) return;
    this.lastUiHoverAt = now;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1046.5, t);
    osc.frequency.exponentialRampToValueAtTime(1318.5, t + 0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.045, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    osc.connect(g);
    this.connectPanned(ctx, g, 0, 0.25);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, t);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.09);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g);
    this.connectPanned(ctx, g, 0, 0.35);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  /** 10. Envelope Voando e Girando do Espaço até o Centro da Tela (`0.00s - 0.80s`) */
  public playSummonFlight(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;

    // Rich aerodynamic swoop
    const noise = ctx.createBufferSource();
    noise.buffer = this.pinkNoiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.8;
    filter.frequency.setValueAtTime(180, t);
    filter.frequency.exponentialRampToValueAtTime(2100, t + 0.48);
    filter.frequency.exponentialRampToValueAtTime(340, t + 0.84);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, t);
    nGain.gain.linearRampToValueAtTime(0.28, t + 0.38);
    nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);

    noise.connect(filter);
    filter.connect(nGain);
    this.connectPanned(ctx, nGain, 0, 0.45);
    noise.start(t);
    noise.stop(t + 0.86);

    // Magical harmonic riser
    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(261.63, t);
    osc.frequency.exponentialRampToValueAtTime(587.33, t + 0.78);
    oGain.gain.setValueAtTime(0.0001, t);
    oGain.gain.linearRampToValueAtTime(0.13, t + 0.52);
    oGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.82);

    osc.connect(oGain);
    this.connectPanned(ctx, oGain, 0, 0.6);
    osc.start(t);
    osc.stop(t + 0.84);
  }

  /** 11. Tensão e Estalos do Lacre de Cera Trincando antes de Explodir (`0.78s - 1.24s`) */
  public playSealCrackingTension(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer) return;
    const t = ctx.currentTime;

    // Vibrating energy rumble while fissures light up
    const vib = ctx.createOscillator();
    const vGain = ctx.createGain();
    vib.type = 'sawtooth';
    vib.frequency.setValueAtTime(75, t);
    vib.frequency.linearRampToValueAtTime(145, t + 0.44);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(320, t);
    lp.frequency.linearRampToValueAtTime(980, t + 0.44);

    vGain.gain.setValueAtTime(0.0001, t);
    vGain.gain.linearRampToValueAtTime(0.16, t + 0.4);
    vGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);

    vib.connect(lp);
    lp.connect(vGain);
    this.connectPanned(ctx, vGain, 0, 0.25);
    vib.start(t);
    vib.stop(t + 0.47);

    // 5 brittle wax micro-cracks accelerating!
    const crackOffsets = [0.05, 0.16, 0.25, 0.33, 0.39];
    crackOffsets.forEach((off, idx) => {
      const ct = t + off;
      const snap = ctx.createBufferSource();
      snap.buffer = this.crispNoiseBuffer!;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 3.5;
      bp.frequency.setValueAtTime(2200 + idx * 420, ct);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.14 + idx * 0.03, ct);
      g.gain.exponentialRampToValueAtTime(0.0001, ct + 0.045);

      snap.connect(bp);
      bp.connect(g);
      this.connectPanned(ctx, g, (idx % 2 === 0 ? -1 : 1) * 0.2, 0.15);
      snap.start(ct, idx * 0.2);
      snap.stop(ct + 0.05);
    });
  }

  /** 12. Quebra Crocante do Lacre de Cera + Estilhaços em Estéreo + Cascata Dourada! */
  public playWaxSealShatter(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer) return;
    const t = ctx.currentTime;

    // 1. Punchy brittle wax crunch & snap
    const snapNoise = ctx.createBufferSource();
    snapNoise.buffer = this.crispNoiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2350, t);
    hp.Q.value = 1.15;

    const snapGain = ctx.createGain();
    snapGain.gain.setValueAtTime(0.48, t);
    snapGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    snapNoise.connect(hp);
    hp.connect(snapGain);
    this.connectPanned(ctx, snapGain, 0, 0.28);
    snapNoise.start(t);
    snapNoise.stop(t + 0.17);

    // 2. Deep physical chest thump
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(195, t);
    sub.frequency.exponentialRampToValueAtTime(46, t + 0.34);
    subGain.gain.setValueAtTime(0.38, t);
    subGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
    sub.connect(subGain);
    this.connectPanned(ctx, subGain, 0, 0.25);
    sub.start(t);
    sub.stop(t + 0.38);

    // 3. Scattering 3D wax shards clinking across left & right channels!
    for (let s = 0; s < 6; s++) {
      const st = t + 0.04 + s * 0.038;
      const clink = ctx.createOscillator();
      const cg = ctx.createGain();
      clink.type = 'sine';
      clink.frequency.setValueAtTime(2400 + Math.random() * 1900, st);
      clink.frequency.exponentialRampToValueAtTime(1200, st + 0.07);
      cg.gain.setValueAtTime(0.08, st);
      cg.gain.exponentialRampToValueAtTime(0.0001, st + 0.075);
      clink.connect(cg);
      this.connectPanned(ctx, cg, (Math.random() - 0.5) * 1.6, 0.35);
      clink.start(st);
      clink.stop(st + 0.08);
    }

    // 4. Glorious Celestial Lydian Arpeggio Burst
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66, 1479.98, 1760.0, 2093.0];
    chord.forEach((freq, idx) => {
      const start = t + 0.025 + idx * 0.042;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, start);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.125 / (1 + idx * 0.1), start + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);

      osc.connect(g);
      this.connectPanned(ctx, g, ((idx % 4) - 1.5) * 0.35, 0.8);
      osc.start(start);
      osc.stop(start + 1.5);
    });
  }

  /** 13. Aba Triangular do Envelope Abrindo (`1.30s`) */
  public playEnvelopeFlapOpen(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer) return;
    const t = ctx.currentTime;

    // Crisp heavy cotton-paper flap crease & swing
    const flap = ctx.createBufferSource();
    flap.buffer = this.crispNoiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.3;
    bp.frequency.setValueAtTime(750, t);
    bp.frequency.exponentialRampToValueAtTime(2200, t + 0.16);
    bp.frequency.exponentialRampToValueAtTime(900, t + 0.38);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);

    flap.connect(bp);
    bp.connect(g);
    this.connectPanned(ctx, g, 0, 0.2);
    flap.start(t, 0.4);
    flap.stop(t + 0.42);
  }

  /** 14. Folha de Pergaminho Deslizando do Bolso e Desdobrando em 3D! */
  public playPaperUnfold(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;

    // Part A: Parchment sliding smoothly out against envelope pocket paper (0.00s - 0.36s)
    const slide = ctx.createBufferSource();
    slide.buffer = this.pinkNoiseBuffer;
    const sBp = ctx.createBiquadFilter();
    sBp.type = 'bandpass';
    sBp.Q.value = 1.4;
    sBp.frequency.setValueAtTime(950, t);
    sBp.frequency.linearRampToValueAtTime(1950, t + 0.32);

    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.0001, t);
    sGain.gain.linearRampToValueAtTime(0.22, t + 0.08);
    sGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.38);

    slide.connect(sBp);
    sBp.connect(sGain);
    this.connectPanned(ctx, sGain, 0, 0.18);
    slide.start(t, 0.2);
    slide.stop(t + 0.4);

    // Part B: Two crisp 3D Trifold Unfolding Snaps as the paper opens toward the viewer! (0.38s & 0.58s)
    [0.38, 0.58].forEach((offset, i) => {
      const ut = t + offset;
      const fold = ctx.createBufferSource();
      fold.buffer = this.crispNoiseBuffer!;

      const fBp = ctx.createBiquadFilter();
      fBp.type = 'bandpass';
      fBp.Q.value = 1.05;
      fBp.frequency.setValueAtTime(1100 + i * 350, ut);
      fBp.frequency.exponentialRampToValueAtTime(680, ut + 0.24);

      const fGain = ctx.createGain();
      fGain.gain.setValueAtTime(0.0001, ut);
      fGain.gain.linearRampToValueAtTime(0.25, ut + 0.035);
      fGain.gain.exponentialRampToValueAtTime(0.0001, ut + 0.26);

      fold.connect(fBp);
      fBp.connect(fGain);
      this.connectPanned(ctx, fGain, i === 0 ? -0.2 : 0.2, 0.22);
      fold.start(ut, 0.8 + i * 0.4);
      fold.stop(ut + 0.28);
    });
  }

  /** 15. Brilho Sutil da Assinatura em Tinta se Desenhando no Pergaminho */
  public playSignatureInkShimmer(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer) return;
    const t = ctx.currentTime;

    // Delicate fountain-pen / quill stroke whisper
    const pen = ctx.createBufferSource();
    pen.buffer = this.crispNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.8;
    bp.frequency.setValueAtTime(3200, t);
    bp.frequency.linearRampToValueAtTime(2400, t + 0.45);

    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.0001, t);
    pGain.gain.linearRampToValueAtTime(0.055, t + 0.08);
    pGain.gain.linearRampToValueAtTime(0.04, t + 0.32);
    pGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);

    pen.connect(bp);
    bp.connect(pGain);
    this.connectPanned(ctx, pGain, 0.25, 0.2);
    pen.start(t, 1.1);
    pen.stop(t + 0.58);

    // Warm golden bell accent
    const bell = ctx.createOscillator();
    const bGain = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(1046.5, t + 0.1);
    bGain.gain.setValueAtTime(0.0001, t + 0.1);
    bGain.gain.linearRampToValueAtTime(0.06, t + 0.14);
    bGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
    bell.connect(bGain);
    this.connectPanned(ctx, bGain, 0.25, 0.75);
    bell.start(t + 0.1);
    bell.stop(t + 0.95);
  }

  /** 16. Textura Sutil da Folha se Inclinando nas Mãos ao Mover o Mouse sobre a Carta */
  public playPaperTiltRustle(speed: number, pan: number): void {
    const now = performance.now();
    if (now - this.lastPaperTiltAt < 180 || speed < 22) return;
    this.lastPaperTiltAt = now;

    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer || ctx.state !== 'running') return;
    const t = ctx.currentTime;

    const rustle = ctx.createBufferSource();
    rustle.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(1350, t);

    const g = ctx.createGain();
    const vol = Math.min(0.065, 0.02 + speed * 0.0006);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);

    rustle.connect(bp);
    bp.connect(g);
    this.connectPanned(ctx, g, pan, 0.15);
    rustle.start(t, Math.random());
    rustle.stop(t + 0.18);
  }

  /** 17. Dobrar e Guardar a Carta de Volta no Universo */
  public playFoldClose(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer) return;
    const t = ctx.currentTime;

    // Crisp paper fold + tuck into envelope
    const fold = ctx.createBufferSource();
    fold.buffer = this.crispNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(1500, t);
    bp.frequency.exponentialRampToValueAtTime(620, t + 0.34);

    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.0001, t);
    fg.gain.linearRampToValueAtTime(0.2, t + 0.04);
    fg.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);

    fold.connect(bp);
    bp.connect(fg);
    this.connectPanned(ctx, fg, 0, 0.25);
    fold.start(t, 0.6);
    fold.stop(t + 0.38);

    // Descending stardust triad
    const notes = [987.77, 783.99, 523.25];
    notes.forEach((freq, i) => {
      const start = t + 0.04 + i * 0.06;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.085, start + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, start + 0.52);
      osc.connect(g);
      this.connectPanned(ctx, g, (1 - i) * 0.2, 0.65);
      osc.start(start);
      osc.stop(start + 0.55);
    });
  }

  /** 18. Fanfarra Cósmica Triunfante quando a Grande Carta Final da Squad surge no centro! */
  public playGrandFinaleArrival(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;

    [65.41, 98.0].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.34 : 0.18, t + 0.35);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
      osc.connect(g);
      this.connectPanned(ctx, g, 0, 0.65);
      osc.start(t);
      osc.stop(t + 2.45);
    });

    const wind = ctx.createBufferSource();
    wind.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.0;
    bp.frequency.setValueAtTime(220, t);
    bp.frequency.exponentialRampToValueAtTime(2200, t + 0.9);
    bp.frequency.exponentialRampToValueAtTime(420, t + 1.9);
    const wg = ctx.createGain();
    wg.gain.setValueAtTime(0.0001, t);
    wg.gain.linearRampToValueAtTime(0.24, t + 0.75);
    wg.gain.exponentialRampToValueAtTime(0.0001, t + 1.95);
    wind.connect(bp);
    bp.connect(wg);
    this.connectPanned(ctx, wg, 0, 0.55);
    wind.start(t);
    wind.stop(t + 2.0);

    const fanfare = [261.63, 392.0, 493.88, 587.33, 659.25, 783.99, 987.77, 1174.66, 1567.98];
    fanfare.forEach((freq, i) => {
      const st = t + 0.18 + i * 0.095;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, st);
      g.gain.setValueAtTime(0.0001, st);
      g.gain.linearRampToValueAtTime(0.13 / (1 + i * 0.08), st + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 1.9);
      osc.connect(g);
      this.connectPanned(ctx, g, ((i % 3) - 1) * 0.42, 0.85);
      osc.start(st);
      osc.stop(st + 1.95);
    });
  }

  /** 19. Giro 3D de 180° da Grande Carta ("Virar a carta" <-> "Kayaporu") */
  public playCardFlip3D(toBackArtwork: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.crispNoiseBuffer || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;

    const swoosh = ctx.createBufferSource();
    swoosh.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(1850, t + 0.24);
    bp.frequency.exponentialRampToValueAtTime(380, t + 0.54);

    const sg = ctx.createGain();
    sg.gain.setValueAtTime(0.0001, t);
    sg.gain.linearRampToValueAtTime(0.28, t + 0.22);
    sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.56);

    swoosh.connect(bp);
    bp.connect(sg);
    this.connectPanned(ctx, sg, toBackArtwork ? 0.35 : -0.35, 0.35);
    swoosh.start(t, 0.3);
    swoosh.stop(t + 0.58);

    const snap = ctx.createBufferSource();
    snap.buffer = this.crispNoiseBuffer;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.Q.value = 2.0;
    hp.frequency.setValueAtTime(1650, t + 0.16);
    const cg = ctx.createGain();
    cg.gain.setValueAtTime(0.0001, t + 0.16);
    cg.gain.linearRampToValueAtTime(0.14, t + 0.19);
    cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    snap.connect(hp);
    hp.connect(cg);
    this.connectPanned(ctx, cg, 0, 0.2);
    snap.start(t + 0.16, 0.7);
    snap.stop(t + 0.32);

    if (toBackArtwork) {
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((f, idx) => {
        const st = t + 0.26 + idx * 0.045;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, st);
        g.gain.setValueAtTime(0.0001, st);
        g.gain.linearRampToValueAtTime(0.095, st + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, st + 1.15);
        osc.connect(g);
        this.connectPanned(ctx, g, (idx - 2) * 0.22, 0.75);
        osc.start(st);
        osc.stop(st + 1.2);
      });
    }
  }
}

export const soundEngine = new MagicalSoundEngine();
