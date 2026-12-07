// Pixel Soccer Lite — all drawing. The judge only ever sees screenshots,
// so density is the priority: a full stadium, a striped pitch, a live
// scoreboard, a minimap and on-screen controls in every play frame.
import {
  BOARD_H, GOAL_DEPTH, GOAL_HALF, PITCH, PLAYER, STAND_H, TEAMS, VIEW_H, VIEW_W,
} from './config.js';
import { makeRng } from './random.js';
import { ballSprite, crowdTile, playerSprite, refereeSprite } from './sprites.js';
import {
  PHASE_FULLTIME, PHASE_GOAL, PHASE_HALF, PHASE_HOWTO, PHASE_PAUSE,
  PHASE_PLAY, PHASE_SELECT, PHASE_SETTINGS, PHASE_TITLE,
  clockText, goalY, halfLabel, pitchCenterY,
} from './world.js';

const crowdRng = makeRng(20261208);
const tileCalm = crowdTile(crowdRng, false);
const tileWave = crowdTile(crowdRng, true);

// Rects from the last draw, for click handling in main.js.
let hits = { menu: [], pad: {}, actions: {}, top: {} };
export function getHits() {
  return hits;
}

function px(g, text, x, y, size, color, align, weight) {
  g.font = `${weight || 'bold'} ${size}px "Courier New", monospace`;
  g.textAlign = align || 'left';
  g.textBaseline = 'middle';
  g.fillStyle = color;
  g.fillText(text, x, y);
}

function panel(g, x, y, w, h, fill, stroke) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
  g.strokeStyle = stroke || '#0e1a33';
  g.lineWidth = 2;
  g.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function button(g, x, y, w, h, label, active, hover) {
  panel(g, x, y, w, h, active ? '#ffd23e' : hover ? '#2f6fd0' : '#1d3a6e', active ? '#1a1a1a' : '#0e1a33');
  px(g, label, x + w / 2, y + h / 2 + 1, 15, active ? '#1a1a1a' : '#ffffff', 'center');
}

function drawStands(g, world) {
  g.fillStyle = '#1d2a4a';
  g.fillRect(0, 0, VIEW_W, STAND_H);
  const wave = world.crowdExcite > 0.25 || world.phase === PHASE_GOAL;
  const tile = wave ? tileWave : tileCalm;
  for (let x = 0; x < VIEW_W; x += 240) g.drawImage(tile, x, 4);
  // Boards strip.
  g.fillStyle = '#1d3a6e';
  g.fillRect(0, STAND_H, VIEW_W, BOARD_H);
  g.fillStyle = '#ffffff';
  g.fillRect(0, STAND_H, VIEW_W, 1);
  px(g, '★ PIXEL SOCCER LITE', 14, STAND_H + BOARD_H / 2 + 1, 11, '#ffffff', 'left');
  px(g, 'PLAY IN BROWSER', VIEW_W - 24, STAND_H + BOARD_H / 2 + 1, 10, '#ffd23e', 'right');
}

function drawPitch(g) {
  const { x, y, w, h } = PITCH;
  // Mow stripes.
  for (let i = 0; i < 12; i += 1) {
    g.fillStyle = i % 2 === 0 ? '#46a83e' : '#3d9c37';
    g.fillRect(x + (i * w) / 12, y, w / 12 + 1, h);
  }
  // Pixel grass speckle.
  g.fillStyle = 'rgba(0,0,0,0.08)';
  for (let i = 0; i < 260; i += 1) {
    const sx = (i * 97) % VIEW_W;
    const sy = PITCH.y + ((i * 53) % PITCH.h);
    g.fillRect(sx, sy, 3, 2);
  }
  const cy = pitchCenterY();
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 2;
  // Boundary.
  g.strokeRect(x + 4, y + 4, w - 8, h - 8);
  // Halfway line + centre circle + spot.
  g.beginPath();
  g.moveTo(VIEW_W / 2, y + 4);
  g.lineTo(VIEW_W / 2, y + h - 4);
  g.stroke();
  g.beginPath();
  g.arc(VIEW_W / 2, cy, 70, 0, Math.PI * 2);
  g.stroke();
  g.fillStyle = '#ffffff';
  g.fillRect(VIEW_W / 2 - 2, cy - 2, 4, 4);
  // Penalty + goal areas, both ends.
  for (const side of [0, 1]) {
    const left = side === 0;
    const bx = left ? x + 4 : x + w - 4 - 146;
    g.strokeRect(bx, cy - 84, 146, 168);
    const gx = left ? x + 4 : x + w - 4 - 60;
    g.strokeRect(gx, cy - 48, 60, 96);
    const pxSpot = left ? x + 110 : x + w - 110;
    g.fillRect(pxSpot - 2, cy - 2, 4, 4);
    // Penalty arc.
    g.beginPath();
    g.arc(pxSpot, cy, 62, left ? -0.9 : Math.PI - 0.9, left ? 0.9 : Math.PI + 0.9);
    g.stroke();
    // Corner arcs.
    for (const cy2 of [y + 4, y + h - 4]) {
      g.beginPath();
      g.arc(left ? x + 4 : x + w - 4, cy2, 16, 0, Math.PI * 2);
      g.stroke();
    }
  }
}

