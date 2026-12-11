// ============================================================
// entities.js: creating the player and enemies
// ============================================================

function createPlayer(x, y) {
  return {
    x, y,
    hp: 20, maxHp: 20,
    atk: 2,
    level: 1, xp: 0,
    gold: 0, kills: 0,
    potions: 1,
    turns: 0,
    weapon: { ...WEAPONS[0] },
  };
}

function createEnemy(typeKey, x, y) {
  const t = ENEMY_TYPES[typeKey];
  return {
    type: typeKey,
    name: t.name,
    x, y,
    hp: t.hp, maxHp: t.hp,
    atk: t.atk,
    xp: t.xp,
    sight: t.sight,
    wobble: t.wobble,
    awake: false,
    flash: 0,
  };
}

function enemyAt(level, x, y) {
  return level.enemies.find(e => e.x === x && e.y === y) || null;
}

// A tile is free for a monster to step onto
function passableFor(level, player, x, y) {
  if (!inBounds(x, y)) return false;
  if (level.tiles[y][x] === TILE_TYPE.WALL) return false;
  if (x === player.x && y === player.y) return false;
  if (enemyAt(level, x, y)) return false;
  return true;
}