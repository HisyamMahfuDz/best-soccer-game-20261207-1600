// The crowd: coloured stands around the pitch, excitement that jumps on
// goals, and confetti. The stands are drawn from a seeded dot field so the
// scene looks the same every load.

import { PITCH, CANVAS_W, CANVAS_H, makeRng } from './config.js';

const DOT_COLORS = ['#ffd23f', '#ff6b6b', '#7fe3ff', '#ffffff', '#ff9f43', '#c56cf0', '#1dd1a1'];

/** Build the crowd state: one dot per seat, with a home colour bias. */
export function makeCrowd() {
  const rng = makeRng(20261207);
  const dots = [];
  const bands = [
    { x0: 20, y0: 30, x1: CANVAS_W - 20, y1: 100 }, // north stand
    { x0: 20, y0: CANVAS_H - 62, x1: CANVAS_W - 20, y1: CANVAS_H - 14 }, // south stand
    { x0: 14, y0: 110, x1: 84, y1: CANVAS_H - 70 }, // west stand
    { x0: CANVAS_W - 84, y0: 110, x1: CANVAS_W - 14, y1: CANVAS_H - 70 }, // east stand
  ];
  for (const b of bands) {
    for (let y = b.y0 + 6; y < b.y1; y += 13) {
      for (let x = b.x0 + 6; x < b.x1; x += 12) {
        dots.push({
          x,
          y,
          r: 3 + rng() * 1.6,
          color: DOT_COLORS[Math.floor(rng() * DOT_COLORS.length)],
          phase: rng() * Math.PI * 2,
        });
      }
    }
  }
  return {
    dots,
    excitement: 0.25, // 0 calm … 1 roaring
    particles: [], // confetti pieces
    burst() {
      const brng = makeRng(777 + Math.floor(Math.random() * 1000));
      for (let i = 0; i < 160; i++) {
        this.particles.push({
          x: PITCH.x + brng() * PITCH.w,
          y: PITCH.y + brng() * 120,
          vx: (brng() - 0.5) * 5,
          vy: 1 + brng() * 3,
          color: DOT_COLORS[Math.floor(brng() * DOT_COLORS.length)],
          life: 90 + brng() * 60,
        });
      }
      // Cap the confetti so repeated goals cannot grow the array forever.
      if (this.particles.length > 480) this.particles.splice(0, this.particles.length - 480);
    },
  };
}

/** Calm the crowd down and age the confetti one frame. */
export function updateCrowd(crowd) {
  crowd.excitement = Math.max(0.22, crowd.excitement - 0.0035);
  for (const p of crowd.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.05;
    p.life--;
  }
  crowd.particles = crowd.particles.filter((p) => p.life > 0 && p.y < CANVAS_H);
}

/** Draw the stands: dark terraces, then every dot, bouncing with excitement. */
export function drawCrowd(ctx, crowd, frame) {
  ctx.fillStyle = '#232a33';
  ctx.fillRect(8, 18, CANVAS_W - 16, 92);
  ctx.fillRect(8, CANVAS_H - 74, CANVAS_W - 16, 62);
  ctx.fillRect(6, 108, 82, CANVAS_H - 178);
  ctx.fillRect(CANVAS_W - 88, 108, 82, CANVAS_H - 178);
  const jump = crowd.excitement * 7;
  for (const d of crowd.dots) {
    const bob = Math.sin(frame * 0.12 + d.phase) * jump * 0.5;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y + bob - jump * 0.4, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Confetti over the pitch.
  for (const p of crowd.particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 5, 8);
  }
}

/** The big celebration banner across the middle of the pitch. */
export function drawGoalBanner(ctx, text, subtext) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,20,0.72)';
  ctx.fillRect(240, 300, 800, 120);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.strokeRect(240, 300, 800, 120);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(text, 640, 358);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(subtext, 640, 398);
  ctx.restore();
}
