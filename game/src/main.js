// Ember Banner — input, turn flow and the animation loop.
// Mouse and keyboard both play the full game; enemy turns animate with
// a short delay between actions so the player can follow the queue.

import { CLASSES, SKILLS, MAPS } from './data.js';
import {
  newCampaign, startMap, unitAt, attackTargets, doMove, doAttack, doSkill,
  endTurn, aiTakeTurn, skillTiles, refreshReach, dist, key,
} from './engine.js';
import { draw, tileAtPixel } from './render.js';
import { initAudio, startMusic, setMuted, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;

const G = newCampaign(seed);
G.help = false;
G.buttons = [];
G.aiTimer = 0;
G.lastActiveUid = null;

const shot = params.get('shot');
if (shot) {
  applyShot(G, shot);
} else {
  G.screen = 'title';
}

function beginCampaign() {
  G.levels = {};
  G.wins = 0;
  G.kills = 0;
  startMap(G, 0);
  sfx.turn();
}

function nextAfterEnd() {
  if (G.over === 'victory' && G.mapIndex < MAPS.length - 1) {
    startMap(G, G.mapIndex + 1);
  } else if (G.over === 'victory') {
    beginCampaign();
  } else {
    startMap(G, G.mapIndex); // retry the same map, levels kept
  }
  sfx.turn();
}

function soundFor(u, action) {
  if (action === 'move') sfx.move();
  else if (u.cls === 'mage' || u.cls === 'warden') sfx.fire();
  else if (u.cls === 'archer' || u.cls === 'spitter') sfx.bow();
  else if (u.cls === 'cleric') sfx.heal();
  else sfx.sword();
}

function afterHeroAction() {
  const u = G.active;
  if (G.over) {
    if (G.over === 'victory') sfx.victory(); else sfx.defeat();
    return;
  }
  if (u && u.side === 'hero' && u.ap <= 0) {
    endTurn(G);
  }
  refreshReach(G);
}

function heroClickTile(tile) {
  const u = G.active;
  if (!u || u.side !== 'hero' || G.over) return;
  const target = unitAt(G, tile.x, tile.y);
  if (G.mode === 'skill') {
    const skillId = CLASSES[u.cls].skill;
    const kind = SKILLS[skillId].kind;
    if (kind === 'tile') {
      const ok = skillTiles(G, u).some((t) => t.x === tile.x && t.y === tile.y);
      if (ok) { doSkill(G, u, tile); soundFor(u, 'skill'); afterHeroAction(); }
      else sfx.error();
      return;
    }
    if (kind === 'ally' && target && target.side === 'hero' && dist(u, target) <= 3) {
      doSkill(G, u, target); sfx.heal(); afterHeroAction(); return;
    }
    if (kind === 'attack' && target && target.side === 'enemy' &&
        attackTargets(G, u).includes(target)) {
      doSkill(G, u, target); soundFor(u, 'skill'); afterHeroAction(); return;
    }
    sfx.error();
    return;
  }
  if (target && target.side === 'enemy' && attackTargets(G, u).includes(target)) {
    doAttack(G, u, target);
    soundFor(u, 'attack');
    afterHeroAction();
    return;
  }
  if (G.reach.has(key(tile.x, tile.y))) {
    doMove(G, u, tile.x, tile.y);
    sfx.move();
    afterHeroAction();
    return;
  }
  if (target) { G.cursor = { x: tile.x, y: tile.y }; sfx.select(); return; }
  sfx.error();
}

function pressSkill() {
  const u = G.active;
  if (!u || u.side !== 'hero' || G.over) return;
  const skillId = CLASSES[u.cls].skill;
  if (!skillId || u.cd > 0 || u.ap < 1) { sfx.error(); return; }
  const kind = SKILLS[skillId].kind;
  if (kind === 'self') {
    doSkill(G, u, u);
    sfx.heal();
    afterHeroAction();
    return;
  }
  G.mode = G.mode === 'skill' ? 'idle' : 'skill';
  sfx.select();
}

function pressButton(id) {
  if (id === 'start') beginCampaign();
  else if (id === 'next') nextAfterEnd();
  else if (id === 'skill') pressSkill();
  else if (id === 'wait') {
    if (G.active && G.active.side === 'hero' && !G.over) {
      endTurn(G);
      sfx.turn();
    }
  }
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}

canvas.addEventListener('pointermove', (event) => {
  const p = canvasPos(event);
  G.hover = tileAtPixel(p.x, p.y);
  if (G.hover && G.screen === 'battle') G.cursor = G.hover;
});

canvas.addEventListener('pointerdown', (event) => {
  initAudio();
  startMusic();
  const p = canvasPos(event);
  if (G.help) { G.help = false; return; }
  for (const b of G.buttons || []) {
    if (b.enabled && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) {
      pressButton(b.id);
      return;
    }
  }
  if (G.screen === 'title') return;
  const tile = tileAtPixel(p.x, p.y);
  if (tile) {
    G.cursor = tile;
    heroClickTile(tile);
  }
});

window.addEventListener('keydown', (event) => {
  initAudio();
  startMusic();
  const k = event.key.toLowerCase();
  if (k === 'm') {
    G.muted = !G.muted;
    setMuted(G.muted);
    return;
  }
  if (k === 'h') { G.help = !G.help; return; }
  if (G.help) { G.help = false; return; }
  if (G.screen === 'title') {
    if (k === 'enter' || k === ' ') beginCampaign();
    return;
  }
  if (G.over) {
    if (k === 'enter' || k === ' ') nextAfterEnd();
    return;
  }
  const moves = {
    arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: null,
    arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
  };
  if (k === 's' && event.shiftKey === false && G.cursor) {
    // S is the skill key; cursor-down is ArrowDown / S with no skill ready
    const u = G.active;
    if (u && u.side === 'hero' && CLASSES[u.cls].skill && u.cd === 0) {
      pressSkill();
      return;
    }
  }
  const mv = moves[k];
  if (mv) {
    G.cursor = {
      x: Math.max(0, Math.min(10, G.cursor.x + mv[0])),
      y: Math.max(0, Math.min(7, G.cursor.y + mv[1])),
    };
    G.hover = G.cursor;
    event.preventDefault();
    return;
  }
  if (k === 'enter') heroClickTile(G.cursor);
  else if (k === ' ') { pressButton('wait'); event.preventDefault(); }
  else if (k === 'escape') { G.mode = 'idle'; }
  else if (k === 'tab') {
    event.preventDefault();
    const foes = G.active ? attackTargets(G, G.active) : [];
    if (foes.length) {
      const idx = foes.findIndex((f) => f.x === G.cursor.x && f.y === G.cursor.y);
      const next = foes[(idx + 1) % foes.length];
      G.cursor = { x: next.x, y: next.y };
      G.hover = G.cursor;
    }
  }
});

// Enemy turns run one unit at a time with a readable pause; the engine
// itself resolves a whole AI turn, the pause is purely presentational.
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  if (G.screen === 'battle') {
    for (const f of G.fx) f.t += dt;
    G.fx = G.fx.filter((f) => f.t < f.life);
    for (const u of G.units) {
      if (u.flash > 0) u.flash -= dt;
      if (u.lunge > 0) u.lunge -= dt;
    }
    if (G.banner) G.banner.t += dt;
    const u = G.active;
    if (u && u.uid !== G.lastActiveUid) {
      G.lastActiveUid = u.uid;
      G.aiTimer = 0.55;
      if (u.side === 'hero' && !shot) sfx.turn();
    }
    if (u && u.side === 'enemy' && !G.over && !shot) {
      G.aiTimer -= dt;
      if (G.aiTimer <= 0) {
        const before = G.units.map((v) => v.hp).join(',');
        aiTakeTurn(G, u);
        soundFor(u, 'attack');
        const died = G.units.some((v, i) => !v.alive && before.split(',')[i] > 0);
        if (died) sfx.die();
        if (G.over) { if (G.over === 'victory') sfx.victory(); else sfx.defeat(); }
        G.aiTimer = 0.55;
      }
    }
  }
  draw(ctx, G, t);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
