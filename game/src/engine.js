// Ember Banner engine: initiative turns, movement, combat, skills, AI.
// Pure rules, no DOM — the same code the browser plays is simulated
// headlessly in tests to prove every map can be won and lost.

import { COLS, ROWS, CLASSES, SKILLS, HEROES, MAPS, ENEMY_NAMES, terrainAt } from './data.js';

let uid = 1;
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const inGrid = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeUnit(name, cls, side, x, y, level) {
  const c = CLASSES[cls];
  const lv = level || 1;
  return {
    uid: uid++, name, cls, side, x, y, level: lv,
    maxHp: c.hp + (lv - 1) * 4, hp: c.hp + (lv - 1) * 4,
    atk: c.atk + (lv - 1), def: c.def + Math.floor((lv - 1) / 2),
    move: c.move, range: c.range.slice(), spd: c.spd,
    ap: 0, cd: 0, shield: 0, burn: 0, stun: false, riposte: false,
    alive: true, xp: 0, acted: false, flash: 0, lunge: 0, lx: 0, ly: 0,
  };
}

export function newCampaign(seed) {
  return {
    seed: seed || 7, rng: makeRng(seed || 7),
    mapIndex: 0, levels: {}, screen: 'title', muted: false,
    wins: 0, kills: 0, turnsTaken: 0, log: [],
  };
}

export function startMap(G, index) {
  const map = MAPS[index];
  G.mapIndex = index;
  G.map = map;
  G.units = [];
  HEROES.forEach((h, i) => {
    const [x, y] = map.heroes[i];
    const u = makeUnit(h.name, h.cls, 'hero', x, y, G.levels[h.id] || 1);
    u.heroId = h.id;
    G.units.push(u);
  });
  const seen = {};
  for (const [cls, x, y] of map.enemies) {
    seen[cls] = (seen[cls] || 0) + 1;
    const base = ENEMY_NAMES[cls][Math.min(seen[cls] - 1, ENEMY_NAMES[cls].length - 1)];
    const name = ENEMY_NAMES[cls].length > 1 && cls !== 'warden'
      ? base + ' ' + 'ABCDEFGH'[seen[cls] - 1] : base;
    G.units.push(makeUnit(name, cls, 'enemy', x, y, index));
  }
  G.round = 1;
  G.queue = [];
  G.active = null;
  G.mode = 'idle';           // idle | move | attack | skill | forecast
  G.reach = new Map();
  G.targets = [];
  G.cursor = { x: map.heroes[0][0], y: map.heroes[0][1] };
  G.hover = null;
  G.fx = [];                 // floating text, particles, projectiles
  G.banner = null;
  G.log = [map.name + ' — ' + map.goal];
  G.screen = 'battle';
  G.over = null;
  nextRound(G);
  return G;
}

export function unitAt(G, x, y) {
  return G.units.find((u) => u.alive && u.x === x && u.y === y) || null;
}
export function heroes(G) { return G.units.filter((u) => u.alive && u.side === 'hero'); }
export function enemies(G) { return G.units.filter((u) => u.alive && u.side === 'enemy'); }

// Initiative: speed decides the turn order, shown as a queue of portraits.
// Ties break hero-first so the player plans around a stable order.
export function buildQueue(G) {
  return G.units.filter((u) => u.alive)
    .sort((a, b) => b.spd - a.spd || (a.side === b.side ? a.uid - b.uid : a.side === 'hero' ? -1 : 1));
}

function nextRound(G) {
  G.queue = buildQueue(G);
  advance(G);
}

export function log(G, text) {
  G.log.unshift(text);
  if (G.log.length > 7) G.log.length = 7;
}

function float(G, x, y, text, color) {
  G.fx.push({ kind: 'text', x, y, text, color, t: 0, life: 1.15 });
}
function burst(G, x, y, color, n) {
  for (let i = 0; i < (n || 14); i++) {
    const a = G.rng() * Math.PI * 2, v = 0.6 + G.rng() * 2.2;
    G.fx.push({ kind: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1,
                color, t: 0, life: 0.5 + G.rng() * 0.5 });
  }
}

