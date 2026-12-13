// Ember Banner rendering: the whole battle on one 1280×720 canvas —
// grid with terrain, movement and range highlights, initiative queue,
// unit card, combat forecast and the war log. All art is drawn here.

import { COLS, ROWS, CLASSES, SKILLS, MAPS, terrainAt } from './data.js';
import { key, dist, unitAt, attackTargets, forecast, skillTiles, skillArea, rangeOf } from './engine.js';

export const TILE = 64;
export const BX = 30;
export const BY = 104;
export const PANEL_X = 756;

const INK = '#f3e9d2';
const DIM = '#c9b896';
const GOLD = '#e8b64c';
const RED = '#e05a4c';
const BLUE = '#6fc3df';

export function tileCenter(x, y) {
  return { px: BX + x * TILE + TILE / 2, py: BY + y * TILE + TILE / 2 };
}
export function tileAtPixel(px, py) {
  const x = Math.floor((px - BX) / TILE);
  const y = Math.floor((py - BY) / TILE);
  return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
}

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
function panel(c, x, y, w, h, fill) {
  rr(c, x, y, w, h, 10);
  c.fillStyle = fill || 'rgba(32,24,16,0.92)';
  c.fill();
  c.strokeStyle = 'rgba(232,182,76,0.45)';
  c.lineWidth = 1.5;
  c.stroke();
}
function text(c, str, x, y, size, color, align, weight) {
  c.font = (weight || 600) + ' ' + size + 'px Georgia, "Times New Roman", serif';
  c.fillStyle = color || INK;
  c.textAlign = align || 'left';
  c.textBaseline = 'middle';
  c.fillText(str, x, y);
}
function wrap(c, str, x, y, maxW, size, color, lh) {
  c.font = '500 ' + size + 'px Georgia, serif';
  const words = str.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (c.measureText(line + ' ' + w).width > maxW && line) {
      text(c, line, x, yy, size, color, 'left', 500);
      line = w; yy += lh || size + 5;
    } else line = line ? line + ' ' + w : w;
  }
  if (line) text(c, line, x, yy, size, color, 'left', 500);
  return yy;
}