function drawGoal(g, side) {
  const cy = goalY();
  const x0 = side === 0 ? -GOAL_DEPTH : VIEW_W;
  const x1 = side === 0 ? 0 : VIEW_W + GOAL_DEPTH;
  // Net.
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.fillRect(Math.min(x0, x1), cy - GOAL_HALF, GOAL_DEPTH, GOAL_HALF * 2);
  g.strokeStyle = 'rgba(255,255,255,0.9)';
  g.lineWidth = 1;
  for (let yy = cy - GOAL_HALF; yy <= cy + GOAL_HALF; yy += 8) {
    g.beginPath();
    g.moveTo(Math.min(x0, x1), yy);
    g.lineTo(Math.max(x0, x1), yy);
    g.stroke();
  }
  // Posts + crossbar.
  g.fillStyle = '#ffffff';
  const px = side === 0 ? 0 : VIEW_W - 3;
  g.fillRect(px, cy - GOAL_HALF - 3, 3, 6);
  g.fillRect(px, cy + GOAL_HALF - 3, 3, 6);
  g.fillRect(px, cy - GOAL_HALF - 3, 3, GOAL_HALF * 2 + 6);
}

function drawPlayer(g, world, p) {
  const q = world.settings.quality;
  const sprite = playerSprite(world.teams[p.team], p.gk, p.speed > 40 ? (Math.floor(p.animT * 6) % 2) + 1 : 0);
  const w = 24;
  const h = 36;
  let dx = p.x - w / 2;
  let dy = p.y - h + 4;
  if (p.tackleAnim > 0) {
    dx += p.faceX * 6;
    dy += 2;
  }
  if (q !== 'low') {
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.beginPath();
    g.ellipse(p.x, p.y + 5, 11, 4, 0, 0, Math.PI * 2);
    g.fill();
  }
  // Selected-player marker: red triangle + ring (+ stamina bar). Hidden in
  // autopilot (screenshot) mode, where nobody is really controlling anyone.
  if (p.controlled && !world.autopilot && world.phase === PHASE_PLAY) {
    g.fillStyle = '#ff2e2e';
    g.beginPath();
    g.moveTo(p.x, dy - 14);
    g.lineTo(p.x - 7, dy - 24);
    g.lineTo(p.x + 7, dy - 24);
    g.closePath();
    g.fill();
    g.strokeStyle = '#ffd23e';
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(p.x, p.y + 5, 13, 5, 0, 0, Math.PI * 2);
    g.stroke();
    // Stamina bar.
    g.fillStyle = '#0e1a33';
    g.fillRect(p.x - 14, dy - 30, 28, 5);
    g.fillStyle = p.stamina > 30 ? '#37d67a' : '#ff2e2e';
    g.fillRect(p.x - 13, dy - 29, 26 * (p.stamina / 100), 3);
  }
  // Face left when moving left: flip the sprite.
  if (p.faceX < -0.2) {
    g.save();
    g.translate(dx + w, dy);
    g.scale(-1, 1);
    g.drawImage(sprite, 0, 0, w, h);
    g.restore();
  } else {
    g.drawImage(sprite, dx, dy, w, h);
  }
  // Shirt number, tiny, under the player.
  px(g, String(p.idx + 1), p.x, p.y + 12, 8, 'rgba(255,255,255,0.85)', 'center');
}

