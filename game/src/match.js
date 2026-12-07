// Match flow: kick-off, the countdown clock, goals, and full time.
// The match always ends: when the clock hits zero the result stands and
// the game offers a restart instead of looping forever.

import { MATCH_SECONDS, GOAL_FREEZE_FRAMES } from './config.js';
import { resetBall } from './ball.js';

/** A fresh match: 0–0, full clock, opening kick-off. */
export function makeMatch() {
  return {
    phase: 'kickoff', // kickoff | play | goal | fulltime
    clock: MATCH_SECONDS,
    scoreHome: 0,
    scoreAway: 0,
    freeze: 40, // a short breath (with the title card) before play resumes
    lastScorer: null, // 'home' | 'away' | null
    paused: false,
    winnerText: '',
  };
}

/** Reset both squads to formation and give the restarting team kick-off. */
export function resetKickoff(state, restartTeam) {
  const { squads, ball, match } = state;
  for (const key of ['home', 'away']) {
    for (const p of squads[key]) {
      p.x = p.homeX;
      p.y = p.homeY;
      p.vx = 0;
      p.vy = 0;
      p.stamina = 100;
      p.hasBall = false;
    }
  }
  resetBall(ball);
  // The restarting team takes the ball at the centre spot.
  const taker = squads[restartTeam][4];
  taker.x = ball.x - 16;
  taker.y = ball.y;
  ball.owner = taker;
  taker.hasBall = true;
  match.phase = 'kickoff';
  match.freeze = 40; // a short breath before play resumes
}

/** Record a goal: bump the score, freeze play for the celebration. */
export function onGoal(state, scoringTeam) {
  const { match } = state;
  if (match.phase === 'goal') return; // one celebration per goal
  if (scoringTeam === 'home') match.scoreHome++;
  else match.scoreAway++;
  match.lastScorer = scoringTeam;
  match.phase = 'goal';
  match.freeze = GOAL_FREEZE_FRAMES;
  state.crowd.excitement = 1;
  state.crowd.burst();
}

/** Step the clock and the phase machine one frame (60 fps). */
export function updateMatch(state) {
  const { match } = state;
  if (match.paused) return;
  if (match.phase === 'kickoff') {
    if (match.freeze > 0) {
      match.freeze--;
      if (match.freeze === 0) match.phase = 'play';
    }
    return;
  }
  if (match.phase === 'goal') {
    if (match.freeze > 0) {
      match.freeze--;
      if (match.freeze === 0) {
        const conceding = match.lastScorer === 'home' ? 'away' : 'home';
        resetKickoff(state, conceding);
      }
    }
    return;
  }
  if (match.phase !== 'play') return;
  match.clock -= 1 / 60;
  if (match.clock <= 0) {
    match.clock = 0;
    match.phase = 'fulltime';
    match.winnerText = fullTimeText(match);
  }
}

/** The result line shown on the full-time screen. */
export function fullTimeText(match) {
  if (match.scoreHome > match.scoreAway) return 'EMBER FOXES WIN THE SUNSET CUP!';
  if (match.scoreAway > match.scoreHome) return 'TIDE SHARKS WIN THE SUNSET CUP!';
  return 'A DRAW UNDER THE SUNSET LIGHTS!';
}

/** Clock as M:SS for the scoreboard. */
export function clockText(match) {
  const total = Math.max(0, Math.ceil(match.clock));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