// Deterministic per-tile jitter so terrain texture never shimmers.
function jitter(x, y, n) {
  let h = (x * 374761393 + y * 668265263 + n * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  return ((h * 1274126177) >>> 0) / 4294967296;
}

function drawTerrainTile(c, G, x, y, t) {
  const ch = G.map.rows[y][x];
  const terr = terrainAt(G.map, x, y);
  const px = BX + x * TILE, py = BY + y * TILE;
  c.fillStyle = (x + y) % 2 ? terr.color : terr.dark;
  c.fillRect(px, py, TILE, TILE);
  if (ch === 'F') {
    for (let i = 0; i < 3; i++) {
      const tx = px + 14 + jitter(x, y, i) * 36;
      const ty = py + 34 + jitter(y, x, i) * 18;
      c.fillStyle = '#2f4a26';
      c.beginPath();
      c.moveTo(tx, ty - 30); c.lineTo(tx - 11, ty); c.lineTo(tx + 11, ty);
      c.closePath(); c.fill();
      c.fillStyle = '#e87a4c';
      c.beginPath(); c.arc(tx, ty - 30, 2.6, 0, 7); c.fill();
    }
  } else if (ch === 'H') {
    c.fillStyle = '#7d6c55';
    c.beginPath();
    c.moveTo(px + 8, py + 52); c.lineTo(px + 32, py + 14); c.lineTo(px + 56, py + 52);
    c.closePath(); c.fill();
    c.fillStyle = '#e8e0cc';
    c.beginPath();
    c.moveTo(px + 25, py + 25); c.lineTo(px + 32, py + 14); c.lineTo(px + 39, py + 25);
    c.lineTo(px + 32, py + 29); c.closePath(); c.fill();
  } else if (ch === 'W') {
    c.strokeStyle = 'rgba(160,220,240,0.5)';
    c.lineWidth = 2;
    for (let i = 0; i < 2; i++) {
      const wy = py + 20 + i * 22 + Math.sin(t * 1.6 + x + i * 2) * 2;
      c.beginPath();
      c.moveTo(px + 8, wy);
      c.quadraticCurveTo(px + 32, wy - 6, px + 56, wy);
      c.stroke();
    }
  } else if (ch === 'T') {
    c.fillStyle = '#8a744a';
    c.fillRect(px + 10, py + 22, 44, 34);
    c.fillStyle = '#6e5a38';
    for (let i = 0; i < 4; i++) c.fillRect(px + 10 + i * 12, py + 14, 8, 10);
    c.fillStyle = GOLD;
    c.beginPath();
    c.moveTo(px + 32, py + 4); c.lineTo(px + 46, py + 9); c.lineTo(px + 32, py + 15);
    c.closePath(); c.fill();
    c.strokeStyle = '#4a3a22'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(px + 32, py + 4); c.lineTo(px + 32, py + 24); c.stroke();
  } else if (ch === 'S') {
    c.fillStyle = '#5e4356';
    c.fillRect(px + 26, py + 18, 12, 34);
    const glow = 0.6 + Math.sin(t * 3 + x) * 0.3;
    c.fillStyle = 'rgba(255,150,90,' + glow + ')';
    c.beginPath(); c.arc(px + 32, py + 14, 6, 0, 7); c.fill();
  } else {
    c.fillStyle = 'rgba(0,0,0,0.13)';
    for (let i = 0; i < 3; i++)
      c.fillRect(px + 8 + jitter(x, y, i + 5) * 44, py + 8 + jitter(y, x, i + 9) * 44, 4, 3);
  }
  c.strokeStyle = 'rgba(20,14,8,0.35)';
  c.lineWidth = 1;
  c.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
}

function drawGlyph(c, glyph, px, py, s, color) {
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 3;
  c.lineCap = 'round';
  const u = s / 10;
  c.beginPath();
  if (glyph === 'sword') {
    c.moveTo(px - 6 * u, py + 6 * u); c.lineTo(px + 6 * u, py - 6 * u);
    c.moveTo(px - 2 * u, py + 2 * u); c.lineTo(px + 2 * u, py + 6 * u);
  } else if (glyph === 'spear') {
    c.moveTo(px, py + 8 * u); c.lineTo(px, py - 4 * u);
    c.moveTo(px - 3 * u, py - 3 * u); c.lineTo(px, py - 8 * u); c.lineTo(px + 3 * u, py - 3 * u);
  } else if (glyph === 'bow') {
    c.arc(px - 2 * u, py, 7 * u, -1.2, 1.2);
    c.moveTo(px + 3.4 * u, py - 6.5 * u); c.lineTo(px + 3.4 * u, py + 6.5 * u);
    c.moveTo(px - 5 * u, py); c.lineTo(px + 6 * u, py);
  } else if (glyph === 'flame') {
    c.moveTo(px, py - 8 * u);
    c.quadraticCurveTo(px + 6 * u, py, px + 3 * u, py + 5 * u);
    c.quadraticCurveTo(px, py + 8 * u, px - 3 * u, py + 5 * u);
    c.quadraticCurveTo(px - 6 * u, py, px, py - 8 * u);
  } else if (glyph === 'cross') {
    c.moveTo(px, py - 7 * u); c.lineTo(px, py + 7 * u);
    c.moveTo(px - 5 * u, py - 2 * u); c.lineTo(px + 5 * u, py - 2 * u);
  } else if (glyph === 'claw') {
    for (let i = -1; i <= 1; i++) {
      c.moveTo(px + i * 4 * u, py - 6 * u);
      c.quadraticCurveTo(px + i * 5 * u, py, px + i * 3 * u, py + 7 * u);
    }
  } else if (glyph === 'maul') {
    c.moveTo(px - 5 * u, py + 7 * u); c.lineTo(px + 3 * u, py - 1 * u);
    c.stroke(); c.beginPath();
    c.fillRect(px + 0.5 * u, py - 8 * u, 7 * u, 6 * u);
    return;
  } else if (glyph === 'spit') {
    c.arc(px, py + 2 * u, 4.5 * u, 0, 7);
    c.moveTo(px + 5 * u, py - 6 * u); c.arc(px + 4 * u, py - 6 * u, 1.8 * u, 0, 7);
  } else if (glyph === 'eye') {
    c.ellipse(px, py, 7 * u, 4 * u, 0, 0, 7);
    c.stroke(); c.beginPath();
    c.arc(px, py, 2.2 * u, 0, 7); c.fill();
    return;
  } else if (glyph === 'crown') {
    c.moveTo(px - 7 * u, py + 5 * u); c.lineTo(px - 7 * u, py - 3 * u);
    c.lineTo(px - 3 * u, py + 1 * u); c.lineTo(px, py - 7 * u);
    c.lineTo(px + 3 * u, py + 1 * u); c.lineTo(px + 7 * u, py - 3 * u);
    c.lineTo(px + 7 * u, py + 5 * u); c.closePath();
  }
  c.stroke();
}

function drawUnit(c, G, u, t) {
  if (!u.alive) return;
  const { px, py } = tileCenter(u.x, u.y);
  const bob = Math.sin(t * 2.4 + u.uid * 1.7) * 1.6;
  const lunge = u.lunge > 0 ? Math.sin((0.28 - u.lunge) / 0.28 * Math.PI) * 12 : 0;
  const cx = px + u.lx * lunge, cy = py + bob + u.ly * lunge;
  const hero = u.side === 'hero';
  const active = G.active === u;
  // shadow + team ring
  c.fillStyle = 'rgba(0,0,0,0.3)';
  c.beginPath(); c.ellipse(px, py + 22, 20, 6, 0, 0, 7); c.fill();
  c.strokeStyle = active ? '#ffffff' : hero ? BLUE : RED;
  c.lineWidth = active ? 3.5 : 2.5;
  c.beginPath(); c.ellipse(px, py + 21, 22, 7.5, 0, 0, 7); c.stroke();
  if (active) {
    const pulse = 26 + Math.sin(t * 5) * 3;
    c.strokeStyle = 'rgba(255,226,122,0.85)';
    c.lineWidth = 2;
    c.beginPath(); c.ellipse(px, py + 21, pulse, pulse * 0.34, 0, 0, 7); c.stroke();
    c.fillStyle = '#ffe27a';
    c.beginPath();
    c.moveTo(px - 7, py - 40 + bob); c.lineTo(px + 7, py - 40 + bob); c.lineTo(px, py - 31 + bob);
    c.closePath(); c.fill();
  }
  // body: cloak, head, class glyph medallion
  const cls = CLASSES[u.cls];
  c.fillStyle = hero ? '#33506e' : '#5e2f28';
  c.beginPath();
  c.moveTo(cx - 15, cy + 20);
  c.quadraticCurveTo(cx - 16, cy - 6, cx - 8, cy - 14);
  c.lineTo(cx + 8, cy - 14);
  c.quadraticCurveTo(cx + 16, cy - 6, cx + 15, cy + 20);
  c.closePath(); c.fill();
  c.fillStyle = u.flash > 0 ? '#ffffff' : hero ? '#e8c39a' : '#9a8a7a';
  c.beginPath(); c.arc(cx, cy - 19, 9.5, 0, 7); c.fill();
  c.fillStyle = hero ? cls.color : '#3a2a24';
  c.beginPath(); c.arc(cx, cy - 22, 9.5, Math.PI, 0); c.fill();
  if (!hero) { // ember eyes
    c.fillStyle = '#ffb27a';
    c.fillRect(cx - 5, cy - 20, 3, 2.4);
    c.fillRect(cx + 2, cy - 20, 3, 2.4);
  }
  c.fillStyle = 'rgba(20,14,8,0.88)';
  c.beginPath(); c.arc(cx, cy + 4, 12.5, 0, 7); c.fill();
  c.strokeStyle = cls.color; c.lineWidth = 2;
  c.beginPath(); c.arc(cx, cy + 4, 12.5, 0, 7); c.stroke();
  drawGlyph(c, cls.glyph, cx, cy + 4, 13, cls.color);
  // HP bar + AP pips + status
  const bw = 46;
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.fillRect(px - bw / 2, py - 34, bw, 6);
  const frac = Math.max(0, u.hp / u.maxHp);
  c.fillStyle = frac > 0.5 ? '#7fd97f' : frac > 0.25 ? '#e8b64c' : '#e05a4c';
  c.fillRect(px - bw / 2 + 1, py - 33, (bw - 2) * frac, 4);
  if (u.shield > 0) {
    c.fillStyle = BLUE;
    c.fillRect(px - bw / 2 + 1, py - 36.5, Math.min(bw - 2, u.shield * 3), 2.4);
  }
  text(c, u.hp + '', px, py - 40, 11, '#ffffff', 'center', 700);
  if (hero && active) {
    for (let i = 0; i < 2; i++) {
      c.fillStyle = i < u.ap ? GOLD : 'rgba(255,255,255,0.25)';
      c.beginPath(); c.arc(px - 8 + i * 16, py + 31, 4.5, 0, 7); c.fill();
    }
  }
  if (u.burn > 0) text(c, '🔥', px + 20, py - 24, 13, '#ff9a4c', 'center');
  if (u.stun) text(c, '✦', px - 20, py - 24, 15, '#c9a6ff', 'center', 700);
  if (u.cd > 0 && hero) text(c, 'cd ' + (u.cd - 1), px + 19, py + 26, 10, DIM, 'center', 700);
}

function drawHighlights(c, G, t) {
  const u = G.active;
  if (!u || u.side !== 'hero' || G.over) return;
  const pulse = 0.4 + Math.sin(t * 4) * 0.08;
  if (G.mode === 'idle' || G.mode === 'move') {
    for (const [k] of G.reach) {
      const [x, y] = k.split(',').map(Number);
      c.fillStyle = 'rgba(111,195,223,' + pulse + ')';
      c.fillRect(BX + x * TILE + 2, BY + y * TILE + 2, TILE - 4, TILE - 4);
    }
    // attackable foes from where the unit stands
    for (const foe of attackTargets(G, u)) {
      c.strokeStyle = 'rgba(224,90,76,0.95)';
      c.lineWidth = 3;
      c.strokeRect(BX + foe.x * TILE + 3, BY + foe.y * TILE + 3, TILE - 6, TILE - 6);
    }
  }
  if (G.mode === 'skill') {
    for (const tile of skillTiles(G, u)) {
      c.fillStyle = 'rgba(232,122,76,' + pulse + ')';
      c.fillRect(BX + tile.x * TILE + 2, BY + tile.y * TILE + 2, TILE - 4, TILE - 4);
    }
    const hov = G.hover || G.cursor;
    if (hov) {
      for (const tile of skillArea(G, u, hov.x, hov.y)) {
        c.strokeStyle = '#ffb27a';
        c.lineWidth = 3;
        c.strokeRect(BX + tile.x * TILE + 3, BY + tile.y * TILE + 3, TILE - 6, TILE - 6);
      }
    }
  }
  // path preview to the hovered reachable tile
  const hov = G.hover;
  if (hov && G.reachFull && G.reachFull.tiles.has(key(hov.x, hov.y))) {
    let k = key(hov.x, hov.y);
    const pts = [];
    while (k) {
      const [x, y] = k.split(',').map(Number);
      pts.unshift(tileCenter(x, y));
      k = G.reachFull.prev.get(k);
    }
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 3;
    c.setLineDash([6, 5]);
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(p.px, p.py) : c.moveTo(p.px, p.py));
    c.stroke();
    c.setLineDash([]);
  }
  // keyboard cursor
  c.strokeStyle = '#ffe27a';
  c.lineWidth = 2.5;
  const cx = BX + G.cursor.x * TILE, cy = BY + G.cursor.y * TILE;
  const L = 13;
  c.beginPath();
  for (const [ox, oy, dx, dy] of [[0, 0, 1, 1], [TILE, 0, -1, 1], [0, TILE, 1, -1], [TILE, TILE, -1, -1]]) {
    c.moveTo(cx + ox + dx * L, cy + oy);
    c.lineTo(cx + ox, cy + oy);
    c.lineTo(cx + ox, cy + oy + dy * L);
  }
  c.stroke();
}

