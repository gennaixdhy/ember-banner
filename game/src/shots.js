// Deterministic screenshot staging: ?shot=cover|volley|warden|victory puts
// the real game into a representative mid-battle moment, so the dossier
// screenshots are honest renders of the game's own code and rules.

import { startMap, unitAt, refreshReach } from './engine.js';

function place(G, name, x, y, hp) {
  const u = G.units.find((v) => v.name.startsWith(name));
  if (!u) return null;
  u.x = x; u.y = y;
  if (hp) u.hp = hp;
  return u;
}

function setActive(G, name) {
  const u = G.units.find((v) => v.name.startsWith(name));
  G.queue = [u, ...G.queue.filter((q) => q !== u && q.alive)];
  G.active = u;
  u.ap = 2;
  u.cd = 0;
  G.cursor = { x: u.x, y: u.y };
  refreshReach(G);
  return u;
}

export function applyShot(G, name) {
  if (name === 'cover') {
    // Map 1 mid-fight: archer active, blue move tiles, red foe in range,
    // forecast panel open on the brute she is about to shoot.
    startMap(G, 0);
    G.round = 3;
    place(G, 'Kael', 5, 4, 29);
    place(G, 'Sora', 6, 5, 32);
    place(G, 'Mira', 4, 5, 26);
    place(G, 'Oren', 3, 6, 24);
    place(G, 'Lume', 4, 7, 28);
    place(G, 'Husk A', 6, 3, 11);
    place(G, 'Husk B', 7, 4, 18);
    place(G, 'Spitter A', 9, 2, 16);
    place(G, 'Husk C', 8, 5, 7);
    place(G, 'Brute', 6, 6, 24);
    place(G, 'Spitter B', 9, 7, 9);
    const mira = setActive(G, 'Mira');
    mira.shield = 0;
    const brute = G.units.find((v) => v.cls === 'brute');
    G.hover = { x: brute.x, y: brute.y };
    G.log = [
      'Mira lines up a shot on the Crag Brute…',
      'Kael hits Husk A for 8.',
      'Spitter A hits Kael for 5.',
      'Sora moves to G6.',
      'Round 3 — initiative reshuffled.',
    ];
  } else if (name === 'volley') {
    // Map 2: the mage aims a fireball cross into the ambush.
    G.levels = { kael: 2, sora: 2, mira: 2, oren: 2, lume: 2 };
    startMap(G, 1);
    G.round = 2;
    place(G, 'Kael', 4, 5, 33);
    place(G, 'Sora', 6, 6, 29);
    place(G, 'Mira', 3, 7, 26);
    place(G, 'Oren', 5, 6, 24);
    place(G, 'Lume', 4, 7, 28);
    place(G, 'Husk A', 5, 3, 14);
    place(G, 'Hexer A', 5, 4, 17);
    place(G, 'Spitter A', 8, 3, 16);
    place(G, 'Husk B', 7, 4, 18);
    place(G, 'Brute', 6, 4, 30);
    place(G, 'Spitter B', 2, 3, 12);
    place(G, 'Husk C', 8, 5, 18);
    place(G, 'Hexer B', 9, 4, 17);
    setActive(G, 'Oren');
    G.mode = 'skill';
    G.hover = { x: 5, y: 4 };
    G.cursor = { x: 5, y: 4 };
    G.log = [
      'Oren channels Fireball — the cross will catch three foes.',
      'Hexer A hexes Kael… he shakes it off.',
      'Mira hits Spitter B for 7 (crit).',
      'Round 2 — initiative reshuffled.',
    ];
  } else if (name === 'warden') {
    // Map 3 boss: the party faces the Ash Warden at the banner forts.
    G.levels = { kael: 3, sora: 3, mira: 3, oren: 3, lume: 3 };
    startMap(G, 2);
    G.round = 4;
    place(G, 'Kael', 5, 3, 38);
    place(G, 'Sora', 6, 4, 27);
    place(G, 'Mira', 4, 5, 30);
    place(G, 'Oren', 6, 6, 26);
    place(G, 'Lume', 5, 6, 31);
    place(G, 'Ash Warden', 5, 1, 31);
    place(G, 'Brute A', 4, 2, 22);
    place(G, 'Brute B', 7, 2, 34);
    place(G, 'Hexer', 3, 2, 10);
    place(G, 'Spitter A', 7, 3, 16);
    place(G, 'Husk A', 3, 4, 18);
    place(G, 'Husk B', 8, 4, 9);
    place(G, 'Spitter B', 6, 2, 13);
    const kael = setActive(G, 'Kael');
    kael.shield = 6;
    kael.burn = 1;
    const warden = G.units.find((v) => v.cls === 'warden');
    G.hover = { x: warden.x, y: warden.y };
    G.log = [
      'The Ash Warden burns — its own fire turns on it.',
      'Lume mends Sora for 12 HP.',
      'Ash Warden hits Kael for 7.',
      'Mira hits Brute A for 8.',
    ];
  } else if (name === 'victory') {
    // The campaign won: banner stands, heroes levelled, stats shown.
    G.levels = { kael: 3, sora: 3, mira: 3, oren: 3, lume: 3 };
    startMap(G, 2);
    G.round = 6;
    G.wins = 3;
    G.kills = 21;
    for (const u of G.units) if (u.side === 'enemy') u.alive = false;
    G.levelUps = ['Kael → Lv 4', 'Sora → Lv 4', 'Mira → Lv 4', 'Oren → Lv 4', 'Lume → Lv 4'];
    G.over = 'victory';
    G.active = null;
    G.queue = G.units.filter((u) => u.alive);
  }
  return G;
}
