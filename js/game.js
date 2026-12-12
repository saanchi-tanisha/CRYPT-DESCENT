const hud = document.getElementById('hud');
const logBox = document.getElementById('log');

const state = {
  mode: 'title',      
  seed: 0,
  depth: 1,
  level: null,
  player: null,
  log: [],
  texts: [],          
  particles: [],      
  shake: 0,
  time: 0,
  muted: false,
  summary: null,
};

// ---------- messages ----------
function logMsg(text, color = '#d8d2c4') {
  state.log.push({ text, color });
  if (state.log.length > 60) state.log.shift();
  renderLog();
}

function renderLog() {
  logBox.innerHTML = '';
  state.log.slice(-6).forEach(entry => {
    const d = document.createElement('div');
    d.textContent = entry.text;
    d.style.color = entry.color;
    logBox.appendChild(d);
  });
}

function updateHUD() {
  const p = state.player;
  const L = state.level;
  if (!p || !L || state.mode === 'title') {
    hud.textContent = '';
    return;
  }
  const bars = Math.max(0, Math.round((p.hp / p.maxHp) * 20));
  hud.textContent =
    `HP   [${'█'.repeat(bars)}${'░'.repeat(20 - bars)}] ${p.hp}/${p.maxHp}\n` +
    `LV ${p.level}   XP ${p.xp}/${p.level * 10}   ATK ${p.atk + p.weapon.atk}   ${p.weapon.name}\n` +
    `FLOOR ${state.depth}/${CONFIG.MAX_DEPTH}   POTIONS ${p.potions}   GOLD ${p.gold}   KILLS ${p.kills}   SEED ${state.seed}`;
}

// ---------- effects ----------
function spawnText(x, y, text, color) {
  state.texts.push({ x, y, text, color, life: 45 });
}

function spawnParticles(x, y, color, n) {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x: x + 0.5,
      y: y + 0.5,
      vx: (Math.random() - 0.5) * 0.12,
      vy: (Math.random() - 0.5) * 0.12,
      life: 25 + Math.random() * 15,
      color,
    });
  }
}

function updateEffects() {
  state.shake *= 0.85;
  if (state.shake < 0.3) state.shake = 0;

  for (const t of state.texts) {
    t.life--;
  }
  state.texts = state.texts.filter(t => t.life > 0);

  for (const pt of state.particles) {
    pt.x += pt.vx;
    pt.y += pt.vy;
    pt.life--;
  }
  state.particles = state.particles.filter(pt => pt.life > 0);

  if (state.level) {
    for (const e of state.level.enemies) {
      if (e.flash > 0) e.flash--;
    }
  }
}

// ---------- saving Game, so player doesn't have to restart at level 1 to reach level 9 ----------
function saveGame() {
  if (state.mode !== 'play') return;
  localStorage.setItem(CONFIG.SAVE_KEY, JSON.stringify({
    seed: state.seed,
    depth: state.depth,
    player: state.player,
    level: { ...state.level, visible: undefined },
  }));
}

function deleteSave() {
  localStorage.removeItem(CONFIG.SAVE_KEY);
}

function loadGame() {
  const raw = localStorage.getItem(CONFIG.SAVE_KEY);
  if (!raw) return false;
  try {
    const s = JSON.parse(raw);
    state.seed = s.seed;
    state.depth = s.depth;
    state.player = s.player;
    state.level = s.level;
    state.level.visible = blankGrid(false);
    state.mode = 'play';
    state.summary = null;
    state.log = [];
    state.texts = [];
    state.particles = [];
    return true;
  } catch (err) {
    console.warn('Could not load the saved run:', err);
    deleteSave();
    return false;
  }
}

function refreshView() {
  computeVisible(state.level, state.player.x, state.player.y);
  saveGame();
}

// ---------- starting a run ----------
function placePlayerAtStart() {
  state.player.x = state.level.start.x;
  state.player.y = state.level.start.y;
}

function newRun() {
  deleteSave();
  state.seed = Math.floor(Math.random() * 1000000000);
  state.depth = 1;
  state.player = createPlayer(0, 0);
  state.level = makeLevel(1, state.seed);
  placePlayerAtStart();
  state.mode = 'play';
  state.summary = null;
  state.log = [];
  state.texts = [];
  state.particles = [];
  logMsg('You push open the crypt door. The air is cold.', '#c9a227');
  logMsg('Find the stairs (>) to go deeper. Some things down here are hungry.', '#7a7388');
  refreshView();
}

function continueRun() {
  if (loadGame()) {
    logMsg('You return to the crypt where you left off.', '#c9a227');
    refreshView();
  } else {
    newRun();
  }
}

// ---------- scoring a run ----------
function scoreOf() {
  const p = state.player;
  return p.gold + state.depth * 20 + p.kills * 5 + p.level * 10;
}

function finishRun(result, cause) {
  const p = state.player;
  const score = scoreOf();
  const prev = Number(localStorage.getItem(CONFIG.BEST_KEY) || 0);
  const best = Math.max(prev, score);
  localStorage.setItem(CONFIG.BEST_KEY, String(best));
  deleteSave();

  state.mode = result;
  state.summary = {
    cause,
    depth: state.depth,
    level: p.level,
    kills: p.kills,
    gold: p.gold,
    score,
    best,
  };
  sfx(result === 'dead' ? 'death' : 'levelup');
}

