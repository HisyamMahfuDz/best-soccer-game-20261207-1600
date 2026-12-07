// Pixel Soccer Lite — world state, physics and match flow. No drawing
// here; rendering lives in render.js and decisions live in ai.js.
import {
  BALL, FORMATION, GOAL_DEPTH, GOAL_HALF, HALF_MINUTES, MATCH_REAL_SECONDS,
  PITCH, PLAYER, ROLES, TEAMS, VIEW_H, VIEW_W,
} from './config.js';
import { clamp, dist, makeRng } from './random.js';
import { decide } from './ai.js';

export const PHASE_TITLE = 'title';
export const PHASE_SELECT = 'select';
export const PHASE_HOWTO = 'howto';
export const PHASE_SETTINGS = 'settings';
export const PHASE_PLAY = 'play';
export const PHASE_GOAL = 'goal';
export const PHASE_HALF = 'half';
export const PHASE_PAUSE = 'pause';
export const PHASE_FULLTIME = 'fulltime';

const STEP = 1 / 60;

export function createWorld(seed, homeKey, awayKey, settings) {
  const rng = makeRng(seed);
  const world = {
    seed,
    rng,
    settings,
    time: 0, // wall-clock time inside the world (animations, cooldowns)
    clock: 0, // real seconds of match played
    half: 1,
    phase: PHASE_TITLE,
    prevPhase: PHASE_PLAY,
    homeKey,
    awayKey,
    teams: [TEAMS[homeKey], TEAMS[awayKey]],
    score: [0, 0],
    players: [],
    ball: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, owner: null, lastTouch: 0 },
    ref: { x: VIEW_W / 2, y: PITCH.y + PITCH.h / 2, frame: 0, animT: 0 },
    stats: { shots: [0, 0], poss: [0, 0], tackles: [0, 0] },
    dead: null, // { kind, team, timer, x, y, taker }
    goalTimer: 0,
    goalScorer: -1,
    halfTimer: 0,
    kickoffTeam: 0,
    banner: null, // { text, sub, timer }
    confetti: [],
    events: [], // sound/event cues drained by main.js
    crowdExcite: 0, // 0..1, decays; drives the crowd wave
    autopilot: false, // when true, both teams are AI-driven (screenshots)
    controlled: null,
    menuIndex: 0,
    selectSide: 0, // 0 = picking your team, 1 = picking the opponent
    selectPick: [0, 1],
  };
  for (let team = 0; team < 2; team += 1) {
    for (let i = 0; i < 11; i += 1) {
      world.players.push({
        team, idx: i, role: ROLES[i], gk: FORMATION[i].gk === true,
        x: 0, y: 0, vx: 0, vy: 0, faceX: team === 0 ? 1 : -1, faceY: 0,
        homeX: 0, homeY: 0, stamina: 100, kickCd: 0, tackleCd: 0,
        tackleAnim: 0, stumble: 0, animT: rng() * 2, speed: 0,
        noPickup: 0, controlled: false,
      });
    }
  }
  resetPositions(world, 0);
  world.ball.x = VIEW_W / 2;
  world.ball.y = PITCH.y + PITCH.h / 2;
  world.controlled = nearestOutfield(world, 0);
  world.controlled.controlled = true;
  return world;
}

export function pitchCenterY() {
  return PITCH.y + PITCH.h / 2;
}

export function goalY() {
  return pitchCenterY();
}

