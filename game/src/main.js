// Embermere Vale — The Nine Lanterns.
// An original open-world adventure in one continuous coastal vale: walk or
// ride Bramble the horse between eight named landmarks, row the shore and
// the fen, follow the golden route to each task, talk to the neighbours who
// give those tasks, gather ember shards and moonpetals, banish the wisps
// that haunt the dusk, ring the Sunken Bell, and light the nine lanterns.

import {
  WORLD_HEIGHT, WORLD_WIDTH, biomeAt, clampToWorld, findRoadRoute, isWaterAt, scatterWorld,
} from './worldMap.js';
import { EMBER_SHARDS, LORE_PLAQUES, MOONPETALS, NPCS, STAR_COINS, TREASURE_CHESTS, VILLAGE_LANTERNS } from './landmarkLore.js';
import { QuestChain, nearestLandmarkName } from './questChain.js';
import { SkyCycle } from './dayNightWeather.js';
import { ValeSounds } from './soundSynth.js';
import {
  drawBoat, drawBridge, drawBuildings, drawChest, drawCollectible, drawFerryDock,
  drawGreatOak, drawHorse, drawLampPost, drawLandmarkLabels, drawLighthouse,
  drawObjectiveMarker, drawObservatory, drawPerson, drawRoads, drawRouteRibbon,
  drawRuins, drawScatter, drawShrine, drawTerrain, drawTree, drawVillageLanterns,
  drawWindmill, drawWisp, makeView,
} from './renderVale.js';
import {
  drawControlsHint, drawDialogue, drawEndingOverlay, drawHelpOverlay,
  drawInteractPrompt, drawMinimap, drawQuestTracker, drawTitleScreen,
  drawToast, drawVitals, drawWorldMapOverlay,
} from './minimapHud.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

function freshState() {
  return {
    started: false,
    showMap: false,
    showHelp: false,
    ending: false,
    endingShown: false,
    time: 0,
    sky: new SkyCycle(9.5),
    sounds: new ValeSounds(),
    scatter: scatterWorld(20261224),
    quest: new QuestChain(),
    player: {
      x: 1500, y: 1720, vx: 1, vy: 0, facing: 1, moving: false, walkPhase: 0,
      health: 100, stamina: 100, cloak: '#2e6a8c', hat: '#c24a4a', skin: '#e8b48c',
      swingT: 0, hurtT: 0,
    },
    horse: { x: 1585, y: 1765, facing: -1, moving: false, walkPhase: 0 },
    boat: { x: 610, y: 1930, facing: 1, moving: false },
    riding: null, // null | 'horse' | 'boat'
    horseCharm: false,
    npcs: NPCS.map((npc) => ({
      ...npc, x: npc.home.x, y: npc.home.y, facing: 1, moving: false,
      walkPhase: Math.random() * 6, wanderT: Math.random() * 4, tx: npc.home.x, ty: npc.home.y, lineIndex: 0,
    })),
    wisps: [],
    shards: EMBER_SHARDS.map((s) => ({ ...s, taken: false })),
    petals: MOONPETALS.map((p) => ({ ...p, taken: false })),
    coinsOnGround: STAR_COINS.map((c) => ({ ...c, taken: false })),
    chests: TREASURE_CHESTS.map((c) => ({ ...c, opened: false })),
    litLanterns: new Set(),
    bellRung: false,
    coins: 0,
    shardCount: 0,
    petalCount: 0,
    wispsBanished: 0,
    dialogue: null,
    toast: '',
    toastT: 0,
    locationName: 'Embermere Village',
    particles: [],
    hoofT: 0,
    routeCache: null,
    routeKey: '',
  };
}

let state = freshState();
const keys = new Set();
let viewW = 1280;
let viewH = 480;
let camX = state.player.x;
let camY = state.player.y;

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  viewW = window.innerWidth;
  viewH = window.innerHeight;
  canvas.width = Math.round(viewW * dpr);
  canvas.height = Math.round(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

function announce(text) {
  state.toast = text;
  state.toastT = 4.2;
  statusEl.textContent = text;
}

function burst(x, y, color, count = 16) {
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    state.particles.push({
      x, y, vx: Math.cos(ang) * (40 + Math.random() * 70), vy: Math.sin(ang) * (40 + Math.random() * 70) - 30,
      life: 0.7 + Math.random() * 0.4, color, r: 2.4 + Math.random() * 2.6,
    });
  }
}