function drawQueue(c, G, t) {
  text(c, 'TURN ORDER', BX, 26, 13, GOLD, 'left', 700);
  text(c, 'Round ' + G.round, BX + 108, 26, 14, INK, 'left', 700);
  const order = G.queue.filter((u) => u.alive);
  order.slice(0, 13).forEach((u, i) => {
    const x = BX + 196 + i * 41, y = 12;
    const active = i === 0;
    rr(c, x, y, 36, 36, 8);
    c.fillStyle = active ? '#5a4322' : u.side === 'hero' ? '#26394e' : '#472722';
    c.fill();
    c.strokeStyle = active ? '#ffe27a' : u.side === 'hero' ? BLUE : RED;
    c.lineWidth = active ? 2.5 : 1.5;
    c.stroke();
    drawGlyph(c, CLASSES[u.cls].glyph, x + 18, y + 15, 15, CLASSES[u.cls].color);
    const frac = Math.max(0, u.hp / u.maxHp);
    c.fillStyle = 'rgba(0,0,0,0.6)';
    c.fillRect(x + 4, y + 28, 28, 4);
    c.fillStyle = frac > 0.4 ? '#7fd97f' : '#e05a4c';
    c.fillRect(x + 4, y + 28, 28 * frac, 4);
    if (active) text(c, '▼', x + 18, y - 2 + Math.sin(t * 5) * 1.5, 11, '#ffe27a', 'center', 700);
  });
  text(c, G.map.name, 1246, 26, 15, INK, 'right', 700);
  const foeLeft = G.units.filter((u) => u.alive && u.side === 'enemy').length;
  const heroLeft = G.units.filter((u) => u.alive && u.side === 'hero').length;
  text(c, 'Heroes ' + heroLeft + '  ·  Enemies ' + foeLeft + '  ·  ' + G.map.goal,
       BX, 66, 14.5, DIM, 'left', 500);
  text(c, G.muted ? 'M unmute' : 'M mute · H help', 1246, 66, 13, DIM, 'right', 500);
}