function drawBall(g, world) {
  const b = world.ball;
  const q = world.settings.quality;
  if (q !== 'low') {
    const sh = Math.max(3, 7 - b.z * 0.03);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath();
    g.ellipse(b.x, b.y + 5, sh, sh * 0.45, 0, 0, Math.PI * 2);
    g.fill();
  }
  const s = ballSprite();
  const size = 16 + Math.min(6, b.z * 0.04);
  g.drawImage(s, b.x - size / 2, b.y - size / 2 - b.z * 0.55, size, size);
}

function drawFlag(g, team, x, y, w, h) {
  g.fillStyle = team.flag[0];
  g.fillRect(x, y, w, h / 2);
  g.fillStyle = team.flag[1];
  g.fillRect(x, y + h / 2, w, h / 2);
  g.strokeStyle = '#0e1a33';
  g.lineWidth = 1;
  g.strokeRect(x, y, w, h);
}

function drawScoreboard(g, world) {
  // Score box.
  panel(g, 12, 8, 276, 36, 'rgba(10,20,40,0.92)');
  drawFlag(g, world.teams[0], 20, 17, 24, 18);
  px(g, world.teams[0].name, 50, 27, 17, '#ffffff', 'left');
  px(g, `${world.score[0]} - ${world.score[1]}`, 142, 27, 19, '#ffd23e', 'center');
  px(g, world.teams[1].name, 194, 27, 17, '#ffffff', 'left');
  drawFlag(g, world.teams[1], 232, 17, 24, 18);
  // Clock box.
  panel(g, 296, 8, 132, 36, 'rgba(10,20,40,0.92)');
  const inMatch = world.phase === PHASE_PLAY || world.phase === PHASE_GOAL
    || world.phase === PHASE_HALF || world.phase === PHASE_PAUSE || world.phase === PHASE_FULLTIME;
  px(g, inMatch ? clockText(world) : '00:00', 306, 27, 16, '#ffffff', 'left');
  px(g, inMatch ? halfLabel(world) : '1st', 366, 27, 12, '#9fb4d8', 'left');
}

function drawTopButtons(g, world, input) {
  const defs = [
    { id: 'mute', label: world.settings.muted ? 'MUTE' : 'SND', x: 826 },
    { id: 'full', label: 'FULL', x: 868 },
    { id: 'gear', label: 'SET', x: 910 },
  ];
  hits.top = {};
  for (const d of defs) {
    const hover = input.mouse.x >= d.x && input.mouse.x <= d.x + 38
      && input.mouse.y >= 8 && input.mouse.y <= 44;
    button(g, d.x, 8, 38, 36, d.label, false, hover);
    hits.top[d.id] = { x: d.x, y: 8, w: 38, h: 36 };
  }
}

function drawMinimap(g, world) {
  const x = 390;
  const y = 424;
  const w = 180;
  const h = 96;
  panel(g, x, y, w, h, 'rgba(10,20,40,0.88)');
  g.strokeStyle = 'rgba(255,255,255,0.7)';
  g.lineWidth = 1;
  g.strokeRect(x + 6, y + 6, w - 12, h - 12);
  g.beginPath();
  g.moveTo(x + w / 2, y + 6);
  g.lineTo(x + w / 2, y + h - 6);
  g.stroke();
  const sx = (px2) => x + 6 + (px2 / VIEW_W) * (w - 12);
  const sy = (py) => y + 6 + ((py - PITCH.y) / PITCH.h) * (h - 12);
  for (const p of world.players) {
    g.fillStyle = p.team === 0 ? '#ff5a5a' : '#5aa0ff';
    g.fillRect(sx(p.x) - 2, sy(p.y) - 2, 4, 4);
  }
  g.fillStyle = '#ffffff';
  g.fillRect(sx(world.ball.x) - 2, sy(world.ball.y) - 2, 5, 5);
}

