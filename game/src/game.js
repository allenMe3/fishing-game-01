// Emberlake game state and rules: cast, wait, strike, reel against the
// tension meter, basket the catch, sell it, upgrade, beat the sunset.
import { W, H, DAY_SECONDS, clamp, lerp, makeRng } from './config.js';
import { SPECIES, RARITY, UPGRADES, LANTERN_COST, LANTERN_SECONDS, rollSpecies, rollCatch } from './species.js';
import { createScenery, rodTip } from './scene.js';
import { sfx, ensureAudio, setMuted } from './audio.js';

export const surfaceY = (x) => lerp(612, 478, clamp((x - 500) / 720, 0, 1));
export const zoneForPower = (p) => (p < 33 ? 0 : p < 68 ? 1 : 2);
export const ZONE_NAMES = ['Shallows — easy fish', 'Mid-water — better fish', 'Deep channel — rare fish!'];

export function createGame(seed = 1) {
  const rng = makeRng(seed * 7919 + 13);
  const G = {
    rng, scenery: createScenery(rng),
    t: 0, state: 'title', overlay: null, paused: false, muted: false, shotMode: false,
    timeLeft: DAY_SECONDS, coins: 30, score: 0, catches: 0, combo: 0, bestCombo: 0,
    basket: [], log: [], discovered: new Set(), bestKg: {}, earned: 0,
    upgrades: { rod: 0, line: 0, bait: 0 },
    rodAngle: -0.62, rodBend: 0.1, lean: 0, reeling: false, hold: false,
    aimX: 860, power: 46, powerDir: 1, powerZone: ZONE_NAMES[1],
    aimArc: null, aimTarget: null,
    bobber: { x: 780, y: surfaceY(780), active: true },
    lineEnd: { x: 780, y: surfaceY(780) - 14 }, lineSag: 42,
    hookedFish: null, hookedSpecies: null, pendingCatch: null, lastCatch: null,
    castX: 780, castZone: 1, flight: null,
    waitTimer: 0, nibbleTimer: 0, biteLeft: 0, biteWindow: 0.9,
    fishDist: 0, fishDistMax: 1, tension: 0, strain: 0, slackTimer: 0,
    surge: 0, surgeTimer: 3, surgeWarn: 0,
    particles: [], ripples: [], banner: null, toast: null, hint: '',
    mouse: { x: 860, y: 400 }, reelClick: 0, ambientRipple: 0, jumper: null, jumperTimer: 4,
  };
  return G;
}

export function startDay(G) {
  const keep = { rng: G.rng, scenery: G.scenery, t: G.t, muted: G.muted, shotMode: G.shotMode };
  Object.assign(G, createGame(1), keep);
  G.state = 'idle';
  G.bobber.active = false;
  G.lineEnd = null;
  banner(G, 'THE SUN IS YOURS', 'Fill the basket before dark — 3:00 on the clock', '#ffd166', 2.6);
}

export function banner(G, text, sub, color = '#ffd166', dur = 2.2) {
  G.banner = { text, sub, color, until: G.t + dur };
}
export function toast(G, text, dur = 2.4) {
  G.toast = { text, until: G.t + dur };
}

function splash(G, x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (G.rng() - 0.5) * 1.7;
    const sp = (60 + G.rng() * 150) * power;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      r: 1.6 + G.rng() * 2.8, life: 0.55 + G.rng() * 0.4, maxLife: 0.9,
      color: G.rng() < 0.4 ? '#ffe9c9' : '#bfe8ff', grav: 520,
    });
  }
  G.ripples.push({ x, y: y + 4, r: 8, alpha: 0.75, grow: 46 * power });
}

