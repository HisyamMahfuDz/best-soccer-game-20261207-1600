// Lightweight football AI. Every decision is a handful of distance checks
// — no search, no allocation-heavy planning — so 22 players stay cheap.
import { BALL, GOAL_HALF, PITCH, PLAYER, VIEW_H, VIEW_W } from './config.js';
import { clamp, dist } from './random.js';
import { goalY, pitchCenterY } from './world.js';

function dirTo(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  return { x: dx / d, y: dy / d, d };
}

function homeSpot(world, p) {
  // Formation spot, shifted toward the ball: the team shape slides as a
  // unit instead of every player chasing the ball.
  const bx = world.ball.x;
  const shift = clamp((bx - VIEW_W / 2) / VIEW_W, -1, 1) * 120;
  const dir = p.team === 0 ? 1 : -1;
  return { x: clamp(p.homeX + shift * dir, 20, VIEW_W - 20), y: p.homeY };
}

function nearestTeammateToBall(world, team, exclude) {
  let best = null;
  let bestD = Infinity;
  for (const q of world.players) {
    if (q.team !== team || q.gk || q === exclude) continue;
    const d = dist(q.x, q.y, world.ball.x, world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = q;
    }
  }
  return { player: best, d: bestD };
}

function nearestOpponentTo(world, p) {
  let bestD = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    bestD = Math.min(bestD, dist(p.x, p.y, q.x, q.y));
  }
  return bestD;
}

// Goalkeeper: hold the line, track the ball's height, rush out when a shot
// is flying at the goal.
function gkDecision(world, p) {
  const b = world.ball;
  const cy = goalY();
  const goalX = p.team === 0 ? 24 : VIEW_W - 24;
  const ballComing = b.owner === null
    && ((p.team === 0 && b.vx < -160) || (p.team === 1 && b.vx > 160));
  const ballClose = Math.abs(b.x - goalX) < 260;
  if (ballComing && ballClose) {
    // Dive to the ball's line: meet it where it will cross our line.
    const t = Math.abs((goalX - b.x) / Math.max(1, Math.abs(b.vx)));
    const iy = clamp(b.y + b.vy * t, cy - GOAL_HALF - 14, cy + GOAL_HALF + 14);
    const d = dirTo(p.x, p.y, goalX, iy);
    return { move: d, sprint: true, action: null };
  }
  const ty = clamp(b.y, cy - GOAL_HALF - 8, cy + GOAL_HALF + 8);
  const tx = goalX + (p.team === 0 ? 6 : -6);
  const d = dirTo(p.x, p.y, tx, ty);
  if (d.d < 6) return { move: { x: 0, y: 0 }, sprint: false, action: null };
  return { move: d, sprint: false, action: null };
}

// Outfield player with the ball: dribble at goal, pass under pressure,
// shoot when in range.
function withBallDecision(world, p) {
  const goalX = p.team === 0 ? VIEW_W : 0;
  const cy = goalY();
  const dGoal = dist(p.x, p.y, goalX, cy);
  const pressure = nearestOpponentTo(world, p);
  // Shoot when in range and not about to be tackled, or close in anyway.
  if ((dGoal < 300 && pressure > 20) || dGoal < 200) {
    return { move: { x: 0, y: 0 }, sprint: false, action: 'shoot' };
  }
  if (pressure < 20 && p.kickCd <= 0) {
    return { move: { x: 0, y: 0 }, sprint: false, action: world.rng() < 0.5 ? 'pass' : 'through' };
  }
  const d = dirTo(p.x, p.y, goalX, cy + (p.y - cy) * 0.3);
  // Curve the run slightly away from the nearest opponent.
  let ox = 0;
  let oy = 0;
  let bestOpp = Infinity;
  for (const q of world.players) {
    if (q.team === p.team) continue;
    const dd = dist(p.x, p.y, q.x, q.y);
    if (dd < bestOpp) {
      bestOpp = dd;
      ox = p.x - q.x;
      oy = p.y - q.y;
    }
  }
  if (bestOpp < 40) {
    const m = Math.max(1, Math.sqrt(ox * ox + oy * oy));
    d.x = (d.x + (ox / m) * 0.5) / 1.5;
    d.y = (d.y + (oy / m) * 0.5) / 1.5;
  }
  return { move: d, sprint: bestOpp > 60 && dGoal > 200, action: null };
}

// Outfield player without the ball.
function withoutBallDecision(world, p) {
  const b = world.ball;
  const carrier = b.owner;
  if (!carrier) {
    // Loose ball: the nearest teammate chases it, the rest hold shape.
    const { player: chaser } = nearestTeammateToBall(world, p.team);
    if (chaser === p) {
      const d = dirTo(p.x, p.y, b.x, b.y);
      return { move: d, sprint: d.d > 90, action: null };
    }
    const spot = homeSpot(world, p);
    const d = dirTo(p.x, p.y, spot.x, spot.y);
    if (d.d < 8) return { move: { x: 0, y: 0 }, sprint: false, action: null };
    return { move: d, sprint: false, action: null };
  }
  if (carrier.team === p.team) {
    // Teammate has it: hold shape, push up in support, stay onside-ish.
    const spot = homeSpot(world, p);
    const up = p.team === 0 ? 46 : -46;
    const d = dirTo(p.x, p.y, clamp(spot.x + up, 20, VIEW_W - 20), spot.y);
    if (d.d < 8) return { move: { x: 0, y: 0 }, sprint: false, action: null };
    return { move: d, sprint: false, action: null };
  }
  // Defending: the two nearest press the carrier, the rest hold shape.
  const mates = world.players
    .filter((q) => q.team === p.team && !q.gk)
    .sort((a, b2) => dist(a.x, a.y, carrier.x, carrier.y) - dist(b2.x, b2.y, carrier.x, carrier.y));
  const rank = mates.indexOf(p);
  if (rank === 0 || rank === 1) {
    const d = dirTo(p.x, p.y, carrier.x, carrier.y);
    const action = d.d < PLAYER.tackleRange + 4 && p.tackleCd <= 0 ? 'tackle' : null;
    return { move: d, sprint: d.d > 70, action };
  }
  // Second line: mark the space between the carrier and our goal.
  const goalX = p.team === 0 ? 24 : VIEW_W - 24;
  const mx = carrier.x + (goalX - carrier.x) * 0.35;
  const my = carrier.y + (pitchCenterY() - carrier.y) * 0.2;
  const d = dirTo(p.x, p.y, mx, my);
  if (d.d < 10) return { move: { x: 0, y: 0 }, sprint: false, action: null };
  return { move: d, sprint: false, action: null };
}

export function decide(world, p) {
  if (p.gk) return gkDecision(world, p);
  if (world.ball.owner === p) return withBallDecision(world, p);
  return withoutBallDecision(world, p);
}