function unitCard(c, G, u, x, y, w) {
  const cls = CLASSES[u.cls];
  panel(c, x, y, w, 118);
  c.fillStyle = 'rgba(20,14,8,0.9)';
  c.beginPath(); c.arc(x + 34, y + 36, 22, 0, 7); c.fill();
  c.strokeStyle = cls.color; c.lineWidth = 2.5;
  c.beginPath(); c.arc(x + 34, y + 36, 22, 0, 7); c.stroke();
  drawGlyph(c, cls.glyph, x + 34, y + 36, 26, cls.color);
  text(c, u.name, x + 66, y + 24, 21, INK, 'left', 700);
  text(c, cls.label + ' · Lv ' + u.level + (u.side === 'hero' ? '' : ' · enemy'),
       x + 66, y + 47, 13.5, cls.color, 'left', 600);
  const bw = w - 28;
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.fillRect(x + 14, y + 62, bw, 11);
  c.fillStyle = u.hp / u.maxHp > 0.4 ? '#7fd97f' : '#e05a4c';
  c.fillRect(x + 15, y + 63, (bw - 2) * Math.max(0, u.hp / u.maxHp), 9);
  text(c, 'HP ' + u.hp + ' / ' + u.maxHp + (u.shield ? '  (+' + u.shield + ' shield)' : ''),
       x + 14, y + 86, 13.5, INK, 'left', 600);
  const [lo, hi] = rangeOf(G, u);
  text(c, 'ATK ' + u.atk + '   DEF ' + u.def + '   MOVE ' + u.move +
       '   RANGE ' + lo + (hi > lo ? '–' + hi : '') + '   SPD ' + u.spd,
       x + 14, y + 104, 13.5, DIM, 'left', 600);
  const terr = terrainAt(G.map, u.x, u.y);
  if (terr) text(c, terr.name + (terr.def ? ' (+' + terr.def + ' DEF)' : ''),
                 x + w - 14, y + 24, 12.5, DIM, 'right', 500);
  if (u.burn) text(c, 'BURNING', x + w - 14, y + 44, 12.5, '#ff9a4c', 'right', 700);
  if (u.stun) text(c, 'STUNNED', x + w - 14, y + 44, 12.5, '#c9a6ff', 'right', 700);
}

