// Emberfall Duel — WebAudio synth sounds, no audio files.
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.15, type = "sine", gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(dur = 0.18, gain = 0.1, delay = 0) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  deal() { noiseBurst(0.08, 0.05); },
  play(suit) {
    const base = { ember: 220, tide: 330, gale: 440, grove: 262 }[suit] || 300;
    tone(base, 0.16, "triangle", 0.14, base * 1.5);
    noiseBurst(0.06, 0.04);
  },
  hurt() { tone(140, 0.2, "sawtooth", 0.1, 70); noiseBurst(0.12, 0.08); },
  shield() { tone(520, 0.18, "sine", 0.1, 780); },
  heal() { tone(392, 0.2, "sine", 0.1); tone(523, 0.25, "sine", 0.1, null, 0.09); },
  combo() { [523, 659, 784].forEach((f, i) => tone(f, 0.16, "triangle", 0.12, null, i * 0.07)); },
  turn() { tone(300, 0.1, "triangle", 0.07, 380); },
  win() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, "triangle", 0.13, null, i * 0.12)); },
  lose() { [330, 262, 196, 147].forEach((f, i) => tone(f, 0.36, "sine", 0.12, null, i * 0.16)); },
  denied() { tone(180, 0.12, "square", 0.05, 140); },
};
