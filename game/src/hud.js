// All interface painting: HUD, title, meters, catch card, journal, shop,
// help and the day's-end summary. Buttons register their rects for clicks.
import { W, H, TAU, clamp, fmtTime, DAY_SECONDS } from './config.js';
import { SPECIES, RARITY, UPGRADES, LANTERN_COST, LANTERN_SECONDS } from './species.js';
import { drawFish } from './fish-art.js';

const SERIF = "Georgia, 'Times New Roman', serif";
const SANS = "'Segoe UI', system-ui, 'DejaVu Sans', sans-serif";

export function panel(ctx, x, y, w, h, { r = 16, alpha = 0.88 } = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(8,4,24,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 6;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, `rgba(43,30,74,${alpha})`);
  g.addColorStop(1, `rgba(24,17,48,${alpha})`);
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,196,120,0.45)';
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)';
  ctx.beginPath(); ctx.roundRect(x + 3, y + 3, w - 6, h - 6, r - 3); ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, { size = 18, color = '#fff6e8', font = SANS, weight = 600, align = 'left', alpha = 1, shadow = true } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (shadow) { ctx.shadowColor = 'rgba(10,5,25,0.8)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

export function button(ctx, buttons, x, y, w, h, label, action, { primary = false, disabled = false, size = 18 } = {}) {
  buttons.push({ x, y, w, h, action, disabled });
  ctx.save();
  ctx.shadowColor = 'rgba(8,4,24,0.5)';
  ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  if (disabled) { g.addColorStop(0, '#4a4458'); g.addColorStop(1, '#37324a'); }
  else if (primary) { g.addColorStop(0, '#ffb703'); g.addColorStop(1, '#fb8500'); }
  else { g.addColorStop(0, '#5b4390'); g.addColorStop(1, '#3f2d6b'); }
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = g; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = primary ? 'rgba(255,240,200,0.9)' : 'rgba(255,196,120,0.55)';
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, {
    size, align: 'center', weight: 800,
    color: disabled ? '#9a94ad' : primary ? '#4a2400' : '#fff6e8',
    shadow: !primary,
  });
}

function coinIcon(ctx, x, y, r = 10) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  g.addColorStop(0, '#ffeeb0'); g.addColorStop(0.6, '#ffd166'); g.addColorStop(1, '#e09a2b');
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#b97a1e'; ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, '¢', x, y + 1, { size: r * 1.25, align: 'center', weight: 800, color: '#8a5a10', shadow: false });
}

function fishIcon(ctx, x, y, s = 1, color = '#8fd8e8') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(13, 0);
  ctx.quadraticCurveTo(2, -8, -8, -3);
  ctx.lineTo(-15, -8); ctx.lineTo(-12, 0); ctx.lineTo(-15, 8); ctx.lineTo(-8, 3);
  ctx.quadraticCurveTo(2, 8, 13, 0);
  ctx.fill();
  ctx.fillStyle = '#1c2430';
  ctx.beginPath(); ctx.arc(7, -1.6, 1.8, 0, TAU); ctx.fill();
  ctx.restore();
}

export const basketValue = (G) => G.basket.reduce((s, f) => s + f.value, 0);
export const dayWorth = (G) => G.earned + basketValue(G);

