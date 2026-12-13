// The Emberlake sunset: layered sky, mountains, animated water, the dock,
// the angler and her rod. Everything is painted with canvas paths — no images.
import { W, H, WATER_Y, DOCK_Y, FISHER_X, TAU, clamp, lerp } from './config.js';
import { SPECIES } from './species.js';
import { drawFish } from './fish-art.js';

export const SUN = { x: 884, y: 340, r: 57 };
export const HAND = { x: FISHER_X + 46, y: DOCK_Y - 98 };   // rod grip
const ROD_LEN = 228;

export function createScenery(rng) {
  const ridge = (baseY, amp, n) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = (W / n) * i;
      const peak = Math.abs(Math.sin(i * 2.7 + baseY)) * amp + rng() * amp * 0.35;
      pts.push([x, baseY - peak]);
    }
    return pts;
  };
  const stars = Array.from({ length: 110 }, () => ({
    x: rng() * W, y: rng() * 240, r: 0.6 + rng() * 1.5, p: rng() * TAU,
  }));
  const clouds = Array.from({ length: 9 }, (_, i) => ({
    x: rng() * W, y: 34 + rng() * 185, s: 0.55 + rng() * 1.15,
    speed: 2 + rng() * 5, warm: i % 3 === 0,
    puffs: Array.from({ length: 8 }, () => ({
      dx: (rng() - 0.5) * 160, dy: (rng() - 0.5) * 30,
      rx: 28 + rng() * 44, ry: 14 + rng() * 15,
    })),
  }));
  const pines = [];
  for (let x = 6; x < 300; x += 14 + rng() * 16) pines.push({ x, y: 452 - x * 0.06, s: 0.7 + rng() * 0.9 });
  for (let x = 1010; x < 1280; x += 14 + rng() * 16) pines.push({ x, y: 438 + (x - 1010) * 0.05, s: 0.7 + rng() * 0.9 });
  const swimmers = Array.from({ length: 9 }, (_, i) => ({
    x: 480 + rng() * 760, y: 492 + rng() * 190,
    sp: SPECIES[Math.floor(rng() * 10)],
    dir: rng() < 0.5 ? -1 : 1, speed: 12 + rng() * 26,
    scale: 46 + rng() * 64, phase: rng() * TAU,
  }));
  const fireflies = Array.from({ length: 26 }, () => ({
    x: rng() * W, y: 470 + rng() * 220, p: rng() * TAU, s: 0.5 + rng(),
  }));
  const reeds = [];
  for (let i = 0; i < 26; i++) reeds.push({ x: 8 + rng() * 120, h: 70 + rng() * 110, lean: rng() * 14 - 7, cattail: rng() < 0.4 });
  for (let i = 0; i < 22; i++) reeds.push({ x: 1150 + rng() * 122, h: 60 + rng() * 120, lean: rng() * 14 - 7, cattail: rng() < 0.4 });
  const lilies = Array.from({ length: 7 }, () => ({ x: 980 + rng() * 270, y: 560 + rng() * 130, r: 14 + rng() * 22 }));
  return {
    far: ridge(440, 124, 16), mid: ridge(448, 92, 14), near: ridge(458, 52, 18),
    stars, clouds, pines, swimmers, fireflies, reeds, lilies,
  };
}

// Where the rod tip is right now (bend pulls it down and back).
export function rodTip(G) {
  const a = G.rodAngle;
  return {
    x: HAND.x + Math.cos(a) * ROD_LEN - G.rodBend * 34,
    y: HAND.y + Math.sin(a) * ROD_LEN + G.rodBend * 52,
  };
}

