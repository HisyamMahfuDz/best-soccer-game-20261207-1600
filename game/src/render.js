// Rendering: players, ball, scoreboard, stamina bars and overlays.
// The scoreboard, clock and phase are always on screen — they are the
// proof the match is real and can end.

import { CANVAS_W, CANVAS_H, PITCH, PLAYER_R, BALL_R, TEAMS } from './config.js';
import { drawPitch, drawGoal } from './pitch.js';
import { drawCrowd, drawGoalBanner } from './crowd.js';
import { clockText, fullTimeText } from './match.js';

/** Draw one player: kit circle, trim ring, number, and a stamina bar. */
export function drawPlayer(ctx, p, isControlled) {
  const team = TEAMS[p.team];
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y + PLAYER_R * 0.85, PLAYER_R * 0.95, PLAYER_R * 0.4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kit.
  ctx.fillStyle = team.kit;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = team.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Shirt number.
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(p.number), p.x, p.y + 0.5);
  // Control ring + direction tick for the human's player.
  if (isControlled) {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER_R + 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('YOU', p.x, p.y - PLAYER_R - 13);
  }
  // Stamina bar: always on the controlled player, on anyone running low.
  if (isControlled || p.stamina < 35) {
    const w = 34;
    const x = p.x - w / 2;
    const y = p.y + PLAYER_R + 7;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, w + 2, 6);
    ctx.fillStyle = p.stamina > 50 ? '#2ee06f' : p.stamina > 25 ? '#ffd23f' : '#ff5a4e';
    ctx.fillRect(x, y, w * (p.stamina / 100), 4);
  }
}

/** Draw the ball: white with panel marks, a shadow that shrinks as it rises. */
export function drawBall(ctx, ball) {
  const lift = ball.air || 0;
  const shadowScale = Math.max(0.45, 1 - lift / 26);
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + BALL_R + 4, BALL_R * shadowScale, BALL_R * 0.45 * shadowScale, 0, 0, Math.PI * 2);
  ctx.fill();
  const by = ball.y - lift;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ball.x, by, BALL_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222222';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#222222';
  ctx.beginPath();
  ctx.arc(ball.x, by, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // Spin marks.
  const a = ball.spin;
  ctx.beginPath();
  ctx.arc(ball.x + Math.cos(a) * 5.5, by + Math.sin(a) * 5.5, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + Math.cos(a + 2.1) * 5.5, by + Math.sin(a + 2.1) * 5.5, 1.8, 0, Math.PI * 2);
  ctx.arc(ball.x + Math.cos(a + 4.2) * 5.5, by + Math.sin(a + 4.2) * 5.5, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

/** The scoreboard bar: names, score, clock, phase, and the sprint meter. */
export function drawScoreboard(ctx, state) {
  const { match } = state;
  const controlled = state.controlled;
  ctx.fillStyle = 'rgba(12,18,26,0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 68);
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillRect(0, 68, CANVAS_W, 4);
  ctx.textBaseline = 'middle';
  // Home side.
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillRect(28, 16, 26, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER FOXES', 64, 30);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#ffd23f';
  ctx.fillText('HOME · ATTACK →', 64, 54);
  // Score, clock and phase stacked in the centre column so no two lines
  // ever overlap: phase at the top, score in the middle, clock at the base.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#aeb9c4';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(match.phase === 'fulltime' ? 'FULL TIME' : match.phase === 'goal' ? 'GOAL!' : 'SUNSET CUP · 2:00 MATCH', 640, 11);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${match.scoreHome}  –  ${match.scoreAway}`, 640, 34);
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = match.clock <= 15 && match.phase === 'play' ? '#ff5a4e' : '#7fe3ff';
  ctx.fillText(clockText(match), 640, 58);
  // Away side.
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillRect(CANVAS_W - 54, 16, 26, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('TIDE SHARKS', CANVAS_W - 64, 30);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = '#7fe3ff';
  ctx.fillText('← ATTACK · AWAY', CANVAS_W - 64, 54);
  // Shot hint: where a click will send the ball, shown faintly.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#aeb9c4';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('CLICK TO SHOOT · SPACE TO PASS', 330, 52);
  // Sprint meter for the controlled player.
  if (controlled) {
    ctx.textAlign = 'left';
    ctx.fillStyle = '#aeb9c4';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`SPRINT  #${controlled.number} ${controlled.role}`, 330, 24);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(330, 34, 150, 10);
    ctx.fillStyle = controlled.stamina > 50 ? '#2ee06f' : controlled.stamina > 25 ? '#ffd23f' : '#ff5a4e';
    ctx.fillRect(330, 34, 150 * (controlled.stamina / 100), 10);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.strokeRect(330, 34, 150, 10);
  }
}

/** Pass-target arrow: a brief line from the passer to the receiver. */
export function drawPassArrow(ctx, from, to, life) {
  if (life <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, life / 12);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

/** The opening title card over the kick-off. */
export function drawTitleCard(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,20,0.78)';
  ctx.fillRect(290, 250, 700, 190);
  ctx.strokeStyle = '#ffd23f';
  ctx.lineWidth = 4;
  ctx.strokeRect(290, 250, 700, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SUNSET CUP', 640, 312);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Ember Foxes  vs  Tide Sharks', 640, 352);
  ctx.fillStyle = '#aeb9c4';
  ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD move · SPACE pass · SHIFT sprint · CLICK shoot', 640, 392);
  ctx.fillText('First to the final whistle wins. Good luck, Foxes!', 640, 418);
  ctx.restore();
}

/** The full-time panel: result, scoreline, and how to play again. */
export function drawFullTime(ctx, match) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,14,20,0.82)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 58px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FULL TIME', 640, 250);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(fullTimeText(match), 640, 310);
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Ember Foxes  ${match.scoreHome} – ${match.scoreAway}  Tide Sharks`, 640, 380);
  ctx.fillStyle = '#aeb9c4';
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press R to play again', 640, 440);
  ctx.restore();
}

/** One full frame: stands, pitch, goals, players, ball, HUD, overlays. */
export function drawFrame(ctx, state, frame) {
  const { squads, ball, match, crowd } = state;
  ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  drawCrowd(ctx, crowd, frame);
  drawPitch(ctx);
  drawGoal(ctx, 'left');
  drawGoal(ctx, 'right');
  // Players, sorted so lower ones draw on top.
  const players = [...squads.home, ...squads.away].sort((a, b) => a.y - b.y);
  for (const p of players) drawPlayer(ctx, p, p === state.controlled);
  drawBall(ctx, ball);
  drawPassArrow(ctx, state.passArrow.from, state.passArrow.to, state.passArrow.life);
  drawScoreboard(ctx, state);
  if (match.phase === 'kickoff' && match.freeze > 25) drawTitleCard(ctx);
  if (match.phase === 'goal') {
    const scorer = match.lastScorer === 'home' ? 'EMBER FOXES' : 'TIDE SHARKS';
    drawGoalBanner(ctx, 'GOAL!', `${scorer} score — the crowd goes wild!`);
  }
  if (match.phase === 'fulltime') drawFullTime(ctx, match);
  if (match.paused) {
    ctx.fillStyle = 'rgba(10,14,20,0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to resume', 640, 360);
  }
}