export function drawHud(ctx, G, buttons) {
  // left: daylight clock
  panel(ctx, 16, 14, 216, 62, { r: 14, alpha: 0.82 });
  const frac = clamp(G.timeLeft / DAY_SECONDS, 0, 1);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(52, 52, 24, Math.PI, TAU); ctx.stroke();
  ctx.strokeStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(52, 52, 24, Math.PI, Math.PI + Math.PI * frac); ctx.stroke();
  const sa = Math.PI + Math.PI * frac;
  ctx.fillStyle = '#ffe9a8';
  ctx.shadowColor = '#ffb703'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(52 + Math.cos(sa) * 24, 52 + Math.sin(sa) * 24, 6, 0, TAU); ctx.fill();
  ctx.restore();
  text(ctx, 'DAYLIGHT', 88, 32, { size: 12, color: '#ffc98a', weight: 800 });
  text(ctx, fmtTime(G.timeLeft), 88, 56, { size: 27, weight: 800, font: SERIF });
  if (G.timeLeft <= 30 && G.state !== 'title') {
    text(ctx, 'sun is setting!', 150, 56, { size: 13, color: '#ff9e7a', weight: 700 });
  }

  // centre: score + combo
  panel(ctx, W / 2 - 150, 14, 300, 62, { r: 14, alpha: 0.82 });
  text(ctx, 'SCORE', W / 2, 32, { size: 12, color: '#ffc98a', weight: 800, align: 'center' });
  text(ctx, String(G.score), W / 2 - 34, 56, { size: 27, weight: 800, font: SERIF, align: 'center' });
  if (G.combo >= 2) {
    const pulse = 1 + Math.sin(G.t * 7) * 0.08;
    ctx.save(); ctx.translate(W / 2 + 78, 54); ctx.scale(pulse, pulse);
    text(ctx, `COMBO x${G.combo}`, 0, 0, { size: 19, weight: 900, color: '#ffb703', align: 'center' });
    ctx.restore();
  } else {
    text(ctx, G.combo === 1 ? 'streak 1' : 'no streak', W / 2 + 78, 55, { size: 14, color: '#b8a8d8', align: 'center' });
  }

  // right: coins, catch count, basket worth
  panel(ctx, W - 356, 14, 340, 62, { r: 14, alpha: 0.82 });
  coinIcon(ctx, W - 322, 45, 13);
  text(ctx, String(G.coins), W - 302, 46, { size: 25, weight: 800, font: SERIF });
  fishIcon(ctx, W - 212, 45, 1.25);
  text(ctx, `x ${G.catches}`, W - 192, 46, { size: 25, weight: 800, font: SERIF });
  text(ctx, 'caught', W - 192, 66, { size: 11, color: '#ffc98a', weight: 700 });
  text(ctx, 'BASKET', W - 96, 32, { size: 12, color: '#ffc98a', weight: 800, align: 'center' });
  text(ctx, `${basketValue(G)}¢`, W - 96, 56, { size: 24, weight: 800, font: SERIF, align: 'center', color: '#ffe9a8' });

  // side buttons
  const bx = W - 118;
  button(ctx, buttons, bx, 92, 102, 38, 'SHOP  B', 'shop', { size: 16 });
  button(ctx, buttons, bx, 138, 102, 38, 'JOURNAL  L', 'log', { size: 15 });
  button(ctx, buttons, bx, 184, 102, 38, G.muted ? 'SOUND OFF' : 'SOUND  M', 'mute', { size: 14 });
  button(ctx, buttons, bx, 230, 102, 38, 'HELP  H', 'help', { size: 16 });

  // contextual hint along the bottom
  if (G.hint) {
    ctx.save();
    ctx.font = `700 19px ${SANS}`;
    const wdt = ctx.measureText(G.hint).width + 44;
    panel(ctx, W / 2 - wdt / 2, H - 52, wdt, 40, { r: 20, alpha: 0.78 });
    ctx.restore();
    text(ctx, G.hint, W / 2, H - 31, { size: 19, align: 'center', weight: 700 });
  }

  if (G.banner && G.t < G.banner.until) {
    const a = clamp((G.banner.until - G.t) / 0.45, 0, 1);
    text(ctx, G.banner.text, W / 2, 150, {
      size: 52, font: SERIF, weight: 900, align: 'center',
      color: G.banner.color || '#ffd166', alpha: a,
    });
    if (G.banner.sub) {
      text(ctx, G.banner.sub, W / 2, 190, { size: 21, align: 'center', weight: 700, alpha: a, color: '#fff6e8' });
    }
  }
  if (G.toast && G.t < G.toast.until) {
    const a = clamp((G.toast.until - G.t) / 0.4, 0, 1);
    text(ctx, G.toast.text, W / 2, H - 86, { size: 20, align: 'center', weight: 800, color: '#ffe9a8', alpha: a });
  }
}

export function drawPowerMeter(ctx, G) {
  const x = W / 2 - 260, y = H - 118, w = 520, h = 24;
  panel(ctx, x - 18, y - 40, w + 36, 88, { r: 14, alpha: 0.82 });
  text(ctx, 'CAST POWER', x, y - 20, { size: 14, weight: 800, color: '#ffc98a' });
  text(ctx, G.powerZone, x + w, y - 20, { size: 15, weight: 800, color: '#ffe9a8', align: 'right' });
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#2a9d8f'); g.addColorStop(0.55, '#ffd166'); g.addColorStop(1, '#e63946');
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.clip();
  ctx.fillStyle = g;
  ctx.fillRect(x, y, (w * G.power) / 100, h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,230,190,0.7)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.stroke();
  for (const [f, label] of [[0.33, 'mid-water'], [0.68, 'deep channel']]) {
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.moveTo(x + w * f, y - 3); ctx.lineTo(x + w * f, y + h + 3); ctx.stroke();
    text(ctx, label, x + w * f, y + h + 16, { size: 12, align: 'center', color: '#d8c8f0', weight: 700 });
  }
  text(ctx, 'shallows', x + 34, y + h + 16, { size: 12, align: 'center', color: '#d8c8f0', weight: 700 });
}