function sparkle(G, x, y, n = 26) {
  const colors = ['#ffd166', '#ff9e5e', '#fff3d6', '#7fe0a8', '#6fc3ff'];
  for (let i = 0; i < n; i++) {
    const a = G.rng() * Math.PI * 2;
    const sp = 40 + G.rng() * 170;
    G.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 70,
      r: 2 + G.rng() * 3.2, life: 0.8 + G.rng() * 0.7, maxLife: 1.4,
      color: colors[Math.floor(G.rng() * colors.length)], grav: 190,
    });
  }
}

function resetTackle(G) {
  G.bobber.active = false;
  G.lineEnd = null;
  G.hookedFish = null;
  G.hookedSpecies = null;
  G.pendingCatch = null;
  G.rodBend = 0.08;
  G.lean = 0;
  G.reeling = false;
  G.strain = 0;
  G.surge = 0;
  if (G.timeLeft <= 0 && G.state !== 'gameover') endDay(G);
  else if (G.state !== 'gameover') G.state = 'idle';
}

function endDay(G) {
  G.state = 'gameover';
  G.overlay = null;
  G.bobber.active = false;
  G.lineEnd = null;
  G.hookedFish = null;
  sfx.sunset();
}

function castTargetX(G) {
  return clamp(520 + (G.power / 100) * (660 + G.upgrades.rod * 26), 540, 1215);
}

function beginCast(G) {
  const tx = castTargetX(G);
  G.castX = tx;
  G.castZone = zoneForPower(G.power);
  const tip = rodTip(G);
  G.flight = {
    t: 0, dur: 0.82,
    from: { x: tip.x, y: tip.y },
    to: { x: tx, y: surfaceY(tx) },
    peak: 130 + G.power * 1.5,
  };
  G.state = 'casting';
  G.bobber.active = true;
  G.aimArc = null;
  sfx.cast();
}

function landBobber(G) {
  const { x, y } = G.flight.to;
  G.flight = null;
  G.bobber.x = x; G.bobber.y = y;
  G.state = 'waiting';
  const bait = G.upgrades.bait;
  G.waitTimer = (1.7 + G.rng() * 3.4) * (1 - bait * 0.15);
  G.nibbleTimer = 0.7 + G.rng() * 0.9;
  splash(G, x, y, 18, 0.9);
  sfx.splash(false);
}

function startBite(G) {
  const species = rollSpecies(G.rng, G.castZone, G.upgrades.bait);
  G.pendingCatch = rollCatch(G.rng, species);
  G.state = 'bite';
  G.biteWindow = Math.max(0.55, 0.98 - species.rarity * 0.07 + G.upgrades.line * 0.05);
  G.biteLeft = G.biteWindow;
  splash(G, G.bobber.x, G.bobber.y, 22, 1.1);
  sfx.bite();
}

function hookFish(G) {
  const c = G.pendingCatch;
  G.hookedSpecies = c.species;
  G.state = 'reeling';
  G.fishDistMax = Math.max(5, (G.castX - 455) / 32);
  G.fishDist = G.fishDistMax;
  G.tension = 46;
  G.strain = 0;
  G.slackTimer = 0;
  G.surge = 0;
  G.surgeTimer = 1.6 + G.rng() * 1.8;
  G.bobber.active = false;
  banner(G, 'HOOKED!', `${c.species.name} — hold to reel, mind the tension`, RARITY[c.species.rarity].color, 1.7);
  sfx.hook();
  splash(G, G.castX, surfaceY(G.castX), 26, 1.25);
}

function loseFish(G, title, sub) {
  G.combo = 0;
  banner(G, title, sub, '#ff8fa3', 2.2);
  resetTackle(G);
}