function currentObjective() {
  return state.quest.objectivePoint(state);
}

function currentRoute() {
  const objective = currentObjective();
  if (!objective) return null;
  const key = `${Math.round(state.player.x / 90)},${Math.round(state.player.y / 90)},${objective.x},${objective.y}`;
  if (state.routeKey !== key) {
    state.routeKey = key;
    state.routeCache = findRoadRoute(state.player.x, state.player.y, objective.x, objective.y);
  }
  return state.routeCache;
}

// --- interaction -----------------------------------------------------------
function nearestInteractable() {
  const p = state.player;
  const candidates = [];
  for (const npc of state.npcs) {
    const d = Math.hypot(npc.x - p.x, npc.y - p.y);
    if (d < 92) candidates.push({ kind: 'npc', npc, d, label: `E — Talk to ${npc.name}` });
  }
  VILLAGE_LANTERNS.forEach((lantern, i) => {
    const d = Math.hypot(lantern.x - p.x, lantern.y - p.y);
    if (d < 80 && !state.litLanterns.has(i)) {
      candidates.push({ kind: 'lantern', index: i, lantern, d, label: `E — Light the ${lantern.name.toLowerCase()}` });
    }
  });
  for (const plaque of LORE_PLAQUES) {
    const d = Math.hypot(plaque.x - p.x, plaque.y - p.y);
    if (d < 96) candidates.push({ kind: 'plaque', plaque, d, label: `E — Read: ${plaque.title}` });
  }
  for (const chest of state.chests) {
    const d = Math.hypot(chest.x - p.x, chest.y - p.y);
    if (d < 82 && !chest.opened) candidates.push({ kind: 'chest', chest, d, label: `E — Open ${chest.label}` });
  }
  const bellD = Math.hypot(3050 - p.x, 820 - p.y);
  if (bellD < 150) candidates.push({ kind: 'bell', d: bellD, label: state.bellRung ? 'E — Ring the Sunken Bell again' : 'E — Ring the Sunken Bell' });
  const oakD = Math.hypot(1500 - p.x, 1500 - p.y);
  if (oakD < 170) candidates.push({ kind: 'oak', d: oakD, label: 'E — The Great Lantern Oak' });
  candidates.sort((a, b) => a.d - b.d);
  return candidates[0] || null;
}

function doInteract() {
  if (state.dialogue) {
    state.dialogue = null;
    return;
  }
  const target = nearestInteractable();
  if (!target) return;
  state.sounds.ensureStarted();
  if (target.kind === 'npc') {
    const npc = target.npc;
    const stage = state.quest.current();
    let text = npc.lines[npc.lineIndex % npc.lines.length];
    npc.lineIndex += 1;
    if (npc.id === 'mira' && stage && stage.id === 'meet-mira') {
      text = 'You came, lantern-bearer. The vale is dimming — light the three village lanterns first, then follow the golden route wherever it leads. Pinehollow, the windmill, the fen, the ruins… and home again. Nine lanterns, nine promises.';
    }
    if (npc.id === 'bram' && stage && stage.id === 'deliver-grain') {
      text = 'Grain from Embermere, right on time! Take my saddle charm — Bramble will fly like the wind now. Next the fen, eh? Fen\'s moonpetals only open where the water glows.';
    }
    state.dialogue = { name: npc.name, role: npc.role, text };
    state.sounds.dialogue();
    const before = state.quest.stageIndex;
    state.quest.onInteract(state, 'npc', npc.id, announce);
    if (state.quest.stageIndex !== before) state.sounds.questDone();
  } else if (target.kind === 'lantern') {
    state.litLanterns.add(target.index);
    state.sounds.lanternLit();
    burst(target.lantern.x, target.lantern.y - 36, '#ffd98a', 20);
    const before = state.quest.stageIndex;
    if (!state.quest.onInteract(state, 'lantern', target.index, announce)) {
      announce('The lantern catches, and the street glows.');
    }
    if (state.quest.stageIndex !== before) { state.coins += 10; state.sounds.questDone(); }
  } else if (target.kind === 'plaque') {
    state.dialogue = { name: target.plaque.title, role: 'Lore plaque', text: target.plaque.text };
    state.sounds.dialogue();
  } else if (target.kind === 'chest') {
    target.chest.opened = true;
    state.coins += target.chest.coins;
    state.sounds.coin();
    burst(target.chest.x, target.chest.y - 20, '#ffd94d', 24);
    announce(`You found ${target.chest.coins} star-coins in ${target.chest.label}.`);
  } else if (target.kind === 'bell') {
    state.bellRung = true;
    state.sounds.bell();
    burst(3050, 740, '#ffe9a8', 42);
    const before = state.quest.stageIndex;
    if (!state.quest.onInteract(state, 'bell', null, announce)) {
      announce('The Sunken Bell rings across the vale.');
    }
    if (state.quest.stageIndex !== before) state.sounds.questDone();
  } else if (target.kind === 'oak') {
    const stage = state.quest.current();
    if (stage && stage.id === 'great-lantern') {
      state.sounds.lanternLit();
      state.sounds.bell();
      burst(1500, 1380, '#ffd98a', 60);
      state.quest.onInteract(state, 'oak', null, announce);
      state.endingShown = true;
    } else {
      state.dialogue = {
        name: 'The Great Lantern Oak', role: 'Nine promises',
        text: `Nine lanterns hang here. ${state.litLanterns.size} village lanterns burn; the rest wait for the bell's answer. Complete the tasks and return.`,
      };
    }
  }
}

