// Shared constants and small math helpers for Emberlake.
export const W = 1280;
export const H = 720;
export const WATER_Y = 438;          // horizon / waterline
export const DOCK_Y = 566;           // top surface of the dock planks
export const FISHER_X = 292;         // where the angler stands
export const DAY_SECONDS = 180;      // one sunset of fishing

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

// Deterministic PRNG (mulberry32) so ?seed= staged scenes are reproducible.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const fmtTime = (s) => {
  s = Math.max(0, Math.ceil(s));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
