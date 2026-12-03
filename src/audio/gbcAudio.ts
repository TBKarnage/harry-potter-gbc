export type MusicTrackId =
  | 'none'
  | 'title'
  | 'overworld'
  | 'battle'
  | 'boss'
  | 'minigame'
  | 'victory';

export type SfxId =
  | 'cursor'
  | 'confirm'
  | 'cancel'
  | 'cartridgeInsert'
  | 'cartridgeEject'
  | 'gbBootDing'
  | 'chest'
  | 'cardFanfare'
  | 'spellCast'
  | 'spellHit'
  | 'heal'
  | 'flee'
  | 'step'
  | 'defeat';

interface NoteStep {
  lead: number; // MIDI note, 0 = rest
  harm: number; // MIDI note, 0 = rest
  bass: number; // MIDI note, 0 = rest
  perc?: 'tick' | 'kick' | 'snare';
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Magical celesta-inspired music-box melody in E minor (original GBC chiptune arrangement)
const TRACK_PATTERNS: Record<Exclude<MusicTrackId, 'none'>, { bpm: number; steps: NoteStep[] }> = {
  title: {
    bpm: 132,
    steps: [
      { lead: 64, harm: 59, bass: 40 },
      { lead: 0, harm: 64, bass: 0 },
      { lead: 71, harm: 67, bass: 47 },
      { lead: 74, harm: 0, bass: 0 },
      { lead: 73, harm: 66, bass: 42 },
      { lead: 71, harm: 0, bass: 0 },
      { lead: 78, harm: 71, bass: 47 },
      { lead: 76, harm: 67, bass: 52 },
      { lead: 73, harm: 66, bass: 45 },
      { lead: 0, harm: 64, bass: 0 },
      { lead: 71, harm: 67, bass: 40 },
      { lead: 74, harm: 0, bass: 47 },
      { lead: 70, harm: 64, bass: 42 },
      { lead: 0, harm: 61, bass: 0 },
      { lead: 59, harm: 55, bass: 40 },
      { lead: 64, harm: 59, bass: 52 },
    ],
  },
  overworld: {
    bpm: 120,
    steps: [
      { lead: 67, harm: 62, bass: 43, perc: 'kick' },
      { lead: 69, harm: 0, bass: 50 },
      { lead: 71, harm: 67, bass: 55, perc: 'tick' },
      { lead: 74, harm: 66, bass: 50 },
      { lead: 72, harm: 64, bass: 48, perc: 'kick' },
      { lead: 71, harm: 0, bass: 52 },
      { lead: 69, harm: 62, bass: 45, perc: 'tick' },
      { lead: 67, harm: 60, bass: 50 },
      { lead: 64, harm: 59, bass: 40, perc: 'kick' },
      { lead: 67, harm: 0, bass: 47 },
      { lead: 69, harm: 64, bass: 45, perc: 'tick' },
      { lead: 71, harm: 66, bass: 50 },
      { lead: 66, harm: 62, bass: 42, perc: 'kick' },
      { lead: 69, harm: 0, bass: 50 },
      { lead: 67, harm: 62, bass: 43, perc: 'tick' },
      { lead: 0, harm: 59, bass: 38 },
    ],
  },
  battle: {
    bpm: 164,
    steps: [
      { lead: 64, harm: 59, bass: 40, perc: 'kick' },
      { lead: 64, harm: 0, bass: 52, perc: 'tick' },
      { lead: 67, harm: 62, bass: 40, perc: 'snare' },
      { lead: 71, harm: 0, bass: 52, perc: 'tick' },
      { lead: 72, harm: 64, bass: 45, perc: 'kick' },
      { lead: 71, harm: 64, bass: 57, perc: 'tick' },
      { lead: 69, harm: 60, bass: 45, perc: 'snare' },
      { lead: 67, harm: 0, bass: 55, perc: 'tick' },
      { lead: 66, harm: 59, bass: 47, perc: 'kick' },
      { lead: 69, harm: 63, bass: 59, perc: 'tick' },
      { lead: 71, harm: 66, bass: 47, perc: 'snare' },
      { lead: 74, harm: 69, bass: 59, perc: 'tick' },
      { lead: 76, harm: 71, bass: 40, perc: 'kick' },
      { lead: 75, harm: 71, bass: 47, perc: 'tick' },
      { lead: 76, harm: 71, bass: 52, perc: 'snare' },
      { lead: 0, harm: 64, bass: 40, perc: 'tick' },
    ],
  },
  boss: {
    bpm: 178,
    steps: [
      { lead: 62, harm: 57, bass: 38, perc: 'kick' },
      { lead: 63, harm: 58, bass: 50, perc: 'tick' },
      { lead: 62, harm: 57, bass: 38, perc: 'snare' },
      { lead: 69, harm: 62, bass: 50, perc: 'tick' },
      { lead: 68, harm: 62, bass: 38, perc: 'kick' },
      { lead: 65, harm: 59, bass: 44, perc: 'tick' },
      { lead: 62, harm: 56, bass: 38, perc: 'snare' },
      { lead: 58, harm: 53, bass: 46, perc: 'tick' },
      { lead: 67, harm: 61, bass: 37, perc: 'kick' },
      { lead: 69, harm: 64, bass: 49, perc: 'tick' },
      { lead: 70, harm: 64, bass: 37, perc: 'snare' },
      { lead: 74, harm: 67, bass: 49, perc: 'tick' },
      { lead: 73, harm: 69, bass: 45, perc: 'kick' },
      { lead: 70, harm: 64, bass: 43, perc: 'snare' },
      { lead: 69, harm: 61, bass: 45, perc: 'kick' },
      { lead: 62, harm: 57, bass: 38, perc: 'snare' },
    ],
  },
  minigame: {
    bpm: 152,
    steps: [
      { lead: 72, harm: 67, bass: 48, perc: 'kick' },
      { lead: 76, harm: 72, bass: 55, perc: 'tick' },
      { lead: 79, harm: 76, bass: 60, perc: 'snare' },
      { lead: 76, harm: 72, bass: 55, perc: 'tick' },
      { lead: 74, harm: 69, bass: 50, perc: 'kick' },
      { lead: 77, harm: 74, bass: 57, perc: 'tick' },
      { lead: 81, harm: 77, bass: 62, perc: 'snare' },
      { lead: 79, harm: 74, bass: 55, perc: 'tick' },
    ],
  },
  victory: {
    bpm: 148,
    steps: [
      { lead: 72, harm: 64, bass: 48, perc: 'kick' },
      { lead: 76, harm: 67, bass: 55 },
      { lead: 79, harm: 72, bass: 60, perc: 'snare' },
      { lead: 84, harm: 76, bass: 48 },
      { lead: 84, harm: 79, bass: 55, perc: 'tick' },
      { lead: 83, harm: 76, bass: 55 },
      { lead: 84, harm: 79, bass: 60, perc: 'kick' },
      { lead: 0, harm: 72, bass: 48 },
    ],
  },
};

class GbcApuSynth {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private currentTrack: MusicTrackId = 'none';
  private stepIdx = 0;
  private loopTimer: number | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.8;

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (!on) {
      this.stopLoop();
    } else if (this.currentTrack !== 'none') {
      this.startLoop();
    }
  }

