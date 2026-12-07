// Pixel Soccer Lite — entry point: game loop, menus, settings, screenshots.
import { STORE_KEY, TEAM_KEYS } from './config.js';
import { Input } from './input.js';
import { Sfx } from './audio.js';
import {
  PHASE_FULLTIME, PHASE_GOAL, PHASE_HALF, PHASE_HOWTO, PHASE_PAUSE,
  PHASE_PLAY, PHASE_SELECT, PHASE_SETTINGS, PHASE_TITLE,
  createWorld, passBall, shootAt, startMatch, stepWorld, tackleNow,
} from './world.js';
import { draw, getHits } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const errEl = document.getElementById('err');
const reportEl = document.getElementById('report');

window.addEventListener('error', (e) => {
  if (errEl) errEl.textContent = `ERROR: ${e.message} @ ${e.filename}:${e.lineno}`;
  document.title = `ERR: ${e.message}`;
});

function loadSettings() {
  const def = { quality: 'high', muted: false };
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return def;
    const s = JSON.parse(raw);
    return {
      quality: ['low', 'medium', 'high'].includes(s.quality) ? s.quality : 'high',
      muted: !!s.muted,
    };
  } catch {
    return def;
  }
}

function saveSettings(s) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    // Storage unavailable (private mode, sandbox): play on defaults.
  }
}

const settings = loadSettings();
const sfx = new Sfx();
sfx.setMuted(settings.muted);
const input = new Input(canvas);

let world = createWorld(20261208, 'INA', 'JPN', settings);

// Debug handle for automated play-testing (read-only state inspection).
window.__psl = { get world() { return world; }, input, settings };

function newWorld(homeKey, awayKey) {
  world = createWorld(20261208, homeKey, awayKey, settings);
  return world;
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function drainEvents() {
  for (const ev of world.events) {
    if (ev === 'goal') sfx.goal();
    else if (ev === 'whistle') sfx.whistle(false);
    else if (ev === 'whistle-long') sfx.whistle(true);
    else if (ev === 'kick') sfx.kick();
    else if (ev === 'pass') sfx.pass();
    else if (ev === 'bounce') sfx.bounce();
    else if (ev === 'tackle') sfx.noise(0.12, 0.25, 700);
  }
  world.events.length = 0;
}

function applyMenuAction(id) {
  sfx.ensure();
  sfx.click();
  const phase = world.phase;
  if (phase === PHASE_TITLE) {
    if (id === 'play') {
      newWorld(TEAM_KEYS[world.selectPick[0]], TEAM_KEYS[world.selectPick[1]]);
      startMatch(world);
      announce('Match started');
    } else if (id === 'select') {
      world.phase = PHASE_SELECT;
      world.selectSide = 0;
      world.menuIndex = 0;
    } else if (id === 'settings') {
      world.settingsReturn = 'title';
      world.phase = PHASE_SETTINGS;
      world.menuIndex = 0;
    } else if (id === 'howto') {
      world.phase = PHASE_HOWTO;
      world.menuIndex = 0;
    }
    return;
  }
  if (phase === PHASE_SELECT) {
    if (id && id.startsWith('team-')) {
      const i = Number(id.slice(5));
      const other = world.selectPick[1 - world.selectSide];
      if (i === other) {
        // Keep the two sides different: swap the other side to the old pick.
        world.selectPick[1 - world.selectSide] = world.selectPick[world.selectSide];
      }
      world.selectPick[world.selectSide] = i;
    } else if (id === 'select-done') {
      if (world.selectSide === 0) {
        world.selectSide = 1;
        world.menuIndex = 0;
      } else {
        newWorld(TEAM_KEYS[world.selectPick[0]], TEAM_KEYS[world.selectPick[1]]);
        startMatch(world);
        announce('Match started');
      }
    } else if (id === 'select-back') {
      world.phase = PHASE_TITLE;
      world.menuIndex = 0;
    }
    return;
  }
  if (phase === PHASE_HOWTO) {
    if (id === 'howto-back') {
      world.phase = PHASE_TITLE;
      world.menuIndex = 0;
    }
    return;
  }
  if (phase === PHASE_SETTINGS) {
    if (id === 'quality') {
      const order = ['low', 'medium', 'high'];
      settings.quality = order[(order.indexOf(settings.quality) + 1) % 3];
      saveSettings(settings);
    } else if (id === 'sound') {
      settings.muted = !settings.muted;
      sfx.setMuted(settings.muted);
      saveSettings(settings);
    } else if (id === 'settings-back') {
      world.phase = PHASE_TITLE;
      world.menuIndex = 0;
    } else if (id === 'settings-resume') {
      world.phase = PHASE_PAUSE;
      world.menuIndex = 0;
    }
    return;
  }
  if (phase === PHASE_PAUSE) {
    if (id === 'resume') {
      world.phase = PHASE_PLAY;
    } else if (id === 'restart') {
      startMatch(world);
    } else if (id === 'pause-settings') {
      world.settingsReturn = 'pause';
      world.phase = PHASE_SETTINGS;
      world.menuIndex = 0;
    } else if (id === 'quit') {
      newWorld(TEAM_KEYS[world.selectPick[0]], TEAM_KEYS[world.selectPick[1]]);
      world.phase = PHASE_TITLE;
      world.menuIndex = 0;
    }
    return;
  }
  if (phase === PHASE_FULLTIME) {
    if (id === 'rematch') {
      startMatch(world);
    } else if (id === 'quit') {
      newWorld(TEAM_KEYS[world.selectPick[0]], TEAM_KEYS[world.selectPick[1]]);
      world.phase = PHASE_TITLE;
      world.menuIndex = 0;
    }
  }
}

function menuItemsFor(phase) {
  if (phase === PHASE_TITLE) return ['play', 'select', 'settings', 'howto'];
  if (phase === PHASE_SELECT) return ['select-done', 'select-back'];
  if (phase === PHASE_HOWTO) return ['howto-back'];
  if (phase === PHASE_SETTINGS) return ['quality', 'sound', world.settingsReturn === 'pause' ? 'settings-resume' : 'settings-back'];
  if (phase === PHASE_PAUSE) return ['resume', 'restart', 'pause-settings', 'quit'];
  if (phase === PHASE_FULLTIME) return ['rematch', 'quit'];
  return [];
}

function handleKeyboardMenus() {
  const phase = world.phase;
  const items = menuItemsFor(phase);
  if (items.length === 0) return;
  if (input.wasPressed('ArrowDown') || input.wasPressed('KeyS')) {
    world.menuIndex = (world.menuIndex + 1) % items.length;
    sfx.click();
  }
  if (input.wasPressed('ArrowUp') || input.wasPressed('KeyW')) {
    world.menuIndex = (world.menuIndex - 1 + items.length) % items.length;
    sfx.click();
  }
  if (input.wasPressed('Enter') || input.wasPressed('Space')) {
    applyMenuAction(items[world.menuIndex]);
  }
  if (input.wasPressed('Escape')) {
    if (phase === PHASE_SELECT || phase === PHASE_HOWTO) applyMenuAction(phase === PHASE_SELECT ? 'select-back' : 'howto-back');
    else if (phase === PHASE_SETTINGS) applyMenuAction(world.settingsReturn === 'pause' ? 'settings-resume' : 'settings-back');
    else if (phase === PHASE_PAUSE) applyMenuAction('resume');
  }
}

function handleClicks() {
  if (!input.frameClicked) return;
  const { x, y } = input.mouse;
  const hits = getHits();
  // Top-right buttons work in every phase.
  for (const [id, r] of Object.entries(hits.top)) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) {
      if (id === 'mute') {
        settings.muted = !settings.muted;
        sfx.setMuted(settings.muted);
        saveSettings(settings);
      } else if (id === 'full') {
        if (document.fullscreenElement) document.exitFullscreen();
        else canvas.requestFullscreen?.();
      } else if (id === 'gear') {
        if (world.phase === PHASE_PLAY) world.phase = PHASE_PAUSE;
        world.settingsReturn = world.phase === PHASE_PAUSE ? 'pause' : 'title';
        world.prevPhase = world.phase;
        world.phase = PHASE_SETTINGS;
        world.menuIndex = 0;
      }
      return;
    }
  }
  // Menu rows.
  for (const m of hits.menu) {
    if (x >= m.x && x <= m.x + m.w && y >= m.y && y <= m.y + m.h) {
      applyMenuAction(m.id);
      return;
    }
  }
  // Click the pitch to shoot toward that spot.
  if (world.phase === PHASE_PLAY && world.ball.owner === world.controlled) {
    const onPad = Object.values(hits.pad).some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)
      || Object.values(hits.actions).some((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (!onPad && y > 76) {
      shootAt(world, world.controlled, y);
    }
  }
}