function toggleMount() {
  const p = state.player;
  state.sounds.ensureStarted();
  if (state.riding === 'horse') {
    state.riding = null;
    p.x = state.horse.x + 44;
    p.y = state.horse.y + 26;
    announce('You slip down from Bramble\'s saddle.');
    return;
  }
  if (state.riding === 'boat') {
    if (isWaterAt(p.x, p.y) && !nearShore(p.x, p.y)) {
      announce('Too far from shore to step out — row closer to land.');
      return;
    }
    state.riding = null;
    announce('You step ashore.');
    return;
  }
  if (Math.hypot(state.horse.x - p.x, state.horse.y - p.y) < 110) {
    state.riding = 'horse';
    state.sounds.mount();
    announce('You ride Bramble. Shift to gallop — the vale is yours.');
    return;
  }
  if (Math.hypot(state.boat.x - p.x, state.boat.y - p.y) < 130) {
    state.riding = 'boat';
    state.sounds.splash();
    announce('You take the rowboat. Cross the sea, river and lake freely.');
    return;
  }
  announce('No mount nearby — Bramble waits by the village, the rowboat on the shore.');
}

function nearShore(x, y) {
  for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
    if (!isWaterAt(x + Math.cos(a) * 70, y + Math.sin(a) * 70)) return true;
  }
  return false;
}

function swingStaff() {
  const p = state.player;
  if (p.swingT > 0) return;
  p.swingT = 0.28;
  state.sounds.ensureStarted();
  state.sounds.swing();
  for (const wisp of state.wisps) {
    if (Math.hypot(wisp.x - p.x, wisp.y - p.y) < 118) {
      wisp.health -= 1;
      wisp.x += (wisp.x - p.x) * 0.7;
      wisp.y += (wisp.y - p.y) * 0.7;
      burst(wisp.x, wisp.y, '#bcd8ff', 14);
      state.sounds.wispHit();
      if (wisp.health <= 0) {
        wisp.dead = true;
        state.wispsBanished += 1;
        state.coins += 3;
        burst(wisp.x, wisp.y, '#ffe9a8', 26);
        announce('Wisp banished! It leaves 3 star-coins behind.');
      }
    }
  }
  state.wisps = state.wisps.filter((w) => !w.dead);
}

// --- simulation ------------------------------------------------------------
function spawnWisps() {
  const darkness = state.sky.darkness();
  const inWilds = ['forest', 'marsh', 'ruins', 'hills'].includes(biomeAt(state.player.x, state.player.y));
  if (darkness > 0.35 && inWilds && state.wisps.length < 3 && Math.random() < 0.004) {
    const ang = Math.random() * Math.PI * 2;
    state.wisps.push({
      x: state.player.x + Math.cos(ang) * 460,
      y: state.player.y + Math.sin(ang) * 330,
      health: 2, phase: Math.random() * 6, touchT: 0,
    });
  }
}

