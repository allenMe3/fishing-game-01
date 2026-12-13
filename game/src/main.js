// Emberlake — Last Light Angler. Boot, render loop and input wiring.
// Cast with mouse or Space, strike on the bite, reel in the green,
// sell the basket and upgrade before the sun sets.
import { W, H } from './config.js';
import { createGame, update, press, release, doAction } from './game.js';
import { drawScene, drawTackle, drawParticles } from './scene.js';
import {
  drawHud, drawTitle, drawPowerMeter, drawReelMeters, drawBitePrompt,
  drawCaughtCard, drawShop, drawJournal, drawHelp, drawGameOver,
} from './hud.js';
import { applyShot } from './shots.js';
import { ensureAudio } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const G = createGame(seed);
const shot = params.get('shot');
if (shot) applyShot(G, shot);
window.__emberlake = G;   // handy for debugging and screenshot checks

let buttons = [];

function render() {
  buttons = [];
  drawScene(ctx, G);
  drawTackle(ctx, G);
  drawParticles(ctx, G);

  if (G.state === 'title') {
    drawTitle(ctx, G, buttons);
    return;
  }
  if (G.state === 'gameover') {
    drawGameOver(ctx, G, buttons);
    return;
  }

  drawHud(ctx, G, buttons);
  if (G.state === 'idle' || G.state === 'charging') drawPowerMeter(ctx, G);
  if (G.state === 'reeling') drawReelMeters(ctx, G);
  if (G.state === 'bite') drawBitePrompt(ctx, G);
  if (G.state === 'caught') drawCaughtCard(ctx, G, buttons);
  if (G.overlay === 'shop') drawShop(ctx, G, buttons);
  else if (G.overlay === 'log') drawJournal(ctx, G, buttons);
  else if (G.overlay === 'help') drawHelp(ctx, G, buttons);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!G.shotMode) update(G, dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input --------------------------------------------------------------

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * W,
    y: ((event.clientY - rect.top) / rect.height) * H,
  };
}

canvas.addEventListener('mousemove', (event) => {
  const p = toGameCoords(event);
  G.mouse = p;
  G.aimX = p.x;
});

canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  const p = toGameCoords(event);
  G.mouse = p;
  G.aimX = p.x;
  // topmost button wins (later registrations draw on top)
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      if (!b.disabled) doAction(G, b.action);
      return;
    }
  }
  G.hold = true;
  press(G);
});

window.addEventListener('mouseup', () => {
  G.hold = false;
  release(G);
});
canvas.addEventListener('mouseleave', () => { G.hold = false; });

window.addEventListener('keydown', (event) => {
  const key = event.key;
  if (key === ' ' || key.startsWith('Arrow')) event.preventDefault();
  if (event.repeat) return;
  ensureAudio();
  if (key === ' ') {
    if (G.state === 'title') doAction(G, 'start');
    else if (G.state === 'caught') doAction(G, 'continue');
    else { G.hold = true; press(G); }
  } else if (key === 'Enter') {
    if (G.state === 'title') doAction(G, 'start');
    else if (G.state === 'caught') doAction(G, 'continue');
    else if (G.state === 'gameover') doAction(G, 'restart');
  } else if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
    G.aimX = Math.max(540, G.aimX - 34);
  } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
    G.aimX = Math.min(1215, G.aimX + 34);
  } else if (key === 'b' || key === 'B') doAction(G, 'shop');
  else if (key === 'l' || key === 'L') doAction(G, 'log');
  else if (key === 'h' || key === 'H') { G.paused = false; doAction(G, 'help'); }
  else if (key === 'm' || key === 'M') doAction(G, 'mute');
  else if (key === 'p' || key === 'P') {
    if (G.overlay) doAction(G, 'closeOverlay');
    else if (G.state !== 'title' && G.state !== 'gameover') { G.paused = true; G.overlay = 'help'; }
  } else if (key === 'Escape') {
    if (G.overlay) doAction(G, 'closeOverlay');
    else if (G.state !== 'title' && G.state !== 'gameover') { G.paused = true; G.overlay = 'help'; }
  } else if ((key === 'r' || key === 'R') && G.state === 'gameover') {
    doAction(G, 'restart');
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === ' ') {
    G.hold = false;
    release(G);
  }
});