// Place every player on its formation spot. `kickTeam` gets the ball at
// kick-off; its centre-forward stands beside the ball.
export function resetPositions(world, kickTeam) {
  const cy = pitchCenterY();
  for (const p of world.players) {
    const f = FORMATION[p.idx];
    const fx = p.team === 0 ? f.x : 1 - f.x;
    p.homeX = PITCH.x + fx * PITCH.w;
    p.homeY = PITCH.y + f.y * PITCH.h;
    p.x = p.homeX;
    p.y = p.homeY;
    p.vx = 0;
    p.vy = 0;
    p.faceX = p.team === 0 ? 1 : -1;
    p.faceY = 0;
    p.stumble = 0;
    p.tackleAnim = 0;
  }
  // Kick-off shape: the two forwards flank the centre spot.
  const kf = world.players.filter((p) => p.team === kickTeam && p.role === 'FW');
  if (kf.length >= 2) {
    kf[0].x = VIEW_W / 2 - 14;
    kf[0].y = cy - 10;
    kf[1].x = VIEW_W / 2 + 14;
    kf[1].y = cy + 10;
  }
  const other = world.players.filter((p) => p.team === 1 - kickTeam && p.role === 'FW');
  if (other.length >= 2) {
    other[0].x = VIEW_W / 2 - 40;
    other[0].y = cy - 26;
    other[1].x = VIEW_W / 2 + 40;
    other[1].y = cy + 26;
  }
  world.ball.x = VIEW_W / 2;
  world.ball.y = cy;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = null;
  world.ball.lastTouch = kickTeam;
  world.kickoffTeam = kickTeam;
  world.dead = null;
  if (world.controlled) world.controlled.controlled = false;
  world.controlled = nearestOutfield(world, 0);
  world.controlled.controlled = true;
}

export function nearestOutfield(world, team) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== team || p.gk) continue;
    const d = dist(p.x, p.y, world.ball.x, world.ball.y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best || world.players[team * 11];
}

export function matchMinutes(world) {
  return (world.clock / MATCH_REAL_SECONDS) * 90;
}