function checkEnd(G) {
  if (G.over) return true;
  if (enemies(G).length === 0) {
    G.over = 'victory';
    G.wins++;
    const ups = [];
    for (const h of heroes(G)) {
      G.levels[h.heroId] = (G.levels[h.heroId] || 1) + 1;
      ups.push(h.name + ' → Lv ' + G.levels[h.heroId]);
    }
    G.levelUps = ups;
    log(G, 'Victory! The banner holds. ' + ups.join(' · '));
    return true;
  }
  if (heroes(G).length === 0) {
    G.over = 'defeat';
    log(G, 'The banner falls… but embers can be rekindled.');
    return true;
  }
  return false;
}

// Start the next unit's turn: 2 action points, cooldowns tick, fort and
// shrine mend, burn bites, stun eats the whole turn.
export function advance(G) {
  if (checkEnd(G)) { G.active = null; return; }
  while (G.queue.length && !G.queue[0].alive) G.queue.shift();
  if (!G.queue.length) {
    G.round++;
    G.banner = { text: 'Round ' + G.round, t: 0 };
    nextRound(G);
    return;
  }
  const u = G.queue[0];
  G.active = u;
  u.ap = 2;
  u.acted = false;
  u.riposte = false;
  if (u.cd > 0) u.cd--;
  const terr = terrainAt(G.map, u.x, u.y);
  if (terr && terr.fort && u.hp < u.maxHp) {
    const heal = Math.min(4, u.maxHp - u.hp);
    u.hp += heal;
    float(G, u.x, u.y, '+' + heal + ' fort', '#9fe8a8');
  }
  if (terr && terr.shrine && u.cd > 0) u.cd = 0;
  if (u.burn > 0) {
    u.burn--;
    hurt(G, u, 3, null, 'burn');
    if (!u.alive) { endTurn(G); return; }
  }
  if (u.stun) {
    u.stun = false;
    float(G, u.x, u.y, 'STUNNED', '#c9a6ff');
    log(G, u.name + ' is stunned and loses the turn.');
    u.ap = 0;
    endTurn(G);
    return;
  }
  G.mode = 'idle';
  G.cursor = { x: u.x, y: u.y };
  if (u.side === 'hero') refreshReach(G);
}

export function endTurn(G) {
  if (!G.active) return;
  G.active.ap = 0;
  G.queue.shift();
  G.mode = 'idle';
  G.targets = [];
  advance(G);
}

// Dijkstra over terrain costs; other units block both path and landing.
export function reachable(G, u) {
  const best = new Map([[key(u.x, u.y), 0]]);
  const prev = new Map();
  const open = [[0, u.x, u.y]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]);
    const [cost, x, y] = open.shift();
    if (cost > best.get(key(x, y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (!inGrid(nx, ny)) continue;
      const terr = terrainAt(G.map, nx, ny);
      if (!terr || terr.water) continue;
      const occ = unitAt(G, nx, ny);
      if (occ && occ !== u) continue;
      const nc = cost + terr.cost;
      if (nc > u.move) continue;
      if (best.has(key(nx, ny)) && best.get(key(nx, ny)) <= nc) continue;
      best.set(key(nx, ny), nc);
      prev.set(key(nx, ny), key(x, y));
      open.push([nc, nx, ny]);
    }
  }
  best.delete(key(u.x, u.y));
  return { tiles: best, prev };
}

export function pathTo(reach, x, y) {
  const path = [];
  let k = key(x, y);
  while (k) {
    const [px, py] = k.split(',').map(Number);
    path.unshift({ x: px, y: py });
    k = reach.prev.get(k);
  }
  return path;
}

export function refreshReach(G) {
  G.reach = G.active && G.active.ap > 0 ? reachable(G, G.active).tiles : new Map();
  G.reachFull = G.active ? reachable(G, G.active) : null;
}

export function rangeOf(G, u) {
  const terr = terrainAt(G.map, u.x, u.y);
  const bonus = terr && terr.high && u.range[1] > 1 ? 1 : 0;
  return [u.range[0], u.range[1] + bonus];
}

export function attackTargets(G, u) {
  const [lo, hi] = rangeOf(G, u);
  return G.units.filter((t) => t.alive && t.side !== u.side &&
    dist(u, t) >= lo && dist(u, t) <= hi);
}

