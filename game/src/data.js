// Ember Banner — classes, terrain and the three campaign maps.
// Everything here is original: names, numbers and maps were written for
// this game. The engine reads this file; rendering never invents rules.

export const COLS = 11;
export const ROWS = 8;

export const TERRAIN = {
  '.': { name: 'Ashen plain', cost: 1, def: 0, color: '#8a7a52', dark: '#77663f' },
  R: { name: 'Old road', cost: 1, def: 0, color: '#a08b5f', dark: '#8d7950' },
  F: { name: 'Emberwood', cost: 2, def: 2, color: '#4d6b3a', dark: '#3e5830' },
  H: { name: 'High crag', cost: 2, def: 1, color: '#9a8a74', dark: '#84755f', high: true },
  W: { name: 'Blackwater', cost: 99, def: 0, color: '#2e5d6e', dark: '#264e5c', water: true },
  T: { name: 'Banner fort', cost: 1, def: 2, color: '#b09a68', dark: '#9a8557', fort: true },
  S: { name: 'Cinder shrine', cost: 1, def: 1, color: '#7a5a6e', dark: '#684c5e', shrine: true },
};

// move = tiles per move action, range = [min,max] Manhattan distance,
// spd feeds the initiative queue, skill is the class signature move.
export const CLASSES = {
  blade:  { label: 'Blade',  hp: 36, atk: 11, def: 4, move: 4, range: [1, 1], spd: 7,
            glyph: 'sword', color: '#e8b64c', skill: 'riposte',
            blurb: 'Front-line duellist. Counters every melee hit.' },
  lancer: { label: 'Lancer', hp: 32, atk: 10,  def: 3, move: 5, range: [1, 1], spd: 8,
            glyph: 'spear', color: '#7fc7d9', skill: 'pierce',
            blurb: 'Fast rider. Pierce strikes through to the tile behind.' },
  archer: { label: 'Archer', hp: 26, atk: 10,  def: 2, move: 4, range: [2, 3], spd: 9,
            glyph: 'bow', color: '#9fd97f', skill: 'volley',
            blurb: 'Longbow. Deadly at range 2–3, helpless up close.' },
  mage:   { label: 'Pyre Mage', hp: 24, atk: 12, def: 1, move: 3, range: [1, 2], spd: 6,
            glyph: 'flame', color: '#e87a4c', skill: 'fireball',
            blurb: 'Fireball splashes a cross of tiles and leaves burns.' },
  cleric: { label: 'Cleric', hp: 28, atk: 8,  def: 2, move: 4, range: [1, 2], spd: 7,
            glyph: 'cross', color: '#f2e6c9', skill: 'mend',
            blurb: 'Mend restores an ally and cleanses burn and stun.' },
  husk:   { label: 'Ash Husk', hp: 18, atk: 7, def: 2, move: 4, range: [1, 1], spd: 6,
            glyph: 'claw', color: '#b0563f', skill: null, blurb: 'A cinder-wight that shambles and claws.' },
  brute:  { label: 'Crag Brute', hp: 34, atk: 11, def: 5, move: 3, range: [1, 1], spd: 4,
            glyph: 'maul', color: '#8f4a3a', skill: null, blurb: 'Slow, armoured, and hits like a falling gate.' },
  spitter:{ label: 'Gloam Spitter', hp: 16, atk: 7, def: 1, move: 4, range: [2, 3], spd: 8,
            glyph: 'spit', color: '#7fae5a', skill: null, blurb: 'Lobs burning gloam from the back line.' },
  hexer:  { label: 'Hexer', hp: 17, atk: 8, def: 1, move: 3, range: [1, 2], spd: 7,
            glyph: 'eye', color: '#a678c9', skill: 'hex', blurb: 'Its hexes stun: the victim loses its next turn.' },
  warden: { label: 'The Ash Warden', hp: 46, atk: 12, def: 6, move: 3, range: [1, 2], spd: 5,
            glyph: 'crown', color: '#d94f4f', skill: 'fireball',
            blurb: 'Keeper of the last banner. Burns what it cannot break.' },
};