function drawPanel(c, G, t) {
  const x = PANEL_X, w = 1280 - PANEL_X - 30;
  const u = G.active;
  const inspected = (G.hover && unitAt(G, G.hover.x, G.hover.y)) ||
    unitAt(G, G.cursor.x, G.cursor.y) || u;
  if (inspected) unitCard(c, G, inspected, x, BY, w);
  let y = BY + 130;
  // Forecast when hovering a foe the active hero can strike
  const hov = G.hover && unitAt(G, G.hover.x, G.hover.y);
  if (u && u.side === 'hero' && hov && hov.side === 'enemy' &&
      attackTargets(G, u).includes(hov)) {
    const f = forecast(G, u, hov);
    panel(c, x, y, w, 92, 'rgba(64,32,24,0.95)');
    text(c, '⚔ FORECAST — ' + u.name + ' → ' + hov.name, x + 14, y + 18, 15, '#ffb27a', 'left', 700);
    text(c, 'Damage ' + f.dmg + (f.kill ? '  ·  LETHAL!' : '') + '   Hit ' + f.hit + '%   Crit ' + f.crit + '%',
         x + 14, y + 44, 15.5, INK, 'left', 600);
    text(c, f.counter ? 'Counterattack: ' + f.counter + ' damage back' : 'No counterattack — out of its range',
         x + 14, y + 68, 14, f.counter ? '#ff9a8a' : '#9fe8a8', 'left', 600);
    y += 104;
  } else if (u && u.side === 'hero' && !G.over) {
    const skillId = CLASSES[u.cls].skill;
    const skill = skillId ? SKILLS[skillId] : null;
    panel(c, x, y, w, 92);
    text(c, u.name + "'s turn — " + u.ap + ' AP left', x + 14, y + 18, 16, GOLD, 'left', 700);
    const hint = G.mode === 'skill'
      ? 'Choose a target tile for ' + skill.name + ' (Esc cancels).'
      : 'Blue tiles: move (1 AP). Red foes: click to attack (1 AP).';
    wrap(c, hint, x + 14, y + 42, w - 28, 14, INK, 19);
    if (skill) {
      const ready = u.cd === 0 && u.ap > 0;
      text(c, '★ ' + skill.name + (ready ? ' — ready [S]' : ' — cooldown ' + Math.max(0, u.cd - 1)),
           x + 14, y + 76, 13.5, ready ? '#ffe27a' : DIM, 'left', 700);
    }
    y += 104;
  } else if (u && u.side === 'enemy' && !G.over) {
    panel(c, x, y, w, 60, 'rgba(64,32,24,0.95)');
    text(c, 'Enemy turn — ' + u.name + ' is moving…', x + 14, y + 30, 16, '#ffb27a', 'left', 700);
    y += 72;
  }
  // Buttons (hit-tested in main.js via G.buttons)
  G.buttons = [];
  if (u && u.side === 'hero' && !G.over) {
    const skillId = CLASSES[u.cls].skill;
    const defs = [
      { id: 'skill', label: skillId ? '★ ' + SKILLS[skillId].name : '★ Skill',
        enabled: !!skillId && u.cd === 0 && u.ap > 0 },
      { id: 'wait', label: '⏳ Wait / End turn [Space]', enabled: true },
    ];
    defs.forEach((b, i) => {
      const bx = x + i * ((w - 10) / 2 + 10), bw = (w - 10) / 2;
      rr(c, bx, y, bw, 42, 9);
      c.fillStyle = b.enabled ? (G.mode === 'skill' && b.id === 'skill' ? '#7a5a22' : '#4a3a22') : '#2c241a';
      c.fill();
      c.strokeStyle = b.enabled ? GOLD : 'rgba(201,184,150,0.3)';
      c.lineWidth = 1.5; c.stroke();
      text(c, b.label, bx + bw / 2, y + 21, 14.5, b.enabled ? INK : DIM, 'center', 700);
      G.buttons.push({ id: b.id, x: bx, y, w: bw, h: 42, enabled: b.enabled });
    });
    y += 54;
  }
  // War log
  const logH = BY + ROWS * TILE - y;
  if (logH > 60) {
    panel(c, x, y, w, logH, 'rgba(24,18,12,0.9)');
    text(c, 'WAR LOG', x + 14, y + 16, 12, GOLD, 'left', 700);
    G.log.slice(0, Math.floor((logH - 30) / 19)).forEach((line, i) => {
      text(c, line.length > 58 ? line.slice(0, 57) + '…' : line,
           x + 14, y + 38 + i * 19, 12.8, i ? DIM : INK, 'left', 500);
    });
  }
}

