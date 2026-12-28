import type {MilitaryCategory} from '@/data/military-systems';

export type SimAudioSlot =
  | 'aircraft'
  | 'drone'
  | 'missile'
  | 'artillery'
  | 'ground'
  | 'radar'
  | 'impact';

export interface AudioSlotStatus {
  slot: SimAudioSlot;
  loaded: boolean;
  clipCount: number;
  labelAr: string;
  labelEn: string;
  creditEn: string;
}

interface AudioSlotConfig {
  files: string[];
  maxDurationSec: number;
  gainScale: number;
  labelAr: string;
  labelEn: string;
  creditEn: string;
}

export const SIM_AUDIO_SLOTS: Record<SimAudioSlot, AudioSlotConfig> = {
  aircraft: {
    files: ['/audio/aircraft-jet-flyby.mp3', '/audio/aircraft-draken-flyby.mp3'],
    maxDurationSec: 6.8,
    gainScale: 0.92,
    labelAr: 'تحليق طائرات مقاتلة',
    labelEn: 'Fighter jet flyby',
    creditEn: 'Mixkit & Wikimedia Commons (Saab J35D Draken, CC BY 4.0)',
  },
  missile: {
    files: ['/audio/missile-launch.mp3', '/audio/missile-ignition.mp3'],
    maxDurationSec: 5.2,
    gainScale: 0.95,
    labelAr: 'إطلاق الصواريخ',
    labelEn: 'Missile launch',
    creditEn: 'Mixkit Free License',
  },
  impact: {
    files: ['/audio/explosion-heavy.mp3', '/audio/explosion-battle.mp3'],
    maxDurationSec: 5.8,
    gainScale: 1.0,
    labelAr: 'انفجار وارتطام',
    labelEn: 'Explosion & impact',
    creditEn: 'Mixkit Free License',
  },
  artillery: {
    files: ['/audio/artillery-shot.mp3'],
    maxDurationSec: 4.6,
    gainScale: 0.95,
    labelAr: 'إطلاق المدفعية',
    labelEn: 'Artillery shot',
    creditEn: 'Mixkit Free License',
  },
  drone: {
    files: ['/audio/drone-rotor.mp3'],
    maxDurationSec: 5.5,
    gainScale: 0.85,
    labelAr: 'تحليق الدرونات',
    labelEn: 'Drone rotor flyover',
    creditEn: 'Mixkit Free License',
  },
  ground: {
    files: ['/audio/ground-engine.mp3'],
    maxDurationSec: 3.8,
    gainScale: 0.78,
    labelAr: 'محركات المركبات المدرعة',
    labelEn: 'Armored vehicle engine',
    creditEn: 'Mixkit Free License',
  },
  radar: {
    files: ['/audio/radar-ping.mp3'],
    maxDurationSec: 1.8,
    gainScale: 0.7,
    labelAr: 'رادار الدفاع الجوي والسفن',
    labelEn: 'Radar & air defense ping',
    creditEn: 'Mixkit Free License',
  },
};

export const AUDIO_SLOT_ORDER: SimAudioSlot[] = [
  'missile',
  'impact',
  'aircraft',
  'artillery',
  'drone',
  'ground',
  'radar',
];

/**
 * Bundled real-recording audio engine for the SAQR Military Simulator.
 * Plays local, pre-trimmed, loudness-normalized MP3 clips stored in `/public/audio/`
 * through a Web Audio DynamicsCompressorNode for punchy, clipping-free overlapping playback.
 * Zero autoplay before user interaction. Zero user upload required.
 */
class SimulatorAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.55;

  private buffers = new Map<SimAudioSlot, AudioBuffer[]>();
  private nextVariantIdx = new Map<SimAudioSlot, number>();
  private preloadStarted = false;
  private preloadPromise: Promise<void> | null = null;
  private loadingSlots = new Set<SimAudioSlot>();

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.02);
    }
  }

  public getSlotStatuses(): AudioSlotStatus[] {
    return AUDIO_SLOT_ORDER.map((slot) => {
      const cfg = SIM_AUDIO_SLOTS[slot];
      const loadedBuffers = this.buffers.get(slot) ?? [];
      return {
        slot,
        loaded: loadedBuffers.length > 0,
        clipCount: cfg.files.length,
        labelAr: cfg.labelAr,
        labelEn: cfg.labelEn,
        creditEn: cfg.creditEn,
      };
    });
  }

  /**
   * Unlocks Web Audio strictly from a user gesture and begins preloading real MP3 clips.
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.16, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime);

        this.compressor.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      if (!this.noiseBuffer && this.ctx) {
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      if (!this.preloadStarted) {
        this.preloadStarted = true;
        this.preloadPromise = this.preloadAll();
      }
    } catch {
      // Audio unavailable in restricted environments
    }
  }

  public async preloadAll(): Promise<void> {
    if (!this.ctx) return;
    await Promise.allSettled(AUDIO_SLOT_ORDER.map((slot) => this.loadSlot(slot)));
  }

  public async ensureReady(): Promise<void> {
    this.unlock();
    if (this.preloadPromise) {
      await this.preloadPromise;
    }
  }

  private resolveUrl(path: string): string {
    const base = typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : '/';
    const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
    return `${normalizedBase}${path.startsWith('/') ? path : `/${path}`}`;
  }

  private async loadSlot(slot: SimAudioSlot): Promise<void> {
    if (!this.ctx || this.loadingSlots.has(slot) || (this.buffers.get(slot)?.length ?? 0) > 0) {
      return;
    }
    this.loadingSlots.add(slot);
    try {
      const cfg = SIM_AUDIO_SLOTS[slot];
      const decoded: AudioBuffer[] = [];
      for (const file of cfg.files) {
        try {
          const res = await fetch(this.resolveUrl(file));
          if (!res.ok) continue;
          const arrayBuf = await res.arrayBuffer();
          const audioBuf = await this.ctx.decodeAudioData(arrayBuf.slice(0));
          decoded.push(audioBuf);
        } catch {
          // Skip individual clip decode error gracefully
        }
      }
      if (decoded.length > 0) {
        this.buffers.set(slot, decoded);
      }
    } finally {
      this.loadingSlots.delete(slot);
    }
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.001 || !this.ctx || this.ctx.state !== 'running') {
      return null;
    }
    return this.ctx;
  }

  private getOutputNode(ctx: AudioContext): AudioNode {
    return this.compressor ?? ctx.destination;
  }

  private playBuffer(ctx: AudioContext, slot: SimAudioSlot, playbackRate = 1): boolean {
    const list = this.buffers.get(slot);
    if (!list || list.length === 0) return false;

    const idx = (this.nextVariantIdx.get(slot) ?? 0) % list.length;
    this.nextVariantIdx.set(slot, idx + 1);
    const buffer = list[idx];
    const cfg = SIM_AUDIO_SLOTS[slot];

    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.playbackRate.setValueAtTime(playbackRate, ctx.currentTime);

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const playDur = Math.min(buffer.duration / playbackRate, cfg.maxDurationSec);
      const peak = Math.max(0.01, cfg.gainScale);
      gain.gain.setValueAtTime(peak, now);
      if (buffer.duration / playbackRate > cfg.maxDurationSec) {
        gain.gain.setValueAtTime(peak, now + Math.max(0.05, playDur - 0.35));
        gain.gain.linearRampToValueAtTime(0.0001, now + playDur);
      }
      src.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      src.start(now);
      src.stop(now + playDur + 0.06);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Plays a specific bundled real sound slot on demand (e.g., from preview buttons).
   */
  public async previewSlot(slot: SimAudioSlot): Promise<boolean> {
    this.unlock();
    if (this.muted) {
      this.setMuted(false);
    }
    await this.loadSlot(slot);
    const ctx = this.getReadyContext();
    if (!ctx) return false;
    return this.playBuffer(ctx, slot, 1);
  }

  private playSlotOrLoadAndPlay(slot: SimAudioSlot, fallback: (ctx: AudioContext) => void): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    if (this.playBuffer(ctx, slot, 0.97 + Math.random() * 0.06)) {
      return;
    }

    // If first clip is still decoding on the very first click, load immediately then play real audio
    if (this.loadingSlots.has(slot)) {
      void this.loadSlot(slot).then(() => {
        const ready = this.getReadyContext();
        if (ready && !this.playBuffer(ready, slot, 1)) {
          fallback(ready);
        }
      });
      return;
    }

    fallback(ctx);
  }

  public playLaunch(category: MilitaryCategory): void {
    if (category === 'aircraft') {
      this.playSlotOrLoadAndPlay('aircraft', (ctx) => this.synthFallbackLaunch(ctx, category));
    } else if (category === 'drone') {
      this.playSlotOrLoadAndPlay('drone', (ctx) => this.synthFallbackLaunch(ctx, category));
    } else if (category === 'missile') {
      this.playSlotOrLoadAndPlay('missile', (ctx) => this.synthFallbackLaunch(ctx, category));
    } else if (category === 'artillery') {
      this.playSlotOrLoadAndPlay('artillery', (ctx) => this.synthFallbackLaunch(ctx, category));
    } else if (category === 'ground') {
      this.playSlotOrLoadAndPlay('ground', (ctx) => this.synthFallbackLaunch(ctx, category));
    } else {
      // air-defense & naval lock/dispatch
      this.playSlotOrLoadAndPlay('radar', (ctx) => this.synthFallbackLaunch(ctx, category));
    }
  }

  public playArrival(category: MilitaryCategory): void {
    if (category === 'missile' || category === 'artillery' || category === 'air-defense') {
      this.playSlotOrLoadAndPlay('impact', (ctx) => this.synthFallbackImpact(ctx));
      return;
    }
    this.playSlotOrLoadAndPlay('radar', (ctx) => {
      const now = ctx.currentTime;
      this.playTone(ctx, now, 'sine', 520, 390, 0.18, 0.14);
      this.playTone(ctx, now + 0.1, 'sine', 680, 680, 0.22, 0.1);
    });
  }

  public playAlert(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    if (this.playBuffer(ctx, 'radar', 1.25)) return;
    const now = ctx.currentTime;
    try {
      this.playTone(ctx, now, 'square', 640, 480, 0.1, 0.12);
      this.playTone(ctx, now + 0.14, 'square', 480, 360, 0.14, 0.12);
    } catch {
      // Ignore
    }
  }

  private synthFallbackLaunch(ctx: AudioContext, category: MilitaryCategory): void {
    const now = ctx.currentTime;
    try {
      if (category === 'aircraft') {
        this.playFilteredNoise(ctx, now, 0.85, 220, 1450, 0.35);
      } else if (category === 'drone') {
        this.playTone(ctx, now, 'sawtooth', 260, 390, 0.45, 0.1);
      } else if (category === 'missile') {
        this.playFilteredNoise(ctx, now, 0.95, 120, 1850, 0.5);
        this.playTone(ctx, now, 'sine', 95, 40, 0.45, 0.22);
      } else if (category === 'artillery') {
        this.playTone(ctx, now, 'sine', 150, 38, 0.32, 0.5);
        this.playFilteredNoise(ctx, now, 0.3, 600, 120, 0.4);
      } else {
        this.playTone(ctx, now, 'sine', 980, 1420, 0.1, 0.16);
      }
    } catch {
      // Ignore
    }
  }

  private synthFallbackImpact(ctx: AudioContext): void {
    const now = ctx.currentTime;
    try {
      this.playTone(ctx, now, 'sine', 120, 26, 0.85, 0.58);
      this.playFilteredNoise(ctx, now, 1.0, 900, 65, 0.52);
    } catch {
      // Ignore
    }
  }

  private playTone(
    ctx: AudioContext,
    startTime: number,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    duration: number,
    gainPeak: number,
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainPeak), startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  private playFilteredNoise(
    ctx: AudioContext,
    startTime: number,
    duration: number,
    startCutoff: number,
    endCutoff: number,
    gainPeak: number,
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(40, startCutoff), startTime);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endCutoff), startTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.001, gainPeak), startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.getOutputNode(ctx));
    src.start(startTime);
    src.stop(startTime + duration + 0.05);
  }
}

export const simulatorAudio = new SimulatorAudioEngine();