  public setVolume(v: number): void {
    this.volume = Math.max(0, Math.min(1, v));
  }

  public getVolume(): number {
    return this.volume;
  }

  public unlock(): void {
    try {
      if (!this.ctx && typeof window !== 'undefined') {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (this.ctx && !this.noiseBuffer) {
        const len = this.ctx.sampleRate * 0.25;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let lfsr = 0x7fff;
        for (let i = 0; i < len; i++) {
          const bit = ((lfsr >> 0) ^ (lfsr >> 1)) & 1;
          lfsr = (lfsr >> 1) | (bit << 14);
          data[i] = (lfsr & 1 ? 1 : -1) * 0.35;
        }
        this.noiseBuffer = buf;
      }
    } catch {
      // Ignore AudioContext blocked errors
    }
  }

  public setTrack(track: MusicTrackId): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIdx = 0;
    this.stopLoop();
    if (track !== 'none' && this.enabled) {
      this.startLoop();
    }
  }

  private stopLoop(): void {
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private startLoop(): void {
    if (typeof window === 'undefined' || this.currentTrack === 'none') return;
    const pattern = TRACK_PATTERNS[this.currentTrack];
    const stepMs = Math.round((60_000 / pattern.bpm) / 2);
    this.stopLoop();
    this.loopTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      if (this.currentTrack === 'none') return;
      const pat = TRACK_PATTERNS[this.currentTrack];
      const step = pat.steps[this.stepIdx % pat.steps.length];
      this.stepIdx = (this.stepIdx + 1) % pat.steps.length;
      const dur = stepMs / 1000;
      if (step.lead > 0) this.playTone('square', midiToFreq(step.lead), dur * 0.85, 0.045);
      if (step.harm > 0) this.playTone('square', midiToFreq(step.harm), dur * 0.75, 0.025);
      if (step.bass > 0) this.playTone('triangle', midiToFreq(step.bass), dur * 0.92, 0.055);
      if (step.perc) this.playPerc(step.perc);
    }, stepMs);
  }

  private playTone(
    type: OscillatorType,
    freq: number,
    durationSec: number,
    peakGain: number,
    freqEnd?: number
  ): void {
    if (!this.enabled || this.volume <= 0.005) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;
    try {
      const scaledGain = Math.max(0.0002, peakGain * this.volume);
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (freqEnd !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(scaledGain, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.01);
    } catch {
      // Ignore audio glitches
    }
  }

  private playPerc(kind: 'tick' | 'kick' | 'snare'): void {
    if (!this.ctx || !this.noiseBuffer || this.ctx.state !== 'running' || this.volume <= 0.005) return;
    try {
      const now = this.ctx.currentTime;
      if (kind === 'kick') {
        this.playTone('triangle', 120, 0.08, 0.06, 42);
        return;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const gain = this.ctx.createGain();
      const dur = kind === 'tick' ? 0.028 : 0.075;
      const vol = Math.max(0.0002, (kind === 'tick' ? 0.018 : 0.036) * this.volume);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      src.connect(gain);
      gain.connect(this.ctx.destination);
      src.start(now);
      src.stop(now + dur);
    } catch {
      // Ignore
    }
  }

  public playSfx(id: SfxId): void {
    if (!this.enabled) return;
    this.unlock();
    if (!this.ctx || this.ctx.state !== 'running') return;

    switch (id) {
      case 'cursor':
        this.playTone('square', 660, 0.04, 0.04);
        break;
      case 'confirm':
        this.playTone('square', 523.25, 0.06, 0.05);
        setTimeout(() => this.playTone('square', 783.99, 0.09, 0.05), 50);
        break;
      case 'cancel':
        this.playTone('square', 440, 0.06, 0.045, 280);
        break;
      case 'step':
        this.playPerc('tick');
        break;
      case 'cartridgeInsert':
        this.playTone('triangle', 180, 0.08, 0.08, 95);
        setTimeout(() => this.playTone('square', 340, 0.05, 0.05), 75);
        break;
      case 'cartridgeEject':
        this.playTone('square', 320, 0.05, 0.05);
        setTimeout(() => this.playTone('triangle', 140, 0.09, 0.07, 220), 55);
        break;
      case 'gbBootDing':
        // Classic two-note Game Boy chime (C6 -> C7)
        this.playTone('square', 1046.5, 0.09, 0.07);
        setTimeout(() => this.playTone('square', 2093.0, 0.42, 0.075), 90);
        break;
      case 'chest':
        [523, 659, 784, 1046].forEach((f, idx) => {
          setTimeout(() => this.playTone('square', f, 0.09, 0.055), idx * 65);
        });
        break;
      case 'cardFanfare':
        [587, 740, 880, 1175, 1480].forEach((f, idx) => {
          setTimeout(() => this.playTone('square', f, 0.11, 0.06), idx * 68);
        });
        break;
      case 'spellCast':
        this.playTone('square', 380, 0.22, 0.06, 1120);
        break;
      case 'spellHit':
        this.playPerc('snare');
        this.playTone('square', 260, 0.16, 0.07, 75);
        break;
      case 'heal':
        [440, 554, 659, 880].forEach((f, idx) => {
          setTimeout(() => this.playTone('triangle', f, 0.1, 0.065), idx * 55);
        });
        break;
      case 'flee':
        this.playTone('square', 620, 0.18, 0.05, 220);
        break;
      case 'defeat':
        [392, 370, 349, 311].forEach((f, idx) => {
          setTimeout(() => this.playTone('square', f, 0.16, 0.055), idx * 120);
        });
        break;
    }
  }
}

export const gbcAudio = new GbcApuSynth();
