// Sunset Cup — entry point. Wires input, match flow, AI and rendering
// together, and stages deterministic scenes for screenshots via ?scene=.
//   ?scene=kickoff  opening title card, 0–0, 2:00 on the clock
//   ?scene=play     dense mid-match: 1–0, 1:12 left, ball in a duel
//   ?scene=goal     the moment after a goal: banner, confetti, roaring crowd
//   ?scene=end      full time: 2–1, result panel, restart prompt
// Add &report=1 to expose the staged scene as JSON in a data attribute,
// so a screenshot run can assert the frame is dense before accepting it.

import { CANVAS_W, CANVAS_H, PITCH, PASS_SPEED, SHOT_SPEED, clamp } from './config.js';
import { makeTeams, allPlayers, nearestPlayer, bestPassTarget, updateAiPlayer, updateStamina, tryTackle, canSprint, moveToward } from './players.js';
import { makeBall, updateBall, kickBall, claimBall, clearOwners } from './ball.js';
import { makeInput, moveVector } from './input.js';
import { makeMatch, updateMatch, onGoal, resetKickoff, clockText } from './match.js';
import { makeCrowd, updateCrowd } from './crowd.js';
import { drawFrame } from './render.js';
import { ensureAudio, playKick, playPass, playWhistle, playGoalCheer } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

const state = {
  squads: makeTeams(),
  ball: makeBall(),
  match: makeMatch(),
  crowd: makeCrowd(),
  input: makeInput(canvas),
  controlled: null,
  passArrow: { from: { x: 0, y: 0 }, to: { x: 0, y: 0 }, life: 0 },
  frame: 0,
};

state.controlled = nearestPlayer(state.squads.home, state.ball.x, state.ball.y);
// The Foxes kick off the match: ball at the centre spot, title card up.
resetKickoff(state, 'home');

/** Place a player at an exact spot (used only by the staged scenes). */
function place(team, number, fx, fy) {
  const p = state.squads[team][number - 1];
  p.x = PITCH.x + PITCH.w * fx;
  p.y = PITCH.y + PITCH.h * fy;
  p.stamina = 55 + number * 8;
  return p;
}

/** Stage a deterministic scene so screenshots are dense, not empty. */
function setupScene(name) {
  const { match, ball, squads } = state;
  if (name === 'play') {
    match.phase = 'play';
    match.clock = 72;
    match.scoreHome = 1;
    match.scoreAway = 0;
    // A midfield duel: the ball between two midfielders, both teams pushed up.
    place('home', 5, 0.47, 0.52);
    place('home', 4, 0.38, 0.30);
    place('home', 3, 0.30, 0.72);
    place('home', 2, 0.22, 0.42);
    place('home', 1, 0.06, 0.50);
    place('away', 5, 0.53, 0.46);
    place('away', 4, 0.60, 0.66);
    place('away', 3, 0.68, 0.30);
    place('away', 2, 0.76, 0.58);
    place('away', 1, 0.94, 0.50);
    ball.x = PITCH.x + PITCH.w * 0.50;
    ball.y = PITCH.y + PITCH.h * 0.50;
    ball.owner = squads.home[4];
    squads.home[4].hasBall = true;
    state.crowd.excitement = 0.6;
  } else if (name === 'goal') {
    match.phase = 'goal';
    match.clock = 48;
    match.scoreHome = 2;
    match.scoreAway = 0;
    match.lastScorer = 'home';
    match.freeze = 140;
    place('home', 5, 0.82, 0.48);
    place('home', 4, 0.74, 0.30);
    place('home', 3, 0.70, 0.68);
    place('home', 2, 0.55, 0.42);
    place('home', 1, 0.06, 0.50);
    place('away', 5, 0.86, 0.60);
    place('away', 4, 0.68, 0.44);
    place('away', 3, 0.60, 0.72);
    place('away', 2, 0.78, 0.30);
    place('away', 1, 0.94, 0.50);
    ball.x = PITCH.x + PITCH.w + 12;
    ball.y = PITCH.y + PITCH.h * 0.5;
    ball.owner = null;
    state.crowd.excitement = 1;
    state.crowd.burst();
  } else if (name === 'end') {
    match.phase = 'fulltime';
    match.clock = 0;
    match.scoreHome = 2;
    match.scoreAway = 1;
    place('home', 5, 0.50, 0.44);
    place('home', 4, 0.42, 0.62);
    place('home', 3, 0.34, 0.30);
    place('home', 2, 0.26, 0.58);
    place('home', 1, 0.06, 0.50);
    place('away', 5, 0.56, 0.55);
    place('away', 4, 0.64, 0.32);
    place('away', 3, 0.70, 0.66);
    place('away', 2, 0.78, 0.42);
    place('away', 1, 0.94, 0.50);
    ball.x = PITCH.x + PITCH.w * 0.62;
    ball.y = PITCH.y + PITCH.h * 0.55;
    ball.owner = null;
    state.crowd.excitement = 0.7;
  }
  // 'kickoff' (and anything else) keeps the default opening state.
  state.controlled = nearestPlayer(state.squads.home, state.ball.x, state.ball.y);
}

setupScene(params.get('scene') || 'kickoff');

/** JSON summary of the staged scene, for screenshot assertions. */
function sceneReport() {
  const players = allPlayers(state.squads);
  const onPitch = players.filter(
    (p) => p.x > PITCH.x - 30 && p.x < PITCH.x + PITCH.w + 30 && p.y > PITCH.y && p.y < PITCH.y + PITCH.h,
  ).length;
  return {
    scene: params.get('scene') || 'kickoff',
    phase: state.match.phase,
    playersOnPitch: onPitch,
    homePlayers: state.squads.home.length,
    awayPlayers: state.squads.away.length,
    ballInPlay: state.ball.x >= PITCH.x && state.ball.x <= PITCH.x + PITCH.w,
    ballX: Math.round(state.ball.x),
    ballY: Math.round(state.ball.y),
    score: `${state.match.scoreHome}-${state.match.scoreAway}`,
    clock: clockText(state.match),
    scoreboardVisible: true,
  };
}