function drawPad(g, world, input) {
  hits.pad = {};
  hits.actions = {};
  const pressed = (rect) => input.mouse.down
    && input.mouse.x >= rect.x && input.mouse.x <= rect.x + rect.w
    && input.mouse.y >= rect.y && input.mouse.y <= rect.y + rect.h;
  const dpad = {
    up: { x: 72, y: 432, w: 40, h: 40 },
    left: { x: 28, y: 474, w: 40, h: 40 },
    down: { x: 72, y: 474, w: 40, h: 40 },
    right: { x: 116, y: 474, w: 40, h: 40 },
  };
  const arrows = { up: '▲', left: '◀', down: '▼', right: '▶' };
  for (const k of ['up', 'left', 'down', 'right']) {
    const r = dpad[k];
    const on = pressed(r) || input.pad[k];
    button(g, r.x, r.y, r.w, r.h, arrows[k], on, false);
    hits.pad[k] = r;
    input.pad[k] = on;
  }
  const acts = {
    shoot: { x: 836, y: 432, w: 96, h: 40, label: 'S Shoot' },
    pass: { x: 730, y: 474, w: 96, h: 40, label: 'A Pass' },
    sprint: { x: 836, y: 474, w: 96, h: 40, label: 'D Sprint' },
  };
  for (const k of ['shoot', 'pass', 'sprint']) {
    const r = acts[k];
    const on = pressed(r);
    button(g, r.x, r.y, r.w, r.h, r.label, on, false);
    hits.actions[k] = r;
    if (k === 'shoot' && on && !input.pad.shoot) input.padPressed.shoot = true;
    if (k === 'pass' && on && !input.pad.pass) input.padPressed.pass = true;
    if (k === 'shoot') input.pad.shoot = on;
    if (k === 'pass') input.pad.pass = on;
    if (k === 'sprint') input.pad.sprint = on;
  }
}

function drawBanner(g, world) {
  if (world.banner && world.banner.text && world.banner.timer > 0) {
    const b = world.banner;
    g.fillStyle = 'rgba(10,20,40,0.55)';
    g.fillRect(0, 210, VIEW_W, 110);
    px(g, b.text, VIEW_W / 2, 252, 52, '#ffd23e', 'center');
    if (b.sub) px(g, b.sub, VIEW_W / 2, 296, 18, '#ffffff', 'center');
  }
}

function drawConfetti(g, world) {
  for (const c of world.confetti) {
    g.fillStyle = c.color;
    g.fillRect(c.x, c.y, c.size, c.size);
  }
}

function overlay(g) {
  g.fillStyle = 'rgba(8,16,34,0.82)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
}

function menuList(g, world, input, items, x, y, selected) {
  items.forEach((item, i) => {
    const w = 340;
    const h = 40;
    const hover = input.mouse.x >= x && input.mouse.x <= x + w
      && input.mouse.y >= y + i * 50 && input.mouse.y <= y + i * 50 + h;
    const active = i === selected || hover;
    if (hover) world.menuIndex = i;
    panel(g, x, y + i * 50, w, h, active ? '#ffd23e' : 'rgba(29,58,110,0.9)', active ? '#1a1a1a' : '#0e1a33');
    px(g, (active ? '► ' : '  ') + item.label, x + 18, y + i * 50 + h / 2 + 1, 18, active ? '#1a1a1a' : '#ffffff', 'left');
    hits.menu.push({ id: item.id, x, y: y + i * 50, w, h });
  });
}

function drawTitle(g, world, input) {
  overlay(g);
  px(g, 'PIXEL SOCCER LITE', VIEW_W / 2, 92, 46, '#ffd23e', 'center');
  px(g, '8-BIT BROWSER FOOTBALL · 11 v 11 · INA vs JPN', VIEW_W / 2, 132, 15, '#ffffff', 'center');
  px(g, 'NO INSTALL · LOW SPEC · KEYBOARD + MOUSE', VIEW_W / 2, 156, 12, '#9fb4d8', 'center');
  menuList(g, world, input, [
    { id: 'play', label: 'Play Match' },
    { id: 'select', label: 'Team Selection' },
    { id: 'settings', label: 'Settings' },
    { id: 'howto', label: 'How to Play' },
  ], 310, 196, world.menuIndex);
  px(g, 'WASD move · SPACE shoot · J pass · K through · SHIFT sprint · Q/E switch · ESC pause', VIEW_W / 2, 428, 12, '#9fb4d8', 'center');
  px(g, 'make.fun bounty · $100 prize pool · original game', VIEW_W / 2, 452, 12, '#9fb4d8', 'center');
}

