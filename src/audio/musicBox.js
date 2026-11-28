/**
 * Romantic Web Audio API Chime & Music Box Synthesizer
 * Zero external MP3 dependencies — works offline & reliably across mobile/desktop.
 */

const MELODY_NOTES = [
  // Gentle romantic Fmaj7 -> Dm7 -> Bbmaj7 -> Csus4 progression (frequencies in Hz)
  { freq: 349.23, dur: 1.6, pad: [174.61, 220.0, 261.63, 329.63] }, // F4
  { freq: 440.0, dur: 0.9, pad: null }, // A4
  { freq: 523.25, dur: 1.1, pad: null }, // C5
  { freq: 659.25, dur: 1.5, pad: null }, // E5

  { freq: 587.33, dur: 1.4, pad: [146.83, 220.0, 261.63, 349.23] }, // D5
  { freq: 523.25, dur: 0.9, pad: null }, // C5
  { freq: 440.0, dur: 1.1, pad: null }, // A4
  { freq: 392.0, dur: 1.3, pad: null }, // G4

  { freq: 466.16, dur: 1.5, pad: [116.54, 174.61, 220.0, 293.66] }, // Bb4
  { freq: 523.25, dur: 0.9, pad: null }, // C5
  { freq: 587.33, dur: 1.1, pad: null }, // D5
  { freq: 698.46, dur: 1.6, pad: null }, // F5

  { freq: 659.25, dur: 1.3, pad: [130.81, 196.0, 261.63, 349.23] }, // E5
  { freq: 523.25, dur: 0.9, pad: null }, // C5
  { freq: 440.0, dur: 1.0, pad: null }, // A4
  { freq: 392.0, dur: 1.7, pad: null }, // G4
];

class RomanticMusicBox {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.stepIndex = 0;
    this.timerId = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  _playChime(freq, duration) {
    if (!this.ctx || !this.isPlaying) return;
    const now = this.ctx.currentTime;

    // Warm bell-like fundamental + soft octave harmonic
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const noteGain = this.ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2, now);

    const osc2Gain = this.ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.14, now);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.exponentialRampToValueAtTime(0.22, now + 0.04);
    noteGain.gain.exponentialRampToValueAtTime(0.0008, now + duration + 0.9);

    osc1.connect(noteGain);
    osc2.connect(osc2Gain);
    osc2Gain.connect(noteGain);
    noteGain.connect(this.masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 1.0);
    osc2.stop(now + duration + 1.0);
  }

  _playWarmPad(freqs) {
    if (!this.ctx || !this.isPlaying || !freqs) return;
    const now = this.ctx.currentTime;

    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const padGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now);

      padGain.gain.setValueAtTime(0.0001, now);
      padGain.gain.linearRampToValueAtTime(0.042, now + 0.9);
      padGain.gain.linearRampToValueAtTime(0.0001, now + 4.8);

      osc.connect(padGain);
      padGain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + 5.0);
    });
  }

  _scheduleNext() {
    if (!this.isPlaying) return;
    const step = MELODY_NOTES[this.stepIndex];
    this._playChime(step.freq, step.dur);
    if (step.pad) {
      this._playWarmPad(step.pad);
    }

    this.stepIndex = (this.stepIndex + 1) % MELODY_NOTES.length;
    this.timerId = window.setTimeout(() => this._scheduleNext(), step.dur * 680);
  }

  start() {
    this._ensureContext();
    if (this.isPlaying) return;
    this.isPlaying = true;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(this.masterGain.gain.value, 0.0001), now);
    this.masterGain.gain.linearRampToValueAtTime(0.45, now + 1.2);
    this._scheduleNext();
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.5);
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  /** Play a delicate sparkle arpeggio on celebration / flower bloom */
  playSparkleBurst() {
    if (!this.isPlaying) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => {
        if (this.isPlaying) this._playChime(n, 0.65);
      }, idx * 75);
    });
  }
}

export const musicBox = new RomanticMusicBox();