if (params.get('report') === '1') {
  document.body.setAttribute('data-scene-report', JSON.stringify(sceneReport()));
}

// Debug hook for play-testing: the live frame count and clock.
window.__sunset = { get frame() { return state.frame; }, get clock() { return state.match.clock; }, get phase() { return state.match.phase; } };

/** The human's move: run, sprint (stamina-gated), pass, shoot, tackle. */
function updateControlled(dt) {
  const { input, ball } = state;
  const p = state.controlled;
  const mv = moveVector(input);
  const wantSprint = input.keys.has('sprint') && canSprint(p) && (mv.x !== 0 || mv.y !== 0);
  p.sprinting = wantSprint;
  const speed = wantSprint ? 4.3 : 2.7;
  p.vx = mv.x * speed;
  p.vy = mv.y * speed;
  p.x = clamp(p.x + p.vx, PITCH.x - 18, PITCH.x + PITCH.w + 18);
  p.y = clamp(p.y + p.vy, PITCH.y + 8, PITCH.y + PITCH.h - 8);

  // Pass to the best teammate ahead.
  if (input.passQueued) {
    input.passQueued = false;
    if (ball.owner === p) {
      const target = bestPassTarget(state.squads, p, ball);
      if (target) {
        clearOwners(allPlayers(state.squads));
        kickBall(ball, target.x, target.y, PASS_SPEED);
        state.passArrow = { from: { x: p.x, y: p.y }, to: { x: target.x, y: target.y }, life: 18 };
        playPass();
      }
    }
  }
  // Shoot toward the click point; a long shot lifts the ball.
  if (input.shootQueued) {
    const shot = input.shootQueued;
    input.shootQueued = null;
    if (ball.owner === p) {
      clearOwners(allPlayers(state.squads));
      const d = Math.hypot(shot.x - ball.x, shot.y - ball.y);
      kickBall(ball, shot.x, shot.y, SHOT_SPEED, d > 260 ? 14 : 6);
      playKick();
    }
  }
  // Steal: bumping the carrier wins the ball with a cooldown. Each side
  // gets one tackle attempt per frame, so possession cannot flip twice.
  tryTackle(p, ball);
  for (const foe of state.squads.away) {
    if (tryTackle(foe, ball)) break;
  }
}

/** One AI turn for the away team when it has the ball: dribble, then shoot. */
function updateAwayCarrier() {
  const { ball } = state;
  const carrier = ball.owner;
  if (!carrier || carrier.team !== 'away') return;
  const goalX = PITCH.x;
  const goalY = PITCH.y + PITCH.h / 2;
  const dGoal = Math.hypot(carrier.x - goalX, carrier.y - goalY);
  if (dGoal < 210) {
    // In range: shoot at the Foxes' goal, with a little error.
    clearOwners(allPlayers(state.squads));
    kickBall(ball, goalX, goalY + (Math.random() - 0.5) * 60, 11, 10);
    playKick();
    return;
  }
  // Dribble up-field, veering away from the nearest Fox.
  const nearestFox = nearestPlayer(state.squads.home, carrier.x, carrier.y);
  const awayFrom = Math.sign(carrier.y - nearestFox.y) || 1;
  moveToward(carrier, carrier.x - 2.4, carrier.y + awayFrom * 1.6, 2.4);
}

/** Restart the whole match from scratch. */
function restartMatch() {
  state.squads = makeTeams();
  state.ball = makeBall();
  state.match = makeMatch();
  state.crowd.excitement = 0.3;
  state.controlled = nearestPlayer(state.squads.home, state.ball.x, state.ball.y);
  playWhistle();
}

function step() {
  const { match, input } = state;
  state.frame++;

  if (input.pauseQueued) {
    input.pauseQueued = false;
    if (match.phase === 'play') match.paused = !match.paused;
  }
  if (input.restartQueued) {
    input.restartQueued = false;
    if (match.phase === 'fulltime') restartMatch();
  }
  if (match.paused) {
    drawFrame(ctx, state, state.frame);
    requestAnimationFrame(step);
    return;
  }

  updateMatch(state);
  updateCrowd(state.crowd);
  if (state.passArrow.life > 0) state.passArrow.life--;

  if (match.phase === 'play' || match.phase === 'kickoff') {
    // Re-pick the controlled Fox when possession changes.
    if (!state.ball.owner || state.ball.owner.team === 'away') {
      state.controlled = nearestPlayer(state.squads.home, state.ball.x, state.ball.y);
    }
    updateControlled();
    updateAwayCarrier();
    for (const p of allPlayers(state.squads)) {
      if (p === state.controlled) continue;
      updateAiPlayer(p, state, state.ball);
      updateStamina(p);
    }
    updateStamina(state.controlled);
    claimBall(state.ball, allPlayers(state.squads));
    const scorer = updateBall(state.ball);
    if (scorer) {
      onGoal(state, scorer);
      playGoalCheer();
      playWhistle();
    }
  }

  drawFrame(ctx, state, state.frame);
  requestAnimationFrame(step);
}

// Kick off the loop. A first click or keypress unlocks the synth sounds.
window.addEventListener('pointerdown', ensureAudio, { once: true });
window.addEventListener('keydown', ensureAudio, { once: true });
playWhistle();
requestAnimationFrame(step);
