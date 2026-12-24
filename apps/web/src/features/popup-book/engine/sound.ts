const MASTER_GAIN = 0.36;

interface ChordPalette {
  /** 每个小节的和弦根音与延音（低-中音区 MIDI） */
  pads: number[][];
  /** 与和弦配套的八音盒/钢片琴旋律音池（中-高音区 MIDI） */
  melodies: number[][];
}

const CHAPTER_PALETTES: ChordPalette[] = [
  // Cmaj9 -> Fmaj7 -> Am9 -> G6（温暖清澈）
  {
    pads: [
      [48, 55, 62, 64],
      [41, 53, 57, 64],
      [45, 52, 59, 60],
      [43, 50, 55, 59],
    ],
    melodies: [
      [67, 71, 72, 74, 76, 79, 83],
      [65, 69, 72, 76, 77, 81],
      [64, 67, 71, 72, 74, 76, 79],
      [62, 67, 69, 71, 74, 79],
    ],
  },
  // Fmaj9 -> Bbmaj7 -> Dm9 -> C6（柔和梦幻）
  {
    pads: [
      [41, 52, 55, 57],
      [46, 53, 57, 62],
      [38, 50, 53, 57],
      [48, 52, 55, 57],
    ],
    melodies: [
      [65, 69, 72, 74, 76, 79],
      [65, 69, 70, 74, 77, 81],
      [65, 69, 72, 74, 76, 77],
      [64, 67, 69, 72, 74, 76],
    ],
  },
  // Gmaj9 -> Cmaj7 -> Em9 -> D6（星夜轻快）
  {
    pads: [
      [43, 50, 54, 57],
      [48, 55, 59, 64],
      [40, 50, 55, 59],
      [38, 50, 54, 59],
    ],
    melodies: [
      [67, 71, 74, 76, 78, 81],
      [67, 71, 72, 76, 79, 83],
      [67, 71, 74, 76, 79, 81],
      [66, 69, 71, 74, 78, 81],
    ],
  },
];

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function createImpulseBuffer(ctx: AudioContext, seconds = 2.2, decay = 2.4): AudioBuffer {
  const rate = ctx.sampleRate;
  const len = Math.max(1, Math.floor(rate * seconds));
  const buffer = ctx.createBuffer(2, len, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      const white = Math.random() * 2 - 1;
      // 柔和低通噪声尾巴，避免金属刺耳
      lp = lp * 0.72 + white * 0.28;
      data[i] = lp * env * 0.85;
    }
  }
  return buffer;
}

/**
 * 零依赖纯 Web Audio 舒缓音乐盒 & 氛围垫音合成器
 * 支持：分章和声切换、首次交互自动解锁、立体声混响、柔和翻页与热点提示音。
 */
export class PopupSoundscape {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private started = false;
  private disposed = false;
  private chapterIndex = 0;
  private step = 0;
  private lastMidi: number | null = null;
  private noteTimer: number | null = null;
  private unlockBound = false;

  constructor() {
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.handleVisibility);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public start(): void {
    if (this.disposed) return;
    this.muted = false;
    this.started = true;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      this.bindUnlockOnce();
      void ctx.resume().then(() => {
        if (this.disposed || this.muted || !this.ctx || this.ctx.state !== 'running') return;
        this.fadeMaster(MASTER_GAIN, 1.0);
        this.startScheduler();
      }).catch(() => {
        // 等待用户手势解锁
      });
      return;
    }