function drawFx(c, G) {
  for (const f of G.fx) {
    const k = f.t / f.life;
    if (f.kind === 'text') {
      const { px, py } = tileCenter(f.x, f.y);
      c.globalAlpha = 1 - k * k;
      text(c, f.text, px, py - 44 - k * 30, 17, f.color, 'center', 800);
      c.globalAlpha = 1;
    } else if (f.kind === 'spark') {
      const { px, py } = tileCenter(f.x, f.y);
      c.globalAlpha = 1 - k;
      c.fillStyle = f.color;
      c.beginPath();
      c.arc(px + f.vx * f.t * 46, py + f.vy * f.t * 46 + f.t * f.t * 60, 3.2 - k * 2, 0, 7);
      c.fill();
      c.globalAlpha = 1;
    } else if (f.kind === 'shot') {
      const a = tileCenter(f.x, f.y), b = tileCenter(f.tx, f.ty);
      const px = a.px + (b.px - a.px) * k, py = a.py - 14 + (b.py - 14 - (a.py - 14)) * k -
        Math.sin(k * Math.PI) * 26;
      c.fillStyle = f.color;
      c.beginPath(); c.arc(px, py, 4.5, 0, 7); c.fill();
      c.strokeStyle = f.color; c.lineWidth = 2;
      c.beginPath(); c.moveTo(px - (b.px - a.px) * 0.06, py - (b.py - a.py) * 0.06);
      c.lineTo(px, py); c.stroke();
    } else if (f.kind === 'blast') {
      for (const tile of f.tiles) {
        c.globalAlpha = 0.55 * (1 - k);
        c.fillStyle = f.color;
        c.fillRect(BX + tile.x * TILE + 3, BY + tile.y * TILE + 3, TILE - 6, TILE - 6);
      }
      c.globalAlpha = 1;
    }
  }
}

