// Procedural fish portraits: one painter, fourteen looks. A fish is drawn
// facing right, centred on (0,0), `len` pixels nose-to-tail.
import { TAU, clamp } from './config.js';

function bodyPath(ctx, len, h, eel, pike) {
  const nose = len * 0.5;
  const tailBase = -len * 0.34;
  ctx.beginPath();
  ctx.moveTo(nose, 0);
  // back
  ctx.bezierCurveTo(len * 0.28, -h * (pike ? 0.42 : 0.58), -len * 0.05, -h * 0.62, tailBase, -h * 0.16);
  ctx.lineTo(tailBase, h * 0.16);
  // belly
  ctx.bezierCurveTo(-len * 0.05, h * (eel ? 0.42 : 0.66), len * 0.3, h * 0.55, nose, 0);
  ctx.closePath();
}

export function drawFish(ctx, sp, len, opts = {}) {
  const { flip = false, silhouette = false, alpha = 1, wiggle = 0, glow = false } = opts;
  const h = len * (sp.eel ? 0.24 : sp.pike ? 0.3 : 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (flip) ctx.scale(-1, 1);
  ctx.rotate(Math.sin(wiggle) * 0.06);
  const wag = Math.sin(wiggle * 2.2) * len * 0.05;

  const body = silhouette ? 'rgba(64,76,118,0.92)' : sp.body;
  const belly = silhouette ? 'rgba(64,76,118,0.92)' : sp.belly;
  const fin = silhouette ? 'rgba(52,64,104,0.9)' : sp.fin;

  if (glow && !silhouette) {
    ctx.save();
    ctx.shadowColor = sp.accent;
    ctx.shadowBlur = 26;
    bodyPath(ctx, len, h, sp.eel, sp.pike);
    ctx.fillStyle = body; ctx.fill();
    ctx.restore();
  }

  // tail fin (forked, wagging)
  ctx.beginPath();
  ctx.moveTo(-len * 0.3, 0);
  ctx.quadraticCurveTo(-len * 0.45, -h * 0.42 + wag, -len * 0.51, -h * 0.64 + wag);
  ctx.quadraticCurveTo(-len * 0.41, wag * 0.6, -len * 0.51, h * 0.64 + wag);
  ctx.quadraticCurveTo(-len * 0.45, h * 0.42 + wag, -len * 0.3, 0);
  ctx.closePath();
  ctx.fillStyle = fin; ctx.fill();

  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.5);
  ctx.quadraticCurveTo(-len * 0.02, -h * (sp.eel ? 0.66 : 0.88), -len * 0.24, -h * 0.42);
  ctx.quadraticCurveTo(-len * 0.04, -h * 0.52, len * 0.16, -h * 0.5);
  ctx.closePath();
  ctx.fillStyle = fin; ctx.fill();

  // body with a belly gradient
  bodyPath(ctx, len, h, sp.eel, sp.pike);
  const grad = ctx.createLinearGradient(0, -h * 0.6, 0, h * 0.65);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.fill();

  if (!silhouette) {
    // pattern, clipped to the body
    ctx.save();
    bodyPath(ctx, len, h, sp.eel, sp.pike);
    ctx.clip();
    ctx.fillStyle = sp.accent;
    ctx.strokeStyle = sp.accent;
    if (sp.pattern === 'stripes') {
      ctx.globalAlpha = alpha * 0.4;
      for (let i = 0; i < 5; i++) {
        const x = len * (0.3 - i * 0.15);
        ctx.beginPath();
        ctx.ellipse(x, 0, len * 0.024, h * 0.72, 0.25, 0, TAU);
        ctx.fill();
      }
    } else if (sp.pattern === 'spots') {
      ctx.globalAlpha = alpha * 0.6;
      const spots = [[0.24, -0.2], [0.08, 0.12], [-0.08, -0.28], [-0.2, 0.05], [0.32, 0.18], [-0.02, -0.05], [0.16, -0.38]];
      for (const [sx, sy] of spots) {
        ctx.beginPath(); ctx.arc(len * sx, h * sy, len * 0.032, 0, TAU); ctx.fill();
      }
    } else if (sp.pattern === 'scales') {
      ctx.globalAlpha = alpha * 0.35;
      ctx.lineWidth = Math.max(1, len * 0.008);
      for (let row = -2; row <= 2; row++) {
        for (let col = 0; col < 7; col++) {
          const x = len * (0.34 - col * 0.1) + (row % 2) * len * 0.05;
          ctx.beginPath();
          ctx.arc(x, h * row * 0.26, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
    } else if (sp.pattern === 'glow') {
      ctx.globalAlpha = alpha * 0.9;
      for (let i = 0; i < 6; i++) {
        const x = len * (0.34 - i * 0.13);
        ctx.save();
        ctx.shadowColor = sp.accent; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(x, h * 0.08, len * 0.02, 0, TAU); ctx.fill();
        ctx.restore();
      }
    }
    // lateral sheen
    ctx.globalAlpha = alpha * 0.28;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(len * 0.05, -h * 0.3, len * 0.34, h * 0.16, -0.06, 0, TAU);
    ctx.fill();
    ctx.restore();

    // gill curve + pectoral fin
    ctx.strokeStyle = 'rgba(0,0,0,0.28)';
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.2, h * 0.18);
    ctx.quadraticCurveTo(len * 0.02, h * 0.62, -len * 0.06, h * 0.3);
    ctx.quadraticCurveTo(len * 0.08, h * 0.14, len * 0.2, h * 0.18);
    ctx.closePath();
    ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.9; ctx.fill(); ctx.globalAlpha = alpha;

    // whiskers for the catfish clan
    if (sp.whiskers) {
      ctx.strokeStyle = sp.accent;
      ctx.lineWidth = Math.max(1.2, len * 0.01);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(len * 0.47, h * 0.08 * s);
        ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.58, h * 0.52 * s);
        ctx.stroke();
      }
    }

    // eye + mouth
    const eyeR = clamp(len * 0.045, 2, 9);
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.16, eyeR, 0, TAU);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(len * 0.375, -h * 0.16, eyeR * 0.58, 0, TAU);
    ctx.fillStyle = '#1c2430'; ctx.fill();
    ctx.beginPath(); ctx.arc(len * 0.39, -h * 0.2, eyeR * 0.22, 0, TAU);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = Math.max(1.2, len * 0.011);
    ctx.beginPath();
    ctx.arc(len * 0.475, h * 0.08, len * 0.032, 0.5, 2.2);
    ctx.stroke();
  }
  ctx.restore();
}