export function drawReelMeters(ctx, G) {
  const x = W / 2 - 300, y = H - 132, w = 600;
  panel(ctx, x - 20, y - 46, w + 40, 122, { r: 16, alpha: 0.86 });
  const sp = G.hookedSpecies;
  text(ctx, sp ? `ON THE LINE: ${sp.name}` : 'ON THE LINE', x, y - 26, {
    size: 17, weight: 900, color: sp ? RARITY[sp.rarity].color : '#fff6e8',
  });
  text(ctx, `fish ${Math.max(0, G.fishDist).toFixed(1)} m away`, x + w, y - 26, {
    size: 16, weight: 800, align: 'right', color: '#ffe9a8',
  });
  // distance bar
  ctx.beginPath(); ctx.roundRect(x, y - 12, w, 12, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
  const df = clamp(1 - G.fishDist / Math.max(1, G.fishDistMax), 0, 1);
  const dg = ctx.createLinearGradient(x, 0, x + w, 0);
  dg.addColorStop(0, '#2a9d8f'); dg.addColorStop(1, '#ffd166');
  ctx.beginPath(); ctx.roundRect(x, y - 12, Math.max(12, w * df), 12, 6);
  ctx.fillStyle = dg; ctx.fill();
  fishIcon(ctx, x + Math.max(14, w * df), y - 6, 0.9, '#fff6e8');

  // tension bar with slack / sweet / danger zones
  const ty = y + 16, th = 26;
  text(ctx, 'LINE TENSION', x, ty - 2, { size: 12, weight: 800, color: '#ffc98a' });
  if (G.surge > 0) {
    text(ctx, 'IT SURGES — EASE OFF!', x + w, ty - 2, {
      size: 15, weight: 900, align: 'right', color: '#ff8fa3',
      alpha: 0.65 + 0.35 * Math.sin(G.t * 14),
    });
  }
  const zones = [[0, 0.26, '#5b7fa6', 'SLACK'], [0.26, 0.68, '#37d67a', 'SWEET SPOT'], [0.68, 0.85, '#ffd166', 'TIGHT'], [0.85, 1, '#e63946', 'SNAP!']];
  for (const [a, b, color, label] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.roundRect(x + w * a + 1, ty + 8, w * (b - a) - 2, th, 6);
    ctx.fill();
    ctx.globalAlpha = 1;
    text(ctx, label, x + (w * (a + b)) / 2, ty + 8 + th / 2 + 1, {
      size: 12, weight: 900, align: 'center', color: 'rgba(20,12,30,0.85)', shadow: false,
    });
  }
  // strain cracks: a red fill creeping over the bar as the line weakens
  if (G.strain > 0.02) {
    ctx.fillStyle = `rgba(230,57,70,${0.25 + G.strain * 0.5})`;
    ctx.beginPath(); ctx.roundRect(x, ty + 8, w * clamp(G.strain, 0, 1), 5, 3); ctx.fill();
  }
  const mx = x + (w * clamp(G.tension, 0, 100)) / 100;
  ctx.fillStyle = '#fff';
  ctx.strokeStyle = '#241a3e'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx, ty + 2); ctx.lineTo(mx - 9, ty - 12); ctx.lineTo(mx + 9, ty - 12);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillRect(mx - 2, ty + 6, 4, th + 4);
}

export function drawBitePrompt(ctx, G) {
  const b = G.bobber;
  const bounce = Math.abs(Math.sin(G.t * 10)) * 10;
  text(ctx, '!', b.x, b.y - 58 - bounce, { size: 64, font: SERIF, weight: 900, color: '#ffd166', align: 'center' });
  const frac = clamp(G.biteLeft / G.biteWindow, 0, 1);
  ctx.strokeStyle = frac > 0.35 ? '#ffd166' : '#e63946';
  ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(b.x, b.y - 52 - bounce, 30, -Math.PI / 2, -Math.PI / 2 + TAU * frac);
  ctx.stroke();
  ctx.lineCap = 'butt';
  text(ctx, 'BITE!  CLICK or SPACE — NOW!', W / 2, 148, {
    size: 40, font: SERIF, weight: 900, align: 'center', color: '#ffd166',
    alpha: 0.8 + 0.2 * Math.sin(G.t * 16),
  });
}