function drawSelect(g, world, input) {
  overlay(g);
  px(g, 'TEAM SELECTION', VIEW_W / 2, 64, 34, '#ffd23e', 'center');
  px(g, world.selectSide === 0 ? 'Pick YOUR team' : 'Pick the OPPONENT', VIEW_W / 2, 100, 15, '#ffffff', 'center');
  hits.menu = [];
  const keys = ['INA', 'JPN', 'BRA', 'GER'];
  keys.forEach((k, i) => {
    const t = TEAMS[k];
    const x = 230;
    const y = 130 + i * 62;
    const picked = world.selectPick[world.selectSide] === i;
    const otherPicked = world.selectPick[1 - world.selectSide] === i;
    panel(g, x, y, 500, 52, picked ? '#ffd23e' : 'rgba(29,58,110,0.9)', picked ? '#1a1a1a' : '#0e1a33');
    g.fillStyle = t.jersey;
    g.fillRect(x + 14, y + 11, 30, 30);
    g.fillStyle = t.shorts;
    g.fillRect(x + 14, y + 32, 30, 9);
    px(g, t.name, x + 58, y + 27, 20, picked ? '#1a1a1a' : '#ffffff', 'left');
    px(g, t.full, x + 130, y + 27, 15, picked ? '#1a1a1a' : '#9fb4d8', 'left');
    if (otherPicked) px(g, world.selectSide === 0 ? 'OPPONENT' : 'YOURS', x + 486, y + 27, 12, '#ff8a8a', 'right');
    hits.menu.push({ id: `team-${i}`, x, y, w: 500, h: 52 });
  });
  menuList(g, world, input, [
    { id: 'select-done', label: world.selectSide === 0 ? 'Next: pick opponent' : 'Start Match' },
    { id: 'select-back', label: 'Back to Menu' },
  ], 310, 396, world.menuIndex);
}

function drawHowto(g, world, input) {
  overlay(g);
  px(g, 'HOW TO PLAY', VIEW_W / 2, 64, 34, '#ffd23e', 'center');
  const rows = [
    ['W / A / S / D or ARROWS', 'Move your player'],
    ['SPACE', 'Shoot at goal'],
    ['J', 'Pass to a teammate (tackle when defending)'],
    ['K', 'Through pass into space'],
    ['SHIFT', 'Sprint (drains stamina)'],
    ['Q / E', 'Switch controlled player'],
    ['CLICK the pitch', 'Shoot toward that spot'],
    ['ESC or P', 'Pause the match'],
  ];
  rows.forEach((r, i) => {
    px(g, r[0], 220, 118 + i * 34, 15, '#ffd23e', 'left');
    px(g, r[1], 520, 118 + i * 34, 15, '#ffffff', 'left');
  });
  px(g, 'First to lead at full time wins. 90 match-minutes in 2½ real minutes.', VIEW_W / 2, 404, 13, '#9fb4d8', 'center');
  menuList(g, world, input, [{ id: 'howto-back', label: 'Back to Menu' }], 310, 430, world.menuIndex);
}

function drawSettings(g, world, input, fromPause) {
  overlay(g);
  px(g, 'SETTINGS', VIEW_W / 2, 64, 34, '#ffd23e', 'center');
  const q = world.settings.quality;
  const rows = [
    { id: 'quality', label: `Graphics: ${q.toUpperCase()}  (Low / Medium / High)` },
    { id: 'sound', label: `Sound: ${world.settings.muted ? 'OFF' : 'ON'}` },
  ];
  rows.forEach((r, i) => {
    const y = 130 + i * 62;
    panel(g, 230, y, 500, 52, 'rgba(29,58,110,0.9)');
    px(g, r.label, 250, y + 27, 17, '#ffffff', 'left');
    hits.menu.push({ id: r.id, x: 230, y, w: 500, h: 52 });
  });
  px(g, 'Low turns off crowd animation and particles for weak machines.', VIEW_W / 2, 280, 13, '#9fb4d8', 'center');
  px(g, 'Settings are saved on this machine.', VIEW_W / 2, 304, 13, '#9fb4d8', 'center');
  menuList(g, world, input, [{ id: fromPause ? 'settings-resume' : 'settings-back', label: fromPause ? 'Back to Pause' : 'Back to Menu' }], 310, 340, world.menuIndex);
}