// ---- staged screenshot mode (?shot=start|play|goal|end&seed=N&report=1) ----
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const seed = Number(params.get('seed') || '1');
  const staged = createWorld(seed, 'INA', 'JPN', settings);
  const info = stageShot(shot, staged);
  world = staged;
  draw(ctx, world, input);
  if (params.get('report') === '1' && reportEl) {
    reportEl.textContent = JSON.stringify(info);
  }
  document.title = `SHOT ${shot} READY`;
} else {
  // ---- normal game loop ----
  const STEP = 1 / 60;
  let acc = 0;
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    input.beginFrame();
    // Escape / P pause toggle. When it fires, skip the menu keys this
    // frame: handleKeyboardMenus would otherwise see the same Escape with
    // the phase already PAUSE and resume again in the same frame.
    let toggledPause = false;
    if ((input.wasPressed('Escape') || input.wasPressed('KeyP')) && world.phase === PHASE_PLAY) {
      world.phase = PHASE_PAUSE;
      world.menuIndex = 0;
      sfx.click();
      toggledPause = true;
    }
    if (!toggledPause) handleKeyboardMenus();
    handleClicks();
    if (world.phase === PHASE_PLAY) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) {
        stepWorld(world, STEP, input);
        acc -= STEP;
        n += 1;
      }
      if (n === 5) acc = 0;
      drainEvents();
      if (world.phase === PHASE_FULLTIME) announce(`Full time: ${world.teams[0].name} ${world.score[0]} - ${world.score[1]} ${world.teams[1].name}`);
    } else if (world.phase === PHASE_GOAL || world.phase === PHASE_HALF) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) {
        stepWorld(world, STEP, input);
        acc -= STEP;
        n += 1;
      }
      if (n === 5) acc = 0;
      drainEvents();
    } else {
      // Menus: idle animation only.
      stepWorld(world, Math.min(dt, 0.05), input);
    }
    if (world.phase !== PHASE_PLAY) {
      input.pad.up = input.pad.down = input.pad.left = input.pad.right = false;
      input.pad.shoot = input.pad.pass = input.pad.sprint = false;
    }
    // On-screen Shoot/Pass presses were set by the previous frame's draw
    // and consumed by this frame's step; clear them before the next draw.
    input.padPressed.shoot = false;
    input.padPressed.pass = false;
    draw(ctx, world, input);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