function stars(ctx, n, x, y, size = 20, align = 'center') {
  let s = '';
  for (let i = 0; i < 5; i++) s += i < n ? '★' : '☆';
  text(ctx, s, x, y, { size, align, color: '#ffd166', weight: 900 });
}

export function drawCaughtCard(ctx, G, buttons) {
  const f = G.lastCatch;
  if (!f) return;
  ctx.fillStyle = 'rgba(14,8,32,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 300, y = 110, w = 600, h = 456;
  panel(ctx, x, y, w, h, { r: 22, alpha: 0.96 });
  const rc = RARITY[f.species.rarity];
  ctx.fillStyle = rc.color;
  ctx.beginPath(); ctx.roundRect(x, y, w, 54, [22, 22, 0, 0]); ctx.fill();
  text(ctx, `${rc.name.toUpperCase()} CATCH!`, W / 2, y + 28, {
    size: 27, font: SERIF, weight: 900, align: 'center', color: '#241a3e', shadow: false,
  });
  if (f.isNew) {
    ctx.save(); ctx.translate(x + w - 86, y + 92); ctx.rotate(0.18);
    ctx.fillStyle = '#e63946';
    ctx.beginPath(); ctx.roundRect(-62, -17, 124, 34, 17); ctx.fill();
    text(ctx, 'NEW SPECIES!', 0, 1, { size: 15, weight: 900, align: 'center' });
    ctx.restore();
  }
  // the fish itself, leaping in a halo
  const halo = ctx.createRadialGradient(W / 2, y + 168, 8, W / 2, y + 168, 190);
  halo.addColorStop(0, 'rgba(255,205,120,0.4)');
  halo.addColorStop(1, 'rgba(255,180,90,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(W / 2, y + 168, 190, 0, TAU); ctx.fill();
  ctx.save();
  ctx.translate(W / 2, y + 168 + Math.sin(G.t * 2.6) * 6);
  ctx.rotate(Math.sin(G.t * 2.6) * 0.05 - 0.04);
  drawFish(ctx, f.species, 330 * f.species.len * 0.82, { wiggle: G.t * 7, glow: f.species.rarity >= 2 });
  ctx.restore();

  text(ctx, f.species.name, W / 2, y + 272, { size: 38, font: SERIF, weight: 900, align: 'center' });
  stars(ctx, rc.stars, W / 2, y + 304, 22);
  text(ctx, `${f.kg.toFixed(2)} kg`, W / 2 - 130, y + 342, { size: 23, weight: 800, align: 'center', color: '#bfe8ff' });
  coinIcon(ctx, W / 2 + 52, y + 342, 12);
  text(ctx, `${f.value}¢`, W / 2 + 112, y + 342, { size: 25, weight: 900, align: 'center', color: '#ffe9a8' });
  text(ctx, `catch #${G.catches} counted  •  combo x${Math.max(1, G.combo)}  •  in the basket`, W / 2, y + 374, {
    size: 16, align: 'center', color: '#d8c8f0', weight: 700,
  });
  button(ctx, buttons, W / 2 - 130, y + h - 62, 260, 46, 'KEEP FISHING  ⏎', 'continue', { primary: true, size: 19 });
}

function logRow(ctx, entry, x, y, w, showFish = true) {
  if (showFish) {
    ctx.save(); ctx.translate(x + 42, y);
    drawFish(ctx, entry.species, 62 * entry.species.len * 0.8, { wiggle: 1.2 });
    ctx.restore();
  }
  const compact = w < 320;
  text(ctx, entry.species.name, x + 86, y - 9, {
    size: compact ? 15.5 : 17, weight: 800, color: RARITY[entry.species.rarity].color,
  });
  text(ctx, `${entry.kg.toFixed(2)} kg`, x + 86, y + 13, { size: 13, color: '#b8a8d8', weight: 700 });
  if (compact) {
    coinIcon(ctx, x + w - 58, y + 13, 8);
    text(ctx, `${entry.value}¢`, x + w - 10, y + 13, { size: 16, weight: 900, align: 'right', color: '#ffe9a8' });
  } else {
    coinIcon(ctx, x + w - 66, y, 9);
    text(ctx, `${entry.value}¢`, x + w - 12, y, { size: 18, weight: 900, align: 'right', color: '#ffe9a8' });
  }
}

export function drawTitle(ctx, G, buttons) {
  // title block, upper left over the sunset
  text(ctx, 'EMBERLAKE', 64, 118, { size: 84, font: SERIF, weight: 900, color: '#fff3d6' });
  ctx.save();
  ctx.font = `900 84px ${SERIF}`;
  const tw = ctx.measureText('EMBERLAKE').width;
  const g = ctx.createLinearGradient(64, 0, 64 + tw, 0);
  g.addColorStop(0, '#ffd166'); g.addColorStop(0.6, '#ff9e5e'); g.addColorStop(1, '#e76f51');
  ctx.fillStyle = g;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(60,20,10,0.65)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 3;
  ctx.fillText('EMBERLAKE', 64, 118);
  ctx.restore();
  text(ctx, '—  L A S T   L I G H T   A N G L E R  —', 68, 172, { size: 21, weight: 800, color: '#ffe9c9' });
  text(ctx, 'One sunset. Fourteen fish. A basket to fill before dark.', 68, 206, {
    size: 19, font: SERIF, weight: 600, color: '#f7e3c8',
  });

  panel(ctx, 56, 228, 404, 142, { r: 18, alpha: 0.86 });
  text(ctx, 'HOW TO FISH', 82, 252, { size: 15, weight: 900, color: '#ffc98a' });
  const lines = [
    'Aim with the mouse, HOLD to charge, release to cast.',
    'Wait for the bobber… then strike the instant it bites!',
    'HOLD to reel — keep tension in the green sweet spot.',
    'Sell your basket, upgrade your tackle, chase legends.',
  ];
  lines.forEach((l, i) => text(ctx, `•  ${l}`, 82, 280 + i * 25, { size: 15.5, weight: 600, color: '#f4ecff' }));
  button(ctx, buttons, 486, 622, 308, 58, 'START FISHING', 'start', { primary: true, size: 24 });
  text(ctx, 'or press Enter  •  H for full help', 640, 700, { size: 14.5, align: 'center', color: '#e8d8ff', weight: 700 });

  // bottom-right card: the day so far, or a teaser of what swims below
  const cx = W - 392, cy = H - 252;
  panel(ctx, cx, cy, 356, 216, { r: 18, alpha: 0.88 });
  if (G.log.length) {
    text(ctx, "TODAY'S CATCH", cx + 24, cy + 30, { size: 16, weight: 900, color: '#ffc98a' });
    text(ctx, `${G.catches} fish counted`, cx + 332, cy + 30, { size: 15, weight: 800, align: 'right', color: '#ffe9a8' });
    G.log.slice(-3).reverse().forEach((e, i) => logRow(ctx, e, cx + 8, cy + 72 + i * 42, 340));
    text(ctx, `Day's worth so far: ${dayWorth(G)}¢`, cx + 24, cy + 196, { size: 17, weight: 900, color: '#ffd166' });
  } else {
    text(ctx, 'WHAT SWIMS BELOW', cx + 24, cy + 30, { size: 16, weight: 900, color: '#ffc98a' });
    const teaser = [SPECIES[1], SPECIES[8], SPECIES[13]];
    teaser.forEach((sp, i) => {
      ctx.save(); ctx.translate(cx + 66, cy + 76 + i * 46);
      drawFish(ctx, sp, 96 * sp.len * 0.75, { wiggle: G.t * 4 + i, silhouette: i === 2, alpha: i === 2 ? 0.85 : 1 });
      ctx.restore();
      text(ctx, i === 2 ? '??? — a legend of the deep' : sp.name, cx + 140, cy + 76 + i * 46, {
        size: 17, weight: 800, color: RARITY[sp.rarity].color,
      });
    });
    text(ctx, '14 species to discover before dark', cx + 24, cy + 196, { size: 15, weight: 700, color: '#d8c8f0' });
  }
}

export function drawShop(ctx, G, buttons) {
  ctx.fillStyle = 'rgba(14,8,32,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 470, y = 64, w = 940, h = 592;
  panel(ctx, x, y, w, h, { r: 22, alpha: 0.97 });
  text(ctx, 'TACKLE SHOP', x + 36, y + 44, { size: 38, font: SERIF, weight: 900, color: '#fff3d6' });
  text(ctx, 'Sell the day, sharpen the gear.', x + 38, y + 78, { size: 16, color: '#d8c8f0', weight: 600 });
  coinIcon(ctx, x + w - 150, y + 44, 14);
  text(ctx, `${G.coins}¢`, x + w - 36, y + 45, { size: 30, weight: 900, font: SERIF, align: 'right', color: '#ffe9a8' });
  button(ctx, buttons, x + w - 132, y + h - 62, 104, 42, 'CLOSE  B', 'closeOverlay', { size: 16 });

  // left: basket to sell
  const lx = x + 32, lw = 372;
  text(ctx, `YOUR BASKET — ${G.basket.length} fish`, lx, y + 122, { size: 16, weight: 900, color: '#ffc98a' });
  ctx.strokeStyle = 'rgba(255,196,120,0.3)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(lx, y + 140); ctx.lineTo(lx + lw, y + 140); ctx.stroke();
  if (!G.basket.length) {
    text(ctx, 'Empty. The lake is waiting…', lx + 6, y + 180, { size: 17, color: '#b8a8d8', weight: 600 });
  } else {
    G.basket.slice(0, 7).forEach((e, i) => logRow(ctx, e, lx - 8, y + 168 + i * 44, lw));
    if (G.basket.length > 7) {
      text(ctx, `+ ${G.basket.length - 7} more in the basket`, lx + 6, y + 168 + 7 * 44, { size: 15, color: '#b8a8d8', weight: 700 });
    }
  }
  if (G.basket.length && G.basket.length <= 6) {
    text(ctx, 'Fresh from the lake — sell before dark,', lx + 6, y + h - 150, { size: 14.5, color: '#b8a8d8', weight: 600 });
    text(ctx, 'or keep them: the basket counts either way.', lx + 6, y + h - 128, { size: 14.5, color: '#b8a8d8', weight: 600 });
  }
  const bv = basketValue(G);
  button(ctx, buttons, lx, y + h - 118, lw, 50,
    G.basket.length ? `SELL ALL FOR ${bv}¢` : 'NOTHING TO SELL', 'sellAll',
    { primary: true, disabled: !G.basket.length, size: 20 });
  text(ctx, `Day's worth: ${dayWorth(G)}¢  •  ${G.catches} fish counted`, lx, y + h - 42, {
    size: 16, weight: 800, color: '#ffd166',
  });

  // right: upgrade tracks
  const rx = x + 448, rw = w - 448 - 32;
  text(ctx, 'UPGRADES', rx, y + 122, { size: 16, weight: 900, color: '#ffc98a' });
  ctx.beginPath(); ctx.moveTo(rx, y + 140); ctx.lineTo(rx + rw, y + 140); ctx.stroke();
  UPGRADES.forEach((track, i) => {
    const ty = y + 156 + i * 97;
    const tier = G.upgrades[track.id];
    const cur = track.tiers[tier];
    const next = track.tiers[tier + 1];
    text(ctx, track.name.toUpperCase(), rx, ty + 12, { size: 14, weight: 900, color: '#b8a8d8' });
    for (let p = 0; p < 4; p++) {
      ctx.fillStyle = p <= tier ? '#ffd166' : 'rgba(255,255,255,0.18)';
      ctx.beginPath(); ctx.arc(rx + 74 + p * 20, ty + 12, 6, 0, TAU); ctx.fill();
    }
    text(ctx, cur.name, rx, ty + 40, { size: 21, weight: 900, font: SERIF, color: '#fff6e8' });
    text(ctx, next ? `Next: ${next.name} — ${next.desc}` : 'Best in the shop. Legendary gear!', rx, ty + 66, {
      size: 14.5, weight: 600, color: '#d8c8f0',
    });
    if (next) {
      button(ctx, buttons, rx + rw - 128, ty + 18, 128, 44, `BUY ${next.cost}¢`,
        `buy:${track.id}`, { primary: G.coins >= next.cost, disabled: G.coins < next.cost, size: 17 });
    } else {
      text(ctx, 'MAXED', rx + rw - 10, ty + 40, { size: 17, weight: 900, align: 'right', color: '#7fe0a8' });
    }
  });
  // lantern oil: buy back daylight
  const ly = y + 156 + 3 * 97;
  text(ctx, 'LANTERN OIL', rx, ly + 12, { size: 14, weight: 900, color: '#b8a8d8' });
  text(ctx, `+${LANTERN_SECONDS}s of daylight`, rx, ly + 40, { size: 21, weight: 900, font: SERIF });
  text(ctx, 'Burn bright, fish longer into the dusk.', rx, ly + 66, { size: 14.5, weight: 600, color: '#d8c8f0' });
  button(ctx, buttons, rx + rw - 128, ly + 18, 128, 44, `BUY ${LANTERN_COST}¢`, 'buy:lantern',
    { primary: G.coins >= LANTERN_COST, disabled: G.coins < LANTERN_COST, size: 17 });
}

export function drawJournal(ctx, G, buttons) {
  ctx.fillStyle = 'rgba(14,8,32,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 470, y = 64, w = 940, h = 592;
  panel(ctx, x, y, w, h, { r: 22, alpha: 0.97 });
  text(ctx, 'CATCH JOURNAL', x + 36, y + 44, { size: 38, font: SERIF, weight: 900, color: '#fff3d6' });
  text(ctx, `${G.discovered.size} of ${SPECIES.length} species discovered  •  ${G.catches} fish counted  •  day's worth ${dayWorth(G)}¢`,
    x + 38, y + 80, { size: 17, weight: 700, color: '#ffe9a8' });
  button(ctx, buttons, x + w - 132, y + h - 62, 104, 42, 'CLOSE  L', 'closeOverlay', { size: 16 });

  // species collection, two columns
  SPECIES.forEach((sp, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const sx = x + 36 + col * 292, sy = y + 128 + row * 62;
    const found = G.discovered.has(sp.id);
    ctx.save();
    ctx.beginPath(); ctx.roundRect(sx, sy - 26, 276, 54, 12);
    ctx.fillStyle = found ? 'rgba(255,220,170,0.09)' : 'rgba(255,255,255,0.04)';
    ctx.fill();
    ctx.strokeStyle = found ? RARITY[sp.rarity].color : 'rgba(255,255,255,0.12)';
    ctx.globalAlpha = found ? 0.65 : 1;
    ctx.lineWidth = 1.4; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.translate(sx + 46, sy);
    drawFish(ctx, sp, 76 * sp.len * 0.8, { wiggle: 0.8, silhouette: !found, alpha: found ? 1 : 0.55 });
    ctx.restore();
    text(ctx, found ? sp.name : '??? undiscovered', sx + 94, sy - 9, {
      size: 16, weight: 800, color: found ? RARITY[sp.rarity].color : '#8d84a8',
    });
    const best = G.bestKg[sp.id];
    text(ctx, found ? `${RARITY[sp.rarity].name}  •  best ${best.toFixed(2)} kg` : `${RARITY[sp.rarity].name}  •  keep casting`, sx + 94, sy + 13, {
      size: 12.5, weight: 700, color: '#b8a8d8',
    });
  });

  // recent catches
  const rx = x + 648, rw = w - 648 - 32;
  text(ctx, 'RECENT CATCHES', rx, y + 116, { size: 15, weight: 900, color: '#ffc98a' });
  if (!G.log.length) {
    text(ctx, 'Nothing yet — cast a line!', rx, y + 152, { size: 16, color: '#b8a8d8', weight: 600 });
  } else {
    G.log.slice(-9).reverse().forEach((e, i) => logRow(ctx, e, rx - 10, y + 152 + i * 44, rw + 10));
  }
}

export function drawHelp(ctx, G, buttons) {
  ctx.fillStyle = 'rgba(14,8,32,0.6)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 360, y = 92, w = 720, h = 520;
  panel(ctx, x, y, w, h, { r: 22, alpha: 0.97 });
  text(ctx, G.paused ? 'PAUSED' : 'HOW TO FISH', W / 2, y + 48, {
    size: 38, font: SERIF, weight: 900, align: 'center', color: '#fff3d6',
  });
  const rows = [
    ['Aim', 'Mouse, or ← → arrow keys'],
    ['Cast', 'HOLD mouse / Space to charge power, release to cast'],
    ['Strike', 'Click or Space the instant the bobber bites'],
    ['Reel', 'HOLD mouse / Space — keep tension in the green'],
    ['Surges', 'Ease off when it runs, or the line will snap'],
    ['Shop', 'B — sell fish, buy rod / line / bait upgrades'],
    ['Journal', 'L — species collection and catch log'],
    ['Pause / Mute', 'P or Esc  •  M for sound'],
    ['Goal', 'Fill the basket before the sun sets (3:00)'],
  ];
  rows.forEach(([k, v], i) => {
    const ry = y + 100 + i * 37;
    text(ctx, k, x + 56, ry, { size: 18, weight: 900, color: '#ffd166' });
    text(ctx, v, x + 196, ry, { size: 17.5, weight: 600, color: '#f4ecff' });
  });
  text(ctx, 'Far casts reach the deep channel, where the rare ones cruise.', W / 2, y + h - 80, {
    size: 16.5, align: 'center', font: SERIF, color: '#d8c8f0',
  });
  button(ctx, buttons, W / 2 - 110, y + h - 60, 220, 46, G.paused ? 'RESUME' : 'BACK TO THE LAKE', 'closeOverlay', { primary: true, size: 18 });
}

export function gradeFor(G) {
  const worth = dayWorth(G);
  if (worth >= 1400 || G.discovered.size >= 11) return ['S', 'Legend of Emberlake'];
  if (worth >= 850) return ['A', 'Master Angler'];
  if (worth >= 500) return ['B', 'Seasoned Fisher'];
  if (worth >= 260) return ['C', 'Promising Novice'];
  return ['D', 'The fish send their regards'];
}

export function drawGameOver(ctx, G, buttons) {
  ctx.fillStyle = 'rgba(12,7,30,0.5)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 480, y = 70, w = 960, h = 580;
  panel(ctx, x, y, w, h, { r: 22, alpha: 0.97 });
  text(ctx, 'THE SUN HAS SET', x + 40, y + 50, { size: 42, font: SERIF, weight: 900, color: '#fff3d6' });
  text(ctx, "The day's worth, tallied by lantern light.", x + 42, y + 88, { size: 17, color: '#d8c8f0', weight: 600 });

  const [grade, title] = gradeFor(G);
  ctx.save();
  ctx.translate(x + 150, y + 196);
  const gg = ctx.createRadialGradient(0, 0, 6, 0, 0, 86);
  gg.addColorStop(0, 'rgba(255,209,102,0.5)');
  gg.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.arc(0, 0, 86, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 62, 0, TAU); ctx.stroke();
  text(ctx, grade, 0, 4, { size: 76, font: SERIF, weight: 900, align: 'center', color: '#ffd166' });
  ctx.restore();
  text(ctx, title, x + 150, y + 282, { size: 19, font: SERIF, weight: 800, align: 'center', color: '#ffe9a8' });

  const best = G.log.reduce((b, e) => (!b || e.value > b.value ? e : b), null);
  const stats = [
    ['Fish counted', String(G.catches)],
    ['Species found', `${G.discovered.size} / ${SPECIES.length}`],
    ['Best catch', best ? `${best.species.name} (${best.kg.toFixed(1)} kg)` : '—'],
    ['Coins in purse', `${G.coins}¢`],
    ['Basket value', `${basketValue(G)}¢`],
    ["DAY'S WORTH", `${dayWorth(G)}¢`],
    ['Final score', String(G.score)],
  ];
  stats.forEach(([k, v], i) => {
    const sy = y + 330 + i * 28;
    const last = k === "DAY'S WORTH";
    text(ctx, k, x + 52, sy, { size: last ? 19 : 16.5, weight: 800, color: last ? '#ffd166' : '#b8a8d8' });
    text(ctx, v, x + 428, sy, {
      size: last ? 24 : 17.5, weight: 900, align: 'right',
      color: last ? '#ffe9a8' : '#fff6e8', font: last ? SERIF : SANS,
    });
  });

  // the log of the day
  const rx = x + 500, rw = w - 500 - 36;
  text(ctx, `CATCH LOG (${G.log.length}) — WHAT THE DAY WAS WORTH`, rx, y + 128, { size: 15, weight: 900, color: '#ffc98a' });
  ctx.strokeStyle = 'rgba(255,196,120,0.3)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(rx, y + 146); ctx.lineTo(rx + rw, y + 146); ctx.stroke();
  if (!G.log.length) {
    text(ctx, 'An empty basket and a beautiful sunset.', rx, y + 184, { size: 17, color: '#b8a8d8', weight: 600 });
  } else {
    G.log.slice(-9).reverse().forEach((e, i) => logRow(ctx, e, rx - 8, y + 172 + i * 39, rw));
    if (G.log.length > 9) {
      text(ctx, `…and ${G.log.length - 9} more in the journal`, x + w - 36, y + 172 + 9 * 39, { size: 15, color: '#b8a8d8', weight: 700, align: 'right' });
    }
  }
  button(ctx, buttons, W / 2 - 150, y + h - 66, 300, 50, 'FISH ANOTHER SUNSET  R', 'restart', { primary: true, size: 19 });
}