function die(cause) {
  logMsg(`You were killed by the ${cause}.`, '#ff3b3b');
  finishRun('dead', `Killed by the ${cause}`);
}

// ---------- combat ----------
function attackEnemy(e) {
  const p = state.player;
  const dmg = Math.max(1, p.atk + p.weapon.atk + randInt(-1, 1));
  e.hp -= dmg;
  e.flash = 6;
  e.awake = true;
  state.shake = Math.max(state.shake, 2);
  spawnText(e.x, e.y, `-${dmg}`, '#ffdd66');
  spawnParticles(e.x, e.y, '#ffffff', 6);
  sfx('hit');
  logMsg(`You hit the ${e.name} for ${dmg}.`);

  if (e.hp <= 0) {
    killEnemy(e);
    return;
  }
  if (e.wobble && e.hp >= 2 && Math.random() < 0.5) {
    splitSlime(e);
  }
}

function killEnemy(e) {
  const L = state.level;
  const p = state.player;
  L.enemies = L.enemies.filter(o => o !== e);
  p.kills++;
  p.xp += e.xp;
  spawnParticles(e.x, e.y, '#c04040', 14);
  spawnText(e.x, e.y, `+${e.xp}xp`, '#7fd6ff');
  sfx('kill');
  logMsg(`The ${e.name} collapses. (+${e.xp} xp)`, '#9ad17a');
  checkLevelUp();
}

// Slimes split:hit damage increases
function splitSlime(e) {
  const L = state.level;
  const half = Math.floor(e.hp / 2);
  const dirs = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy])
    .filter(([x, y]) => passableFor(L, state.player, x, y));
  if (dirs.length === 0) return;

  const [x, y] = dirs[randInt(0, dirs.length - 1)];
  e.hp -= half;
  const child = createEnemy('slime', x, y);
  child.hp = half;
  child.maxHp = half;
  child.awake = true;
  L.enemies.push(child);
  logMsg('The slime splits in two!', '#9ad17a');
}

function checkLevelUp() {
  const p = state.player;
  while (p.xp >= p.level * 10) {
    p.xp -= p.level * 10;
    p.level++;
    p.maxHp += 6;
    p.atk += 1;
    p.hp = p.maxHp;
    logMsg(`LEVEL UP! You are now level ${p.level}. Fully healed.`, '#ffdd66');
    spawnParticles(state.player.x, state.player.y, '#ffdd66', 20);
    sfx('levelup');
  }
}

function enemyAttack(e) {
  const p = state.player;
  const dmg = Math.max(1, e.atk + randInt(0, 1));
  p.hp -= dmg;
  state.shake = Math.max(state.shake, 6);
  spawnText(p.x, p.y, `-${dmg}`, '#ff6b6b');
  spawnParticles(p.x, p.y, '#ff3b3b', 10);
  sfx('hurt');
  logMsg(`The ${e.name} hits you for ${dmg}.`, '#ff6b6b');
  if (p.hp <= 0) {
    p.hp = 0;
    die(e.name);
  }
}

function randomStep(L, e) {
  const options = DIRS.map(([dx, dy]) => [e.x + dx, e.y + dy])
    .filter(([x, y]) => passableFor(L, state.player, x, y));
  if (options.length > 0) {
    const [x, y] = options[randInt(0, options.length - 1)];
    e.x = x;
    e.y = y;
  }
}

function stepToward(L, e, dist) {
  let best = null;
  let bestDist = dist[e.y][e.x];
  for (const [dx, dy] of DIRS) {
    const nx = e.x + dx;
    const ny = e.y + dy;
    if (!passableFor(L, state.player, nx, ny)) continue;
    if (dist[ny][nx] < bestDist) {
      bestDist = dist[ny][nx];
      best = [nx, ny];
    }
  }
  if (best) {
    e.x = best[0];
    e.y = best[1];
  }
}

function enemiesAct() {
  const L = state.level;
  const p = state.player;
  const dist = buildDistanceMap(L, p.x, p.y);

  for (const e of [...L.enemies]) {
    if (state.mode !== 'play') return;
    if (!L.enemies.includes(e)) continue;

    const d = Math.abs(e.x - p.x) + Math.abs(e.y - p.y);

    if (!e.awake) {
      const sees = d <= e.sight && hasLineOfSight(L.tiles, e.x, e.y, p.x, p.y);
      if (sees) {
        e.awake = true;
        logMsg(`The ${e.name} notices you!`, '#ff8f6b');
      } else {
        if (Math.random() < 0.4) randomStep(L, e);
        continue;
      }
    }

    if (d === 1) {
      enemyAttack(e);
      continue;
    }

    if (e.wobble && Math.random() < 0.4) {
      randomStep(L, e);
    } else {
      stepToward(L, e, dist);
    }
  }
}

