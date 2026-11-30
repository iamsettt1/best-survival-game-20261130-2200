// Emberfall Vale — synthesized sound. Every effect is a short WebAudio
// oscillator or noise burst built at run time: no audio files, no network, and
// nothing to load. Sounds stay muted until the player first interacts, as the
// browser requires.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, gain, lowpass) {
    const c = ensure();
    if (!c || muted) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(c.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    chop() { noise(0.09, 0.22, 900); tone(140, 0.08, 'triangle', 0.14, 70); },
    mine() { tone(1180, 0.06, 'square', 0.08, 700); noise(0.05, 0.12, 2400); },
    pickup() { tone(660, 0.09, 'sine', 0.16, 990); },
    eat() { tone(320, 0.12, 'sine', 0.14, 520); },
    craft() { tone(392, 0.1, 'triangle', 0.16); setTimeout(() => tone(523, 0.14, 'triangle', 0.16), 90); },
    fire() { noise(0.5, 0.1, 500); tone(180, 0.3, 'sawtooth', 0.05, 90); },
    swing() { noise(0.12, 0.14, 1600); },
    hit() { tone(220, 0.12, 'square', 0.18, 110); noise(0.08, 0.16, 700); },
    hurt() { tone(160, 0.22, 'sawtooth', 0.18, 70); },
    wolfDie() { tone(300, 0.35, 'sawtooth', 0.12, 60); },
    howl() {
      tone(520, 0.9, 'sine', 0.07, 760);
      setTimeout(() => tone(620, 0.7, 'sine', 0.05, 420), 250);
    },
    step() { noise(0.04, 0.05, 500); },
    rainTick() { noise(0.06, 0.03, 1200); },
  };
}