function updatePlayer(dt) {
  const p = state.player;
  let dx = 0, dy = 0;
  if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
  if (keys.has('d') || keys.has('arrowright')) dx += 1;
  if (keys.has('w') || keys.has('arrowup')) dy -= 1;
  if (keys.has('s') || keys.has('arrowdown')) dy += 1;
  const len = Math.hypot(dx, dy) || 1;
  dx /= len; dy /= len;
  const sprinting = (keys.has('shift')) && p.stamina > 1 && (dx || dy);
  let speed = 235;
  if (state.riding === 'horse') speed = (sprinting ? 560 : 400) * (state.horseCharm ? 1.18 : 1);
  else if (state.riding === 'boat') speed = sprinting ? 330 : 250;
  else if (sprinting) speed = 360;
  if (sprinting && state.riding !== 'horse') p.stamina = Math.max(0, p.stamina - dt * 26);
  else p.stamina = Math.min(100, p.stamina + dt * 17);

  const nx = p.x + dx * speed * dt;
  const ny = p.y + dy * speed * dt;
  const water = isWaterAt(nx, ny);
  const blocked = state.riding === 'boat' ? !water && !nearShore(nx, ny) && Math.hypot(nx - p.x, ny - p.y) > 0 && !isWaterAt(p.x, p.y)
    : state.riding !== 'boat' && water && biomeAt(nx, ny) !== 'sand';
  // On foot and horseback you wade the shallows at the shore but cannot swim
  // the sea; the boat is the way across deep water, river and lake.
  const deepBlocked = state.riding !== 'boat' && water && !nearShore(nx, ny);
  if (!blocked || !deepBlocked) {
    if (!(state.riding !== 'boat' && deepBlocked)) {
      p.x = nx; p.y = ny;
    }
  }
  clampToWorld(p, 36);
  p.moving = Boolean(dx || dy);
  if (dx) p.facing = dx > 0 ? 1 : -1;
  if (dx || dy) { p.vx = dx; p.vy = dy; }
  if (p.moving) {
    p.walkPhase += dt * (state.riding === 'horse' ? 13 : sprinting ? 12 : 9);
    if (state.riding === 'horse') {
      state.hoofT -= dt;
      if (state.hoofT <= 0) { state.hoofT = sprinting ? 0.24 : 0.36; state.sounds.hoofbeat(); }
    }
  }
  if (state.riding === 'horse') {
    state.horse.x = p.x;
    state.horse.y = p.y;
    state.horse.facing = p.facing;
    state.horse.moving = p.moving;
    state.horse.walkPhase = p.walkPhase;
  } else {
    state.horse.moving = false;
    // Bramble ambles after you if left far behind, so F always finds him.
    const hd = Math.hypot(state.horse.x - p.x, state.horse.y - p.y);
    if (hd > 900) {
      state.horse.x += (p.x - state.horse.x) * dt * 0.12;
      state.horse.y += (p.y - state.horse.y) * dt * 0.12;
      state.horse.moving = true;
      state.horse.walkPhase += dt * 8;
    }
  }
  if (state.riding === 'boat') {
    state.boat.x = p.x;
    state.boat.y = p.y;
    state.boat.facing = p.facing;
    state.boat.moving = p.moving;
  }
  p.swingT = Math.max(0, p.swingT - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  state.locationName = nearestLandmarkName(p.x, p.y);
}

function updatePickups() {
  const p = state.player;
  for (const shard of state.shards) {
    if (!shard.taken && Math.hypot(shard.x - p.x, shard.y - p.y) < 52) {
      shard.taken = true;
      state.shardCount += 1;
      state.sounds.pickup();
      burst(shard.x, shard.y, '#ff9e4d', 18);
      const before = state.quest.stageIndex;
      state.quest.onCollect(state, 'shard', announce);
      if (state.quest.stageIndex === before) announce('Ember shard gathered. It hums warmly.');
      else state.sounds.questDone();
    }
  }
  for (const petal of state.petals) {
    if (!petal.taken && Math.hypot(petal.x - p.x, petal.y - p.y) < 52) {
      petal.taken = true;
      state.petalCount += 1;
      state.sounds.pickup();
      burst(petal.x, petal.y, '#cfe4ff', 18);
      const before = state.quest.stageIndex;
      state.quest.onCollect(state, 'petal', announce);
      if (state.quest.stageIndex === before) announce('Moonpetal gathered. It glows silver-blue.');
      else state.sounds.questDone();
    }
  }
  for (const coin of state.coinsOnGround) {
    if (!coin.taken && Math.hypot(coin.x - p.x, coin.y - p.y) < 48) {
      coin.taken = true;
      state.coins += 1;
      state.sounds.coin();
      burst(coin.x, coin.y, '#ffd94d', 10);
    }
  }
}

function updateNpcs(dt) {
  for (const npc of state.npcs) {
    npc.wanderT -= dt;
    if (npc.wanderT <= 0) {
      npc.wanderT = 3 + Math.random() * 4;
      npc.tx = npc.home.x + (Math.random() - 0.5) * 190;
      npc.ty = npc.home.y + (Math.random() - 0.5) * 150;
    }
    const dx = npc.tx - npc.x;
    const dy = npc.ty - npc.y;
    const d = Math.hypot(dx, dy);
    npc.moving = d > 12;
    if (npc.moving) {
      npc.x += (dx / d) * 52 * dt;
      npc.y += (dy / d) * 52 * dt;
      npc.facing = dx >= 0 ? 1 : -1;
      npc.walkPhase += dt * 7;
    }
  }
}

function updateWisps(dt) {
  const p = state.player;
  for (const wisp of state.wisps) {
    const dx = p.x - wisp.x;
    const dy = p.y - wisp.y;
    const d = Math.hypot(dx, dy) || 1;
    const speed = d > 90 ? 118 : 40;
    wisp.x += (dx / d) * speed * dt + Math.sin(state.time * 2.4 + wisp.phase) * 22 * dt;
    wisp.y += (dy / d) * speed * dt + Math.cos(state.time * 2 + wisp.phase) * 22 * dt;
    wisp.touchT = Math.max(0, wisp.touchT - dt);
    if (d < 54 && wisp.touchT <= 0 && p.hurtT <= 0) {
      wisp.touchT = 1.1;
      p.hurtT = 0.7;
      p.health = Math.max(8, p.health - 10);
      state.sounds.hurt();
      burst(p.x, p.y - 20, '#ef5a6a', 12);
      announce('A wisp stings you! Swing your staff with Space.');
    }
  }
  // Health slowly returns in safe, lit places.
  if (state.sky.daylight() > 0.4 || state.locationName === 'Embermere Village') {
    p.health = Math.min(100, p.health + dt * 2.2);
  }
}

function update(dt) {
  state.time += dt;
  state.toastT = Math.max(0, state.toastT - dt);
  if (!state.started || state.showMap || state.showHelp) return;
  state.sky.update(dt);
  state.sounds.updateAmbient(dt, state.sky.daylight());
  if (!state.dialogue) updatePlayer(dt);
  updatePickups();
  updateNpcs(dt);
  spawnWisps();
  updateWisps(dt);
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 130 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (!shotMode) {
    camX += (state.player.x - camX) * Math.min(1, dt * 5);
    camY += (state.player.y - camY) * Math.min(1, dt * 5);
  }
}

// --- drawing ---------------------------------------------------------------
function draw() {
  const scale = Math.max(0.85, Math.min(1.5, viewW / 980));
  const view = makeView(camX, camY, scale, viewW, viewH);
  const darkness = state.sky.darkness();
  const objective = currentObjective();
  const route = currentRoute();

  drawTerrain(ctx, view, state.time);
  drawRoads(ctx, view);
  drawRouteRibbon(ctx, view, route, state.time);
  drawScatter(ctx, view, state.scatter, state.time);
  if (view.visible(1950, 1080, 260)) drawBridge(ctx, view);

  for (const coin of state.coinsOnGround) if (!coin.taken && view.visible(coin.x, coin.y, 60)) drawCollectible(ctx, view, coin, 'coin', state.time);
  for (const shard of state.shards) if (!shard.taken && view.visible(shard.x, shard.y, 80)) drawCollectible(ctx, view, shard, 'shard', state.time);
  for (const petal of state.petals) if (!petal.taken && view.visible(petal.x, petal.y, 80)) drawCollectible(ctx, view, petal, 'petal', state.time);
  for (const chest of state.chests) if (view.visible(chest.x, chest.y, 90)) drawChest(ctx, view, chest, chest.opened);

  drawBuildings(ctx, view, darkness, state.time);
  if (view.visible(520, 2050, 420)) drawLighthouse(ctx, view, darkness, state.time);
  if (view.visible(2350, 1450, 320)) drawWindmill(ctx, view, state.time);
  if (view.visible(760, 620, 300)) drawShrine(ctx, view, state.time);
  if (view.visible(3050, 820, 380)) drawRuins(ctx, view, state.bellRung, state.time);
  if (view.visible(2650, 360, 320)) drawObservatory(ctx, view, state.time);
  if (view.visible(2700, 2150, 340)) drawFerryDock(ctx, view, state.time);
  if (view.visible(1500, 1500, 420)) {
    const oakLit = state.quest.finished ? 9 : Math.min(8, state.litLanterns.size + state.quest.stageIndex);
    drawGreatOak(ctx, view, oakLit, darkness, state.time);
  }
  drawVillageLanterns(ctx, view, state.litLanterns, darkness);
  for (const lamp of state.scatter.lamps) {
    if (view.visible(lamp.x, lamp.y, 90)) drawLampPost(ctx, view, lamp, darkness, true);
  }

  // Trees and people sorted by depth so canopies overlap correctly.
  const sortedTrees = state.scatter.trees.filter((t) => view.visible(t.x, t.y, 130)).sort((a, b) => a.y - b.y);
  for (const tree of sortedTrees) drawTree(ctx, view, tree, state.time);

  if (state.riding !== 'boat' && view.visible(state.boat.x, state.boat.y, 160)) {
    drawBoat(ctx, view, state.boat, null, state.time);
  }
  for (const npc of state.npcs) {
    if (!view.visible(npc.x, npc.y, 120)) continue;
    const near = Math.hypot(npc.x - state.player.x, npc.y - state.player.y) < 330;
    drawPerson(ctx, view, npc, { time: state.time, name: near ? npc.name : null, scarf: '#f0e6cc' });
  }
  if (state.riding === 'horse') {
    drawHorse(ctx, view, state.horse, state.player, state.time);
  } else if (state.riding === 'boat') {
    drawBoat(ctx, view, state.boat, state.player, state.time);
  } else {
    if (view.visible(state.horse.x, state.horse.y, 180)) drawHorse(ctx, view, state.horse, null, state.time);
    const hurtFlash = state.player.hurtT > 0.35;
    drawPerson(ctx, view, { ...state.player, cloak: hurtFlash ? '#c24a4a' : state.player.cloak },
      { time: state.time, staff: true, swingT: state.player.swingT, darkness, name: 'You, the lantern-bearer' });
  }
  for (const wisp of state.wisps) if (view.visible(wisp.x, wisp.y, 120)) drawWisp(ctx, view, wisp, state.time);

  for (const particle of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, particle.life));
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(view.sx(particle.x), view.sy(particle.y), particle.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawLandmarkLabels(ctx, view, state.player);
  if (objective && view.visible(objective.x, objective.y, 200)) {
    const stage = state.quest.current();
    drawObjectiveMarker(ctx, view, objective, state.time, stage ? `◆ ${stage.title}` : '');
  }

  state.sky.drawNightTint(ctx, view);
  state.sky.drawWeather(ctx, view, state.time);

  if (!state.started) {
    drawTitleScreen(ctx, view, state.time);
    return;
  }
  drawQuestTracker(ctx, state, objective);
  drawMinimap(ctx, state, view, objective, route);
  drawVitals(ctx, state, view);
  drawControlsHint(ctx, state, view);
  drawToast(ctx, state, view);
  const interactable = state.dialogue ? null : nearestInteractable();
  if (interactable && state.riding === null) drawInteractPrompt(ctx, view, interactable.label);
  drawDialogue(ctx, state, view);
  if (state.showMap) drawWorldMapOverlay(ctx, state, view, objective, route);
  if (state.showHelp) drawHelpOverlay(ctx, view);
  if (state.endingShown) drawEndingOverlay(ctx, state, view);
}

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

// --- input -----------------------------------------------------------------
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  keys.add(key === ' ' ? 'space' : key);
  if (!state.started && (key === 'enter' || key === ' ')) {
    state.started = true;
    state.sounds.ensureStarted();
    announce('Speak with Elder Mira by the Great Lantern Oak.');
    return;
  }
  if (!state.started) return;
  if (key === 'e') doInteract();
  if (key === 'f') toggleMount();
  if (key === ' ' || key === 'j') swingStaff();
  if (key === 'm') state.showMap = !state.showMap;
  if (key === 'h') state.showHelp = !state.showHelp;
  if (key === 'n') announce(state.sounds.toggle() ? 'Sound on.' : 'Sound off.');
  if (key === 'r' && state.endingShown) {
    const soundsOn = state.sounds.enabled;
    state = freshState();
    state.started = true;
    state.sounds.enabled = soundsOn;
    camX = state.player.x;
    camY = state.player.y;
    announce('A new tale begins in Embermere Vale.');
  }
  if (key === 'escape') {
    state.showMap = false;
    state.showHelp = false;
    state.dialogue = null;
    state.endingShown = false;
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  keys.delete(key === ' ' ? 'space' : key);
});
canvas.addEventListener('pointerdown', () => {
  if (!state.started) {
    state.started = true;
    state.sounds.ensureStarted();
    announce('Speak with Elder Mira by the Great Lantern Oak.');
    return;
  }
  swingStaff();
});