function drawTitle(c, G, t) {
  const grad = c.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#241812');
  grad.addColorStop(0.6, '#3a2415');
  grad.addColorStop(1, '#171009');
  c.fillStyle = grad;
  c.fillRect(0, 0, 1280, 720);
  // ember particles
  for (let i = 0; i < 70; i++) {
    const ex = jitter(i, 3, 1) * 1280;
    const ey = 720 - ((jitter(i, 7, 2) * 720 + t * (14 + jitter(i, 1, 3) * 26)) % 760);
    c.fillStyle = 'rgba(255,' + (140 + Math.floor(jitter(i, 5, 4) * 80)) + ',70,' +
      (0.25 + jitter(i, 9, 5) * 0.55) + ')';
    c.beginPath(); c.arc(ex + Math.sin(t + i) * 12, ey, 1.6 + jitter(i, 2, 6) * 2.4, 0, 7); c.fill();
  }
  // banner
  c.fillStyle = '#6e2a22';
  c.beginPath();
  c.moveTo(565, 92); c.lineTo(715, 92); c.lineTo(715, 252); c.lineTo(640, 216); c.lineTo(565, 252);
  c.closePath(); c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 3; c.stroke();
  drawGlyph(c, 'flame', 640, 158, 74, GOLD);
  text(c, 'EMBER BANNER', 640, 316, 74, INK, 'center', 800);
  text(c, 'turn-based tactics of the Ashen Vale', 640, 360, 24, GOLD, 'center', 600);
  text(c, 'Five heroes. Three maps. One banner that must not fall.', 640, 402, 19, DIM, 'center', 500);
  const lines = [
    'Initiative decides the turn order — plan around the queue at the top.',
    'Each hero has 2 AP: move, attack, or unleash a signature skill.',
    'Forests and forts defend, high crags extend range, blackwater blocks.',
    'Read the forecast before you strike — counters and crits are real.',
  ];
  lines.forEach((line, i) => text(c, line, 640, 448 + i * 27, 16.5, INK, 'center', 500));
  const pulse = 0.75 + Math.sin(t * 3.2) * 0.25;
  rr(c, 490, 574, 300, 56, 12);
  c.fillStyle = 'rgba(122,74,28,' + pulse + ')';
  c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
  text(c, '⚔  BEGIN THE CAMPAIGN', 640, 602, 20, '#ffffff', 'center', 800);
  text(c, 'Mouse or WASD/arrows + Enter · S skill · Space wait · H help · M mute',
       640, 664, 14.5, DIM, 'center', 500);
  G.buttons = [{ id: 'start', x: 490, y: 574, w: 300, h: 56, enabled: true }];
}

function drawEnd(c, G, t) {
  c.fillStyle = 'rgba(12,8,5,0.72)';
  c.fillRect(0, 0, 1280, 720);
  const victory = G.over === 'victory';
  const campaignDone = victory && G.mapIndex >= MAPS.length - 1;
  panel(c, 340, 150, 600, 400, 'rgba(36,26,16,0.97)');
  drawGlyph(c, victory ? 'flame' : 'claw', 640, 222, 56, victory ? GOLD : RED);
  text(c, campaignDone ? 'THE BANNER STANDS' : victory ? 'VICTORY' : 'THE BANNER FALLS',
       640, 282, 44, victory ? '#ffe27a' : '#ff9a8a', 'center', 800);
  text(c, campaignDone
    ? 'The Ash Warden is felled and the vale breathes again.'
    : victory ? G.map.name + ' is yours. Your heroes grow stronger.'
    : 'The embers scatter… but a banner can be raised again.',
    640, 322, 17, INK, 'center', 500);
  if (victory && G.levelUps) {
    text(c, G.levelUps.join('   ·   '), 640, 356, 16, '#9fe8a8', 'center', 700);
  }
  text(c, 'Rounds fought: ' + G.round + '   ·   Foes slain this campaign: ' + G.kills +
       '   ·   Maps won: ' + G.wins + ' / ' + MAPS.length,
       640, 392, 15.5, DIM, 'center', 500);
  const label = campaignDone ? '↻  NEW CAMPAIGN'
    : victory ? '⚔  NEXT MAP — ' + MAPS[G.mapIndex + 1].name.split('·')[1].trim().toUpperCase()
    : '↻  RETRY THIS MAP';
  rr(c, 470, 436, 340, 54, 12);
  c.fillStyle = '#7a4a1c';
  c.fill();
  c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
  text(c, label, 640, 463, 18, '#ffffff', 'center', 800);
  G.buttons = [{ id: 'next', x: 470, y: 436, w: 340, h: 54, enabled: true }];
  text(c, 'or press Enter', 640, 518, 13.5, DIM, 'center', 500);
}