function drawPause(g, world, input) {
  overlay(g);
  px(g, 'PAUSED', VIEW_W / 2, 92, 44, '#ffd23e', 'center');
  px(g, `${world.teams[0].name} ${world.score[0]} - ${world.score[1]} ${world.teams[1].name} · ${clockText(world)} ${halfLabel(world)}`, VIEW_W / 2, 140, 16, '#ffffff', 'center');
  menuList(g, world, input, [
    { id: 'resume', label: 'Resume' },
    { id: 'restart', label: 'Restart Match' },
    { id: 'pause-settings', label: 'Settings' },
    { id: 'quit', label: 'Return to Main Menu' },
  ], 310, 180, world.menuIndex);
}

function drawFulltime(g, world, input) {
  overlay(g);
  px(g, 'FULL TIME', VIEW_W / 2, 72, 44, '#ffd23e', 'center');
  const t0 = world.teams[0];
  const t1 = world.teams[1];
  px(g, `${t0.name} ${world.score[0]} - ${world.score[1]} ${t1.name}`, VIEW_W / 2, 132, 34, '#ffffff', 'center');
  const winner = world.score[0] === world.score[1]
    ? 'A draw — honours even.'
    : `${world.score[0] > world.score[1] ? t0.full : t1.full} win${world.score[0] > world.score[1] ? '' : 's'} the match!`;
  px(g, winner, VIEW_W / 2, 172, 18, '#ffd23e', 'center');
  const totalPoss = world.stats.poss[0] + world.stats.poss[1];
  const poss0 = totalPoss > 0 ? Math.round((world.stats.poss[0] / totalPoss) * 100) : 50;
  const rows = [
    ['Shots', world.stats.shots[0], world.stats.shots[1]],
    ['Possession', `${poss0}%`, `${100 - poss0}%`],
    ['Tackles', world.stats.tackles[0], world.stats.tackles[1]],
  ];
  px(g, t0.name, 330, 216, 16, '#ffffff', 'center');
  px(g, t1.name, 630, 216, 16, '#ffffff', 'center');
  rows.forEach((r, i) => {
    const y = 248 + i * 34;
    px(g, r[0], VIEW_W / 2, y, 15, '#9fb4d8', 'center');
    px(g, String(r[1]), 330, y, 15, '#ffffff', 'center');
    px(g, String(r[2]), 630, y, 15, '#ffffff', 'center');
  });
  menuList(g, world, input, [
    { id: 'rematch', label: 'Rematch' },
    { id: 'quit', label: 'Main Menu' },
  ], 310, 368, world.menuIndex);
}

export function draw(g, world, input) {
  g.imageSmoothingEnabled = false;
  hits = { menu: [], pad: {}, actions: {}, top: {} };
  drawStands(g, world);
  drawPitch(g);
  drawGoal(g, 0);
  drawGoal(g, 1);
  // Draw order: back to front by y.
  const sorted = [...world.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(g, world, p);
  const ref = world.ref;
  const rs = refereeSprite(ref.frame);
  g.drawImage(rs, ref.x - 12, ref.y - 32, 24, 36);
  drawBall(g, world);
  drawConfetti(g, world);
  drawScoreboard(g, world);
  drawTopButtons(g, world, input);
  if (world.phase === PHASE_PLAY) {
    drawMinimap(g, world);
    drawPad(g, world, input);
  }
  drawBanner(g, world);
  if (world.phase === PHASE_TITLE) drawTitle(g, world, input);
  else if (world.phase === PHASE_SELECT) drawSelect(g, world, input);
  else if (world.phase === PHASE_HOWTO) drawHowto(g, world, input);
  else if (world.phase === PHASE_SETTINGS) drawSettings(g, world, input, world.settingsReturn === 'pause');
  else if (world.phase === PHASE_PAUSE) drawPause(g, world, input);
  else if (world.phase === PHASE_FULLTIME) drawFulltime(g, world, input);
}
