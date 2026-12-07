// Pixel Soccer Lite — configuration. All tuning lives here; no other module
// hard-codes a gameplay number.
export const VIEW_W = 960;
export const VIEW_H = 540;

// Stands occupy the top of the frame; the boards strip sits under them.
export const STAND_H = 62;
export const BOARD_H = 14;
export const PITCH_TOP = STAND_H + BOARD_H; // 76
export const PITCH = { x: 0, y: PITCH_TOP, w: VIEW_W, h: VIEW_H - PITCH_TOP };

export const GOAL_HALF = 52; // half-height of the goal mouth, in pixels
export const GOAL_DEPTH = 14; // how far the net sticks out past the line
export const POST_R = 3;

// A full match is 90 match-minutes squeezed into this many real seconds,
// so the clock reads like a real match ("24:13 1st") while a game stays short.
export const MATCH_REAL_SECONDS = 150;
export const HALF_MINUTES = 45;

// Player movement (pixels per second, pitch space).
export const PLAYER = {
  walk: 132,
  run: 168,
  sprint: 214,
  accel: 900,
  radius: 9,
  staminaDrain: 30, // per second of sprinting
  staminaRegen: 16, // per second while not sprinting
  tackleRange: 20,
  tackleCooldown: 0.9,
  kickCooldown: 0.25,
};

// Ball physics.
export const BALL = {
  radius: 5,
  friction: 150, // px/s^2 of deceleration on the ground
  bounce: 0.45, // vertical bounce kept after landing
  gravity: 900,
  maxSpeed: 640,
  pickupRange: 13,
  pickupMaxSpeed: 300,
  passSpeed: 330,
  throughSpeed: 360,
  shootSpeed: 470,
};

// Four selectable teams. The user plays the first pick; the second is the
// opponent. Colours are the whole identity: jersey, shorts, socks, skin
// tones for the crowd of faces, and the two flag stripes on the scoreboard.
export const TEAMS = {
  INA: {
    name: 'INA', full: 'Indonesia', jersey: '#e03131', jerseyDark: '#a81f1f',
    shorts: '#ffffff', socks: '#e03131', trim: '#ffffff',
    flag: ['#e03131', '#ffffff'],
  },
  JPN: {
    name: 'JPN', full: 'Japan', jersey: '#2f6fd0', jerseyDark: '#1d4c96',
    shorts: '#2f6fd0', socks: '#ffffff', trim: '#ffffff',
    flag: ['#ffffff', '#e03131'],
  },
  BRA: {
    name: 'BRA', full: 'Brazil', jersey: '#f2c200', jerseyDark: '#c39a00',
    shorts: '#1d7a37', socks: '#ffffff', trim: '#1d7a37',
    flag: ['#1d7a37', '#f2c200'],
  },
  GER: {
    name: 'GER', full: 'Germany', jersey: '#f5f5f5', jerseyDark: '#c9c9c9',
    shorts: '#1a1a1a', socks: '#f5f5f5', trim: '#1a1a1a',
    flag: ['#1a1a1a', '#e03131'],
  },
};
export const TEAM_KEYS = ['INA', 'JPN', 'BRA', 'GER'];

// 4-4-2, in fractions of the pitch; x runs from the team's own goal (0)
// toward the opponent goal (1). The away side is mirrored.
export const FORMATION = [
  { x: 0.045, y: 0.50, gk: true },
  { x: 0.20, y: 0.16 }, { x: 0.20, y: 0.39 },
  { x: 0.20, y: 0.61 }, { x: 0.20, y: 0.84 },
  { x: 0.44, y: 0.13 }, { x: 0.44, y: 0.38 },
  { x: 0.44, y: 0.62 }, { x: 0.44, y: 0.87 },
  { x: 0.66, y: 0.34 }, { x: 0.66, y: 0.66 },
];
export const ROLES = ['GK', 'DF', 'DF', 'DF', 'DF', 'MF', 'MF', 'MF', 'MF', 'FW', 'FW'];

export const QUALITY = {
  low: { crowdAnim: false, particles: false, crowdRows: 2, shadows: false },
  medium: { crowdAnim: true, particles: true, crowdRows: 3, shadows: true },
  high: { crowdAnim: true, particles: true, crowdRows: 4, shadows: true },
};

export const STORE_KEY = 'pixel-soccer-lite-settings-v1';
