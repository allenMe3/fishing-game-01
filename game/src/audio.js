// Tiny synthesized sound kit: every effect is an oscillator or filtered
// noise burst, so the game ships with no audio files at all.
let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}
export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', vol = 0.25, slide = 0, delay = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise(dur, { vol = 0.2, freq = 900, q = 0.8, delay = 0, slideTo = 0 } = {}) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = q;
  f.frequency.setValueAtTime(freq, t0);
  if (slideTo) f.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  click:  () => tone(660, 0.07, { type: 'triangle', vol: 0.15 }),
  cast:   () => noise(0.45, { vol: 0.16, freq: 1600, slideTo: 500, q: 1.4 }),
  splash: (big = false) => { noise(big ? 0.5 : 0.28, { vol: big ? 0.32 : 0.2, freq: 750, slideTo: 260 }); tone(210, 0.18, { vol: 0.08, slide: -120 }); },
  nibble: () => tone(920, 0.06, { type: 'triangle', vol: 0.1 }),
  bite:   () => { tone(1180, 0.12, { type: 'square', vol: 0.12 }); tone(1560, 0.16, { type: 'square', vol: 0.12, delay: 0.09 }); },
  hook:   () => { tone(440, 0.14, { type: 'triangle', vol: 0.22, slide: 320 }); noise(0.2, { vol: 0.18, freq: 900, slideTo: 300 }); },
  reel:   () => tone(1900, 0.03, { type: 'square', vol: 0.045 }),
  strain: () => tone(120, 0.1, { type: 'sawtooth', vol: 0.07, slide: 60 }),
  snap:   () => { noise(0.12, { vol: 0.3, freq: 2600, q: 2 }); tone(880, 0.3, { vol: 0.14, slide: -640 }); },
  escape: () => tone(520, 0.35, { type: 'triangle', vol: 0.16, slide: -300 }),
  coin:   () => { tone(1320, 0.09, { type: 'square', vol: 0.1 }); tone(1760, 0.18, { type: 'square', vol: 0.1, delay: 0.07 }); },
  buy:    () => { sfx.coin(); tone(880, 0.2, { type: 'triangle', vol: 0.16, delay: 0.05 }); },
  denied: () => tone(180, 0.18, { type: 'square', vol: 0.12, slide: -60 }),
  fanfare: (rarity = 0) => {
    const base = [523, 659, 784, 1046, 1318];
    const n = 3 + Math.min(2, rarity);
    for (let i = 0; i < n; i++) tone(base[i], 0.34, { type: 'triangle', vol: 0.2, delay: i * 0.11 });
    if (rarity >= 3) tone(1568, 0.6, { type: 'triangle', vol: 0.2, delay: n * 0.11 });
  },
  sunset: () => { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.7, { type: 'triangle', vol: 0.14, delay: i * 0.16 })); },
};
