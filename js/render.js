const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const ITEM_STYLE = {
  potion: { color: '#c2185b', glyph: '!' },
  gold:   { color: '#c9a227', glyph: '$' },
  weapon: { color: '#7f8fa6', glyph: '/' },
};

function drawSprite(name, px, py, fallbackColor, glyph) {
  const T = CONFIG.TILE;
  if (spriteReady(name)) {
    ctx.drawImage(sprites[name], px, py, T, T);
    return;
  }
  ctx.fillStyle = fallbackColor;
  ctx.fillRect(px, py, T, T);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
  if (glyph) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(glyph, px + T / 2, py + T / 2 + 1);
  }
}

function drawTitle() {
  const W = canvas.width;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = '#c9a227';
  ctx.font = 'bold 46px monospace';
  ctx.fillText('CRYPT DESCENT', W / 2, 170);

  ctx.fillStyle = '#d8d2c4';
  ctx.font = '18px monospace';
  ctx.fillText('10 floors and only 1 life. Every dungeon is different.', W / 2, 215);
  ctx.fillText('Find the stairs(stay safe from the dark)', W / 2, 245);

  ctx.fillStyle = '#7fd6ff';
  ctx.fillText('[ N ]   New run', W / 2, 330);

  const hasSave = !!localStorage.getItem(CONFIG.SAVE_KEY);
  ctx.fillStyle = hasSave ? '#7fff9a' : '#4a4456';
  ctx.fillText('[ C ]   Continue' + (hasSave ? '' : ' (no saved run)'), W / 2, 365);

  const best = Number(localStorage.getItem(CONFIG.BEST_KEY) || 0);
  ctx.fillStyle = '#c9a227';
  ctx.fillText('Best score: ' + best, W / 2, 420);

  ctx.fillStyle = '#7a7388';
  ctx.font = '14px monospace';
  ctx.fillText('Press M to mute sound', W / 2, 480);
}

function drawEnd() {
  const W = canvas.width;
  const H = canvas.height;
  const s = state.summary;

  ctx.fillStyle = 'rgba(0,0,0,0.72)';
  ctx.fillRect(0, 0, W, H);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  ctx.fillStyle = state.mode === 'win' ? '#ffdd66' : '#ff4d4d';
  ctx.font = 'bold 46px monospace';
  ctx.fillText(state.mode === 'win' ? 'YOU ESCAPED' : 'YOU DIED', W / 2, 190);

  ctx.fillStyle = '#d8d2c4';
  ctx.font = '18px monospace';
  ctx.fillText(s.cause, W / 2, 232);
  ctx.fillText(`Floor ${s.depth}   Level ${s.level}   Kills ${s.kills}   Gold ${s.gold}`, W / 2, 272);

  ctx.fillStyle = '#c9a227';
  ctx.fillText(`Score ${s.score}     Best ${s.best}`, W / 2, 312);

  ctx.fillStyle = '#7fd6ff';
  ctx.fillText('Press N to start a new run', W / 2, 390);
}

function render() {
  const T = CONFIG.TILE;
  const W = canvas.width;
  const H = canvas.height;

  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);

  if (state.mode === 'title' || !state.level) {
    drawTitle();
    return;
  }

  const L = state.level;
  const p = state.player;
  const camX = clamp(p.x - Math.floor(CONFIG.VIEW_W / 2), 0, CONFIG.MAP_W - CONFIG.VIEW_W);
  const camY = clamp(p.y - Math.floor(CONFIG.VIEW_H / 2), 0, CONFIG.MAP_H - CONFIG.VIEW_H);

  // Screen shake when hit
  const ox = Math.round((Math.random() - 0.5) * state.shake * 2);
  const oy = Math.round((Math.random() - 0.5) * state.shake * 2);

  ctx.save();
  ctx.translate(ox, oy);

  // Tiles
  for (let vy = 0; vy < CONFIG.VIEW_H; vy++) {
    for (let vx = 0; vx < CONFIG.VIEW_W; vx++) {
      const wx = camX + vx;
      const wy = camY + vy;
      const px = vx * T;
      const py = vy * T;

      if (!L.seen[wy][wx]) {
        ctx.fillStyle = '#050408';
        ctx.fillRect(px, py, T, T);
        continue;
      }

      const t = L.tiles[wy][wx];
      if (t === TILE_TYPE.WALL) drawSprite('wall', px, py, '#4b4060', null);
      else if (t === TILE_TYPE.STAIRS) drawSprite('stairs', px, py, '#c9a227', '>');
      else drawSprite('floor', px, py, '#2b2536', null);

      // Remembered but not currently lit
      if (!L.visible[wy][wx]) {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.fillRect(px, py, T, T);
      }
    }
  }

  // Items (only when lit)
  for (const it of L.items) {
    if (!L.visible[it.y][it.x]) continue;
    const style = ITEM_STYLE[it.kind];
    drawSprite(it.kind, (it.x - camX) * T, (it.y - camY) * T, style.color, style.glyph);
  }

  // Enemies (only when lit)
  for (const e of L.enemies) {
    if (!L.visible[e.y][e.x]) continue;
    const px = (e.x - camX) * T;
    const py = (e.y - camY) * T;
    const def = ENEMY_TYPES[e.type];
    drawSprite(e.type, px, py, def.fallback, def.glyph);
    if (e.flash > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(px, py, T, T);
    }
  }

  // Player
  drawSprite('player', (p.x - camX) * T, (p.y - camY) * T, '#5fd3ff', '@');

  // Particles
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / 40);
    ctx.fillStyle = pt.color;
    ctx.fillRect((pt.x - camX) * T, (pt.y - camY) * T, 4, 4);
  }
  ctx.globalAlpha = 1;

  // Floating numbers
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 15px monospace';
  for (const tx of state.texts) {
    ctx.fillStyle = tx.color;
    ctx.fillText(tx.text, (tx.x - camX) * T + T / 2, (tx.y - camY) * T + T / 2 + tx.life * 0 - (45 - tx.life) * 0.6);
  }

  // Torchlight around the player
  const flick = Math.sin(state.time * 0.011) * 1.5 + Math.sin(state.time * 0.037) * 0.8 + Math.random() * 0.8;
  const cx = (p.x - camX + 0.5) * T;
  const cy = (p.y - camY + 0.5) * T;
  const inner = CONFIG.LIGHT_RADIUS * 0.45 * T + flick * 4;
  const outer = (CONFIG.LIGHT_RADIUS + 0.5) * T;

  const dark = ctx.createRadialGradient(cx, cy, inner, cx, cy, outer);
  dark.addColorStop(0, 'rgba(0,0,0,0)');
  dark.addColorStop(1, 'rgba(0,0,0,0.93)');
  ctx.fillStyle = dark;
  ctx.fillRect(-40, -40, W + 80, H + 80);

  const warm = ctx.createRadialGradient(cx, cy, 0, cx, cy, inner * 1.6);
  warm.addColorStop(0, 'rgba(255,170,80,0.10)');
  warm.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(-40, -40, W + 80, H + 80);

  ctx.restore();

  if (state.mode === 'dead' || state.mode === 'win') {
    drawEnd();
  }
}