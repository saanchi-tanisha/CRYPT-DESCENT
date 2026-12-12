function inBounds(x, y) {
  return x >= 0 && y >= 0 && x < CONFIG.MAP_W && y < CONFIG.MAP_H;
}

function blankGrid(value) {
  return Array.from({ length: CONFIG.MAP_H }, () => new Array(CONFIG.MAP_W).fill(value));
}

function keyOf(x, y) {
  return x + ',' + y;
}

// True if two rooms overlap or touch
function roomsTouch(a, b) {
  return a.x - 1 < b.x + b.w && b.x - 1 < a.x + a.w &&
         a.y - 1 < b.y + b.h && b.y - 1 < a.y + a.h;
}

function carveRoom(tiles, r) {
  for (let y = r.y; y < r.y + r.h; y++) {
    for (let x = r.x; x < r.x + r.w; x++) {
      tiles[y][x] = TILE_TYPE.FLOOR;
    }
  }
}

function carveH(tiles, xa, xb, y) {
  for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) tiles[y][x] = TILE_TYPE.FLOOR;
}

function carveV(tiles, ya, yb, x) {
  for (let y = Math.min(ya, yb); y <= Math.max(ya, yb); y++) tiles[y][x] = TILE_TYPE.FLOOR;
}

// L-shaped corridor
function carveCorridor(tiles, x1, y1, x2, y2, horizontalFirst) {
  if (horizontalFirst) {
    carveH(tiles, x1, x2, y1);
    carveV(tiles, y1, y2, x2);
  } else {
    carveV(tiles, y1, y2, x1);
    carveH(tiles, x1, x2, y2);
  }
}

function makeLevel(depth, seed) {
  const rand = makeRng(seed * 131 + depth * 7919);
  const tiles = blankGrid(TILE_TYPE.WALL);

  const rooms = [];
  for (let attempt = 0; attempt < 400 && rooms.length < 12; attempt++) {
    const w = 5 + Math.floor(rand() * 7);
    const h = 4 + Math.floor(rand() * 5);
    const x = 1 + Math.floor(rand() * (CONFIG.MAP_W - w - 2));
    const y = 1 + Math.floor(rand() * (CONFIG.MAP_H - h - 2));
    const room = { x, y, w, h, cx: x + Math.floor(w / 2), cy: y + Math.floor(h / 2) };

    if (rooms.some(r => roomsTouch(r, room))) continue;

    carveRoom(tiles, room);
    if (rooms.length > 0) {
      const prev = rooms[rooms.length - 1];
      carveCorridor(tiles, prev.cx, prev.cy, room.cx, room.cy, rand() < 0.5);
    }
    rooms.push(room);
  }

  if (rooms.length < 2) return makeLevel(depth, seed + 1);

  const start = rooms[0];
  const exit = rooms[rooms.length - 1];
  tiles[exit.cy][exit.cx] = TILE_TYPE.STAIRS;

  const level = {
    depth,
    tiles,
    rooms,
    start: { x: start.cx, y: start.cy },
    stairs: { x: exit.cx, y: exit.cy },
    enemies: [],
    items: [],
    seen: blankGrid(false),     
    visible: blankGrid(false),  
  };

  populateLevel(level, rand);
  return level;
}

function pickEnemyType(depth, rand) {
  const options = Object.keys(ENEMY_TYPES).filter(k => ENEMY_TYPES[k].minDepth <= depth);
  const total = options.reduce((sum, k) => sum + ENEMY_TYPES[k].weight, 0);
  let roll = rand() * total;
  for (const k of options) {
    roll -= ENEMY_TYPES[k].weight;
    if (roll <= 0) return k;
  }
  return options[options.length - 1];
}

function populateLevel(level, rand) {
  const rooms = level.rooms;
  const taken = new Set([
    keyOf(level.start.x, level.start.y),
    keyOf(level.stairs.x, level.stairs.y),
  ]);

  const freeSpot = (room) => {
    for (let t = 0; t < 40; t++) {
      const x = room.x + Math.floor(rand() * room.w);
      const y = room.y + Math.floor(rand() * room.h);
      const k = keyOf(x, y);
      if (!taken.has(k) && level.tiles[y][x] === TILE_TYPE.FLOOR) {
        taken.add(k);
        return { x, y };
      }
    }
    return null;
  };

  // Monsters: never in the start room
  const enemyCount = 4 + level.depth + Math.floor(rand() * 3);
  for (let i = 0; i < enemyCount; i++) {
    const room = rooms[1 + Math.floor(rand() * (rooms.length - 1))];
    const spot = freeSpot(room);
    if (spot) level.enemies.push(createEnemy(pickEnemyType(level.depth, rand), spot.x, spot.y));
  }

  // Potions
  const potionCount = 2 + Math.floor(rand() * 2);
  for (let i = 0; i < potionCount; i++) {
    const spot = freeSpot(rooms[Math.floor(rand() * rooms.length)]);
    if (spot) level.items.push({ kind: 'potion', x: spot.x, y: spot.y, value: 0 });
  }

  // Gold
  const goldCount = 4 + Math.floor(rand() * 4);
  for (let i = 0; i < goldCount; i++) {
    const spot = freeSpot(rooms[Math.floor(rand() * rooms.length)]);
    if (spot) {
      const value = 4 + level.depth * 2 + Math.floor(rand() * 6);
      level.items.push({ kind: 'gold', x: spot.x, y: spot.y, value });
    }
  }

  // Weapons get better deeper down
  if (rand() < 0.6) {
    const spot = freeSpot(rooms[Math.floor(rand() * rooms.length)]);
    if (spot) {
      const idx = Math.min(WEAPONS.length - 1,
        Math.floor((level.depth - 1) / 2) + Math.floor(rand() * 2));
      level.items.push({ kind: 'weapon', x: spot.x, y: spot.y, value: idx });
    }
  }
}

function hasLineOfSight(tiles, x0, y0, x1, y1) {
  let dx = Math.abs(x1 - x0);
  let dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;

  while (true) {
    if (x === x1 && y === y1) return true;
    if ((x !== x0 || y !== y0) && tiles[y][x] === TILE_TYPE.WALL) return false;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
}

// torch lights right now
function computeVisible(level, px, py) {
  for (let y = 0; y < CONFIG.MAP_H; y++) {
    for (let x = 0; x < CONFIG.MAP_W; x++) {
      level.visible[y][x] = false;
    }
  }
  const R = CONFIG.LIGHT_RADIUS;
  for (let y = py - R; y <= py + R; y++) {
    for (let x = px - R; x <= px + R; x++) {
      if (!inBounds(x, y)) continue;
      const dx = x - px;
      const dy = y - py;
      if (dx * dx + dy * dy > R * R) continue;
      if (hasLineOfSight(level.tiles, px, py, x, y)) {
        level.visible[y][x] = true;
        level.seen[y][x] = true;
      }
    }
  }
}

// Walking distance from every tile to the player
function buildDistanceMap(level, sx, sy) {
  const dist = blankGrid(Infinity);
  const queue = [[sx, sy]];
  dist[sy][sx] = 0;

  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!inBounds(nx, ny)) continue;
      if (level.tiles[ny][nx] === TILE_TYPE.WALL) continue;
      if (dist[ny][nx] !== Infinity) continue;
      dist[ny][nx] = dist[y][x] + 1;
      queue.push([nx, ny]);
    }
  }
  return dist;
}