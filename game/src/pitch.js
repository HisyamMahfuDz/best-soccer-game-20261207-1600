// Pitch drawing: mowing stripes, marked areas, goals and the centre spot.
// All art is drawn with canvas primitives — no image files, no network.

import { PITCH, GOAL_MOUTH, GOAL_DEPTH } from './config.js';

const STRIPE_A = '#2f9e44';
const STRIPE_B = '#2a8f3c';
const LINE = 'rgba(255,255,255,0.92)';

/** The goal mouth rectangle for one side ('left' or 'right'). */
export function goalRect(side) {
  const cy = PITCH.y + PITCH.h / 2;
  if (side === 'left') {
    return { x: PITCH.x - GOAL_DEPTH, y: cy - GOAL_MOUTH / 2, w: GOAL_DEPTH, h: GOAL_MOUTH };
  }
  return { x: PITCH.x + PITCH.w, y: cy - GOAL_MOUTH / 2, w: GOAL_DEPTH, h: GOAL_MOUTH };
}

/** Draw the grass, stripes and every marked line of the pitch. */
export function drawPitch(ctx) {
  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? STRIPE_A : STRIPE_B;
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }

  ctx.strokeStyle = LINE;
  ctx.fillStyle = LINE;
  ctx.lineWidth = 3;

  // Boundary.
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Halfway line and centre circle + spot.
  const cx = PITCH.x + PITCH.w / 2;
  const cy = PITCH.y + PITCH.h / 2;
  ctx.beginPath();
  ctx.moveTo(cx, PITCH.y);
  ctx.lineTo(cx, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 78, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, six-yard boxes and penalty spots, both ends.
  for (const side of [0, 1]) {
    const x0 = side === 0 ? PITCH.x : PITCH.x + PITCH.w;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(x0, cy - 130, 150 * dir, 260);
    ctx.strokeRect(x0, cy - 70, 62 * dir, 140);
    ctx.beginPath();
    ctx.arc(x0 + 108 * dir, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    // Penalty arc.
    ctx.beginPath();
    ctx.arc(x0 + 108 * dir, cy, 62, side === 0 ? -0.9 : Math.PI - 0.9, side === 0 ? 0.9 : Math.PI + 0.9);
    ctx.stroke();
    // Corner arcs: each quarter circle must stay inside the pitch.
    for (const cornerY of [PITCH.y, PITCH.y + PITCH.h]) {
      const top = cornerY === PITCH.y;
      const start = side === 0 ? (top ? 0 : -Math.PI / 2) : (top ? Math.PI / 2 : Math.PI);
      const end = side === 0 ? (top ? Math.PI / 2 : 0) : (top ? Math.PI : (3 * Math.PI) / 2);
      ctx.beginPath();
      ctx.arc(x0, cornerY, 18, start, end);
      ctx.stroke();
    }
  }
}

/** Draw a goal frame with a net pattern behind the mouth. */
export function drawGoal(ctx, side) {
  const g = goalRect(side);
  // Net: light mesh on a dark backing.
  ctx.fillStyle = '#dfe7ee';
  ctx.fillRect(g.x, g.y, g.w, g.h);
  ctx.strokeStyle = 'rgba(90,110,125,0.75)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const y = g.y + (g.h / 5) * i;
    ctx.beginPath();
    ctx.moveTo(g.x, y);
    ctx.lineTo(g.x + g.w, y);
    ctx.stroke();
  }
  for (let i = 1; i < 3; i++) {
    const x = g.x + (g.w / 3) * i;
    ctx.beginPath();
    ctx.moveTo(x, g.y);
    ctx.lineTo(x, g.y + g.h);
    ctx.stroke();
  }
  // Posts and crossbar.
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(g.x, g.y - 4, g.w, 5);
  ctx.fillRect(g.x, g.y + g.h - 1, g.w, 5);
  ctx.fillRect(side === 'left' ? g.x : g.x + g.w - 5, g.y - 4, 5, g.h + 9);
}