// The forecast the player reads before committing: damage, hit, crit,
// and whether the defender can counter from where it stands.
export function forecast(G, att, def) {
  const terr = terrainAt(G.map, def.x, def.y);
  const dmg = Math.max(1, att.atk - def.def - (terr ? terr.def : 0));
  const hit = Math.max(55, Math.min(100, 92 - (terr ? terr.def * 6 : 0) -
    Math.max(0, dist(att, def) - 1) * 4));
  const crit = 10 + Math.max(0, att.spd - def.spd) * 2;
  const [lo, hi] = rangeOf(G, def);
  const counter = def.alive && dist(att, def) >= lo && dist(att, def) <= hi
    ? Math.max(1, Math.round((def.atk - att.def) * (def.riposte ? 1 : 0.6))) : 0;
  return { dmg, hit, crit, counter, kill: dmg >= def.hp + def.shield };
}

function hurt(G, u, amount, source, why) {
  let left = amount;
  if (u.shield > 0) {
    const absorbed = Math.min(u.shield, left);
    u.shield -= absorbed;
    left -= absorbed;
    if (absorbed) float(G, u.x, u.y, 'shield −' + absorbed, '#9fd9ff');
  }
  u.hp -= left;
  u.flash = 0.35;
  if (left > 0) float(G, u.x, u.y, '−' + left, why === 'burn' ? '#ff9a4c' : '#ffd9d9');
  if (u.hp <= 0 && u.alive) {
    u.hp = 0;
    u.alive = false;
    burst(G, u.x, u.y, u.side === 'hero' ? '#e8b64c' : '#d94f4f', 22);
    float(G, u.x, u.y, u.side === 'hero' ? 'FALLEN' : 'SLAIN', '#ffffff');
    log(G, u.name + (u.side === 'hero' ? ' has fallen!' : ' is slain.'));
    if (source && source.side === 'hero') { G.kills++; source.xp += 1; }
    G.queue = G.queue.filter((q) => q.alive || q === G.active);
  }
  return left;
}

function strike(G, att, def, scale, opts) {
  const o = opts || {};
  const f = forecast(G, att, def);
  const roll = G.rng() * 100;
  att.lunge = 0.28;
  att.lx = Math.sign(def.x - att.x);
  att.ly = Math.sign(def.y - att.y);
  if (dist(att, def) > 1) {
    G.fx.push({ kind: 'shot', x: att.x, y: att.y, tx: def.x, ty: def.y,
                color: CLASSES[att.cls].color, t: 0, life: 0.32 });
  }
  if (roll > f.hit && !o.sure) {
    float(G, def.x, def.y, 'MISS', '#cfd8dc');
    log(G, att.name + ' misses ' + def.name + '.');
    return { hit: false, dmg: 0 };
  }
  const crit = G.rng() * 100 < f.crit;
  const dmg = Math.max(1, Math.round(f.dmg * (scale || 1) * (crit ? 1.6 : 1)));
  hurt(G, def, dmg, att);
  if (crit) float(G, def.x, def.y, 'CRIT!', '#ffe27a');
  log(G, att.name + ' hits ' + def.name + ' for ' + dmg + (crit ? ' (crit)' : '') + '.');
  burst(G, def.x, def.y, '#ffb27a', crit ? 18 : 9);
  return { hit: true, dmg, crit };
}

function maybeCounter(G, att, def) {
  if (!def.alive || !att.alive) return;
  const f = forecast(G, def, att);
  const [lo, hi] = rangeOf(G, def);
  if (dist(att, def) < lo || dist(att, def) > hi) return;
  log(G, def.name + ' counters!');
  strike(G, def, att, def.riposte ? 1 : 0.6, { sure: def.riposte });
}

export function doMove(G, u, x, y) {
  if (u.ap < 1 || !G.reachFull || !G.reachFull.tiles.has(key(x, y))) return false;
  const path = pathTo(G.reachFull, x, y);
  u.path = path;
  u.x = x; u.y = y;
  u.ap--;
  u.acted = true;
  G.cursor = { x, y };
  refreshReach(G);
  log(G, u.name + ' moves to ' + 'ABCDEFGHIJK'[x] + (y + 1) + '.');
  return true;
}

export function doAttack(G, att, def) {
  if (att.ap < 1) return false;
  att.ap--;
  att.acted = true;
  strike(G, att, def, 1);
  maybeCounter(G, att, def);
  G.mode = 'idle';
  refreshReach(G);
  checkEnd(G);
  return true;
}