function landFish(G) {
  const c = G.pendingCatch;
  const isNew = !G.discovered.has(c.species.id);
  G.discovered.add(c.species.id);
  G.bestKg[c.species.id] = Math.max(G.bestKg[c.species.id] || 0, c.kg);
  G.combo += 1;
  G.bestCombo = Math.max(G.bestCombo, G.combo);
  G.catches += 1;
  const entry = { ...c, isNew };
  G.basket.push(entry);
  G.log.push(entry);
  G.lastCatch = entry;
  G.score += c.value + (G.combo - 1) * 6 + c.species.rarity * 30;
  G.state = 'caught';
  G.hookedFish = {
    species: c.species, x: 486, y: 512, angle: -0.5, flip: true,
    len: 120 * c.species.len,
  };
  G.lineEnd = { x: 452, y: 496 };
  G.lineSag = 8;
  G.rodBend = 0.42;
  G.reeling = false;
  sparkle(G, W / 2, 300, 34);
  splash(G, 486, 552, 24, 1.1);
  sfx.fanfare(c.species.rarity);
  sfx.splash(true);
}

// ---- player input -------------------------------------------------------

export function press(G) {
  ensureAudio();
  if (G.overlay || G.state === 'title' || G.state === 'gameover' || G.state === 'caught') return;
  if (G.state === 'idle') {
    G.state = 'charging';
    G.power = 0;
    G.powerDir = 1;
  } else if (G.state === 'waiting') {
    sfx.escape();
    loseFish(G, 'TOO SOON!', 'You struck at a nibble and scared it off');
  } else if (G.state === 'bite') {
    hookFish(G);
  }
}

export function release(G) {
  if (G.state === 'charging' && !G.overlay) beginCast(G);
}

export function doAction(G, action) {
  ensureAudio();
  const [kind, arg] = action.split(':');
  if (kind === 'start' || kind === 'restart') { sfx.click(); startDay(G); return; }
  if (kind === 'continue') { sfx.click(); resetTackle(G); return; }
  if (kind === 'mute') {
    G.muted = !G.muted;
    setMuted(G.muted);
    toast(G, G.muted ? 'Sound off' : 'Sound on', 1.4);
    return;
  }
  if (kind === 'closeOverlay') { G.overlay = null; G.paused = false; sfx.click(); return; }
  if (kind === 'shop' || kind === 'log' || kind === 'help') {
    if (G.state === 'reeling' || G.state === 'bite' || G.state === 'casting') {
      toast(G, 'Not now — fish on!', 1.6);
      return;
    }
    G.overlay = G.overlay === kind ? null : kind;
    sfx.click();
    return;
  }
  if (kind === 'sellAll') {
    if (!G.basket.length) return;
    const total = G.basket.reduce((s, f) => s + f.value, 0);
    G.coins += total;
    G.earned += total;
    G.basket = [];
    toast(G, `Sold the basket for ${total}¢`, 2.6);
    sfx.coin();
    return;
  }
  if (kind === 'buy') {
    if (arg === 'lantern') {
      if (G.coins < LANTERN_COST) { sfx.denied(); return; }
      G.coins -= LANTERN_COST;
      G.timeLeft = Math.min(DAY_SECONDS + 75, G.timeLeft + LANTERN_SECONDS);
      toast(G, `Lantern lit — +${LANTERN_SECONDS}s of daylight`, 2.6);
      sfx.buy();
      return;
    }
    const track = UPGRADES.find((u) => u.id === arg);
    const tier = G.upgrades[arg];
    const next = track.tiers[tier + 1];
    if (!next || G.coins < next.cost) { sfx.denied(); return; }
    G.coins -= next.cost;
    G.upgrades[arg] = tier + 1;
    toast(G, `${next.name} equipped!`, 2.6);
    sfx.buy();
  }
}

// ---- simulation ---------------------------------------------------------

function aimArcPoints(G) {
  const tip = rodTip(G);
  const tx = G.state === 'charging' ? castTargetX(G) : clamp(G.aimX, 540, 1215);
  const ty = surfaceY(tx);
  const peak = 120 + (G.state === 'charging' ? G.power * 1.5 : Math.abs(tx - tip.x) * 0.32);
  const pts = [];
  for (let i = 1; i < 14; i++) {
    const t = i / 14;
    pts.push({
      x: lerp(tip.x, tx, t),
      y: lerp(tip.y, ty, t) - Math.sin(t * Math.PI) * peak,
    });
  }
  G.aimTarget = { x: tx, y: ty };
  return pts;
}