function drawSky(ctx, G) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y + 6);
  g.addColorStop(0, '#171138');
  g.addColorStop(0.34, '#47235f');
  g.addColorStop(0.6, '#9c3a63');
  g.addColorStop(0.82, '#e76f51');
  g.addColorStop(1, '#f7b267');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 6);

  for (const s of G.scenery.stars) {
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(G.t * 0.7 + s.p));
    ctx.globalAlpha = tw * clamp(1 - s.y / 260, 0, 1) * 0.9;
    ctx.fillStyle = '#ffeecf';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // sun + halo
  const halo = ctx.createRadialGradient(SUN.x, SUN.y, 10, SUN.x, SUN.y, 300);
  halo.addColorStop(0, 'rgba(255,190,90,0.55)');
  halo.addColorStop(0.4, 'rgba(255,130,80,0.22)');
  halo.addColorStop(1, 'rgba(255,120,80,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(SUN.x - 320, SUN.y - 320, 640, 640);
  const disc = ctx.createLinearGradient(0, SUN.y - SUN.r, 0, SUN.y + SUN.r);
  disc.addColorStop(0, '#fff6c9');
  disc.addColorStop(0.55, '#ffd166');
  disc.addColorStop(1, '#ff8c42');
  ctx.beginPath(); ctx.arc(SUN.x, SUN.y, SUN.r, 0, TAU);
  ctx.fillStyle = disc; ctx.fill();

  // clouds: soft stacked ellipses, warm near the sun
  for (const c of G.scenery.clouds) {
    const x = ((c.x + G.t * c.speed) % (W + 420)) - 210;
    ctx.fillStyle = c.warm ? 'rgba(255,150,110,0.26)' : 'rgba(96,54,116,0.36)';
    for (const p of c.puffs) {
      ctx.beginPath();
      ctx.ellipse(x + p.dx * c.s, c.y + p.dy * c.s, p.rx * c.s, p.ry * c.s, 0, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,205,160,0.16)';
    for (const p of c.puffs) {
      ctx.beginPath();
      ctx.ellipse(x + p.dx * c.s, c.y + (p.dy + p.ry * 0.72) * c.s, p.rx * 0.82 * c.s, p.ry * 0.42 * c.s, 0, 0, TAU);
      ctx.fill();
    }
  }

  // distant birds
  ctx.strokeStyle = 'rgba(30,18,48,0.75)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((G.t * 14 + i * 190) % (W + 160)) - 80;
    const by = 118 + i * 26 + Math.sin(G.t * 1.3 + i * 2) * 6;
    const flap = Math.sin(G.t * 6 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by + flap);
    ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
    ctx.stroke();
  }
}

function ridgePath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(-10, WATER_Y + 8);
  ctx.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  ctx.lineTo(W + 10, pts[pts.length - 1][1]);
  ctx.lineTo(W + 10, WATER_Y + 8);
  ctx.closePath();
}
function drawRidge(ctx, pts, fill, rim) {
  ridgePath(ctx, pts);
  ctx.fillStyle = fill; ctx.fill();
  if (rim) {
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = rim; ctx.lineWidth = 3;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y - 1) : ctx.lineTo(x, y - 1)));
    ctx.stroke();
    ctx.restore();
  }
}

function pine(ctx, x, y, s, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6 * s, y - 8 * s, 3.2 * s, 9 * s);
  for (let i = 0; i < 3; i++) {
    const wdt = (15 - i * 3.6) * s;
    const ty = y - (8 + i * 11) * s;
    ctx.beginPath();
    ctx.moveTo(x - wdt, ty);
    ctx.lineTo(x, ty - 17 * s);
    ctx.lineTo(x + wdt, ty);
    ctx.closePath(); ctx.fill();
  }
}