export function skillTiles(G, u) {
  const skill = CLASSES[u.cls].skill;
  if (!skill || u.cd > 0 || u.ap < 1) return [];
  const out = [];
  if (skill === 'fireball' || skill === 'volley') {
    const [lo, hi] = skill === 'fireball' ? [1, 3] : [2, 4];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (d >= lo && d <= hi) out.push({ x, y });
    }
  }
  return out;
}

export function skillArea(G, u, x, y) {
  const skill = CLASSES[u.cls].skill;
  const tiles = [{ x, y }];
  if (skill === 'fireball') {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
      if (inGrid(x + dx, y + dy)) tiles.push({ x: x + dx, y: y + dy });
  } else if (skill === 'volley') {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++)
      if ((dx || dy) && inGrid(x + dx, y + dy)) tiles.push({ x: x + dx, y: y + dy });
  }
  return tiles;
}

export function doSkill(G, u, target) {
  const skillId = CLASSES[u.cls].skill;
  if (!skillId || u.cd > 0 || u.ap < 1) return false;
  const skill = SKILLS[skillId];
  u.ap--;
  u.acted = true;
  u.cd = skill.cd + 1; // ticks down at the start of each own turn
  log(G, u.name + ' uses ' + skill.name + '!');
  if (skillId === 'riposte') {
    u.shield += 6;
    u.riposte = true;
    float(G, u.x, u.y, 'SHIELD +6', '#9fd9ff');
    burst(G, u.x, u.y, '#9fd9ff', 12);
  } else if (skillId === 'mend') {
    const ally = target;
    const heal = Math.min(12, ally.maxHp - ally.hp);
    ally.hp += heal;
    ally.burn = 0;
    ally.stun = false;
    float(G, ally.x, ally.y, '+' + heal + ' HP', '#9fe8a8');
    burst(G, ally.x, ally.y, '#9fe8a8', 16);
    log(G, ally.name + ' recovers ' + heal + ' HP.');
  } else if (skillId === 'pierce') {
    const def = target;
    strike(G, u, def, 1);
    const bx = def.x + Math.sign(def.x - u.x), by = def.y + Math.sign(def.y - u.y);
    const behind = inGrid(bx, by) ? unitAt(G, bx, by) : null;
    if (behind && behind.side !== u.side) {
      float(G, behind.x, behind.y, 'PIERCED', '#9fd9ff');
      hurt(G, behind, Math.max(1, Math.round(u.atk * 0.7) - behind.def), u);
    }
    maybeCounter(G, u, def);
  } else if (skillId === 'hex') {
    const def = target;
    const res = strike(G, u, def, 0.6);
    if (res.hit && def.alive) {
      def.stun = true;
      float(G, def.x, def.y, 'HEXED', '#c9a6ff');
    }
  } else if (skillId === 'fireball' || skillId === 'volley') {
    const area = skillArea(G, u, target.x, target.y);
    G.fx.push({ kind: 'blast', tiles: area, t: 0, life: 0.55,
                color: skillId === 'fireball' ? '#ff8a3c' : '#d9e89f' });
    for (const t of area) {
      burst(G, t.x, t.y, skillId === 'fireball' ? '#ff8a3c' : '#e8f2b0', 7);
      const victim = unitAt(G, t.x, t.y);
      if (victim && victim.side !== u.side) {
        const scale = skillId === 'fireball' ? 0.9 : 0.7;
        hurt(G, victim, Math.max(1, Math.round(u.atk * scale) - victim.def), u);
        if (skillId === 'fireball' && victim.alive) victim.burn = 2;
      }
    }
  }
  G.mode = 'idle';
  refreshReach(G);
  checkEnd(G);
  return true;
}

