// Procedural pixel-art sprites. Everything is drawn once onto small
// offscreen canvases and cached; the game loop only ever calls drawImage,
// so rendering stays cheap on low-end machines. Sprites are drawn at 2x
// with smoothing off, which keeps the edges crisp and chunky.

const cache = new Map();

// A player is 12 wide, 18 tall, drawn from chunky rects:
// hair, face, jersey, arms, shorts, socks, boots. Frames: 0 idle,
// 1 run-left-leg-forward, 2 run-right-leg-forward.
function buildPlayer(team, isGk, frame) {
  const key = `p:${team.jersey}:${isGk ? 'gk' : 'out'}:${frame}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = 12;
  c.height = 18;
  const g = c.getContext('2d');
  const jersey = isGk ? '#f2c200' : team.jersey;
  const jerseyDark = isGk ? '#c39a00' : team.jerseyDark;
  const shorts = isGk ? '#1a1a1a' : team.shorts;
  const socks = isGk ? '#f2c200' : team.socks;
  // Hair.
  g.fillStyle = '#241a12';
  g.fillRect(3, 0, 6, 3);
  g.fillRect(2, 1, 2, 2);
  g.fillRect(8, 1, 2, 2);
  // Face.
  g.fillStyle = '#f2c48d';
  g.fillRect(3, 3, 6, 4);
  // Eyes.
  g.fillStyle = '#1a1a1a';
  g.fillRect(4, 5, 1, 1);
  g.fillRect(7, 5, 1, 1);
  // Jersey + arms.
  g.fillStyle = jersey;
  g.fillRect(2, 7, 8, 5);
  g.fillStyle = jerseyDark;
  g.fillRect(2, 11, 8, 1);
  g.fillStyle = jersey;
  g.fillRect(1, 8, 1, 3);
  g.fillRect(10, 8, 1, 3);
  // Trim stripe.
  g.fillStyle = team.trim;
  g.fillRect(2, 7, 8, 1);
  // Shorts.
  g.fillStyle = shorts;
  g.fillRect(3, 12, 6, 2);
  // Legs depend on the frame.
  g.fillStyle = '#f2c48d';
  if (frame === 0) {
    g.fillRect(3, 14, 2, 2);
    g.fillRect(7, 14, 2, 2);
  } else if (frame === 1) {
    g.fillRect(2, 14, 2, 2);
    g.fillRect(8, 14, 2, 2);
  } else {
    g.fillRect(4, 14, 2, 2);
    g.fillRect(6, 14, 2, 2);
  }
  // Socks + boots.
  g.fillStyle = socks;
  if (frame === 0) {
    g.fillRect(3, 16, 2, 1);
    g.fillRect(7, 16, 2, 1);
  } else if (frame === 1) {
    g.fillRect(2, 16, 2, 1);
    g.fillRect(8, 16, 2, 1);
  } else {
    g.fillRect(4, 16, 2, 1);
    g.fillRect(6, 16, 2, 1);
  }
  g.fillStyle = '#1a1a1a';
  if (frame === 0) {
    g.fillRect(3, 17, 2, 1);
    g.fillRect(7, 17, 2, 1);
  } else if (frame === 1) {
    g.fillRect(1, 17, 3, 1);
    g.fillRect(8, 17, 3, 1);
  } else {
    g.fillRect(4, 17, 2, 1);
    g.fillRect(6, 17, 2, 1);
  }
  cache.set(key, c);
  return c;
}

export function playerSprite(team, isGk, frame) {
  return buildPlayer(team, isGk, frame);
}

// The referee: black-and-white striped shirt, black shorts.
export function refereeSprite(frame) {
  const key = `ref:${frame}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = 12;
  c.height = 18;
  const g = c.getContext('2d');
  g.fillStyle = '#241a12';
  g.fillRect(3, 0, 6, 3);
  g.fillStyle = '#e8b98a';
  g.fillRect(3, 3, 6, 4);
  g.fillStyle = '#1a1a1a';
  g.fillRect(4, 5, 1, 1);
  g.fillRect(7, 5, 1, 1);
  for (let i = 0; i < 4; i += 1) {
    g.fillStyle = i % 2 === 0 ? '#f5f5f5' : '#1a1a1a';
    g.fillRect(2, 7 + i, 8, 1);
  }
  g.fillStyle = '#f5f5f5';
  g.fillRect(2, 11, 8, 1);
  g.fillStyle = '#1a1a1a';
  g.fillRect(1, 8, 1, 3);
  g.fillRect(10, 8, 1, 3);
  g.fillRect(3, 12, 6, 2);
  g.fillStyle = '#e8b98a';
  if (frame === 0) {
    g.fillRect(3, 14, 2, 2);
    g.fillRect(7, 14, 2, 2);
  } else {
    g.fillRect(2, 14, 2, 2);
    g.fillRect(8, 14, 2, 2);
  }
  g.fillStyle = '#1a1a1a';
  g.fillRect(3, 16, 2, 2);
  g.fillRect(7, 16, 2, 2);
  cache.set(key, c);
  return c;
}

// The ball: white with black patches, 8x8.
export function ballSprite() {
  if (cache.has('ball')) return cache.get('ball');
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 8;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(1, 0, 6, 8);
  g.fillRect(0, 1, 8, 6);
  g.fillStyle = '#1a1a1a';
  g.fillRect(3, 3, 2, 2);
  g.fillRect(1, 1, 1, 1);
  g.fillRect(6, 1, 1, 1);
  g.fillRect(1, 6, 1, 1);
  g.fillRect(6, 6, 1, 1);
  g.fillRect(3, 0, 2, 1);
  g.fillRect(3, 7, 2, 1);
  cache.set('ball', c);
  return c;
}

// One crowd tile: rows of tiny pixel spectators with varied shirts, skin
// and hair. Tiled across the stands; a second tile with a few raised arms
// gives the wave when the crowd is excited.
export function crowdTile(rng, wave) {
  const key = `crowd:${wave ? 'wave' : 'calm'}`;
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 56;
  const g = c.getContext('2d');
  const shirts = ['#e03131', '#2f6fd0', '#f2c200', '#f5f5f5', '#1d7a37', '#ff8c42', '#7a4fd0', '#e87ab0'];
  const skins = ['#f2c48d', '#d9a066', '#8a5a3b', '#e8b98a'];
  const hairs = ['#241a12', '#3a2a1a', '#6b6b6b', '#c9a227'];
  for (let row = 0; row < 4; row += 1) {
    for (let x = 0; x < 240; x += 10) {
      const jx = x + Math.floor(rng() * 3);
      const jy = row * 14 + Math.floor(rng() * 2);
      const skin = skins[Math.floor(rng() * skins.length)];
      const shirt = shirts[Math.floor(rng() * shirts.length)];
      const hair = hairs[Math.floor(rng() * hairs.length)];
      const armsUp = wave && rng() < 0.3;
      g.fillStyle = skin;
      g.fillRect(jx + 2, jy + 1, 6, 5);
      g.fillStyle = hair;
      g.fillRect(jx + 2, jy, 6, 2);
      g.fillStyle = shirt;
      g.fillRect(jx + 1, jy + 6, 8, 6);
      g.fillStyle = skin;
      if (armsUp) {
        g.fillRect(jx, jy - 2, 2, 4);
        g.fillRect(jx + 8, jy - 2, 2, 4);
      } else {
        g.fillRect(jx, jy + 7, 2, 4);
        g.fillRect(jx + 8, jy + 7, 2, 4);
      }
    }
  }
  cache.set(key, c);
  return c;
}
