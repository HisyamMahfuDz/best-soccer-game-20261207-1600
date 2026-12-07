// Staged screenshot scenes. Each one plays the REAL rules forward from a
// fresh world for a fixed number of steps, steered by the same AI that
// plays the game, so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { PHASE_FULLTIME, PHASE_GOAL, PHASE_HALF, PHASE_PLAY, PHASE_TITLE, clockText, startMatch } from './world.js';
import { stepWorld } from './world.js';

const STEP = 1 / 60;
const PLAY_SECONDS = 26;
const END_LIMIT_SECONDS = 200;

function runFor(world, seconds, untilPhase) {
  const steps = Math.ceil(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, STEP, null);
    if (untilPhase && world.phase === untilPhase) return true;
  }
  return untilPhase ? world.phase === untilPhase : true;
}

/**
 * Set `world` to the named scene (start, play, goal or end) and return a
 * short report used to assert the frame is dense and real.
 */
export function stageShot(name, world) {
  world.autopilot = true;
  if (name !== 'play' && name !== 'goal' && name !== 'end') {
    // Title screen over the kick-off formation.
    world.phase = PHASE_TITLE;
    world.menuIndex = 0;
    return report(world, 'start');
  }
  startMatch(world);
  if (name === 'play') {
    runFor(world, PLAY_SECONDS);
    // If the sim landed mid-celebration, let it settle back to play.
    if (world.phase === PHASE_GOAL) runFor(world, 3);
    if (world.phase === PHASE_HALF) runFor(world, 3);
    return report(world, 'play');
  }
  if (name === 'goal') {
    const scored = runFor(world, END_LIMIT_SECONDS, PHASE_GOAL);
    if (scored) runFor(world, 0.8);
    return report(world, 'goal', { scored });
  }
  // end: play to the final whistle.
  runFor(world, END_LIMIT_SECONDS, PHASE_FULLTIME);
  return report(world, 'end');
}

function report(world, shot, extra) {
  const playersNearBall = world.players.filter((p) => {
    const dx = p.x - world.ball.x;
    const dy = p.y - world.ball.y;
    return dx * dx + dy * dy < 260 * 260;
  }).length;
  return {
    shot,
    phase: world.phase,
    score: [world.score[0], world.score[1]],
    clock: clockText(world),
    ball: { x: Math.round(world.ball.x), y: Math.round(world.ball.y), z: Math.round(world.ball.z) },
    playersNearBall,
    players: world.players.length,
    ...(extra || {}),
  };
}
