// The ball: physics, dribbling, kicks, and goal detection.
// The ball rides with its owner while dribbled, and flies free on passes
// and shots, with friction and a small bounce off the pitch walls.

import { PITCH, GOAL_MOUTH, GOAL_DEPTH, BALL_R, TEAMS, clamp, dist } from './config.js';

/** A fresh ball at the centre spot, owned by nobody. */
export function makeBall() {
  return {
    x: PITCH.x + PITCH.w / 2,
    y: PITCH.y + PITCH.h / 2,
    vx: 0,
    vy: 0,
    owner: null, // the player dribbling it, or null while it flies free
    spin: 0, // visual rotation for the ball's panel marks
    air: 0, // 0 on the ground, >0 while a shot rises
  };
}

/** Put the ball at the centre spot for a kick-off. */
export function resetBall(ball) {
  ball.x = PITCH.x + PITCH.w / 2;
  ball.y = PITCH.y + PITCH.h / 2;
  ball.vx = 0;
  ball.vy = 0;
  ball.owner = null;
  ball.air = 0;
}

/**
 * Launch the ball toward (tx, ty) at the given speed. A hard shot lifts
 * the ball (air > 0), which shrinks its shadow while it travels.
 */
export function kickBall(ball, tx, ty, speed, lift = 0) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * speed;
  ball.vy = (dy / d) * speed;
  ball.owner = null;
  ball.air = lift;
}

/** The ball sticks to its owner's feet, a step ahead of where they run. */
function dribble(ball, owner) {
  let dirX = owner.vx;
  let dirY = owner.vy;
  // Standing still, the ball rests ahead of the owner, toward the goal
  // they attack — never hidden underneath their own circle.
  if (Math.hypot(dirX, dirY) < 0.5) {
    dirX = TEAMS[owner.team].attackDir;
    dirY = 0;
  }
  const len = Math.hypot(dirX, dirY) || 1;
  ball.x = owner.x + (dirX / len) * 20;
  ball.y = owner.y + (dirY / len) * 20;
  ball.vx = 0;
  ball.vy = 0;
}

/**
 * Step the ball one frame. Returns 'home' or 'away' when a goal is scored
 * (the team that scored), or null.
 */
export function updateBall(ball) {
  if (ball.owner) {
    dribble(ball, ball.owner);
    ball.spin += 0.05;
    return null;
  }
  ball.x += ball.vx;
  ball.y += ball.vy;
  ball.vx *= 0.982;
  ball.vy *= 0.982;
  ball.spin += Math.hypot(ball.vx, ball.vy) * 0.06;
  if (ball.air > 0) ball.air = Math.max(0, ball.air - 0.35);

  const cy = PITCH.y + PITCH.h / 2;
  const inMouth = Math.abs(ball.y - cy) < GOAL_MOUTH / 2 - 4;

  // Goal lines: inside the mouth the ball crosses into the net. The Foxes
  // attack right, so a right-net goal is theirs; the Sharks attack left.
  if (ball.x < PITCH.x - GOAL_DEPTH + 6 && inMouth) return 'away';
  if (ball.x > PITCH.x + PITCH.w + GOAL_DEPTH - 6 && inMouth) return 'home';
  // Walls elsewhere: bounce off the touchlines and the goal-line outside the mouth.
  if (ball.y < PITCH.y + BALL_R) {
    ball.y = PITCH.y + BALL_R;
    ball.vy = Math.abs(ball.vy) * 0.6;
  }
  if (ball.y > PITCH.y + PITCH.h - BALL_R) {
    ball.y = PITCH.y + PITCH.h - BALL_R;
    ball.vy = -Math.abs(ball.vy) * 0.6;
  }
  if (ball.x < PITCH.x + BALL_R && !inMouth) {
    ball.x = PITCH.x + BALL_R;
    ball.vx = Math.abs(ball.vx) * 0.6;
  }
  if (ball.x > PITCH.x + PITCH.w - BALL_R && !inMouth) {
    ball.x = PITCH.x + PITCH.w - BALL_R;
    ball.vx = -Math.abs(ball.vx) * 0.6;
  }
  // Keep the ball from resting deep behind a goal outside the mouth.
  ball.x = clamp(ball.x, PITCH.x - GOAL_DEPTH, PITCH.x + PITCH.w + GOAL_DEPTH);
  return null;
}

/**
 * Who owns the ball right now: the nearest player within reach of a free
 * ball claims it. A fast ball can be trapped only when it has slowed down.
 */
export function claimBall(ball, players) {
  if (ball.owner) return;
  if (Math.hypot(ball.vx, ball.vy) > 6.5) return;
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    const d = dist(p.x, p.y, ball.x, ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  if (best && bestD < 22) {
    ball.owner = best;
    best.hasBall = true;
  }
}

/** Clear the hasBall flag on every player (called when possession changes). */
export function clearOwners(players) {
  for (const p of players) p.hasBall = false;
}
