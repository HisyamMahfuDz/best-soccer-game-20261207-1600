// Players: creation, formations, AI movement, stamina and tackling.
// The human controls the home player nearest the ball; everyone else is AI.

import { PITCH, PLAYER_R, TEAMS, SPRINT_DRAIN, SPRINT_REGEN, SPRINT_MIN, clamp, dist } from './config.js';

const ROLES = ['GK', 'DF', 'DF', 'MF', 'FW'];

// Formation slots as fractions of the pitch, measured from the team's own goal.
const SLOTS = [
  { fx: 0.05, fy: 0.50 }, // goalkeeper
  { fx: 0.26, fy: 0.24 }, // defender
  { fx: 0.26, fy: 0.76 }, // defender
  { fx: 0.52, fy: 0.50 }, // midfielder
  { fx: 0.74, fy: 0.38 }, // forward
];

/** Build both squads of five, placed in their formations. */
export function makeTeams() {
  const squads = {};
  for (const key of ['home', 'away']) {
    const team = TEAMS[key];
    const dir = team.attackDir;
    squads[key] = SLOTS.map((slot, i) => {
      const homeX = dir === 1
        ? PITCH.x + PITCH.w * slot.fx
        : PITCH.x + PITCH.w * (1 - slot.fx);
      return {
        team: key,
        number: i + 1,
        role: ROLES[i],
        x: homeX,
        y: PITCH.y + PITCH.h * slot.fy,
        homeX,
        homeY: PITCH.y + PITCH.h * slot.fy,
        vx: 0,
        vy: 0,
        stamina: 100,
        sprinting: false,
        speed: 2.7,
        hasBall: false,
        tackleCooldown: 0,
      };
    });
  }
  return squads;
}

/** All ten players in one flat list. */
export function allPlayers(squads) {
  return [...squads.home, ...squads.away];
}

/** The player of a squad nearest a point. */
export function nearestPlayer(squad, x, y) {
  let best = squad[0];
  let bestD = Infinity;
  for (const p of squad) {
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/**
 * Move one player toward a target at a given speed, keeping inside the pitch
 * (goalkeepers may step a little into their goal mouth).
 */
export function moveToward(p, tx, ty, speed) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 1) return;
  const step = Math.min(speed, d);
  p.x += (dx / d) * step;
  p.y += (dy / d) * step;
  p.x = clamp(p.x, PITCH.x - 18, PITCH.x + PITCH.w + 18);
  p.y = clamp(p.y, PITCH.y + 8, PITCH.y + PITCH.h - 8);
}

/**
 * Pick the best pass target for a passer: a teammate ahead of the ball,
 * preferring open ones (far from the nearest opponent).
 */
export function bestPassTarget(squads, passer, ball) {
  const mates = squads[passer.team].filter((p) => p !== passer);
  const foes = squads[passer.team === 'home' ? 'away' : 'home'];
  let best = null;
  let bestScore = -Infinity;
  for (const m of mates) {
    const forward = (m.x - ball.x) * TEAMS[passer.team].attackDir;
    let nearestFoe = Infinity;
    for (const f of foes) nearestFoe = Math.min(nearestFoe, dist(m.x, m.y, f.x, f.y));
    const score = forward * 0.6 + nearestFoe * 0.9 - dist(ball.x, ball.y, m.x, m.y) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  }
  return best;
}

/**
 * AI for one outfield player: chase the ball when it is free or the other
 * team has it, support the carrier when a teammate has it, else hold shape
 * shifted toward the ball. Goalkeepers shuffle along their line.
 */
export function updateAiPlayer(p, state, ball) {
  const team = TEAMS[p.team];
  const attackX = team.attackDir === 1 ? PITCH.x + PITCH.w : PITCH.x;
  const ownGoalX = team.attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
  const carrier = ball.owner;

  if (p.role === 'GK') {
    const guardY = ball.y * 0.72 + (PITCH.y + PITCH.h / 2) * 0.28;
    const gx = ownGoalX + (team.attackDir === 1 ? -14 : 14);
    if (carrier && carrier.team !== p.team && Math.abs(ball.x - ownGoalX) < 260) {
      moveToward(p, ball.x * 0.25 + gx * 0.75, guardY, 2.4);
    } else {
      moveToward(p, gx, guardY, 1.6);
    }
    return;
  }

  const myTeamHasIt = carrier && carrier.team === p.team;
  const chase = !carrier || carrier.team !== p.team;
  const nearest = nearestPlayer(state.squads[p.team], ball.x, ball.y);
  if (chase && nearest === p) {
    // Press the ball carrier. Ease off near our own goal line so a press
    // never shoves the ball into our own net.
    const ownGoalX = team.attackDir === 1 ? PITCH.x : PITCH.x + PITCH.w;
    if (Math.abs(ball.x - ownGoalX) < 40 && carrier && carrier.team !== p.team) {
      moveToward(p, ball.x, ball.y, 2.2);
    } else {
      moveToward(p, ball.x, ball.y, 3.0);
    }
    return;
  }
  if (myTeamHasIt && carrier !== p) {
    // Make a run: push up-field and wide of the carrier.
    const lane = p.homeY < PITCH.y + PITCH.h / 2 ? -1 : 1;
    const tx = clamp(p.homeX + team.attackDir * 90, PITCH.x + 30, PITCH.x + PITCH.w - 30);
    const ty = clamp(carrier.y + lane * 110, PITCH.y + 30, PITCH.y + PITCH.h - 30);
    moveToward(p, tx, ty, 2.2);
    return;
  }
  // Hold formation, shifted a third of the way toward the ball.
  const tx = p.homeX + (ball.x - p.homeX) * 0.28;
  const ty = p.homeY + (ball.y - p.homeY) * 0.28;
  moveToward(p, tx, ty, 2.0);
}

/** Regenerate stamina for every player; sprinting drains it instead. */
export function updateStamina(p) {
  if (p.sprinting && p.stamina > 0) {
    p.stamina = Math.max(0, p.stamina - SPRINT_DRAIN);
  } else {
    p.stamina = Math.min(100, p.stamina + SPRINT_REGEN);
  }
  if (p.tackleCooldown > 0) p.tackleCooldown--;
}

/**
 * A defender touching the ball carrier wins it back, with a short cooldown
 * so one tackle cannot instantly flip possession back and forth.
 */
export function tryTackle(defender, ball) {
  if (!ball.owner || ball.owner.team === defender.team) return false;
  if (defender.tackleCooldown > 0) return false;
  if (dist(defender.x, defender.y, ball.x, ball.y) > PLAYER_R + 12) return false;
  defender.tackleCooldown = 45;
  ball.owner = defender;
  defender.hasBall = true;
  ball.vx = 0;
  ball.vy = 0;
  return true;
}

/** Can this player sprint right now? */
export function canSprint(p) {
  return p.stamina > SPRINT_MIN;
}