    this.fadeMaster(MASTER_GAIN, 0.9);
    this.startScheduler();
  }

  public setMuted(muted: boolean): void {
    if (this.disposed) return;
    this.muted = muted;
    if (muted) {
      this.stopScheduler();
      this.fadeMaster(0.0001, 0.35);
      return;
    }
    this.start();
  }

  public setChapter(index: number): void {
    const next = Math.max(0, Math.floor(index));
    if (next === this.chapterIndex) return;
    this.chapterIndex = next;
    this.step = 0;
    this.lastMidi = null;
    if (!this.muted && this.ctx?.state === 'running') {
      const palette = this.currentPalette();
      this.playPadChord(palette.pads[0], 4.6);
    }
  }

  public playPageTurn(): void {
    if (this.muted || this.disposed) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.masterGain || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(780, now);
    filter.frequency.exponentialRampToValueAtTime(1250, now + 0.14);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    src.start(now, Math.random() * 0.2, 0.2);
  }

  public playChime(): void {
    if (this.muted || this.disposed) return;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const palette = this.currentPalette();
    const notes = palette.melodies[this.step % palette.melodies.length];
    const base = notes[Math.min(notes.length - 2, 2)] ?? 72;
    this.playMusicBoxNote(base, 0.12, 2.0);
    window.setTimeout(() => {
      if (!this.disposed && !this.muted) {
        this.playMusicBoxNote(base + 4, 0.09, 2.4);
      }
    }, 110);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopScheduler();
    this.unbindUnlock();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibility);
    }
    const ctx = this.ctx;
    this.ctx = null;
    this.masterGain = null;
    this.dryBus = null;
    this.noiseBuffer = null;
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
  }

  private currentPalette(): ChordPalette {
    return CHAPTER_PALETTES[this.chapterIndex % CHAPTER_PALETTES.length];
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0.0001;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 24;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.015;
    compressor.release.value = 0.2;

    const dry = ctx.createGain();
    dry.gain.value = 0.92;

    dry.connect(compressor);
    compressor.connect(master);
    master.connect(ctx.destination);

    // 程序化立体声混响
    try {
      const convolver = ctx.createConvolver();
      convolver.buffer = createImpulseBuffer(ctx, 2.2, 2.4);
      const wet = ctx.createGain();
      wet.gain.value = 0.34;
      dry.connect(convolver);
      convolver.connect(wet);
      wet.connect(compressor);
    } catch {
      // 忽略混响初始化失败，回退干声
    }

    // 轻柔回声反馈环
    try {
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.42;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      const fb = ctx.createGain();
      fb.gain.value = 0.24;
      const delayWet = ctx.createGain();
      delayWet.gain.value = 0.22;

      dry.connect(delay);
      delay.connect(filter);
      filter.connect(fb);
      fb.connect(delay);
      filter.connect(delayWet);
      delayWet.connect(compressor);
    } catch {
      // 忽略回声初始化失败
    }

    // 翻页白噪声缓冲
    const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.ctx = ctx;
    this.masterGain = master;
    this.dryBus = dry;
    this.noiseBuffer = noiseBuf;
    return ctx;
  }

  private fadeMaster(target: number, duration: number): void {
    const ctx = this.ctx;
    const gain = this.masterGain;
    if (!ctx || !gain) return;
    const now = ctx.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, target), now + Math.max(0.05, duration));
  }

  private startScheduler(): void {
    if (this.noteTimer !== null || this.disposed || this.muted) return;
    this.tick();
  }

  private stopScheduler(): void {
    if (this.noteTimer !== null) {
      window.clearTimeout(this.noteTimer);
      this.noteTimer = null;
    }
  }

  private tick = (): void => {
    this.noteTimer = null;
    if (this.disposed || this.muted || !this.ctx || this.ctx.state !== 'running') return;

    const palette = this.currentPalette();
    const bar = Math.floor(this.step / 4) % palette.pads.length;
    const beat = this.step % 4;

    if (beat === 0) {
      this.playPadChord(palette.pads[bar], 4.8);
    }

    // 约 22% 留白营造呼吸感
    if (beat === 0 || Math.random() > 0.22) {
      const pool = palette.melodies[bar];
      const midi = this.pickNextMidi(pool);
      this.lastMidi = midi;
      const velocity = beat === 0 ? 0.145 : 0.085 + Math.random() * 0.045;
      this.playMusicBoxNote(midi, velocity, 2.5 + Math.random() * 0.8);
      // 偶尔叠加轻盈高八度伴音
      if (beat === 2 && Math.random() < 0.35 && midi + 12 <= 88) {
        this.playMusicBoxNote(midi + 12, velocity * 0.38, 1.9);
      }
    }

    this.step++;
    const nextMs = Math.round(680 + Math.random() * 470);
    this.noteTimer = window.setTimeout(this.tick, nextMs);
  };

  private pickNextMidi(pool: number[]): number {
    if (this.lastMidi === null || pool.length <= 1) {
      return pool[Math.floor(Math.random() * pool.length)];
    }
    const candidates = pool.filter((m) => Math.abs(m - this.lastMidi!) <= 7 && m !== this.lastMidi);
    const list = candidates.length > 0 ? candidates : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  private playMusicBoxNote(midi: number, velocity: number, duration: number): void {
    const ctx = this.ctx;
    const dest = this.dryBus;
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);

    // 基频 + 2.0x 柔暖倍频 + 2.76x 钢片琴泛音
    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, now);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.22, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.55);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2.76, now);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.05, now);
    g3.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.65, duration * 0.25));

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    osc3.connect(g3);
    g3.connect(env);
    env.connect(lp);

    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = (Math.random() * 2 - 1) * 0.42;
      lp.connect(panner);
      panner.connect(dest);
    } else {
      lp.connect(dest);
    }

    osc1.start(now);
    osc2.start(now);
    osc3.start(now);
    const stopAt = now + duration + 0.08;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  private playPadChord(midis: number[], duration: number): void {
    const ctx = this.ctx;
    const dest = this.dryBus;
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.045, now + 1.8);
    env.gain.setValueAtTime(0.045, now + Math.max(1.85, duration - 2.2));
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration + 0.6);

    lp.connect(env);
    env.connect(dest);

    const stopAt = now + duration + 0.7;
    midis.forEach((midi, i) => {
      const freq = midiToFreq(midi);
      for (const detune of [-5, 5]) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);
        osc.detune.setValueAtTime(detune, now);
        const voiceGain = ctx.createGain();
        voiceGain.gain.value = 1 / (midis.length * 2.2);
        osc.connect(voiceGain);
        voiceGain.connect(lp);
        osc.start(now);
        osc.stop(stopAt);
      }
    });
  }

  private handleUnlock = (): void => {
    this.unbindUnlock();
    if (this.disposed || this.muted || !this.started) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    void ctx.resume().then(() => {
      if (this.disposed || this.muted || !this.ctx || this.ctx.state !== 'running') return;
      this.fadeMaster(MASTER_GAIN, 0.9);
      this.startScheduler();
    }).catch(() => {});
  };

  private bindUnlockOnce(): void {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    window.addEventListener('pointerdown', this.handleUnlock, { passive: true, capture: true });
    window.addEventListener('keydown', this.handleUnlock, { passive: true, capture: true });
  }

  private unbindUnlock(): void {
    if (!this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = false;
    window.removeEventListener('pointerdown', this.handleUnlock, { capture: true });
    window.removeEventListener('keydown', this.handleUnlock, { capture: true });
  }

  private handleVisibility = (): void => {
    if (this.disposed || !this.ctx) return;
    if (document.hidden) {
      this.stopScheduler();
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (!this.muted && this.started) {
      void this.ctx.resume().then(() => {
        if (!this.disposed && !this.muted && this.ctx?.state === 'running') {
          this.startScheduler();
        }
      }).catch(() => {});
    }
  };
}

function encodeAudioBufferToWavBase64(buffer: AudioBuffer): string {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const dataSize = numFrames * numChannels * 2;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) {
      view.setUint8(offset + i, s.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let c = 0; c < numChannels; c++) {
    channels.push(buffer.getChannelData(c));
  }

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  const bytes = new Uint8Array(arrayBuffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

/** 确定性伪随机，保证每次导出的背景旋律一致舒缓 */
function createSeededRng(seed = 20261224): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/**
 * 离线渲染完整立体书背景音乐 + 翻页音效 WAV（Base64），供本地视频合成脚本无损混流。
 */
export async function renderSoundscapeWavBase64(options: {
  totalSeconds: number;
  chapterSwitches: Array<{ time: number; chapter: number }>;
  pageTurnTimes: number[];
  sampleRate?: number;
}): Promise<string> {
  const sampleRate = options.sampleRate ?? 44100;
  const totalSeconds = Math.max(1, options.totalSeconds);
  const frameCount = Math.ceil(totalSeconds * sampleRate);
  const ctx = new OfflineAudioContext(2, frameCount, sampleRate);
  const rng = createSeededRng();

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.0001, 0);
  master.gain.linearRampToValueAtTime(MASTER_GAIN, Math.min(0.9, totalSeconds * 0.12));
  const fadeOutStart = Math.max(0.5, totalSeconds - 1.2);
  master.gain.setValueAtTime(MASTER_GAIN, fadeOutStart);
  master.gain.exponentialRampToValueAtTime(0.0001, Math.max(fadeOutStart + 0.05, totalSeconds - 0.04));

  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.value = -16;
  compressor.knee.value = 24;
  compressor.ratio.value = 3;
  compressor.attack.value = 0.015;
  compressor.release.value = 0.2;

  const dry = ctx.createGain();
  dry.gain.value = 0.92;
  dry.connect(compressor);
  compressor.connect(master);
  master.connect(ctx.destination);

  // 立体声卷积混响
  const convolver = ctx.createConvolver();
  convolver.buffer = createImpulseBuffer(ctx as unknown as AudioContext, 2.2, 2.4);
  const wet = ctx.createGain();
  wet.gain.value = 0.34;
  dry.connect(convolver);
  convolver.connect(wet);
  wet.connect(compressor);

  // 轻柔回声反馈环
  const delay = ctx.createDelay(1.0);
  delay.delayTime.value = 0.42;
  const delayFilter = ctx.createBiquadFilter();
  delayFilter.type = 'lowpass';
  delayFilter.frequency.value = 1100;
  const fb = ctx.createGain();
  fb.gain.value = 0.24;
  const delayWet = ctx.createGain();
  delayWet.gain.value = 0.22;
  dry.connect(delay);
  delay.connect(delayFilter);
  delayFilter.connect(fb);
  fb.connect(delay);
  delayFilter.connect(delayWet);
  delayWet.connect(compressor);

  const scheduleNote = (t: number, midi: number, velocity: number, duration: number) => {
    if (t >= totalSeconds - 0.05) return;
    const freq = midiToFreq(midi);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(velocity, t + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, t);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, t);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, t);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.22, t);
    g2.gain.exponentialRampToValueAtTime(0.001, t + duration * 0.55);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 2.76, t);
    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.05, t);
    g3.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.65, duration * 0.25));

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    osc3.connect(g3);
    g3.connect(env);
    env.connect(lp);

    const panner = ctx.createStereoPanner();
    panner.pan.value = (rng() * 2 - 1) * 0.42;
    lp.connect(panner);
    panner.connect(dry);

    const stopAt = Math.min(totalSeconds, t + duration + 0.08);
    osc1.start(t);
    osc2.start(t);
    osc3.start(t);
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  };

  const schedulePad = (t: number, midis: number[], duration: number) => {
    if (t >= totalSeconds - 0.1) return;
    const dur = Math.min(duration, totalSeconds - t - 0.02);
    if (dur <= 0.3) return;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(620, t);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.045, t + Math.min(1.6, dur * 0.35));
    env.gain.setValueAtTime(0.045, t + Math.max(Math.min(1.65, dur * 0.4), dur - 1.8));
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    lp.connect(env);
    env.connect(dry);

    const stopAt = Math.min(totalSeconds, t + dur + 0.05);
    midis.forEach((midi, i) => {
      const freq = midiToFreq(midi);
      for (const detune of [-5, 5]) {
        const osc = ctx.createOscillator();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, t);
        osc.detune.setValueAtTime(detune, t);
        const vg = ctx.createGain();
        vg.gain.value = 1 / (midis.length * 2.2);
        osc.connect(vg);
        vg.connect(lp);
        osc.start(t);
        osc.stop(stopAt);
      }
    });
  };

  // 生成旋律与垫音时间线
  const switches = [...options.chapterSwitches].sort((a, b) => a.time - b.time);
  const getChapterAt = (time: number): number => {
    let ch = 0;
    for (const sw of switches) {
      if (time >= sw.time) ch = Math.max(0, Math.floor(sw.chapter));
    }
    return ch;
  };

  let t = 0.08;
  let step = 0;
  let prevChapter = -1;
  let lastMidi: number | null = null;
  while (t < totalSeconds - 0.8) {
    const ch = getChapterAt(t);
    if (ch !== prevChapter) {
      prevChapter = ch;
      step = 0;
      lastMidi = null;
    }
    const palette = CHAPTER_PALETTES[ch % CHAPTER_PALETTES.length];
    const bar = Math.floor(step / 4) % palette.pads.length;
    const beat = step % 4;
    if (beat === 0) {
      schedulePad(t, palette.pads[bar], 4.8);
    }
    if (beat === 0 || rng() > 0.22) {
      const pool: number[] = palette.melodies[bar];
      const prevMidi = lastMidi;
      const candidates: number[] =
        prevMidi !== null && pool.length > 1
          ? pool.filter((m) => Math.abs(m - prevMidi) <= 7 && m !== prevMidi)
          : pool;
      const list: number[] = candidates.length > 0 ? candidates : pool;
      const midi: number = list[Math.floor(rng() * list.length)];
      lastMidi = midi;
      const velocity = beat === 0 ? 0.145 : 0.085 + rng() * 0.045;
      scheduleNote(t, midi, velocity, 2.5 + rng() * 0.8);
      if (beat === 2 && rng() < 0.35 && midi + 12 <= 88) {
        scheduleNote(t, midi + 12, velocity * 0.38, 1.9);
      }
    }
    step++;
    t += 0.68 + rng() * 0.47;
  }

  // 生成轻柔翻页音效
  const noiseLen = Math.max(1, Math.floor(sampleRate * 0.25));
  const noiseBuf = ctx.createBuffer(1, noiseLen, sampleRate);
  const nd = noiseBuf.getChannelData(0);
  for (let i = 0; i < noiseLen; i++) {
    nd[i] = rng() * 2 - 1;
  }
  for (const turnT of options.pageTurnTimes) {
    if (turnT < 0 || turnT >= totalSeconds - 0.18) continue;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(780, turnT);
    filter.frequency.exponentialRampToValueAtTime(1250, turnT + 0.14);
    filter.Q.value = 1.4;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, turnT);
    gain.gain.linearRampToValueAtTime(0.085, turnT + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, turnT + 0.18);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(turnT, 0, 0.2);
  }

  const rendered = await ctx.startRendering();
  return encodeAudioBufferToWavBase64(rendered);
}
