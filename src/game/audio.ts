import { ChristmasTrackId } from './types';

interface TrackScore {
  stepMs: number;
  lead: number[];
  bass: number[];
}

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sfxEnabled = true;
  private musicEnabled = true;
  private musicTrack: ChristmasTrackId = 'jingle_bells';
  private musicTimer: number | null = null;
  private musicStep = 0;
  private isPlayingMusic = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (muted) {
      this.stopMusic();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setSfxEnabled(enabled: boolean) {
    this.sfxEnabled = enabled;
  }

  public setMusicEnabled(enabled: boolean) {
    this.musicEnabled = enabled;
    if (!enabled) {
      this.stopMusic();
    }
  }

  public setMusicTrack(track: ChristmasTrackId) {
    if (this.musicTrack === track) return;
    this.musicTrack = track;
    if (this.isPlayingMusic) {
      this.startMusic(true);
    }
  }

  public previewTrack(track: ChristmasTrackId) {
    const ctx = this.ensureContext('music');
    if (!ctx) return;
    const score = this.getTrackScore(track);
    const notes = score.lead.filter((n) => n > 0).slice(0, 5);
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const t = now + i * 0.11;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.04, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);
    });
  }

  private ensureContext(channel: 'sfx' | 'music' | 'any' = 'sfx'): AudioContext | null {
    if (this.muted) return null;
    if (channel === 'sfx' && !this.sfxEnabled) return null;
    if (channel === 'music' && !this.musicEnabled) return null;

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext('any');
  }

  public playCoin(combo = 0) {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const semitone = Math.min(combo, 12);
    const freq = 987.77 * Math.pow(2, semitone / 24);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.48, now + 0.055);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playLaneSwitch() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.05);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playJump(superBoots = false) {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(superBoots ? 260 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(superBoots ? 740 : 520, now + 0.16);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playRoll() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(210, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);

    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playPowerup() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.055;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playBoardActivate() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.22);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  public playBoardBreak() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.28;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.08));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
  }

  public playWhistle() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(2450, now);
    lfo.frequency.setValueAtTime(34, now);
    lfoGain.gain.setValueAtTime(170, now);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.03);
    gain.gain.setValueAtTime(0.1, now + 0.24);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 0.35);
    lfo.stop(now + 0.35);
  }

  public playStumble() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    // Thud + dog bark
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.16);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.19);

    // Quick double bark
    [0.12, 0.26].forEach((delay) => {
      const bOsc = ctx.createOscillator();
      const bGain = ctx.createGain();
      bOsc.type = 'sawtooth';
      bOsc.frequency.setValueAtTime(420, now + delay);
      bOsc.frequency.exponentialRampToValueAtTime(240, now + delay + 0.08);
      bGain.gain.setValueAtTime(0.08, now + delay);
      bGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.09);
      bOsc.connect(bGain);
      bGain.connect(ctx.destination);
      bOsc.start(now + delay);
      bOsc.stop(now + delay + 0.1);
    });
  }

  public playCrash() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.35);
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  public playKeyOrBox() {
    const ctx = this.ensureContext('sfx');
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1174.66, 1396.91, 1760].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.045;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  private getTrackScore(track: ChristmasTrackId): TrackScore {
    const G4 = 392.0;
    const A4 = 440.0;
    const B4 = 493.88;
    const C5 = 523.25;
    const D5 = 587.33;
    const E5 = 659.25;
    const F5 = 698.46;
    const G5 = 783.99;
    const A5 = 880.0;
    const B5 = 987.77;
    const C6 = 1046.5;

    const F2 = 87.31;
    const G2 = 98.0;
    const A2 = 110.0;
    const C3 = 130.81;
    const D3 = 146.83;
    const E3 = 164.81;
    const F3 = 174.61;
    const G3 = 196.0;

    if (track === 'merry_christmas') {
      // "We Wish You a Merry Christmas" (Traditional, public domain) in C major
      return {
        stepMs: 170,
        lead: [
          G4, 0,
          C5, 0, C5, D5, C5, B4, A4, 0, A4, 0, A4, 0,
          D5, 0, D5, E5, D5, C5, B4, 0, G4, 0, G4, 0,
          E5, 0, E5, F5, E5, D5, C5, 0, A4, 0, G4, G4,
          A4, 0, D5, 0, B4, 0, C5, 0, 0, 0,
          G4, 0,
          C5, 0, C5, 0, C5, 0, B4, 0, 0, 0, B4, 0,
          C5, 0, B4, 0, A4, 0, G4, 0, 0, 0, D5, 0,
          E5, 0, D5, D5, C5, C5, G5, 0, G4, 0, G4, G4,
          A4, 0, D5, 0, B4, 0, C5, 0, 0, 0,
        ],
        bass: [
          G2, 0,
          C3, 0, 0, 0, 0, 0, F2, 0, 0, 0, 0, 0,
          G2, 0, 0, 0, 0, 0, G2, 0, 0, 0, 0, 0,
          A2, 0, 0, 0, 0, 0, F2, 0, 0, 0, 0, 0,
          F2, 0, G2, 0, G2, 0, C3, 0, 0, 0,
          G2, 0,
          C3, 0, 0, 0, C3, 0, G2, 0, 0, 0, G2, 0,
          A2, 0, E3, 0, F3, 0, C3, 0, 0, 0, G2, 0,
          C3, 0, G2, 0, A2, 0, E3, 0, G2, 0, 0, 0,
          F2, 0, G2, 0, G2, 0, C3, 0, 0, 0,
        ],
      };
    }

    if (track === 'deck_the_halls') {
      // "Deck the Halls" (Traditional Welsh carol, public domain) in C major
      return {
        stepMs: 150,
        lead: [
          G5, 0, 0, F5, E5, 0, D5, 0, C5, 0, D5, 0, E5, 0, C5, 0,
          D5, E5, F5, D5, E5, 0, 0, D5, C5, 0, B4, 0, C5, 0, 0, 0,
          G5, 0, 0, F5, E5, 0, D5, 0, C5, 0, D5, 0, E5, 0, C5, 0,
          D5, E5, F5, D5, E5, 0, 0, D5, C5, 0, B4, 0, C5, 0, 0, 0,
          D5, 0, 0, E5, F5, 0, D5, 0, E5, 0, 0, F5, G5, 0, D5, 0,
          E5, F5, G5, 0, A5, B5, C6, 0, B5, 0, A5, 0, G5, 0, 0, 0,
          G5, 0, 0, F5, E5, 0, D5, 0, C5, 0, D5, 0, E5, 0, C5, 0,
          A5, A5, A5, A5, G5, 0, 0, F5, E5, 0, D5, 0, C5, 0, 0, 0,
        ],
        bass: [
          C3, 0, 0, 0, G2, 0, 0, 0, C3, 0, G2, 0, C3, 0, 0, 0,
          F2, 0, G2, 0, C3, 0, G2, 0, C3, 0, G2, 0, C3, 0, 0, 0,
          C3, 0, 0, 0, G2, 0, 0, 0, C3, 0, G2, 0, C3, 0, 0, 0,
          F2, 0, G2, 0, C3, 0, G2, 0, C3, 0, G2, 0, C3, 0, 0, 0,
          G2, 0, 0, 0, D3, 0, G2, 0, C3, 0, 0, 0, G2, 0, 0, 0,
          C3, 0, E3, 0, F3, 0, C3, 0, G2, 0, D3, 0, G2, 0, 0, 0,
          C3, 0, 0, 0, G2, 0, 0, 0, C3, 0, G2, 0, C3, 0, 0, 0,
          F2, 0, 0, 0, C3, 0, G2, 0, C3, 0, G2, 0, C3, 0, 0, 0,
        ],
      };
    }

    // Default: "Jingle Bells" (James Lord Pierpont, 1857, public domain) in C major
    return {
      stepMs: 160,
      lead: [
        E5, 0, E5, 0, E5, 0, 0, 0,
        E5, 0, E5, 0, E5, 0, 0, 0,
        E5, 0, G5, 0, C5, 0, D5, 0,
        E5, 0, 0, 0, 0, 0, 0, 0,
        F5, 0, F5, 0, F5, 0, F5, 0,
        F5, 0, E5, 0, E5, 0, E5, E5,
        E5, 0, D5, 0, D5, 0, E5, 0,
        D5, 0, 0, 0, G5, 0, 0, 0,
        E5, 0, E5, 0, E5, 0, 0, 0,
        E5, 0, E5, 0, E5, 0, 0, 0,
        E5, 0, G5, 0, C5, 0, D5, 0,
        E5, 0, 0, 0, 0, 0, 0, 0,
        F5, 0, F5, 0, F5, 0, F5, 0,
        F5, 0, E5, 0, E5, 0, E5, E5,
        G5, 0, G5, 0, F5, 0, D5, 0,
        C5, 0, 0, 0, 0, 0, 0, 0,
      ],
      bass: [
        C3, 0, 0, 0, G2, 0, 0, 0,
        C3, 0, 0, 0, G2, 0, 0, 0,
        C3, 0, G2, 0, C3, 0, G2, 0,
        C3, 0, G2, 0, C3, 0, 0, 0,
        F2, 0, 0, 0, C3, 0, 0, 0,
        C3, 0, 0, 0, G2, 0, 0, 0,
        G2, 0, 0, 0, G2, 0, 0, 0,
        G2, 0, 0, 0, G2, 0, 0, 0,
        C3, 0, 0, 0, G2, 0, 0, 0,
        C3, 0, 0, 0, G2, 0, 0, 0,
        C3, 0, G2, 0, C3, 0, G2, 0,
        C3, 0, G2, 0, C3, 0, 0, 0,
        F2, 0, 0, 0, C3, 0, 0, 0,
        C3, 0, 0, 0, G2, 0, 0, 0,
        G2, 0, 0, 0, G2, 0, 0, 0,
        C3, 0, 0, 0, C3, 0, 0, 0,
      ],
    };
  }

  public startMusic(restart = false) {
    if (restart) {
      this.stopMusic();
      this.musicStep = 0;
    }
    if (this.muted || !this.musicEnabled || this.isPlayingMusic) return;
    const ctx = this.ensureContext('music');
    if (!ctx) return;
    this.isPlayingMusic = true;

    const { stepMs, lead: leadPattern, bass: bassPattern } = this.getTrackScore(this.musicTrack);

    this.musicTimer = window.setInterval(() => {
      if (this.muted || !this.musicEnabled || !this.isPlayingMusic) return;
      const c = this.ensureContext('music');
      if (!c) return;
      const now = c.currentTime;
      const idx = this.musicStep % leadPattern.length;
      const bass = bassPattern[idx];
      const lead = leadPattern[idx];

      // Warm Christmas triangle bass
      if (bass > 0) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bass, now);
        g.gain.setValueAtTime(0.04, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(g);
        g.connect(c.destination);
        osc.start(now);
        osc.stop(now + 0.25);
      }

      // Bright festive bell chime melody + subtle harmonic shimmer
      if (lead > 0) {
        const osc = c.createOscillator();
        const overtone = c.createOscillator();
        const g = c.createGain();
        const og = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(lead, now);
        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(lead * 2, now);

        g.gain.setValueAtTime(0.036, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
        og.gain.setValueAtTime(0.01, now);
        og.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

        osc.connect(g);
        g.connect(c.destination);
        overtone.connect(og);
        og.connect(c.destination);
        osc.start(now);
        overtone.start(now);
        osc.stop(now + 0.23);
        overtone.stop(now + 0.15);
      }

      // Sleigh bell jingle shimmer on quarter/off-beats
      if (idx % 2 === 0) {
        const bell = c.createOscillator();
        const bg = c.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(idx % 4 === 0 ? 3520 : 4186, now);
        bg.gain.setValueAtTime(idx % 4 === 0 ? 0.008 : 0.005, now);
        bg.gain.exponentialRampToValueAtTime(0.0005, now + 0.06);
        bell.connect(bg);
        bg.connect(c.destination);
        bell.start(now);
        bell.stop(now + 0.065);
      }

      this.musicStep++;
    }, stepMs);
  }

  public stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
