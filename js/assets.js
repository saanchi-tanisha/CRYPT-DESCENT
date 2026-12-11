const SPRITE_FILES = {
  floor:    'assets/floor.png',
  wall:     'assets/wall.png',
  stairs:   'assets/stairs.png',
  player:   'assets/player.png',
  rat:      'assets/rat.png',
  slime:    'assets/slime.png',
  skeleton: 'assets/skeleton.png',
  ogre:     'assets/ogre.png',
  potion:   'assets/potion.png',
  gold:     'assets/gold.png',
  weapon:   'assets/weapon.png',
};

const sprites = {};

function loadSprites() {
  for (const name in SPRITE_FILES) {
    const img = new Image();
    img.src = SPRITE_FILES[name];
    sprites[name] = img;
  }
}

function spriteReady(name) {
  const img = sprites[name];
  return !!img && img.complete && img.naturalWidth > 0;
}