function drawHelp(c, G) {
  c.fillStyle = 'rgba(12,8,5,0.8)';
  c.fillRect(0, 0, 1280, 720);
  panel(c, 290, 84, 700, 552, 'rgba(36,26,16,0.98)');
  text(c, 'HOW TO PLAY', 640, 122, 30, GOLD, 'center', 800);
  const rows = [
    ['Turn order', 'Speed sets initiative. The queue at the top is the exact order; ▼ marks who acts now.'],
    ['2 AP per turn', 'Move, attack and skills each cost 1 AP, in any order. Space waits and ends the turn.'],
    ['Movement', 'Blue tiles are reachable this turn; forests and crags cost 2, blackwater is impassable.'],
    ['Attacking', 'Red-framed foes are in range. Hover for the forecast: damage, hit %, crit %, counter.'],
    ['Terrain', 'Emberwood +2 DEF · Banner fort +2 DEF and heals 4 · High crag +1 range · Shrine resets cooldown.'],
    ['Skills [S]', 'Riposte shield · Piercing charge · Sky volley 3×3 · Fireball cross + burn · Mend + cleanse.'],
    ['Afflictions', 'Burn deals 3 at turn start. Hex stuns: that unit loses its whole next turn.'],
    ['Campaign', 'Win all 3 maps. Heroes level up after each victory; defeat lets you retry the map.'],
    ['Keys', 'Arrows/WAD cursor · Enter confirm · S skill · Space wait · Tab cycle foes · Esc cancel · M mute · H help.'],
  ];
  rows.forEach(([head, body], i) => {
    const y = 168 + i * 50;
    text(c, head, 330, y, 16, GOLD, 'left', 700);
    wrap(c, body, 486, y - 8, 462, 14.5, INK, 19);
  });
  text(c, 'Click anywhere or press H to return to battle', 640, 612, 14, DIM, 'center', 500);
}

export function draw(c, G, t) {
  c.fillStyle = '#1c140d';
  c.fillRect(0, 0, 1280, 720);
  if (G.screen === 'title') { drawTitle(c, G, t); return; }
  // backdrop glow behind the board
  const grad = c.createRadialGradient(380, 360, 80, 380, 360, 640);
  grad.addColorStop(0, '#33241a');
  grad.addColorStop(1, '#1c140d');
  c.fillStyle = grad;
  c.fillRect(0, 0, 1280, 720);
  drawQueue(c, G, t);
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) drawTerrainTile(c, G, x, y, t);
  // coordinates
  for (let x = 0; x < COLS; x++)
    text(c, 'ABCDEFGHIJK'[x], BX + x * TILE + TILE / 2, BY - 12, 11, DIM, 'center', 600);
  drawHighlights(c, G, t);
  const sorted = G.units.slice().sort((a, b) => a.y - b.y);
  for (const u of sorted) drawUnit(c, G, u, t);
  drawFx(c, G);
  drawPanel(c, G, t);
  if (G.banner && G.banner.t < 1.4) {
    const k = G.banner.t / 1.4;
    c.globalAlpha = Math.sin(Math.min(1, k) * Math.PI);
    text(c, G.banner.text, BX + COLS * TILE / 2, BY + ROWS * TILE / 2, 54, '#ffe27a', 'center', 800);
    c.globalAlpha = 1;
  }
  if (G.over) drawEnd(c, G, t);
  if (G.help) drawHelp(c, G);
}