export function update(G, dt) {
  G.t += dt;

  // ambient life: swimmers, ripples, particles, a jumping fish now and then
  for (const s of G.scenery.swimmers) {
    s.x += s.dir * s.speed * dt;
    if (s.x < 430) { s.x = 430; s.dir = 1; }
    if (s.x > 1260) { s.x = 1260; s.dir = -1; }
  }
  G.ambientRipple -= dt;
  if (G.ambientRipple <= 0) {
    G.ambientRipple = 0.5 + G.rng() * 0.9;
    G.ripples.push({
      x: 500 + G.rng() * 740, y: 470 + G.rng() * 220,
      r: 4, alpha: 0.32, grow: 26,
    });
  }
  G.jumperTimer -= dt;
  if (G.jumperTimer <= 0 && !G.jumper && G.state !== 'title') {
    G.jumperTimer = 5 + G.rng() * 6;
    const jx = 620 + G.rng() * 520;
    G.jumper = {
      species: SPECIES[Math.floor(G.rng() * 8)],
      x: jx, y: surfaceY(jx), vx: (G.rng() - 0.5) * 130, vy: -(230 + G.rng() * 90),
      len: 62 + G.rng() * 40,
    };
    splash(G, jx, surfaceY(jx), 12, 0.8);
  }
  if (G.jumper) {
    const j = G.jumper;
    j.vy += 640 * dt;
    j.x += j.vx * dt;
    j.y += j.vy * dt;
    j.angle = Math.atan2(j.vy, Math.abs(j.vx) + 60) * (j.vx < 0 ? -1 : 1) * 0.8;
    j.flip = j.vx < 0;
    if (j.vy > 0 && j.y >= surfaceY(j.x)) {
      splash(G, j.x, surfaceY(j.x), 14, 0.9);
      G.jumper = null;
    }
  }
  for (const p of G.particles) {
    p.life -= dt;
    p.vy += (p.grav || 0) * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.ripples) {
    r.r += r.grow * dt;
    r.alpha -= dt * 0.55;
  }
  G.ripples = G.ripples.filter((r) => r.alpha > 0.02);

  if (G.overlay || G.state === 'title' || G.state === 'gameover') {
    G.hint = '';
    if (G.state === 'title') {
      G.rodAngle = -0.62 + Math.sin(G.t * 0.8) * 0.03;
      if (!G.shotMode) {
        G.bobber.y = surfaceY(G.bobber.x) + Math.sin(G.t * 2.1) * 3;
        G.lineEnd = { x: G.bobber.x, y: G.bobber.y - 14 };
      }
    }
    return;
  }

  // daylight burns while you fish (a hooked fish gets its chance to land)
  if (G.state !== 'caught') G.timeLeft -= dt;
  if (G.timeLeft <= 0) {
    G.timeLeft = 0;
    if (G.state === 'idle' || G.state === 'charging') { endDay(G); return; }
  }

  switch (G.state) {
    case 'idle': {
      G.rodAngle = lerp(G.rodAngle, -0.74 + (clamp(G.aimX, 540, 1215) - 860) / 5200, dt * 6);
      G.rodBend = lerp(G.rodBend, 0.08, dt * 5);
      G.lean = lerp(G.lean, 0, dt * 5);
      G.power = clamp(((clamp(G.aimX, 540, 1215) - 520) / 680) * 100, 2, 100);
      G.powerZone = ZONE_NAMES[zoneForPower(G.power)];
      G.aimArc = aimArcPoints(G);
      G.hint = 'Aim with the mouse — HOLD mouse or Space to charge your cast';
      break;
    }
    case 'charging': {
      G.power += G.powerDir * dt * 92;
      if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      G.powerZone = ZONE_NAMES[zoneForPower(G.power)];
      G.rodAngle = -0.66 - (G.power / 100) * 0.62;
      G.rodBend = 0.1 + (G.power / 100) * 0.3;
      G.aimArc = aimArcPoints(G);
      G.hint = 'Release to cast — farther water, rarer fish!';
      break;
    }
    case 'casting': {
      const f = G.flight;
      f.t += dt / f.dur;
      G.rodAngle = lerp(G.rodAngle, -0.42, dt * 10);
      G.rodBend = lerp(G.rodBend, 0.16, dt * 8);
      const t = Math.min(1, f.t);
      G.bobber.x = lerp(f.from.x, f.to.x, t);
      G.bobber.y = lerp(f.from.y, f.to.y, t) - Math.sin(t * Math.PI) * f.peak;
      G.lineEnd = { x: G.bobber.x, y: G.bobber.y - 8 };
      G.lineSag = 14 + Math.sin(t * Math.PI) * 30;
      G.hint = '';
      if (f.t >= 1) landBobber(G);
      break;
    }
    case 'waiting': {
      G.rodAngle = lerp(G.rodAngle, -0.6, dt * 4);
      G.rodBend = lerp(G.rodBend, 0.12, dt * 4);
      const dip = G.nibbleDip > 0 ? Math.sin((0.32 - G.nibbleDip) / 0.32 * Math.PI) * 7 : 0;
      G.nibbleDip = Math.max(0, (G.nibbleDip || 0) - dt);
      G.bobber.y = surfaceY(G.bobber.x) + Math.sin(G.t * 2.3) * 3 + dip;
      G.lineEnd = { x: G.bobber.x, y: G.bobber.y - 15 };
      G.lineSag = 40;
      G.waitTimer -= dt;
      G.nibbleTimer -= dt;
      if (G.nibbleTimer <= 0 && G.waitTimer > 0.45) {
        G.nibbleTimer = 0.8 + G.rng() * 1.1;
        G.nibbleDip = 0.32;
        G.ripples.push({ x: G.bobber.x, y: surfaceY(G.bobber.x) + 3, r: 6, alpha: 0.6, grow: 34 });
        sfx.nibble();
      }
      G.hint = 'Wait for it… strike only when it truly bites';
      if (G.waitTimer <= 0) startBite(G);
      break;
    }
    case 'bite': {
      G.biteLeft -= dt;
      G.bobber.y = surfaceY(G.bobber.x) + 9 + Math.sin(G.t * 26) * 2.5;
      G.lineEnd = { x: G.bobber.x, y: G.bobber.y - 10 };
      G.lineSag = 16;
      G.rodBend = lerp(G.rodBend, 0.45, dt * 10);
      G.hint = '';
      if (G.biteLeft <= 0) {
        sfx.escape();
        loseFish(G, 'IT GOT AWAY', 'Too slow — the bait is gone, the fish is laughing');
      }
      break;
    }
    case 'reeling': {
      const sp = G.hookedSpecies;
      // surge cycle: calm, warning shiver, then a hard run
      G.surgeTimer -= dt;
      if (G.surge > 0) {
        G.surge -= dt;
        if (G.surge <= 0) G.surgeTimer = 2.0 + G.rng() * 1.9 - sp.rarity * 0.14;
      } else if (G.surgeTimer <= 0.45) {
        G.surgeWarn = 0.45 - G.surgeTimer;
        if (G.surgeTimer <= 0) {
          G.surge = 0.85 + sp.fight * 0.25;
          splash(G, G.hookedFish ? G.hookedFish.x : G.castX, surfaceY(G.castX), 16, 1.1);
        }
      } else G.surgeWarn = 0;

      const holding = G.hold;
      G.reeling = holding;
      if (holding) {
        G.tension += (16 + sp.fight * 10 + (G.surge > 0 ? 34 : 0) - G.upgrades.rod * 2.2) * dt;
        G.reelClick -= dt;
        if (G.reelClick <= 0) { G.reelClick = 0.09; sfx.reel(); }
      } else {
        G.tension -= 48 * dt;
      }
      G.tension = clamp(G.tension, 4, 100);

      const inSweet = G.tension >= 26 && G.tension <= 68;
      if (holding) {
        const speed = (2.9 + G.upgrades.rod * 0.6) * (inSweet ? 1.4 : G.tension < 26 ? 0.45 : 0.8);
        G.fishDist -= speed * dt;
      } else {
        G.fishDist += (0.5 * sp.fight + (G.surge > 0 ? 1.7 : 0)) * dt;
      }
      G.fishDist = Math.min(G.fishDist, G.fishDistMax + 5);

      if (G.tension > 85) {
        G.strain += ((G.tension - 85) / 15) * dt * (0.62 - G.upgrades.line * 0.13);
        if (G.rng() < dt * 7) sfx.strain();
      } else {
        G.strain = Math.max(0, G.strain - dt * 0.3);
      }
      if (G.tension < 15 && G.fishDist > 3.5) {
        G.slackTimer += dt;
        if (G.slackTimer > 1.7) {
          sfx.escape();
          loseFish(G, 'SLACK LINE!', 'It shook the hook loose in the slack');
          break;
        }
      } else G.slackTimer = Math.max(0, G.slackTimer - dt * 2);

      if (G.strain >= 1) {
        sfx.snap();
        loseFish(G, 'LINE SNAPPED!', 'Ease off in the red — that one is gone');
        break;
      }

      // fish position: thrashing at the surface, leaping when close
      const frac = clamp(G.fishDist / G.fishDistMax, 0, 1);
      const fx = lerp(478, G.castX, frac);
      const leap = G.fishDist < 5 ? Math.max(0, Math.sin(G.t * 3.4)) * 46 : Math.max(0, Math.sin(G.t * 2.2)) * 12;
      const fy = surfaceY(fx) - 6 - leap + Math.sin(G.t * 11) * 3;
      const len = (86 + G.pendingCatch.kg * 7) * sp.len;
      G.hookedFish = {
        species: sp, x: fx, y: fy, flip: true, len: Math.min(210, len),
        angle: Math.sin(G.t * 7) * 0.22 - 0.12,
      };
      G.lineEnd = { x: fx - len * 0.42, y: fy - 4 };
      G.lineSag = clamp(34 - G.tension * 0.33, 1.5, 34);
      G.rodAngle = lerp(G.rodAngle, -0.88, dt * 5);
      G.rodBend = lerp(G.rodBend, 0.18 + (G.tension / 100) * 0.85, dt * 7);
      G.lean = lerp(G.lean, G.tension / 100, dt * 5);
      if (G.rng() < dt * (G.surge > 0 ? 9 : 4)) {
        splash(G, fx, surfaceY(fx), 7, 0.75);
        if (G.rng() < 0.4) sfx.splash(false);
      }
      G.hint = G.surge > 0
        ? 'IT SURGES — let go of the reel!'
        : G.tension > 80
          ? 'Too tight! Ease off before it snaps!'
          : G.tension < 18
            ? 'Too slack — reel it in!'
            : 'HOLD to reel — keep the needle in the green';
      if (G.fishDist <= 0) landFish(G);
      break;
    }
    case 'caught': {
      G.rodAngle = lerp(G.rodAngle, -1.02, dt * 4);
      if (G.hookedFish) {
        G.hookedFish.y = 512 + Math.sin(G.t * 3.2) * 9;
        G.hookedFish.angle = -0.5 + Math.sin(G.t * 3.2) * 0.14;
        G.lineEnd = { x: G.hookedFish.x - 34, y: G.hookedFish.y - 16 };
      }
      G.hint = '';
      break;
    }
    default:
      G.hint = '';
  }
  if (G.state !== 'idle' && G.state !== 'charging') G.aimArc = null;
}
