const MASTER_GAIN = 0.36;
const BGM_VOLUME = 0.55;

export type PopupBgmId =
  | 'christmas-suite'
  | 'christmas-climax'
  | 'piano-suite'
  | 'piano-climax'
  | 'piano-breeze';

export interface PopupBgmPreset {
  id: PopupBgmId;
  label: string;
  hint: string;
  tracks: string[];
  previewUrl: string;
}

export const DEFAULT_POPUP_BGM_ID: PopupBgmId = 'christmas-suite';

export const POPUP_BGM_PRESETS: PopupBgmPreset[] = [
  {
    id: 'christmas-suite',
    label: '冬日童话 · 联奏',
    hint: '三段高潮随翻页递进',
    tracks: [
      '/popup-book/audio/bgm-climax-1.mp3',
      '/popup-book/audio/bgm-climax-2.mp3',
      '/popup-book/audio/bgm-climax-3.mp3',
    ],
    previewUrl: '/popup-book/audio/bgm-climax-3.mp3',
  },
  {
    id: 'christmas-climax',
    label: '冬日童话 · 辉煌高潮',
    hint: '竖琴钟鸣巅峰乐段',
    tracks: ['/popup-book/audio/bgm-climax-3.mp3'],
    previewUrl: '/popup-book/audio/bgm-climax-3.mp3',
  },
  {
    id: 'piano-suite',
    label: '星光钢琴 · 联奏',
    hint: '钢琴弦乐三段渐进',
    tracks: [
      '/popup-book/audio/bgm-piano-1.mp3',
      '/popup-book/audio/bgm-piano-2.mp3',
      '/popup-book/audio/bgm-piano-3.mp3',
    ],
    previewUrl: '/popup-book/audio/bgm-piano-3.mp3',
  },
  {
    id: 'piano-climax',
    label: '星光钢琴 · 温暖高潮',
    hint: '满弦共鸣治愈副歌',
    tracks: ['/popup-book/audio/bgm-piano-3.mp3'],
    previewUrl: '/popup-book/audio/bgm-piano-3.mp3',
  },
  {
    id: 'piano-breeze',
    label: '星光钢琴 · 灵动跃步',
    hint: '轻快钢琴跃动旋律',
    tracks: ['/popup-book/audio/bgm-piano-2.mp3'],
    previewUrl: '/popup-book/audio/bgm-piano-2.mp3',
  },
];

export function resolveBgmPreset(bgmId?: string | null): PopupBgmPreset {
  if (bgmId) {
    const found = POPUP_BGM_PRESETS.find((preset) => preset.id === bgmId);
    if (found) return found;
  }
  return POPUP_BGM_PRESETS[0];
}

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
 * 立体书真实配乐与轻柔音效控制器：
 * - 支持多组精选高潮 MP3 曲库切换（按章节递进或单段循环 + 淡入淡出）
 * - 翻页沙沙声与热点叮咚提示音继续使用轻量 Web Audio 实时合成
 */
export class PopupSoundscape {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private bgmId: PopupBgmId;
  private tracks: HTMLAudioElement[] = [];
  private trackEndedHandlers: Array<() => void> = [];
  private fadeTimers = new Map<HTMLAudioElement, number>();
  private activeTrackIdx = 0;

  private muted = false;
  private started = false;
  private disposed = false;
  private chapterIndex = 0;
  private unlockBound = false;

  constructor(bgmId?: string | null) {
    this.bgmId = resolveBgmPreset(bgmId).id;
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
    this.ensureContext();
    const preset = resolveBgmPreset(this.bgmId);
    this.playTrack(this.chapterIndex % preset.tracks.length, 800, false);
  }

  public setMuted(muted: boolean): void {
    if (this.disposed) return;
    this.muted = muted;
    if (muted) {
      this.unbindUnlock();
      this.tracks.forEach((audio) => {
        if (!audio.paused || audio.volume > 0) {
          this.fadeAudio(audio, 0, 350, () => {
            if (this.muted || this.disposed) {
              audio.pause();
            }
          });
        }
      });
      return;
    }
    this.start();
  }

  public setBgm(bgmId?: string | null): void {
    if (this.disposed) return;
    const preset = resolveBgmPreset(bgmId);
    if (preset.id === this.bgmId) return;
    this.bgmId = preset.id;
    this.teardownTracks();
    this.activeTrackIdx = this.chapterIndex % preset.tracks.length;
    if (!this.muted && this.started) {
      this.playTrack(this.activeTrackIdx, 700, true);
    }
  }

  public setChapter(index: number): void {
    const next = Math.max(0, Math.floor(index));
    if (next === this.chapterIndex) return;
    this.chapterIndex = next;
    const preset = resolveBgmPreset(this.bgmId);
    const nextTrackIdx = next % preset.tracks.length;
    if (!this.muted && this.started && !this.disposed && nextTrackIdx !== this.activeTrackIdx) {
      this.playTrack(nextTrackIdx, 700, true);
    }
  }

  public playPageTurn(): void {
    if (this.muted || this.disposed) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || !this.noiseBuffer) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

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
    gain.gain.linearRampToValueAtTime(0.11, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);

