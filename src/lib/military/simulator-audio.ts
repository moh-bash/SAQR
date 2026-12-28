import type {MilitaryCategory} from '@/data/military-systems';

export type SimAudioSlot = 'aircraft' | 'drone' | 'missile' | 'artillery' | 'impact';
export type AudioClipSource = 'synth' | 'wikimedia' | 'custom';

export interface AudioSlotStatus {
  slot: SimAudioSlot;
  source: AudioClipSource;
  label: string;
}

const COMMONS_SEARCH_TERMS: Record<SimAudioSlot, string> = {
  aircraft: 'filetype:audio fighter jet flyby OR F-16 OR jet aircraft',
  drone: 'filetype:audio quadcopter OR drone propeller',
  missile: 'filetype:audio rocket launch OR missile launch',
  artillery: 'filetype:audio cannon OR artillery shot',
  impact: 'filetype:audio explosion boom',
};

/**
 * Hybrid browser audio engine:
 * 1) Attempts real open-licensed recordings from Wikimedia Commons (only on user action).
 * 2) Allows the user to upload their own real MP3/WAV/OGG clips per sound slot (stored locally in memory).
 * 3) Falls back seamlessly to procedural Web Audio synthesis if no real audio clip is loaded.
 * Zero autoplay before user interaction.
 */
class SimulatorAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private muted = false;
  private volume = 0.45;

  private realBuffers = new Map<SimAudioSlot, AudioBuffer>();
  private slotMeta = new Map<SimAudioSlot, {source: AudioClipSource; label: string}>();
  private loadingCommons = false;
  private commonsAttempted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
  }

  public getSlotStatuses(): AudioSlotStatus[] {
    const slots: SimAudioSlot[] = ['aircraft', 'drone', 'missile', 'artillery', 'impact'];
    return slots.map((slot) => {
      const meta = this.slotMeta.get(slot);
      return {
        slot,
        source: meta?.source ?? 'synth',
        label: meta?.label ?? 'Synthesizer',
      };
    });
  }

  /**
   * Unlocks the Web Audio context strictly in response to a user gesture.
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
    } catch {
      // Audio unavailable in restricted environments
    }
  }

  /**
   * Searches Wikimedia Commons API for real public-domain/CC audio recordings
   * and decodes them into Web Audio buffers. Safe, CORS-open, non-blocking.
   */
  public async loadRealCommonsSounds(): Promise<{loaded: SimAudioSlot[]; failed: SimAudioSlot[]}> {
    this.unlock();
    if (this.loadingCommons) {
      return {loaded: [], failed: []};
    }
    this.loadingCommons = true;
    this.commonsAttempted = true;
    const loaded: SimAudioSlot[] = [];
    const failed: SimAudioSlot[] = [];
    const slots: SimAudioSlot[] = ['aircraft', 'drone', 'missile', 'artillery', 'impact'];

    try {
      for (const slot of slots) {
        // Never overwrite user-uploaded custom audio
        if (this.slotMeta.get(slot)?.source === 'custom') continue;
        const ok = await this.fetchAndDecodeCommonsSlot(slot);
        if (ok) {
          loaded.push(slot);
        } else {
          failed.push(slot);
        }
      }
    } finally {
      this.loadingCommons = false;
    }
    return {loaded, failed};
  }

  public hasAttemptedCommons(): boolean {
    return this.commonsAttempted;
  }

  private async fetchAndDecodeCommonsSlot(slot: SimAudioSlot): Promise<boolean> {
    if (!this.ctx) return false;
    try {
      const apiUrl =
        'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*' +
        '&generator=search&gsrnamespace=6&gsrlimit=4' +
        `&gsrsearch=${encodeURIComponent(COMMONS_SEARCH_TERMS[slot])}` +
        '&prop=imageinfo&iiprop=url|mime|size';
      const res = await fetch(apiUrl, {mode: 'cors'});
      if (!res.ok) return false;
      const json = (await res.json()) as {
        query?: {
          pages?: Record<
            string,
            {title?: string; imageinfo?: Array<{url?: string; mime?: string; size?: number}>}
          >;
        };
      };
      const pages = Object.values(json.query?.pages ?? {});
      const candidate = pages
        .map((p) => ({title: p.title ?? '', info: p.imageinfo?.[0]}))
        .find(
          (item) =>
            item.info?.url &&
            /^https:\/\//.test(item.info.url) &&
            (item.info.mime === 'audio/mpeg' ||
              item.info.mime === 'audio/wav' ||
              item.info.mime === 'audio/x-wav' ||
              item.info.mime === 'audio/ogg') &&
            (item.info.size ?? 0) > 4000 &&
            (item.info.size ?? 0) < 3_500_000,
        );
      if (!candidate?.info?.url) return false;

      const audioRes = await fetch(candidate.info.url, {mode: 'cors'});
      if (!audioRes.ok) return false;
      const arrayBuf = await audioRes.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(arrayBuf.slice(0));
      this.realBuffers.set(slot, decoded);
      this.slotMeta.set(slot, {
        source: 'wikimedia',
        label: candidate.title.replace(/^File:/, '').slice(0, 32),
      });
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Lets the user supply their own real MP3/WAV/OGG audio clip for any sound slot.
   * Processed 100% locally in the browser — never uploaded to any server.
   */
  public async setCustomAudioFile(slot: SimAudioSlot, file: File): Promise<boolean> {
    this.unlock();
    if (!this.ctx) return false;
    try {
      const arrayBuf = await file.arrayBuffer();
      const decoded = await this.ctx.decodeAudioData(arrayBuf.slice(0));
      this.realBuffers.set(slot, decoded);
      this.slotMeta.set(slot, {
        source: 'custom',
        label: file.name.slice(0, 28),
      });
      return true;
    } catch {
      return false;
    }
  }

  public clearSlotAudio(slot: SimAudioSlot): void {
    this.realBuffers.delete(slot);
    this.slotMeta.delete(slot);
  }

  private getReadyContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.001 || !this.ctx || this.ctx.state !== 'running') {
      return null;
    }
    return this.ctx;
  }

  private playRealBuffer(ctx: AudioContext, slot: SimAudioSlot, maxDurationSec = 4.2): boolean {
    const buffer = this.realBuffers.get(slot);
    if (!buffer) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const playDur = Math.min(buffer.duration, maxDurationSec);
      gain.gain.setValueAtTime(Math.max(0.01, this.volume * 0.8), now);
      if (buffer.duration > maxDurationSec) {
        gain.gain.setValueAtTime(Math.max(0.01, this.volume * 0.8), now + playDur - 0.35);
        gain.gain.linearRampToValueAtTime(0.0001, now + playDur);
      }
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + playDur + 0.05);
      return true;
    } catch {
      return false;
    }
  }

  public playLaunch(category: MilitaryCategory): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    // Prefer real audio clip when loaded for this category
    if (
      (category === 'aircraft' && this.playRealBuffer(ctx, 'aircraft', 4.0)) ||
      (category === 'drone' && this.playRealBuffer(ctx, 'drone', 3.5)) ||
      (category === 'missile' && this.playRealBuffer(ctx, 'missile', 4.0)) ||
      (category === 'artillery' && this.playRealBuffer(ctx, 'artillery', 2.8))
    ) {
      return;
    }

    const now = ctx.currentTime;
    const v = this.volume;

    try {
      if (category === 'aircraft') {
        this.playFilteredNoise(ctx, now, 0.85, 220, 1450, 0.3 * v);
        this.playTone(ctx, now, 'sawtooth', 140, 320, 0.45, 0.06 * v);
      } else if (category === 'drone') {
        // High-frequency quadcopter/UAV motor hum
        this.playTone(ctx, now, 'sawtooth', 260, 390, 0.5, 0.08 * v);
        this.playTone(ctx, now, 'triangle', 520, 620, 0.48, 0.05 * v);
      } else if (category === 'missile') {
        this.playFilteredNoise(ctx, now, 0.95, 120, 1850, 0.46 * v);
        this.playTone(ctx, now, 'sine', 95, 40, 0.45, 0.2 * v);
      } else if (category === 'artillery') {
        this.playTone(ctx, now, 'sine', 150, 38, 0.32, 0.48 * v);
        this.playFilteredNoise(ctx, now, 0.3, 600, 120, 0.35 * v);
      } else if (category === 'naval') {
        this.playTone(ctx, now, 'triangle', 110, 108, 0.65, 0.22 * v);
        this.playTone(ctx, now + 0.12, 'sine', 1240, 1220, 0.28, 0.08 * v);
      } else if (category === 'air-defense') {
        this.playTone(ctx, now, 'sine', 980, 1420, 0.09, 0.12 * v);
        this.playTone(ctx, now + 0.11, 'sine', 1420, 1760, 0.1, 0.1 * v);
      } else {
        this.playTone(ctx, now, 'sawtooth', 62, 92, 0.4, 0.14 * v);
        this.playFilteredNoise(ctx, now, 0.35, 180, 90, 0.12 * v);
      }
    } catch {
      // Ignore scheduling errors
    }
  }

  public playArrival(category: MilitaryCategory): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;

    if (
      (category === 'missile' || category === 'artillery') &&
      this.playRealBuffer(ctx, 'impact', 3.8)
    ) {
      return;
    }

    const now = ctx.currentTime;
    const v = this.volume;

    try {
      if (category === 'missile' || category === 'artillery') {
        this.playTone(ctx, now, 'sine', 120, 26, 0.85, 0.52 * v);
        this.playFilteredNoise(ctx, now, 1.0, 900, 65, 0.48 * v);
      } else if (category === 'air-defense') {
        this.playFilteredNoise(ctx, now, 0.45, 2200, 240, 0.3 * v);
        this.playTone(ctx, now, 'triangle', 480, 120, 0.28, 0.18 * v);
      } else {
        this.playTone(ctx, now, 'sine', 520, 390, 0.18, 0.14 * v);
        this.playTone(ctx, now + 0.1, 'sine', 680, 680, 0.22, 0.1 * v);
      }
    } catch {
      // Ignore scheduling errors
    }
  }

  public playAlert(): void {
    const ctx = this.getReadyContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const v = this.volume;
    try {
      this.playTone(ctx, now, 'square', 640, 480, 0.1, 0.08 * v);
      this.playTone(ctx, now + 0.14, 'square', 480, 360, 0.14, 0.08 * v);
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
    gain.connect(ctx.destination);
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
    gain.connect(ctx.destination);
    src.start(startTime);
    src.stop(startTime + duration + 0.05);
  }
}

export const simulatorAudio = new SimulatorAudioEngine();