export function clockText(world) {
  const mm = matchMinutes(world);
  const m = Math.floor(mm);
  const s = Math.floor((mm - m) * 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function halfLabel(world) {
  return world.half === 1 ? '1st' : '2nd';
}

function setBanner(world, text, sub, seconds) {
  world.banner = { text, sub: sub || '', timer: seconds };
}

function startDeadBall(world, kind, team, x, y) {
  const taker = nearestOutfieldTo(world, team, x, y);
  world.dead = { kind, team, timer: 1.0, x, y, taker };
  world.ball.x = x;
  world.ball.y = y;
  world.ball.z = 0;
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.owner = null;
  world.ball.lastTouch = team;
  if (taker) {
    taker.x = clamp(x + (team === 0 ? -16 : 16), 6, VIEW_W - 6);
    taker.y = clamp(y, PITCH.y + 6, VIEW_H - 6);
    taker.vx = 0;
    taker.vy = 0;
  }
  const label = { kickoff: 'Kick-off', throwin: 'Throw-in', corner: 'Corner', goalkick: 'Goal kick' }[kind];
  setBanner(world, label, world.teams[team].name, 1.0);
}

function nearestOutfieldTo(world, team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of world.players) {
    if (p.team !== team || p.gk) continue;
    const d = dist(p.x, p.y, x, y);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

function doGoal(world, team) {
  world.score[team] += 1;
  world.goalScorer = team;
  world.phase = PHASE_GOAL;
  world.goalTimer = 2.6;
  world.dead = null;
  world.ball.owner = null;
  // Freeze the ball just inside the net so the celebration frame shows it.
  world.ball.vx = 0;
  world.ball.vy = 0;
  world.ball.vz = 0;
  world.ball.z = Math.max(0, world.ball.z);
  world.ball.x = clamp(world.ball.x, -10, VIEW_W + 10);
  world.crowdExcite = 1;
  setBanner(world, 'GOAL!', `${world.teams[team].full} score`, 2.6);
  world.events.push('goal');
  // Confetti burst over the pitch.
  if (world.settings.quality !== 'low') {
    for (let i = 0; i < 130; i += 1) {
      world.confetti.push({
        x: world.rng() * VIEW_W,
        y: PITCH.y + world.rng() * 120,
        vx: (world.rng() - 0.5) * 60,
        vy: 30 + world.rng() * 70,
        color: ['#e03131', '#f2c200', '#2f6fd0', '#f5f5f5', '#1d7a37'][Math.floor(world.rng() * 5)],
        life: 2.6,
        size: 3 + Math.floor(world.rng() * 3),
      });
    }
  }
}

function checkBounds(world) {
  const b = world.ball;
  const cy = goalY();
  // Crossed a goal line.
  if (b.x < -GOAL_DEPTH || b.x > VIEW_W + GOAL_DEPTH) return;
  if (b.x < 0 || b.x > VIEW_W) {
    const attackingRight = b.x > VIEW_W;
    const inMouth = Math.abs(b.y - cy) < GOAL_HALF;
    if (inMouth && b.z < 30) {
      doGoal(world, attackingRight ? 0 : 1);
      return;
    }
    // Over the bar or wide of the post: goal kick or corner.
    const attackingTeam = attackingRight ? 0 : 1;
    if (b.lastTouch === attackingTeam) {
      const gx = attackingRight ? VIEW_W - 60 : 60;
      startDeadBall(world, 'goalkick', 1 - attackingTeam, gx, cy);
    } else {
      const cx = attackingRight ? VIEW_W - 14 : 14;
      const cyy = b.y < cy ? PITCH.y + 14 : VIEW_H - 14;
      startDeadBall(world, 'corner', attackingTeam, cx, cyy);
    }
    return;
  }
  // Crossed a touchline.
  if (b.y < PITCH.y || b.y > VIEW_H) {
    const team = 1 - b.lastTouch;
    startDeadBall(world, 'throwin', team, clamp(b.x, 20, VIEW_W - 20), b.y < PITCH.y ? PITCH.y + 8 : VIEW_H - 8);
  }
}

function kickBall(world, p, tx, ty, speed, lift) {
  const b = world.ball;
  const dx = tx - b.x;
  const dy = ty - b.y;
  const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
  b.owner = null;
  b.vx = (dx / d) * speed;
  b.vy = (dy / d) * speed;
  b.vz = lift || 0;
  b.lastTouch = p.team;
  p.kickCd = PLAYER.kickCooldown;
  p.noPickup = world.time + 0.35;
  world.events.push('kick');
}

function bestPassTarget(world, p, through) {
  const mates = world.players.filter((q) => q.team === p.team && q !== p && !q.gk);
  const goalX = p.team === 0 ? VIEW_W : 0;
  let best = null;
  let bestScore = -Infinity;
  for (const q of mates) {
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    if (d < 40 || d > 380) continue;
    // Prefer teammates ahead of the carrier, in the facing direction.
    const align = (dx * p.faceX + dy * p.faceY) / d;
    const forward = ((q.x - p.x) * (p.team === 0 ? 1 : -1)) / d;
    // Prefer open teammates.
    let nearestOpp = Infinity;
    for (const o of world.players) {
      if (o.team === p.team) continue;
      nearestOpp = Math.min(nearestOpp, dist(q.x, q.y, o.x, o.y));
    }
    const open = Math.min(nearestOpp, 90) / 90;
    const advanced = through ? ((q.x - (p.team === 0 ? 0 : VIEW_W)) / VIEW_W) * (p.team === 0 ? 1 : -1) : 0;
    const score = align * 1.2 + forward * 0.8 + open * 0.9 + advanced * 1.4 - d / 500;
    if (score > bestScore) {
      bestScore = score;
      best = q;
    }
  }
  return best;
}

function tryPass(world, p, through) {
  if (!world.ball.owner || world.ball.owner !== p) return false;
  const target = bestPassTarget(world, p, through);
  if (!target) return false;
  const goalX = p.team === 0 ? VIEW_W : 0;
  let tx = target.x;
  let ty = target.y;
  if (through) {
    tx = clamp(target.x + (goalX - target.x) * 0.25, 30, VIEW_W - 30);
    ty = clamp(target.y + (target.y - p.y) * 0.2, PITCH.y + 10, VIEW_H - 10);
  } else {
    // Lead the receiver slightly.
    tx += target.vx * 0.25;
    ty += target.vy * 0.25;
  }
  kickBall(world, p, tx, ty, through ? BALL.throughSpeed : BALL.passSpeed, 0);
  world.events.push('pass');
  return true;
}

function tryShoot(world, p, aimY) {
  if (!world.ball.owner || world.ball.owner !== p) return false;
  const goalX = p.team === 0 ? VIEW_W : 0;
  const cy = goalY();
  const d = dist(p.x, p.y, goalX, cy);
  const spread = 34; // wide enough that corner shots can beat the keeper
  const ty = aimY !== undefined ? aimY : cy + (world.rng() * 2 - 1) * spread;
  const lift = d > 300 ? 190 : 0;
  kickBall(world, p, goalX, ty, BALL.shootSpeed, lift);
  world.stats.shots[p.team] += 1;
  return true;
}

function tryTackle(world, p) {
  if (p.tackleCd > 0) return;
  p.tackleCd = PLAYER.tackleCooldown;
  p.tackleAnim = 0.3;
  const carrier = world.ball.owner;
  if (!carrier || carrier.team === p.team) return;
  if (dist(p.x, p.y, carrier.x, carrier.y) > PLAYER.tackleRange + 6) return;
  world.stats.tackles[p.team] += 1;
  if (world.rng() < 0.55) {
    // Won it: the ball pops loose away from the tackler.
    const b = world.ball;
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
    b.owner = null;
    b.vx = (dx / d) * 200;
    b.vy = (dy / d) * 200;
    b.vz = 60;
    b.lastTouch = p.team;
    carrier.stumble = 0.45;
    carrier.noPickup = world.time + 0.5;
    p.noPickup = world.time + 0.15;
    world.events.push('tackle');
  }
}

function movePlayer(world, p, mx, my, sprint, dt) {
  const max = sprint && p.stamina > 1 ? PLAYER.sprint : PLAYER.run;
  if (sprint && p.stamina > 1 && (mx !== 0 || my !== 0)) {
    p.stamina = Math.max(0, p.stamina - PLAYER.staminaDrain * dt);
  } else {
    p.stamina = Math.min(100, p.stamina + PLAYER.staminaRegen * dt);
  }
  const stumbleFactor = p.stumble > 0 ? 0.45 : 1;
  const tx = mx * max * stumbleFactor;
  const ty = my * max * stumbleFactor;
  p.vx += clamp(tx - p.vx, -PLAYER.accel * dt, PLAYER.accel * dt);
  p.vy += clamp(ty - p.vy, -PLAYER.accel * dt, PLAYER.accel * dt);
  p.x = clamp(p.x + p.vx * dt, 4, VIEW_W - 4);
  p.y = clamp(p.y + p.vy * dt, PITCH.y + 4, VIEW_H - 4);
  p.speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
  if (p.speed > 12) {
    p.faceX = p.vx / p.speed;
    p.faceY = p.vy / p.speed;
  }
  p.animT += dt * (0.6 + p.speed / 60);
}

function updateBall(world, dt) {
  const b = world.ball;
  if (b.owner) {
    const o = b.owner;
    b.x = o.x + o.faceX * 11;
    b.y = o.y + o.faceY * 11 + 4;
    b.z = 0;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    return;
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  // Vertical motion: gravity pulls the ball down, the ground bounces it.
  // (The old shape let z slip below 0 and then never recover.)
  if (b.z > 0 || b.vz > 0) {
    b.vz -= BALL.gravity * dt;
    b.z += b.vz * dt;
    if (b.z <= 0) {
      b.z = 0;
      b.vz = -b.vz * BALL.bounce;
      b.vx *= 0.7;
      b.vy *= 0.7;
      if (Math.abs(b.vz) > 60) world.events.push('bounce');
      if (Math.abs(b.vz) < 40) b.vz = 0;
    }
  }
  const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
  if (sp > 0) {
    const dec = BALL.friction * dt;
    const ns = Math.max(0, sp - dec);
    b.vx = (b.vx / sp) * ns;
    b.vy = (b.vy / sp) * ns;
    if (ns > BALL.maxSpeed) {
      b.vx = (b.vx / ns) * BALL.maxSpeed;
      b.vy = (b.vy / ns) * BALL.maxSpeed;
    }
  }
  // Goalkeeper saves: a fast ball heading for the goal is parried when the
  // keeper gets a hand to it. Without this, every shot on target is a goal.
  if (!b.owner && b.z < 24) {
    for (const p of world.players) {
      if (!p.gk) continue;
      const towardGoal = (p.team === 0 && b.vx < -120) || (p.team === 1 && b.vx > 120);
      if (!towardGoal) continue;
      if (dist(p.x, p.y, b.x, b.y) < 26) {
        b.vx = -b.vx * 0.3 + (world.rng() - 0.5) * 120;
        b.vy = -b.vy * 0.3 + (world.rng() - 0.5) * 160;
        b.vz = 90;
        b.lastTouch = p.team;
        p.noPickup = world.time + 0.4;
        world.events.push('bounce');
        break;
      }
    }
  }
  // Pickup.
  if (b.z < 16) {
    const bSpeed = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
    if (bSpeed < BALL.pickupMaxSpeed) {
      for (const p of world.players) {
        if (world.time < p.noPickup) continue;
        if (dist(p.x, p.y, b.x, b.y) < BALL.pickupRange) {
          b.owner = p;
          b.lastTouch = p.team;
          b.vx = 0;
          b.vy = 0;
          b.vz = 0;
          break;
        }
      }
    }
  }
}

// Soft separation so players never stack on one spot.
function separatePlayers(world) {
  const ps = world.players;
  for (let i = 0; i < ps.length; i += 1) {
    for (let j = i + 1; j < ps.length; j += 1) {
      const a = ps[i];
      const c = ps[j];
      const dx = c.x - a.x;
      const dy = c.y - a.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      const min = PLAYER.radius * 2 - 2;
      if (d > 0.01 && d < min) {
        const push = (min - d) / 2;
        const nx = dx / d;
        const ny = dy / d;
        a.x -= nx * push;
        a.y -= ny * push;
        c.x += nx * push;
        c.y += ny * push;
      }
    }
  }
}

function switchControl(world, dir) {
  const team = 0;
  const out = world.players.filter((p) => p.team === team && !p.gk);
  out.sort((a, b2) => dist(a.x, a.y, world.ball.x, world.ball.y) - dist(b2.x, b2.y, world.ball.x, world.ball.y));
  const cur = out.indexOf(world.controlled);
  const next = out[(cur + dir + out.length) % out.length];
  if (next && next !== world.controlled) {
    world.controlled.controlled = false;
    world.controlled = next;
    next.controlled = true;
  }
}

// One fixed step of the match. `input` may be null in pure simulation.
export function stepWorld(world, dt, input) {
  world.time += dt;
  if (world.banner) {
    world.banner.timer -= dt;
    if (world.banner.timer <= 0) world.banner = null;
  }
  world.crowdExcite = Math.max(0, world.crowdExcite - dt * 0.25);
  for (const c of world.confetti) {
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.vy += 40 * dt;
    c.life -= dt;
  }
  world.confetti = world.confetti.filter((c) => c.life > 0);

  if (world.phase === PHASE_GOAL) {
    world.goalTimer -= dt;
    updateBall(world, dt);
    if (world.goalTimer <= 0) {
      resetPositions(world, 1 - world.goalScorer);
      world.phase = PHASE_PLAY;
      startDeadBall(world, 'kickoff', 1 - world.goalScorer, VIEW_W / 2, pitchCenterY());
    }
    return;
  }

  if (world.phase === PHASE_HALF) {
    world.halfTimer -= dt;
    if (world.halfTimer <= 0) {
      world.half = 2;
      resetPositions(world, 1 - world.kickoffTeam);
      world.phase = PHASE_PLAY;
      startDeadBall(world, 'kickoff', 1 - world.kickoffTeam, VIEW_W / 2, pitchCenterY());
      setBanner(world, '2nd HALF', 'Kick-off', 1.4);
    }
    return;
  }

  if (world.phase !== PHASE_PLAY) {
    // Title / menus / pause / full time: players idle, ball still.
    for (const p of world.players) p.animT += dt * 0.5;
    return;
  }

  // Match clock.
  world.clock += dt;
  const mm = matchMinutes(world);
  if (world.half === 1 && mm >= HALF_MINUTES) {
    world.phase = PHASE_HALF;
    world.halfTimer = 2.2;
    setBanner(world, 'HALF TIME', `${world.teams[0].name} ${world.score[0]} - ${world.score[1]} ${world.teams[1].name}`, 2.2);
    world.events.push('whistle');
    return;
  }
  if (mm >= 90) {
    world.phase = PHASE_FULLTIME;
    world.events.push('whistle-long');
    return;
  }

  // Dead-ball pause: the taker waits, everyone else holds.
  if (world.dead) {
    world.dead.timer -= dt;
    if (world.dead.timer <= 0) {
      const taker = world.dead.taker;
      world.dead = null;
      if (taker) {
        world.ball.owner = taker;
        world.ball.lastTouch = taker.team;
      }
    }
    for (const p of world.players) p.animT += dt * 0.5;
    return;
  }

  // Possession stats.
  if (world.ball.owner) world.stats.poss[world.ball.owner.team] += dt;

  // Cooldowns.
  for (const p of world.players) {
    p.kickCd = Math.max(0, p.kickCd - dt);
    p.tackleCd = Math.max(0, p.tackleCd - dt);
    p.tackleAnim = Math.max(0, p.tackleAnim - dt);
    p.stumble = Math.max(0, p.stumble - dt);
  }

  // Decide control: the human drives the nearest outfield player of team 0
  // to the ball whenever possession changes to team 0 or the ball is loose.
  if (!world.autopilot) {
    const carrier = world.ball.owner;
    if (!carrier || carrier.team === 0) {
      const near = nearestOutfield(world, 0);
      if (near !== world.controlled) {
        world.controlled.controlled = false;
        world.controlled = near;
        near.controlled = true;
      }
    }
    if (input) {
      if (input.switchNext) switchControl(world, 1);
      if (input.switchPrev) switchControl(world, -1);
    }
  }

  // Move every player.
  for (const p of world.players) {
    const isControlled = !world.autopilot && p === world.controlled;
    let mv = { x: 0, y: 0 };
    let sprint = false;
    let act = null;
    if (isControlled && input) {
      mv = input.moveVector();
      sprint = input.sprint;
      if (input.shootPressed && world.ball.owner === p) act = 'shoot';
      else if (input.passPressed) act = world.ball.owner === p ? 'pass' : 'tackle';
      else if (input.throughPressed && world.ball.owner === p) act = 'through';
    } else {
      const d = decide(world, p);
      mv = d.move;
      sprint = d.sprint;
      act = d.action;
    }
    // Face the ball when idle so the sprite reads naturally.
    if (mv.x === 0 && mv.y === 0 && world.ball.owner !== p) {
      const dx = world.ball.x - p.x;
      const dy = world.ball.y - p.y;
      const dd = Math.max(1, Math.sqrt(dx * dx + dy * dy));
      p.faceX = dx / dd;
      p.faceY = dy / dd;
    }
    movePlayer(world, p, mv.x, mv.y, sprint, dt);
    if (act === 'shoot' && world.ball.owner === p) tryShoot(world, p);
    else if (act === 'pass' && world.ball.owner === p) tryPass(world, p, false);
    else if (act === 'through' && world.ball.owner === p) tryPass(world, p, true);
    else if (act === 'tackle') tryTackle(world, p);
    // AI goalkeeper dives are handled inside decide via the move vector.
  }

  separatePlayers(world);
  updateBall(world, dt);
  if (world.phase === PHASE_PLAY) checkBounds(world);

  // The referee shadows the ball from a distance.
  const ref = world.ref;
  const tx = clamp(world.ball.x + (world.ball.x < VIEW_W / 2 ? 70 : -70), 60, VIEW_W - 60);
  const ty = clamp(world.ball.y + 60, PITCH.y + 40, VIEW_H - 40);
  ref.x += clamp(tx - ref.x, -60 * dt, 60 * dt);
  ref.y += clamp(ty - ref.y, -60 * dt, 60 * dt);
  ref.animT += dt;
  ref.frame = Math.floor(ref.animT * 4) % 2;
}

export function startMatch(world) {
  world.score = [0, 0];
  world.clock = 0;
  world.half = 1;
  world.stats = { shots: [0, 0], poss: [0, 0], tackles: [0, 0] };
  world.confetti = [];
  world.crowdExcite = 0;
  world.banner = null;
  resetPositions(world, 0);
  world.phase = PHASE_PLAY;
  startDeadBall(world, 'kickoff', 0, VIEW_W / 2, pitchCenterY());
  world.events.push('whistle');
}

// Player actions, for main.js (mouse shooting) and tests.
export function shootAt(world, p, aimY) {
  return tryShoot(world, p, aimY);
}

export function passBall(world, p, through) {
  return tryPass(world, p, through);
}

export function tackleNow(world, p) {
  tryTackle(world, p);
}
