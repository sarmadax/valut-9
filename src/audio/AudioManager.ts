import type { AlarmLevel, CoreEventMap, EventBus } from '../core/events';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private unlocked = false;
  private musicVolume = 0.65;
  private sfxVolume = 0.8;
  private currentAlarmLevel: AlarmLevel = 0;
  private musicTimerId: number | null = null;
  private beatStep = 0;
  private playingMusic = false;
  private unsubs: Array<() => void> = [];
  private lastStepSoundTime = 0;

  public unlock(): void {
    if (this.unlocked || typeof window === 'undefined') return;
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;

    if (!this.ctx) {
      this.ctx = new Ctx();
      this.sfxGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume;
      this.musicGain.gain.value = this.musicVolume * 0.25;
      this.sfxGain.connect(this.ctx.destination);
      this.musicGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    this.unlocked = true;
    if (this.playingMusic && this.musicTimerId === null) {
      this.startMusicLoop();
    }
  }

  public setVolumes(music: number, sfx: number): void {
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfx));
    if (this.ctx && this.sfxGain && this.musicGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx.currentTime, 0.03);
      this.musicGain.gain.setTargetAtTime(this.musicVolume * 0.25, this.ctx.currentTime, 0.05);
    }
  }

  public bindWorldBus(bus: EventBus<CoreEventMap>): () => void {
    this.unbindWorldBus();
    this.unsubs = [
      bus.on('noise.emitted', (ev) => {
        if (ev.source.startsWith('player_')) {
          const now = performance.now();
          if (now - this.lastStepSoundTime > 180) {
            this.lastStepSoundTime = now;
            this.playTone(ev.source === 'player_run' ? 140 : 110, 0.05, 'triangle', 0.14);
          }
        } else if (ev.source === 'tool_decoy') {
          // Metallic acoustic coin clink with realistic rapid bounces
          this.playTone(1580, 0.08, 'sine', 0.28);
          this.playTone(2120, 0.06, 'triangle', 0.2, 0.045);
          this.playTone(1440, 0.09, 'sine', 0.16, 0.11);
        }
      }),
      bus.on('player.closet', () => {
        this.playTone(180, 0.1, 'square', 0.12);
      }),
      bus.on('item.collected', (ev) => {
        if (ev.itemType === 'loot') {
          this.playTone(660, 0.09, 'sine', 0.25);
          this.playTone(880, 0.12, 'sine', 0.22, 0.07);
        } else {
          this.playTone(520, 0.09, 'triangle', 0.26);
          this.playTone(780, 0.14, 'triangle', 0.24, 0.08);
        }
      }),
      bus.on('door.opened', () => {
        this.playTone(220, 0.12, 'sawtooth', 0.15);
      }),
      bus.on('vault.opened', () => {
        this.playTone(220, 0.18, 'triangle', 0.28);
        this.playTone(330, 0.2, 'triangle', 0.28, 0.1);
        this.playTone(440, 0.35, 'sine', 0.32, 0.22);
      }),
      bus.on('guard.state', (ev) => {
        if (ev.state === 'Suspicious') {
          this.playTone(420, 0.11, 'sine', 0.2);
        } else if (ev.state === 'Chase') {
          this.playTone(580, 0.15, 'sawtooth', 0.22);
        }
      }),
      bus.on('guard.radio', () => {
        this.playTone(1100, 0.07, 'square', 0.16);
        this.playTone(900, 0.09, 'square', 0.16, 0.08);
      }),
      bus.on('laser.warning', () => {
        this.playTone(740, 0.08, 'sine', 0.18);
      }),
      bus.on('tool.used', (ev) => {
        if (ev.tool === 'emp') {
          // Low electromagnetic thump + high-voltage plasma discharge chirp
          this.playTone(115, 0.26, 'triangle', 0.34);
          this.playTone(860, 0.12, 'sawtooth', 0.22, 0.02);
          this.playTone(310, 0.22, 'sawtooth', 0.2, 0.08);
        } else if (ev.tool === 'scanner') {
          // Dual-stage tactical sonar sweep ping
          this.playTone(640, 0.16, 'sine', 0.24);
          this.playTone(960, 0.18, 'sine', 0.2, 0.09);
          this.playTone(1280, 0.14, 'sine', 0.1, 0.22);
        } else if (ev.tool === 'neutralizer') {
          this.playTone(720, 0.07, 'triangle', 0.28);
          this.playTone(210, 0.12, 'sawtooth', 0.24, 0.02);
        } else if (ev.tool === 'demolition') {
          this.playTone(880, 0.12, 'square', 0.24);
          this.playTone(660, 0.16, 'square', 0.22, 0.12);
        }
      }),
      bus.on('guard.neutralized', () => {
        this.playTone(320, 0.14, 'triangle', 0.24);
      }),
      bus.on('facility.explosion', () => {
        this.playTone(92, 0.25, 'sawtooth', 0.26);
        this.playTone(64, 0.3, 'triangle', 0.28, 0.05);
      }),
      bus.on('alarm.changed', (ev) => {
        this.currentAlarmLevel = ev.level;
        if (ev.level >= 3) {
          this.playTone(480, 0.16, 'sawtooth', 0.25);
        }
      }),
    ];
    return () => this.unbindWorldBus();
  }

  public unbindWorldBus(): void {
    for (const u of this.unsubs) u();
    this.unsubs = [];
  }

  public playUiConfirm(): void {
    this.unlock();
    this.playTone(540, 0.07, 'sine', 0.2);
    this.playTone(720, 0.09, 'sine', 0.18, 0.05);
  }

  public playUiCancel(): void {
    this.unlock();
    this.playTone(320, 0.08, 'triangle', 0.18);
  }

  public playStarChime(starIdx: number): void {
    this.unlock();
    const notes = [523.25, 659.25, 783.99];
    this.playTone(notes[starIdx % 3], 0.22, 'sine', 0.26);
  }

  public startMusic(): void {
    this.playingMusic = true;
    this.currentAlarmLevel = 0;
    if (this.unlocked && this.musicTimerId === null) {
      this.startMusicLoop();
    }
  }

  public stopMusic(): void {
    this.playingMusic = false;
    if (this.musicTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.musicTimerId);
      this.musicTimerId = null;
    }
  }

  private startMusicLoop(): void {
    if (typeof window === 'undefined' || this.musicTimerId !== null) return;
    // 90 BPM 16th-note clock (~166.67ms per step) with 3 adaptive layers (Calm, Suspicious, Chase)
    const stepMs = (60 / 90 / 4) * 1000;
    const bassPattern = [55, 0, 55, 0, 65.41, 0, 49, 0, 55, 0, 73.42, 0, 65.41, 0, 49, 0];
    const arpPattern = [220, 0, 261.63, 329.63, 220, 0, 293.66, 0, 246.94, 0, 329.63, 392, 261.63, 0, 246.94, 0];

    this.musicTimerId = window.setInterval(() => {
      if (!this.playingMusic || !this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
      if (this.musicVolume <= 0.01) return;

      const idx = this.beatStep % 16;
      this.beatStep += 1;

      // Layer 0: Calm Blueprint Noir sub-bass + sparse synth
      const bassFreq = bassPattern[idx];
      if (bassFreq > 0) {
        this.playMusicNote(bassFreq, 0.14, 'triangle', 0.35);
      }
      const arpFreq = arpPattern[idx];
      if (arpFreq > 0 && (this.currentAlarmLevel === 0 || idx % 4 === 0)) {
        this.playMusicNote(arpFreq, 0.11, 'sine', 0.18);
      }

      // Layer 1: Suspicious pulse (Alarm 1+)
      if (this.currentAlarmLevel >= 1 && idx % 2 === 0) {
        this.playMusicNote(880, 0.03, 'triangle', 0.12);
      }

      // Layer 2: Chase brass/saw (Alarm 2+)
      if (this.currentAlarmLevel >= 2 && idx % 4 === 0) {
        this.playMusicNote(bassFreq > 0 ? bassFreq * 2 : 110, 0.18, 'sawtooth', 0.25);
      }
    }, stepMs);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0,
  ): void {
    if (!this.ctx || !this.sfxGain || this.sfxVolume <= 0.01) return;
    const now = this.ctx.currentTime + delaySec;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  private playMusicNote(freq: number, durationSec: number, type: OscillatorType, volume: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public dispose(): void {
    this.stopMusic();
    this.unbindWorldBus();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