function drawWater(ctx, G) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, '#a85468');
  g.addColorStop(0.16, '#6f4066');
  g.addColorStop(0.45, '#3c3468');
  g.addColorStop(1, '#16224a');
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // mountains mirrored in the still top of the lake
  ctx.save();
  ctx.translate(0, WATER_Y * 2 + 4);
  ctx.scale(1, -0.34);
  ctx.globalAlpha = 0.30;
  ridgePath(ctx, G.scenery.near);
  ctx.fillStyle = '#241a44'; ctx.fill();
  ctx.globalAlpha = 0.18;
  ridgePath(ctx, G.scenery.mid);
  ctx.fillStyle = '#3a2860'; ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,190,130,0.5)';
  ctx.fillRect(0, WATER_Y, W, 1.6);

  // sun glitter column
  for (let i = 0; i < 130; i++) {
    const row = i / 130;
    const y = WATER_Y + 8 + row * (H - WATER_Y - 26);
    const spread = 26 + row * 150;
    const seed = Math.sin(i * 127.1 + Math.floor(G.t * 3 + i * 0.37) * 311.7) * 43758.5;
    const frac = seed - Math.floor(seed);
    const x = SUN.x + (frac - 0.5) * 2 * spread + Math.sin(G.t * 1.6 + i) * 5;
    const len = 7 + row * 34 * (0.4 + frac);
    ctx.globalAlpha = (0.10 + 0.42 * (1 - row)) * (0.4 + 0.6 * frac);
    ctx.fillStyle = frac > 0.72 ? '#ffe9a8' : '#ffab63';
    ctx.beginPath();
    ctx.ellipse(x, y, len / 2, 1.6 + row * 1.8, 0, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // fish shadows cruising under the surface
  for (const s of G.scenery.swimmers) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(G.t * 1.4 + s.phase) * 5);
    drawFish(ctx, s.sp, s.scale, {
      flip: s.dir < 0, silhouette: true, alpha: 0.34, wiggle: G.t * 3 + s.phase,
    });
    ctx.restore();
  }

  // rolling wave strokes
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const y = WATER_Y + 22 + row * 31;
    ctx.strokeStyle = `rgba(255,190,150,${0.13 - row * 0.011})`;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 26) {
      const yy = y + Math.sin(x * 0.018 + G.t * 1.5 + row * 1.7) * 2.6;
      x === 0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // lily pads with one pink bloom
  for (const [i, l] of G.scenery.lilies.entries()) {
    const bob = Math.sin(G.t * 1.2 + i * 2.1) * 1.6;
    ctx.fillStyle = 'rgba(34,84,58,0.92)';
    ctx.beginPath();
    ctx.ellipse(l.x, l.y + bob, l.r, l.r * 0.34, 0, 0.35, TAU - 0.35);
    ctx.lineTo(l.x, l.y + bob);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(140,220,170,0.35)';
    ctx.lineWidth = 1.2; ctx.stroke();
    if (i === 2) {
      ctx.fillStyle = '#ffb7c9';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * TAU;
        ctx.beginPath();
        ctx.ellipse(l.x + Math.cos(a) * 6, l.y + bob - 4 + Math.sin(a) * 3, 6, 3.6, a, 0, TAU);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(l.x, l.y + bob - 4, 3.4, 0, TAU); ctx.fill();
    }
  }

  // expanding ripples (bobber, splashes, rising fish)
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,225,190,${r.alpha})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.3, 0, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,225,190,${r.alpha * 0.55})`;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.19, 0, 0, TAU);
    ctx.stroke();
  }
}

function drawBoat(ctx, G) {
  const x = 1152, y = 634 + Math.sin(G.t * 1.1) * 2.5;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(G.t * 0.9) * 0.012);
  ctx.fillStyle = 'rgba(20,16,40,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 26, 96, 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a2f3f';
  ctx.beginPath();
  ctx.moveTo(-92, -6); ctx.lineTo(92, -6); ctx.lineTo(66, 24); ctx.lineTo(-58, 24);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6e4453';
  ctx.fillRect(-96, -13, 192, 9);
  ctx.fillStyle = '#3a2433';
  ctx.fillRect(-40, -11, 80, 6);
  // little mast lantern
  ctx.strokeStyle = '#2c1c28'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(38, -10); ctx.lineTo(38, -66); ctx.stroke();
  const glow = ctx.createRadialGradient(38, -58, 2, 38, -58, 44);
  glow.addColorStop(0, 'rgba(255,205,110,0.8)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(38, -58, 44, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(31, -67, 14, 18);
  ctx.strokeStyle = '#2c1c28'; ctx.lineWidth = 2;
  ctx.strokeRect(31, -67, 14, 18);
  ctx.restore();
}

function drawDock(ctx, G) {
  // posts into the water, with wobbly reflections
  for (const px of [36, 168, 308, 428]) {
    ctx.fillStyle = '#3d2a33';
    ctx.fillRect(px, DOCK_Y + 6, 15, 118);
    ctx.fillStyle = 'rgba(255,170,110,0.16)';
    for (let i = 0; i < 5; i++) {
      ctx.fillRect(px + Math.sin(G.t * 2 + i * 1.9 + px) * 3, DOCK_Y + 44 + i * 17, 15, 5);
    }
  }
  // deck: warm planks in slight perspective
  const deck = ctx.createLinearGradient(0, DOCK_Y, 0, DOCK_Y + 66);
  deck.addColorStop(0, '#8a5a44');
  deck.addColorStop(0.5, '#6e4434');
  deck.addColorStop(1, '#4c2c26');
  ctx.beginPath();
  ctx.moveTo(0, DOCK_Y);
  ctx.lineTo(458, DOCK_Y);
  ctx.lineTo(500, DOCK_Y + 58);
  ctx.lineTo(0, DOCK_Y + 74);
  ctx.closePath();
  ctx.fillStyle = deck; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,130,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, DOCK_Y); ctx.lineTo(458, DOCK_Y); ctx.stroke();
  ctx.strokeStyle = 'rgba(30,16,14,0.5)';
  ctx.lineWidth = 1.6;
  for (let i = 1; i < 4; i++) {
    const y = DOCK_Y + i * 17;
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(458 + i * 10, y - i * 2); ctx.stroke();
  }
  for (let x = 42; x < 470; x += 52) {
    ctx.beginPath(); ctx.moveTo(x, DOCK_Y + 2); ctx.lineTo(x + 9, DOCK_Y + 66); ctx.stroke();
  }
  // front beam
  ctx.fillStyle = '#3a2226';
  ctx.beginPath();
  ctx.moveTo(0, DOCK_Y + 74); ctx.lineTo(500, DOCK_Y + 58); ctx.lineTo(500, DOCK_Y + 84); ctx.lineTo(0, DOCK_Y + 104);
  ctx.closePath(); ctx.fill();

  // lantern post
  const lx = 84;
  ctx.fillStyle = '#33222e';
  ctx.fillRect(lx - 4, DOCK_Y - 148, 8, 150);
  ctx.fillRect(lx - 4, DOCK_Y - 152, 40, 7);
  const flicker = 0.9 + Math.sin(G.t * 9) * 0.05 + Math.sin(G.t * 23) * 0.04;
  const glow = ctx.createRadialGradient(lx + 30, DOCK_Y - 122, 4, lx + 30, DOCK_Y - 122, 96 * flicker);
  glow.addColorStop(0, 'rgba(255,214,130,0.75)');
  glow.addColorStop(0.35, 'rgba(255,170,80,0.28)');
  glow.addColorStop(1, 'rgba(255,150,70,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(lx + 30, DOCK_Y - 122, 96 * flicker, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffe2a0';
  ctx.fillRect(lx + 19, DOCK_Y - 140, 22, 32);
  ctx.strokeStyle = '#2c1c28'; ctx.lineWidth = 3;
  ctx.strokeRect(lx + 19, DOCK_Y - 140, 22, 32);
  ctx.beginPath();
  ctx.moveTo(lx + 15, DOCK_Y - 140); ctx.lineTo(lx + 30, DOCK_Y - 154); ctx.lineTo(lx + 45, DOCK_Y - 140);
  ctx.stroke();
  ctx.fillStyle = '#ff9e4f';
  ctx.beginPath(); ctx.ellipse(lx + 30, DOCK_Y - 122, 4.5, 8 * flicker, 0, 0, TAU); ctx.fill();

  // bucket with two fish tails, tackle box, rope coil, mug
  ctx.fillStyle = '#5d7c8c';
  ctx.beginPath();
  ctx.moveTo(196, DOCK_Y - 34); ctx.lineTo(240, DOCK_Y - 34); ctx.lineTo(234, DOCK_Y); ctx.lineTo(202, DOCK_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d97a6'; ctx.fillRect(193, DOCK_Y - 39, 50, 8);
  for (const [tx, lean, sp] of [[211, -1.15, SPECIES[1]], [229, -1.85, SPECIES[2]]]) {
    ctx.save();
    ctx.translate(tx, DOCK_Y - 36);
    ctx.rotate(lean + Math.sin(G.t * 3 + tx) * 0.07);
    drawFish(ctx, sp, 52, { wiggle: G.t * 5 + tx });
    ctx.restore();
  }
  ctx.fillStyle = '#7d97a6'; ctx.fillRect(193, DOCK_Y - 39, 50, 8);
  ctx.fillStyle = '#2e6f6a';
  ctx.beginPath(); ctx.roundRect(128, DOCK_Y - 30, 56, 30, 5); ctx.fill();
  ctx.fillStyle = '#25605b'; ctx.fillRect(128, DOCK_Y - 30, 56, 9);
  ctx.strokeStyle = '#d9c27a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(156, DOCK_Y - 31, 11, Math.PI, TAU); ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(402, DOCK_Y - 4 - i * 4, 26 - i * 5, 8 - i * 1.6, 0, 0, TAU);
    ctx.stroke();
  }
  ctx.fillStyle = '#e76f51';
  ctx.fillRect(258, DOCK_Y - 16, 15, 16);
  ctx.strokeStyle = '#e76f51'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(277, DOCK_Y - 8, 6, -1.2, 1.2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(264, DOCK_Y - 20);
  ctx.quadraticCurveTo(260 + Math.sin(G.t * 3) * 3, DOCK_Y - 30, 265, DOCK_Y - 40);
  ctx.stroke();
}

function drawAngler(ctx, G) {
  const x = FISHER_X, feet = DOCK_Y;
  const bob = Math.sin(G.t * 1.8) * 1.6;
  const lean = G.lean || 0;                      // body pitch while fighting a fish
  ctx.save();
  ctx.translate(x, feet);
  ctx.rotate(lean * 0.1);
  ctx.translate(0, bob);

  // soft shadow
  ctx.fillStyle = 'rgba(20,10,20,0.35)';
  ctx.beginPath(); ctx.ellipse(4, 3 - bob, 42, 8, 0, 0, TAU); ctx.fill();

  // boots + legs
  ctx.fillStyle = '#31456b';
  ctx.fillRect(-13, -58, 13, 46);
  ctx.fillRect(5, -58, 13, 46);
  ctx.fillStyle = '#5b3a2e';
  ctx.beginPath(); ctx.roundRect(-17, -14, 22, 13, 4); ctx.fill();
  ctx.beginPath(); ctx.roundRect(2, -14, 24, 13, 4); ctx.fill();
  ctx.fillStyle = '#7a4f3a';
  ctx.fillRect(-17, -14, 22, 4); ctx.fillRect(2, -14, 24, 4);

  // coat: teal, belted, flared hem
  const coat = ctx.createLinearGradient(0, -138, 0, -48);
  coat.addColorStop(0, '#2a9d8f');
  coat.addColorStop(1, '#1d6f6a');
  ctx.beginPath();
  ctx.moveTo(-21, -132);
  ctx.quadraticCurveTo(0, -142, 22, -132);
  ctx.quadraticCurveTo(27, -92, 31, -50);
  ctx.quadraticCurveTo(0, -40, -30, -50);
  ctx.quadraticCurveTo(-26, -92, -21, -132);
  ctx.closePath();
  ctx.fillStyle = coat; ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,130,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(22, -132);
  ctx.quadraticCurveTo(27, -92, 31, -50);
  ctx.stroke();
  ctx.fillStyle = '#8a5a33';
  ctx.fillRect(-24, -86, 50, 9);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(6, -85, 11, 7);
  ctx.fillStyle = '#f4f1de';
  ctx.beginPath();
  ctx.moveTo(-9, -136); ctx.lineTo(11, -136); ctx.lineTo(2, -104);
  ctx.closePath(); ctx.fill();

  // scarf, fluttering in the lake breeze
  ctx.strokeStyle = '#e76f51';
  ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-8, -128);
  ctx.quadraticCurveTo(-30, -118 + Math.sin(G.t * 3.2) * 4, -40, -94 + Math.sin(G.t * 4.1) * 6);
  ctx.stroke();
  ctx.strokeStyle = '#f4a261'; ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-8, -126);
  ctx.quadraticCurveTo(-28, -116 + Math.sin(G.t * 3.2) * 4, -37, -93 + Math.sin(G.t * 4.1) * 6);
  ctx.stroke();
  ctx.fillStyle = '#e76f51';
  ctx.beginPath(); ctx.ellipse(1, -131, 15, 7, 0.12, 0, TAU); ctx.fill();
  ctx.fillStyle = '#f4a261';
  ctx.beginPath(); ctx.ellipse(1, -133, 15, 3.4, 0.12, 0, TAU); ctx.fill();
  ctx.lineCap = 'butt';

  // head: warm skin, dark hair in a bun, straw hat
  ctx.fillStyle = '#f2c19b';
  ctx.beginPath(); ctx.arc(2, -152, 19, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3b2a3f';
  ctx.beginPath(); ctx.arc(-13, -166, 10, 0, TAU); ctx.fill();          // bun
  ctx.beginPath(); ctx.arc(-2, -158, 18, Math.PI * 0.85, Math.PI * 1.95); ctx.fill();
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath(); ctx.ellipse(3, -166, 34, 8, -0.08, 0, TAU); ctx.fill();  // brim
  ctx.beginPath(); ctx.ellipse(1, -172, 19, 12, -0.08, Math.PI, TAU); ctx.fill();
  ctx.fillStyle = '#e76f51';
  ctx.beginPath(); ctx.ellipse(2, -167, 20, 5, -0.08, 0, Math.PI); ctx.fill();
  // face in profile-ish three-quarter: eye, blush, smile
  ctx.fillStyle = '#2b2030';
  ctx.beginPath(); ctx.arc(13, -152, 2.6, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,130,120,0.55)';
  ctx.beginPath(); ctx.ellipse(15, -144, 5, 3.4, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8a4b3a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(13, -143, 5, 0.3, 1.7); ctx.stroke();

  // arms reaching to the rod grip
  const hx = HAND.x - x, hy = HAND.y - feet - bob;
  ctx.strokeStyle = '#1d6f6a';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(14, -124);
  ctx.quadraticCurveTo(34, -112, hx - 4, hy + 4);
  ctx.stroke();
  ctx.strokeStyle = '#2a9d8f';
  ctx.beginPath();
  ctx.moveTo(8, -118);
  ctx.quadraticCurveTo(26, -100, hx - 16, hy + 12);
  ctx.stroke();
  ctx.fillStyle = '#f2c19b';
  ctx.beginPath(); ctx.arc(hx - 3, hy + 3, 7, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(hx - 17, hy + 13, 6.5, 0, TAU); ctx.fill();
  ctx.lineCap = 'butt';
  ctx.restore();

  // rod: tapered, bending under load, with line guides and a reel
  const tip = rodTip(G);
  const a = G.rodAngle;
  const butt = { x: HAND.x - Math.cos(a) * 34, y: HAND.y - Math.sin(a) * 34 };
  const ctrl = {
    x: HAND.x + Math.cos(a) * ROD_LEN * 0.55 - G.rodBend * 12,
    y: HAND.y + Math.sin(a) * ROD_LEN * 0.55 + G.rodBend * 38,
  };
  const pointAt = (t) => ({
    x: (1 - t) * (1 - t) * butt.x + 2 * (1 - t) * t * ctrl.x + t * t * tip.x,
    y: (1 - t) * (1 - t) * butt.y + 2 * (1 - t) * t * ctrl.y + t * t * tip.y,
  });
  for (let i = 0; i < 14; i++) {
    const p0 = pointAt(i / 14), p1 = pointAt((i + 1) / 14);
    ctx.strokeStyle = i < 3 ? '#7a4f3a' : '#3a2b4a';
    ctx.lineWidth = lerp(6.5, 1.6, i / 14);
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
  }
  ctx.lineCap = 'butt';
  ctx.strokeStyle = 'rgba(255,220,170,0.8)';
  ctx.lineWidth = 1.4;
  for (const t of [0.45, 0.68, 0.86, 1]) {
    const p = pointAt(t);
    ctx.beginPath(); ctx.arc(p.x, p.y + 3, 3.4 - t * 1.4, 0, TAU); ctx.stroke();
  }
  // reel
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.arc(HAND.x - 10, HAND.y + 14, 8, 0, TAU); ctx.fill();
  ctx.fillStyle = '#8a6a3a';
  ctx.beginPath(); ctx.arc(HAND.x - 10, HAND.y + 14, 4.2, 0, TAU); ctx.fill();
  const spin = G.reeling ? G.t * 14 : 0.6;
  ctx.strokeStyle = '#e9d8a6'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 10, HAND.y + 14);
  ctx.lineTo(HAND.x - 10 + Math.cos(spin) * 12, HAND.y + 14 + Math.sin(spin) * 12);
  ctx.stroke();
  ctx.fillStyle = '#e76f51';
  ctx.beginPath();
  ctx.arc(HAND.x - 10 + Math.cos(spin) * 13, HAND.y + 14 + Math.sin(spin) * 13, 4, 0, TAU);
  ctx.fill();
}

// Line, bobber, aim arc and the fish on the end of it.
export function drawTackle(ctx, G) {
  const tip = rodTip(G);

  if (G.aimArc) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,240,210,0.85)';
    for (const p of G.aimArc) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, TAU); ctx.fill();
    }
    const t = G.aimTarget;
    const pulse = 1 + Math.sin(G.t * 5) * 0.12;
    ctx.strokeStyle = 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(t.x, t.y, 26 * pulse, 8 * pulse, 0, 0, TAU); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,0.5)';
    ctx.beginPath(); ctx.ellipse(t.x, t.y, 42 * pulse, 13 * pulse, 0, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  const end = G.lineEnd;
  if (end) {
    const sag = G.lineSag ?? 26;
    const midX = (tip.x + end.x) / 2;
    const midY = (tip.y + end.y) / 2 + sag;
    ctx.strokeStyle = 'rgba(255,246,225,0.92)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,190,120,0.35)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
    ctx.stroke();
  }

  if (G.bobber && G.bobber.active) {
    const b = G.bobber;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.sin(G.t * 2.4) * 0.14);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.arc(0, 0, 8, Math.PI, TAU); ctx.fill();
    ctx.fillStyle = '#fff6e8';
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = 'rgba(60,30,40,0.6)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -17); ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.arc(0, -19, 3.4, 0, TAU); ctx.fill();
    ctx.restore();
  }

  if (G.jumper) {
    const j = G.jumper;
    ctx.save();
    ctx.translate(j.x, j.y);
    ctx.rotate(j.angle || 0);
    drawFish(ctx, j.species, j.len, { flip: j.flip, wiggle: G.t * 10 });
    ctx.restore();
  }

  if (G.hookedFish) {
    const f = G.hookedFish;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(f.angle || 0);
    drawFish(ctx, f.species, f.len, {
      flip: f.flip, wiggle: G.t * 9, glow: f.species.rarity >= 3,
    });
    ctx.restore();
  }
}

export function drawParticles(ctx, G) {
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, G) {
  drawSky(ctx, G);
  drawRidge(ctx, G.scenery.far, 'rgba(107,74,143,0.85)', 'rgba(255,170,130,0.35)');
  drawRidge(ctx, G.scenery.mid, 'rgba(74,50,110,0.95)', 'rgba(255,150,110,0.22)');
  drawRidge(ctx, G.scenery.near, '#2e2148', null);
  // headland pines
  for (const p of G.scenery.pines) pine(ctx, p.x, p.y, p.s, '#241a3e');

  drawWater(ctx, G);
  drawBoat(ctx, G);
  drawDock(ctx, G);
  drawAngler(ctx, G);

  // foreground reeds framing the shot
  ctx.lineCap = 'round';
  for (const r of G.scenery.reeds) {
    const sway = Math.sin(G.t * 1.3 + r.x * 0.05) * 5;
    ctx.strokeStyle = 'rgba(24,44,44,0.95)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(r.x, H + 6);
    ctx.quadraticCurveTo(r.x + r.lean, H - r.h * 0.6, r.x + r.lean * 1.6 + sway, H - r.h);
    ctx.stroke();
    if (r.cattail) {
      ctx.fillStyle = '#5b3a2e';
      ctx.beginPath();
      ctx.ellipse(r.x + r.lean * 1.6 + sway, H - r.h - 12, 5, 17, r.lean * 0.02, 0, TAU);
      ctx.fill();
    }
  }
  ctx.lineCap = 'butt';

  // fireflies
  for (const f of G.scenery.fireflies) {
    const x = f.x + Math.sin(G.t * 0.6 + f.p) * 26;
    const y = f.y + Math.cos(G.t * 0.8 + f.p * 1.7) * 14;
    const a = 0.25 + 0.75 * Math.abs(Math.sin(G.t * 1.6 + f.p));
    ctx.globalAlpha = a * 0.85;
    ctx.fillStyle = '#ffe98a';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.arc(x, y, 2.1 * f.s, 0, TAU); ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // gentle vignette
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.98);
  v.addColorStop(0, 'rgba(10,6,26,0)');
  v.addColorStop(1, 'rgba(10,6,26,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