// Enemy AI: take a kill if offered, otherwise hit the weakest hero in
// reach, otherwise advance on the nearest hero and strike if possible.
export function aiTakeTurn(G, u) {
  let guard = 0;
  while (u.alive && u.ap > 0 && !G.over && guard++ < 4) {
    const foes = heroes(G);
    if (!foes.length) break;
    const inRange = attackTargets(G, u);
    const skillId = CLASSES[u.cls].skill;
    if (skillId === 'fireball' && u.cd === 0) {
      // Aim at the tile whose cross catches the most heroes.
      let bestTile = null, bestScore = 1;
      for (const t of skillTiles(G, u)) {
        const score = skillArea(G, u, t.x, t.y)
          .filter((a) => { const v = unitAt(G, a.x, a.y); return v && v.side === 'hero'; }).length;
        if (score > bestScore) { bestScore = score; bestTile = t; }
      }
      if (bestTile) { doSkill(G, u, bestTile); continue; }
    }
    if (inRange.length) {
      const target = inRange.slice().sort((a, b) =>
        (forecast(G, u, a).kill ? 0 : 1) - (forecast(G, u, b).kill ? 0 : 1) ||
        a.hp - b.hp)[0];
      if (skillId === 'hex' && u.cd === 0 && !target.stun) doSkill(G, u, target);
      else doAttack(G, u, target);
      continue;
    }
    // Advance: reachable tile minimising distance to the nearest hero,
    // preferring defensive terrain and tiles that enable an attack.
    refreshReach(G);
    let best = null, bestScore = Infinity;
    for (const [k] of G.reach) {
      const [x, y] = k.split(',').map(Number);
      const terr = terrainAt(G.map, x, y);
      const near = Math.min(...foes.map((f) => Math.abs(f.x - x) + Math.abs(f.y - y)));
      const canHit = foes.some((f) => {
        const d = Math.abs(f.x - x) + Math.abs(f.y - y);
        return d >= u.range[0] && d <= u.range[1];
      });
      const score = near * 10 - (terr ? terr.def * 2 : 0) - (canHit ? 25 : 0);
      if (score < bestScore) { bestScore = score; best = { x, y }; }
    }
    if (best && u.ap > 1 || best && attackTargets(G, u).length === 0 && u.ap === 2) {
      doMove(G, u, best.x, best.y);
      continue;
    }
    if (best && u.ap === 2) { doMove(G, u, best.x, best.y); continue; }
    break;
  }
  if (!G.over && G.active === u) endTurn(G);
}

// A full AI-vs-AI battle for balance tests: heroes use the same brain.
export function simulate(mapIndex, seed) {
  const G = newCampaign(seed);
  const lv = mapIndex + 1; // campaign heroes level up after each map
  G.levels = { kael: lv, sora: lv, mira: lv, oren: lv, lume: lv };
  startMap(G, mapIndex);
  let steps = 0;
  while (!G.over && steps++ < 600) {
    const u = G.active;
    if (!u) break;
    // Mirror the enemy brain for heroes by flipping sides temporarily.
    if (u.side === 'hero') heroAiTurn(G, u);
    else aiTakeTurn(G, u);
  }
  return { over: G.over, round: G.round, heroesLeft: heroes(G).length,
           enemiesLeft: enemies(G).length, steps };
}

function heroAiTurn(G, u) {
  let guard = 0;
  while (u.alive && u.ap > 0 && !G.over && guard++ < 4) {
    if (u.cls === 'cleric' && u.cd === 0) {
      const hurtAlly = heroes(G).filter((a) => a !== u && a.hp < a.maxHp - 6 && dist(u, a) <= 3)
        .sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (hurtAlly) { doSkill(G, u, hurtAlly); continue; }
    }
    const inRange = attackTargets(G, u);
    if (inRange.length) {
      const target = inRange.slice().sort((a, b) => a.hp - b.hp)[0];
      if (u.cls === 'mage' && u.cd === 0) {
        let bestTile = null, bestScore = 1;
        for (const t of skillTiles(G, u)) {
          const score = skillArea(G, u, t.x, t.y)
            .filter((a) => { const v = unitAt(G, a.x, a.y); return v && v.side === 'enemy'; }).length;
          if (score > bestScore) { bestScore = score; bestTile = t; }
        }
        if (bestTile) { doSkill(G, u, bestTile); continue; }
      }
      doAttack(G, u, target);
      continue;
    }
    refreshReach(G);
    const foes = enemies(G);
    if (!foes.length) break;
    let best = null, bestScore = Infinity;
    for (const [k] of G.reach) {
      const [x, y] = k.split(',').map(Number);
      const near = Math.min(...foes.map((f) => Math.abs(f.x - x) + Math.abs(f.y - y)));
      const canHit = foes.some((f) => {
        const d = Math.abs(f.x - x) + Math.abs(f.y - y);
        return d >= u.range[0] && d <= u.range[1];
      });
      const score = near * 10 - (canHit ? 25 : 0);
      if (score < bestScore) { bestScore = score; best = { x, y }; }
    }
    if (best && u.ap === 2) { doMove(G, u, best.x, best.y); continue; }
    break;
  }
  if (!G.over && G.active === u) endTurn(G);
}
