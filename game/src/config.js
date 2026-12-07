// Sunset Cup — shared constants, team definitions and a small seeded RNG.
// Nothing here loads anything from the network; every number is local.

export const CANVAS_W = 1280;
export const CANVAS_H = 720;

// The pitch sits inside the crowd stands; the HUD bar lives above it.
export const PITCH = { x: 96, y: 118, w: 1088, h: 520 };
export const GOAL_MOUTH = 150; // height of each goal mouth, in pixels
export const GOAL_DEPTH = 26;
export const BALL_R = 9;
export const PLAYER_R = 15;

export const MATCH_SECONDS = 120; // a full match lasts two real minutes
export const GOAL_FREEZE_FRAMES = 150; // celebration pause after a goal
export const SPRINT_DRAIN = 0.85; // stamina lost per frame while sprinting
export const SPRINT_REGEN = 0.22; // stamina regained per frame otherwise
export const SPRINT_MIN = 12; // stamina needed to start a sprint
export const PASS_SPEED = 8.5; // ball speed of a pass, pixels per frame
export const SHOT_SPEED = 11.5; // ball speed of a shot, pixels per frame

// Two original clubs. Ember Foxes attack to the right, Tide Sharks to the left.
export const TEAMS = {
  home: {
    key: 'home',
    name: 'EMBER FOXES',
    short: 'FOX',
    kit: '#e8491d',
    trim: '#ffd23f',
    skin: '#f2c79b',
    attackDir: 1,
  },
  away: {
    key: 'away',
    name: 'TIDE SHARKS',
    short: 'SHK',
    kit: '#1d7fb8',
    trim: '#7fe3ff',
    skin: '#8a5a3b',
    attackDir: -1,
  },
};

/** Deterministic RNG (mulberry32) so staged screenshot scenes are reproducible. */
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a number into [lo, hi]. */
export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