// --- screenshot staging ----------------------------------------------------
// Deterministic scenes for the entry screenshots: real gameplay states,
// positioned so each still proves a different part of the brief.
function stageShot(name) {
  state.started = true;
  state.time = 12.4;
  if (name === 'cover') {
    // Village morning: character, elder, oak, lanterns, quest + minimap route.
    state.sky.hour = 9.6;
    state.player.x = 1465; state.player.y = 1635; state.player.facing = 1;
    state.horse.x = 1685; state.horse.y = 1610; state.horse.facing = -1;
    const place = (id, x, y, facing) => {
      const npc = state.npcs.find((n) => n.id === id);
      npc.x = x; npc.y = y; npc.tx = x; npc.ty = y; npc.facing = facing; npc.wanderT = 99;
    };
    place('mira', 1405, 1605, 1);
    place('wren', 1585, 1585, -1);
    place('pip', 1545, 1705, -1);
    state.quest.stageIndex = 1;
    state.quest.progress = 1;
    state.litLanterns = new Set([0]);
    state.coins = 14;
    state.dialogue = { name: 'Elder Mira', role: 'Keeper of the Nine Lanterns', text: 'Follow the golden route, lantern-bearer — the roads remember where you are needed.' };
  } else if (name === 'ride') {
    // Horseback crossing Stonebridge toward the ruins at golden hour.
    state.sky.hour = 17.4;
    state.sky.weather = 'clear';
    state.riding = 'horse';
    state.horseCharm = true;
    state.player.x = 1885; state.player.y = 1115; state.player.facing = 1;
    state.player.moving = true;
    state.horse.x = 1885; state.horse.y = 1115; state.horse.facing = 1; state.horse.moving = true;
    state.quest.stageIndex = 5;
    state.litLanterns = new Set([0, 1, 2]);
    state.coins = 37; state.shardCount = 5; state.petalCount = 4;
    state.toast = 'Riding Bramble — Stonebridge, on the road to the Sunken Bell';
    state.toastT = 9;
  } else if (name === 'map') {
    // The full world map: every landmark, the road network, route and tasks.
    state.sky.hour = 11.2;
    state.player.x = 1500; state.player.y = 1650;
    state.horse.x = 1585; state.horse.y = 1700;
    state.quest.stageIndex = 3;
    state.litLanterns = new Set([0, 1, 2]);
    state.shardCount = 5;
    state.coins = 26;
    state.showMap = true;
  } else if (name === 'ruins') {
    // Dusk at the Sunken Bell: ruins, wisps, fireflies, task nearly done.
    state.sky.hour = 18.55;
    state.player.x = 2955; state.player.y = 925; state.player.facing = 1;
    state.horse.x = 2845; state.horse.y = 1005; state.horse.facing = 1;
    state.quest.stageIndex = 5;
    state.litLanterns = new Set([0, 1, 2]);
    state.coins = 44; state.shardCount = 5; state.petalCount = 4;
    state.bellRung = false;
    state.wisps = [
      { x: 3165, y: 800, health: 2, phase: 1.2, touchT: 0 },
      { x: 2855, y: 845, health: 2, phase: 3.4, touchT: 0 },
    ];
  }
  camX = state.player.x;
  camY = state.player.y - (name === 'ruins' ? 95 : name === 'ride' ? 65 : name === 'cover' ? 45 : 0);
  state.locationName = nearestLandmarkName(state.player.x, state.player.y);
  state.routeKey = '';
}
if (shotMode) stageShot(shotMode);

requestAnimationFrame(frame);