// ---------- turns ----------
function endTurn() {
  enemiesAct();
  if (state.mode !== 'play') return;
  const p = state.player;
  p.turns++;
  if (p.turns % 10 === 0 && p.hp < p.maxHp) p.hp++;
  refreshView();
}

function pickUpItems() {
  const p = state.player;
  const L = state.level;
  const here = L.items.filter(i => i.x === p.x && i.y === p.y);

  for (const it of here) {
    if (it.kind === 'gold') {
      p.gold += it.value;
      logMsg(`You pick up ${it.value} gold.`, '#ffdd66');
      spawnText(p.x, p.y, `+${it.value}g`, '#ffdd66');
      sfx('coin');
    } else if (it.kind === 'potion') {
      if (p.potions >= 9) {
        logMsg('Your pack is full of potions.', '#7a7388');
        continue;
      }
      p.potions++;
      logMsg('You find a healing potion. Press Q to drink it.', '#ff8fa3');
      sfx('pickup');
    } else if (it.kind === 'weapon') {
      const w = WEAPONS[it.value];
      if (w.atk <= p.weapon.atk) {
        logMsg(`The ${w.name} is no better than yours. You leave it.`, '#7a7388');
        continue;
      }
      logMsg(`You equip the ${w.name} (+${w.atk - p.weapon.atk} attack).`, '#7fd6ff');
      p.weapon = { ...w };
      sfx('pickup');
    }
    L.items = L.items.filter(o => o !== it);
  }
}

function playerTurn(dx, dy) {
  if (state.mode !== 'play') return;
  const p = state.player;
  const L = state.level;

  if (dx || dy) {
    const nx = p.x + dx;
    const ny = p.y + dy;
    if (!inBounds(nx, ny)) return;

    const target = enemyAt(L, nx, ny);
    if (target) {
      attackEnemy(target);
    } else if (L.tiles[ny][nx] !== TILE_TYPE.WALL) {
      p.x = nx;
      p.y = ny;
      pickUpItems();
      if (L.tiles[ny][nx] === TILE_TYPE.STAIRS) {
        logMsg('Stairs here. Press > to go down.', '#c9a227');
      }
    } else {
      return; 
    }
  }

  endTurn();
}

function drinkPotion() {
  if (state.mode !== 'play') return;
  const p = state.player;
  if (p.potions <= 0) {
    logMsg('You have no potions.', '#7a7388');
    return;
  }
  if (p.hp >= p.maxHp) {
    logMsg('You are already at full health.', '#7a7388');
    return;
  }
  p.potions--;
  const heal = Math.min(p.maxHp - p.hp, 10);
  p.hp += heal;
  spawnText(p.x, p.y, `+${heal}`, '#7fff9a');
  logMsg(`You drink a potion and recover ${heal} HP.`, '#7fff9a');
  sfx('heal');
  endTurn();
}

function descend() {
  if (state.mode !== 'play') return;
  const p = state.player;
  const L = state.level;

  if (L.tiles[p.y][p.x] !== TILE_TYPE.STAIRS) {
    logMsg('There are no stairs here. Find them first.', '#7a7388');
    return;
  }
  if (state.depth >= CONFIG.MAX_DEPTH) {
    finishRun('win', 'You reached the bottom of the crypt');
    return;
  }

  state.depth++;
  state.level = makeLevel(state.depth, state.seed);
  placePlayerAtStart();
  logMsg(`You descend to floor ${state.depth}.`, '#c9a227');
  sfx('descend');
  refreshView();
}

// ---------- input ----------
document.addEventListener('keydown', e => {
  unlockAudio();
  const k = e.key.toLowerCase();

  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
    e.preventDefault();
  }

  if (k === 'm') {
    state.muted = !state.muted;
    if (state.mode === 'play') logMsg(state.muted ? 'Sound off.' : 'Sound on.', '#7a7388');
    return;
  }

  if (state.mode === 'title') {
    if (k === 'n') newRun();
    else if (k === 'c' && localStorage.getItem(CONFIG.SAVE_KEY)) continueRun();
    return;
  }

  if (state.mode === 'dead' || state.mode === 'win') {
    if (k === 'n') newRun();
    return;
  }

  switch (k) {
    case 'arrowup':
    case 'w':
      playerTurn(0, -1);
      break;
    case 'arrowdown':
    case 's':
      playerTurn(0, 1);
      break;
    case 'arrowleft':
    case 'a':
      playerTurn(-1, 0);
      break;
    case 'arrowright':
    case 'd':
      playerTurn(1, 0);
      break;
    case '.':
    case ' ':
      playerTurn(0, 0);
      break;
    case 'q':
      drinkPotion();
      break;
    case '>':
      descend();
      break;
    case 'r':
      if (confirm('Abandon this run and start over?')) newRun();
      break;
  }
});

// ---------- game loop ----------
let lastFrame = 0;

function frame(ts) {
  const dt = lastFrame ? ts - lastFrame : 16;
  lastFrame = ts;
  state.time += dt;

  updateEffects();
  render();
  updateHUD();
  requestAnimationFrame(frame);
}

function init() {
  loadSprites();
  renderLog();
  requestAnimationFrame(frame);
}

init();