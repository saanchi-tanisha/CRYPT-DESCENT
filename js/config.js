const CONFIG = {
  TILE: 32,            
  VIEW_W: 25,          
  VIEW_H: 17,          
  MAP_W: 60,           
  MAP_H: 40,          
  MAX_DEPTH: 10,       
  LIGHT_RADIUS: 7,     
  SAVE_KEY: 'crypt-descent-save',
  BEST_KEY: 'crypt-descent-best',
};

const TILE_TYPE = { WALL: 0, FLOOR: 1, STAIRS: 2 };

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const WEAPONS = [
  { name: 'Rusty Dagger', atk: 1 },
  { name: 'Short Sword',  atk: 2 },
  { name: 'Longsword',    atk: 3 },
  { name: 'Battle Axe',   atk: 5 },
  { name: 'Runeblade',    atk: 7 },
];

// sprite names and actions
const ENEMY_TYPES = {
  rat:      { name: 'Giant Rat', hp: 4,  atk: 1, xp: 3,  minDepth: 1, weight: 5, sight: 5, wobble: false, fallback: '#8a6d4b', glyph: 'r' },
  slime:    { name: 'Slime',     hp: 6,  atk: 1, xp: 4,  minDepth: 1, weight: 4, sight: 4, wobble: true,  fallback: '#3fbf5f', glyph: 's' },
  skeleton: { name: 'Skeleton',  hp: 10, atk: 3, xp: 8,  minDepth: 3, weight: 4, sight: 8, wobble: false, fallback: '#e8e2d0', glyph: 'k' },
  ogre:     { name: 'Ogre',      hp: 18, atk: 4, xp: 20, minDepth: 5, weight: 2, sight: 9, wobble: false, fallback: '#b5542b', glyph: 'O' },
};

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}