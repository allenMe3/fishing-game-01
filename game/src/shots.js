// Deterministic staged scenes for screenshots: ?shot=start|play|shop|end&seed=1
// Each one is the real game, posed mid-moment with a seeded catch history.
import { SPECIES } from './species.js';
import { surfaceY } from './game.js';

const byId = (id) => SPECIES.find((s) => s.id === id);
const entry = (id, kg, value) => ({ species: byId(id), kg, value, isNew: false });

function seedHistory(G, entries, { soldCount = 0, earned = 0 } = {}) {
  G.log = entries;
  G.basket = entries.slice(soldCount);
  G.catches = entries.length;
  G.earned = earned;
  G.discovered = new Set(entries.map((e) => e.species.id));
  G.bestKg = {};
  for (const e of entries) G.bestKg[e.species.id] = Math.max(G.bestKg[e.species.id] || 0, e.kg);
}

function splashAt(G, x, y, n = 22) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (G.rng() - 0.5) * 1.8;
    const sp = 70 + G.rng() * 170;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 1.8 + G.rng() * 3, life: 0.8, maxLife: 0.9,
      color: G.rng() < 0.45 ? '#ffe9c9' : '#bfe8ff', grav: 520,
    });
    // pre-advance so the frozen frame shows a developed splash
    const p = G.particles[G.particles.length - 1];
    const age = 0.16 + G.rng() * 0.22;
    p.x += p.vx * age;
    p.y += p.vy * age + 0.5 * p.grav * age * age;
  }
  G.ripples.push({ x, y: y + 6, r: 34, alpha: 0.8, grow: 40 });
  G.ripples.push({ x, y: y + 6, r: 58, alpha: 0.45, grow: 40 });
}

export function applyShot(G, name) {
  G.shotMode = true;
  G.t = 14.25;

  if (name === 'start') {
    seedHistory(G, [
      entry('sunperch', 0.62, 24), entry('dace', 0.44, 15), entry('trout', 1.84, 82),
      entry('carp', 2.41, 96), entry('eel', 1.12, 64), entry('pike', 2.87, 141),
      entry('salmon', 3.36, 252),
    ], { soldCount: 4, earned: 217 });
    G.state = 'title';
    G.coins = 247; G.score = 812; G.combo = 3; G.timeLeft = 112;
    G.upgrades = { rod: 1, line: 1, bait: 1 };
    // a salmon leaping on the line beside the dock, mid-title
    G.rodAngle = -0.8; G.rodBend = 0.58; G.lean = 0.4;
    G.bobber.active = false;
    G.hookedFish = { species: byId('salmon'), x: 726, y: 468, angle: -0.34, flip: true, len: 196 };
    G.lineEnd = { x: 646, y: 440 };
    G.lineSag = 10;
    splashAt(G, 726, surfaceY(726), 26);
  } else if (name === 'play') {
    seedHistory(G, [
      entry('sunperch', 0.58, 22), entry('trout', 1.62, 71), entry('carp', 2.05, 81),
      entry('eel', 0.94, 54), entry('pike', 2.44, 121), entry('obsidian', 3.9, 274),
    ], { soldCount: 3, earned: 174 });
    G.state = 'reeling';
    G.coins = 204; G.score = 947; G.combo = 4; G.timeLeft = 96;
    G.upgrades = { rod: 1, line: 1, bait: 1 };
    G.castX = 1006; G.castZone = 2;
    G.hookedSpecies = byId('salmon');
    G.pendingCatch = { species: byId('salmon'), kg: 3.8, value: 286 };
    G.fishDist = 8.4; G.fishDistMax = 18.2;
    G.tension = 55; G.strain = 0.16; G.surge = 0;
    G.rodAngle = -0.88; G.rodBend = 0.74; G.lean = 0.58; G.reeling = true;
    G.bobber.active = false;
    G.hookedFish = { species: byId('salmon'), x: 716, y: 498, angle: -0.2, flip: true, len: 188 };
    G.lineEnd = { x: 637, y: 480 };
    G.lineSag = 12;
    G.hint = 'HOLD to reel — keep the needle in the green';
    splashAt(G, 716, surfaceY(716), 30);
  } else if (name === 'shop') {
    seedHistory(G, [
      entry('dace', 0.5, 17), entry('sunperch', 0.71, 27), entry('mudcat', 1.48, 36),
      entry('trout', 2.1, 93), entry('carp', 2.66, 105), entry('eel', 1.3, 74),
      entry('pike', 3.12, 154), entry('sturgeon', 5.4, 358),
    ], { soldCount: 3, earned: 80 });
    G.state = 'idle';
    G.overlay = 'shop';
    G.coins = 214; G.score = 1036; G.combo = 5; G.timeLeft = 84;
    G.upgrades = { rod: 1, line: 0, bait: 1 };
    G.bobber.active = false; G.lineEnd = null;
    G.rodAngle = -0.7; G.rodBend = 0.1;
  } else if (name === 'end') {
    seedHistory(G, [
      entry('sunperch', 0.66, 25), entry('dace', 0.52, 18), entry('trout', 1.94, 86),
      entry('carp', 2.58, 102), entry('eel', 1.21, 69), entry('pike', 2.93, 144),
      entry('salmon', 3.61, 271), entry('sturgeon', 6.2, 411), entry('koi', 2.84, 438),
    ], { soldCount: 5, earned: 300 });
    G.state = 'gameover';
    G.coins = 186; G.score = 1694; G.combo = 0; G.bestCombo = 6; G.timeLeft = 0;
    G.upgrades = { rod: 2, line: 1, bait: 2 };
    G.bobber.active = false; G.lineEnd = null; G.hookedFish = null;
    G.rodAngle = -0.58; G.rodBend = 0.06;
  }
}
