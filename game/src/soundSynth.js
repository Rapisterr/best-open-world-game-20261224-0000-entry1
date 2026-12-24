// All sound is synthesized with WebAudio — no audio files, nothing fetched.
// A soft pentatonic pad drifts under the vale, and every action (pickup,
// lantern, bell, hoofbeat) has its own small voice. Starts only after the
// first user gesture, as browsers require; M in the help toggles it (key N).

export class ValeSounds {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.padTimer = 0;
    this.chordIndex = 0;
  }

  ensureStarted() {
    if (this.ctx || !this.enabled) return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) this.master.gain.value = this.enabled ? 0.5 : 0;
    if (this.enabled) this.ensureStarted();
    return this.enabled;
  }

  tone(freq, { type = 'sine', dur = 0.4, gain = 0.12, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  pickup() { this.tone(880, { dur: 0.18, gain: 0.1 }); this.tone(1318, { dur: 0.28, gain: 0.08, delay: 0.07 }); }
  coin() { this.tone(1568, { type: 'triangle', dur: 0.12, gain: 0.07 }); this.tone(2093, { type: 'triangle', dur: 0.2, gain: 0.06, delay: 0.05 }); }
  lanternLit() { this.tone(523, { dur: 0.6, gain: 0.1 }); this.tone(784, { dur: 0.8, gain: 0.08, delay: 0.12 }); this.tone(1046, { dur: 1, gain: 0.06, delay: 0.24 }); }
  questDone() { [392, 523, 659, 784].forEach((f, i) => this.tone(f, { type: 'triangle', dur: 0.7, gain: 0.1, delay: i * 0.13 })); }
  bell() {
    this.tone(196, { dur: 3.2, gain: 0.22 });
    this.tone(294, { dur: 2.6, gain: 0.12, delay: 0.02 });
    this.tone(392, { dur: 2, gain: 0.08, delay: 0.04 });
    this.tone(587, { dur: 1.4, gain: 0.05, delay: 0.06 });
  }
  swing() { this.tone(720, { type: 'sawtooth', dur: 0.14, gain: 0.03, slideTo: 240 }); }
  wispHit() { this.tone(1180, { type: 'square', dur: 0.16, gain: 0.05, slideTo: 320 }); }
  hurt() { this.tone(220, { type: 'triangle', dur: 0.25, gain: 0.12, slideTo: 160 }); }
  hoofbeat() { this.tone(96, { type: 'sine', dur: 0.09, gain: 0.05, slideTo: 64 }); }
  splash() { this.tone(420, { type: 'sine', dur: 0.22, gain: 0.04, slideTo: 180 }); }
  dialogue() { this.tone(660, { type: 'triangle', dur: 0.1, gain: 0.05 }); }
  mount() { this.tone(440, { type: 'triangle', dur: 0.2, gain: 0.08 }); this.tone(587, { type: 'triangle', dur: 0.3, gain: 0.08, delay: 0.1 }); }

  // The ambient pad: slow chords that follow the time of day — brighter at
  // noon, lower and sparser at night.
  updateAmbient(dt, daylight) {
    if (!this.ctx || !this.enabled) return;
    this.padTimer -= dt;
    if (this.padTimer > 0) return;
    this.padTimer = 4.5;
    const dayChords = [[261, 329, 392], [220, 261, 329], [174, 220, 261], [196, 246, 293]];
    const nightChords = [[196, 246, 293], [164, 196, 246], [146, 220, 293], [174, 220, 261]];
    const chords = daylight > 0.45 ? dayChords : nightChords;
    const chord = chords[this.chordIndex % chords.length];
    this.chordIndex += 1;
    chord.forEach((f, i) => this.tone(f, { dur: 5.2, gain: 0.028, delay: i * 0.35 }));
    if (daylight > 0.7 && Math.random() < 0.6) {
      // A distant bird, two quick chirps.
      const base = 2100 + Math.random() * 700;
      this.tone(base, { dur: 0.09, gain: 0.02, slideTo: base * 1.25, delay: 1.2 });
      this.tone(base * 1.1, { dur: 0.09, gain: 0.018, slideTo: base * 0.9, delay: 1.38 });
    }
  }
}