export const SKILLS = {
  riposte:  { name: 'Riposte Stance', cd: 3, kind: 'self',
              text: 'Gain Shield 6 and counter at full strength until your next turn.' },
  pierce:   { name: 'Piercing Charge', cd: 2, kind: 'attack',
              text: 'Strike an adjacent foe; the blow carries to the tile behind it.' },
  volley:   { name: 'Sky Volley', cd: 3, kind: 'tile',
              text: 'Rain arrows on a 3×3 area at range 2–4 for 70% damage.' },
  fireball: { name: 'Fireball', cd: 2, kind: 'tile',
              text: 'Explode a cross of tiles at range 1–3; survivors Burn for 3.' },
  mend:     { name: 'Mend', cd: 1, kind: 'ally',
              text: 'Restore 12 HP to an ally within 3 and cleanse its afflictions.' },
  hex:      { name: 'Stunning Hex', cd: 3, kind: 'attack',
              text: 'A weaker hit that stuns: the target skips its next turn.' },
};

export const HEROES = [
  { id: 'kael', name: 'Kael', cls: 'blade' },
  { id: 'sora', name: 'Sora', cls: 'lancer' },
  { id: 'mira', name: 'Mira', cls: 'archer' },
  { id: 'oren', name: 'Oren', cls: 'mage' },
  { id: 'lume', name: 'Lume', cls: 'cleric' },
];

// Terrain rows, hero start tiles and the enemy force for each map.
// The campaign ends when the third map is cleared — a map that ends.
export const MAPS = [
  {
    name: 'Map 1 · The Burnt Ford',
    goal: 'Defeat every Ash Husk holding the ford.',
    rows: [
      '..F....F...',
      '.F..RR...H.',
      '...RWW..F..',
      '.H.RWW.R...',
      '...RRR.R.F.',
      '.F...R...H.',
      '..H.R..F...',
      '....R....T.',
    ],
    heroes: [[1, 6], [2, 7], [0, 7], [1, 7], [0, 6]],
    enemies: [
      ['husk', 8, 1], ['husk', 9, 3], ['spitter', 10, 2], ['husk', 7, 5],
      ['brute', 9, 6], ['spitter', 8, 7],
    ],
  },
  {
    name: 'Map 2 · Emberwood Ambush',
    goal: 'Break the ambush in the emberwood. Beware the Hexer.',
    rows: [
      'F.F..H..F.F',
      '.FF.F...FF.',
      '..F.RRR.F..',
      'H..R.S.R..H',
      '..F.RRR.F..',
      '.FF..F..FF.',
      'F..F...F..F',
      '.T..F.F....',
    ],
    heroes: [[1, 7], [2, 6], [0, 7], [2, 7], [1, 6]],
    enemies: [
      ['husk', 5, 1], ['hexer', 5, 3], ['spitter', 9, 1], ['husk', 8, 4],
      ['brute', 6, 5], ['spitter', 1, 1], ['husk', 9, 6], ['hexer', 10, 3],
    ],
  },
  {
    name: 'Map 3 · The Ash Warden',
    goal: 'Take the banner fort. Fell the Ash Warden to end the war.',
    rows: [
      'H...T.T...H',
      '..F.RRR.F..',
      '.F..R.R..F.',
      '...WW.WW...',
      '.H.R...R.H.',
      '..F.RRR.F..',
      '.F...R...F.',
      '....R.R....',
    ],
    heroes: [[4, 7], [6, 7], [3, 7], [5, 7], [7, 7]],
    enemies: [
      ['warden', 5, 0], ['brute', 4, 1], ['brute', 6, 1], ['hexer', 3, 2],
      ['spitter', 7, 2], ['husk', 2, 4], ['husk', 8, 4], ['spitter', 5, 2],
    ],
  },
];

export const ENEMY_NAMES = {
  husk: ['Husk', 'Husk', 'Husk', 'Husk'],
  brute: ['Brute', 'Brute'],
  spitter: ['Spitter', 'Spitter', 'Spitter'],
  hexer: ['Hexer', 'Hexer'],
  warden: ['Ash Warden'],
};

export function terrainAt(map, x, y) {
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return TERRAIN[map.rows[y][x]];
}