    src.start(now, Math.random() * 0.2, 0.2);
  }

  public playChime(): void {
    if (this.muted || this.disposed) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const palette = CHAPTER_PALETTES[this.chapterIndex % CHAPTER_PALETTES.length];
    const notes = palette.melodies[0];
    const base = notes[Math.min(notes.length - 2, 2)] ?? 72;
    this.playChimeNote(base, 0.14, 1.6);
    window.setTimeout(() => {
      if (!this.disposed && !this.muted) {
        this.playChimeNote(base + 4, 0.1, 1.9);
      }
    }, 110);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.unbindUnlock();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.handleVisibility);
    }

    this.teardownTracks();

    const ctx = this.ctx;
    this.ctx = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
    if (ctx && ctx.state !== 'closed') {
      void ctx.close().catch(() => {});
    }
  }

  private teardownTracks(): void {
    this.fadeTimers.forEach((timerId) => window.clearInterval(timerId));
    this.fadeTimers.clear();

    this.tracks.forEach((audio, idx) => {
      const handler = this.trackEndedHandlers[idx];
      if (handler) {
        audio.removeEventListener('ended', handler);
      }
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    });
    this.tracks = [];
    this.trackEndedHandlers = [];
  }

  private ensureTracks(): HTMLAudioElement[] {
    if (this.tracks.length > 0 || typeof Audio === 'undefined') {
      return this.tracks;
    }

    const preset = resolveBgmPreset(this.bgmId);
    this.tracks = preset.tracks.map((src, idx) => {
      const audio = new Audio(src);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = 0;

      const onEnded = () => {
        if (this.disposed || this.muted || !this.started) return;
        if (idx !== this.activeTrackIdx) return;
        if (this.tracks.length === 1) {
          this.playTrack(0, 500, true);
          return;
        }
        const nextIdx = (idx + 1) % this.tracks.length;
        this.playTrack(nextIdx, 700, true);
      };
      audio.addEventListener('ended', onEnded);
      this.trackEndedHandlers.push(onEnded);
      return audio;
    });

    return this.tracks;
  }

  private clearFade(audio: HTMLAudioElement): void {
    const existing = this.fadeTimers.get(audio);
    if (existing !== undefined) {
      window.clearInterval(existing);
      this.fadeTimers.delete(audio);
    }
  }

  private fadeAudio(
    audio: HTMLAudioElement,
    targetVol: number,
    durationMs: number,
    onDone?: () => void
  ): void {
    this.clearFade(audio);
    const target = Math.max(0, Math.min(1, targetVol));
    if (durationMs <= 20 || typeof window === 'undefined') {
      audio.volume = target;
      onDone?.();
      return;
    }

    const startVol = audio.volume;
    const startAt = performance.now();
    const timerId = window.setInterval(() => {
      if (this.disposed) {
        this.clearFade(audio);
        return;
      }
      const progress = Math.min(1, (performance.now() - startAt) / durationMs);
      audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * progress));
      if (progress >= 1) {
        this.clearFade(audio);
        onDone?.();
      }
    }, 30);
    this.fadeTimers.set(audio, timerId);
  }

  private playTrack(index: number, fadeInMs: number, restart: boolean): void {
    if (this.disposed || this.muted) return;
    const tracks = this.ensureTracks();
    if (tracks.length === 0) return;

    const safeIdx = ((index % tracks.length) + tracks.length) % tracks.length;
    const nextAudio = tracks[safeIdx];

    tracks.forEach((audio, idx) => {
      if (idx === safeIdx) return;
      if (!audio.paused || audio.volume > 0) {
        this.fadeAudio(audio, 0, 550, () => {
          if (idx !== this.activeTrackIdx || this.muted || this.disposed) {
            audio.pause();
          }
        });
      }
    });

    this.activeTrackIdx = safeIdx;
    if (restart) {
      try {
        nextAudio.currentTime = 0;
      } catch {
        // 尚未加载元数据时忽略seek错误
      }
    }

    if (!nextAudio.paused && !restart) {
      this.fadeAudio(nextAudio, BGM_VOLUME, fadeInMs);
      return;
    }

    if (nextAudio.paused) {
      nextAudio.volume = 0;
    }
    const playPromise = nextAudio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      void playPromise
        .then(() => {
          if (this.disposed || this.muted || safeIdx !== this.activeTrackIdx) {
            nextAudio.pause();
            return;
          }
          this.fadeAudio(nextAudio, BGM_VOLUME, fadeInMs);
        })
        .catch(() => {
          this.bindUnlockOnce();
        });
    } else {
      this.fadeAudio(nextAudio, BGM_VOLUME, fadeInMs);
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    const ctx = new Ctor();
    const sfxGain = ctx.createGain();
    sfxGain.gain.value = 0.65;
    sfxGain.connect(ctx.destination);

    // 翻页白噪声缓冲
    const noiseLen = Math.max(1, Math.floor(ctx.sampleRate * 0.5));
    const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < noiseLen; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    this.ctx = ctx;
    this.sfxGain = sfxGain;
    this.noiseBuffer = noiseBuf;
    return ctx;
  }

  private playChimeNote(midi: number, velocity: number, duration: number): void {
    const ctx = this.ctx;
    const dest = this.sfxGain;
    if (!ctx || !dest) return;

    const now = ctx.currentTime;
    const freq = midiToFreq(midi);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(velocity, now + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, now);
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.2, now);
    g2.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.5);

    osc1.connect(env);
    osc2.connect(g2);
    g2.connect(env);
    env.connect(lp);
    lp.connect(dest);

    osc1.start(now);
    osc2.start(now);
    const stopAt = now + duration + 0.06;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  private handleUnlock = (): void => {
    this.unbindUnlock();
    if (this.disposed || this.muted || !this.started) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    this.playTrack(this.activeTrackIdx, 800, false);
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
    if (this.disposed) return;
    if (document.hidden) {
      this.fadeTimers.forEach((timerId) => window.clearInterval(timerId));
      this.fadeTimers.clear();
      this.tracks.forEach((audio) => audio.pause());
      if (this.ctx && this.ctx.state === 'running') {
        void this.ctx.suspend().catch(() => {});
      }
    } else if (!this.muted && this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      this.playTrack(this.activeTrackIdx, 600, false);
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
