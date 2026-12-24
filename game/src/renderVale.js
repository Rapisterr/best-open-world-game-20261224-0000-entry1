// Rendering Embermere Vale: layered terrain, dirt roads, the golden route
// ribbon, hand-drawn landmark structures, and every living thing in it.
// Everything is canvas shapes — no images — so the vale is crisp at any size
// and the screenshots are honest renders of the game's own code.

import {
  BIOMES, BUILDINGS, LANDMARKS, ROAD_EDGES, ROAD_NODES, WORLD_HEIGHT, WORLD_WIDTH,
  biomeAt, coastXAt, isWaterAt, riverXAt,
} from './worldMap.js';
import { VILLAGE_LANTERNS } from './landmarkLore.js';
import { drawGlow } from './dayNightWeather.js';

export function makeView(camX, camY, scale, w, h) {
  return {
    camX, camY, scale, w, h,
    sx: (x) => (x - camX) * scale + w / 2,
    sy: (y) => (y - camY) * scale + h / 2,
    visible: (x, y, pad = 90) => {
      const px = (x - camX) * scale + w / 2;
      const py = (y - camY) * scale + h / 2;
      return px > -pad && px < w + pad && py > -pad && py < h + pad;
    },
  };
}

function hash2(x, y) {
  let n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export function drawTerrain(ctx, view, time) {
  const tile = 64;
  const x0 = Math.max(0, Math.floor((view.camX - view.w / view.scale / 2) / tile) * tile);
  const x1 = Math.min(WORLD_WIDTH, view.camX + view.w / view.scale / 2 + tile);
  const y0 = Math.max(0, Math.floor((view.camY - view.h / view.scale / 2) / tile) * tile);
  const y1 = Math.min(WORLD_HEIGHT, view.camY + view.h / view.scale / 2 + tile);
  for (let ty = y0; ty < y1; ty += tile) {
    for (let tx = x0; tx < x1; tx += tile) {
      const biome = BIOMES[biomeAt(tx + tile / 2, ty + tile / 2)];
      ctx.fillStyle = hash2(tx / tile, ty / tile) > 0.74 ? biome.speck : biome.ground;
      ctx.fillRect(view.sx(tx), view.sy(ty), tile * view.scale + 1, tile * view.scale + 1);
    }
  }
  // Animated water sparkle along the coast, river and lake.
  ctx.save();
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 46; i++) {
    const wx = view.camX + (hash2(i, 7) - 0.5) * (view.w / view.scale);
    const wy = view.camY + (hash2(i, 13) - 0.5) * (view.h / view.scale);
    if (!isWaterAt(wx, wy)) continue;
    const wob = Math.sin(time * 2 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(view.sx(wx) + wob, view.sy(wy));
    ctx.lineTo(view.sx(wx) + wob + 22, view.sy(wy));
    ctx.stroke();
  }
  ctx.restore();
  // Foam where the sea meets the pale shore.
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let y = Math.max(0, view.camY - 420); y < Math.min(WORLD_HEIGHT, view.camY + 420); y += 26) {
    const x = coastXAt(y) + Math.sin(time * 1.6 + y / 90) * 7;
    const px = view.sx(x), py = view.sy(y);
    if (y === Math.max(0, view.camY - 420)) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

export function drawRoads(ctx, view) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [{ w: 46, c: '#b89a68' }, { w: 36, c: '#cdb183' }]) {
    ctx.strokeStyle = pass.c;
    ctx.lineWidth = pass.w * view.scale;
    ctx.beginPath();
    for (const [a, b] of ROAD_EDGES) {
      ctx.moveTo(view.sx(ROAD_NODES[a][0]), view.sy(ROAD_NODES[a][1]));
      ctx.lineTo(view.sx(ROAD_NODES[b][0]), view.sy(ROAD_NODES[b][1]));
    }
    ctx.stroke();
  }
  // Wheel ruts down the middle of each road.
  ctx.strokeStyle = 'rgba(140,112,72,0.5)';
  ctx.lineWidth = 2.4 * view.scale;
  ctx.setLineDash([14 * view.scale, 18 * view.scale]);
  ctx.beginPath();
  for (const [a, b] of ROAD_EDGES) {
    ctx.moveTo(view.sx(ROAD_NODES[a][0]), view.sy(ROAD_NODES[a][1]));
    ctx.lineTo(view.sx(ROAD_NODES[b][0]), view.sy(ROAD_NODES[b][1]));
  }
  ctx.stroke();
  ctx.restore();
}

// The golden route ribbon: a dashed, glowing path along real roads to the
// active task, with chevrons showing the direction of travel.
export function drawRouteRibbon(ctx, view, route, time) {
  if (!route || route.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,190,60,0.38)';
  ctx.lineWidth = 16 * view.scale;
  ctx.beginPath();
  route.forEach((p, i) => (i === 0 ? ctx.moveTo(view.sx(p.x), view.sy(p.y)) : ctx.lineTo(view.sx(p.x), view.sy(p.y))));
  ctx.stroke();
  ctx.strokeStyle = '#ffcf4d';
  ctx.lineWidth = 6 * view.scale;
  ctx.setLineDash([16 * view.scale, 13 * view.scale]);
  ctx.lineDashOffset = -time * 46 * view.scale;
  ctx.beginPath();
  route.forEach((p, i) => (i === 0 ? ctx.moveTo(view.sx(p.x), view.sy(p.y)) : ctx.lineTo(view.sx(p.x), view.sy(p.y))));
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fff3c4';
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1], b = route[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.floor(len / 150);
    for (let s = 1; s <= steps; s++) {
      const t = s / (steps + 1);
      const x = view.sx(a.x + (b.x - a.x) * t), y = view.sy(a.y + (b.y - a.y) * t);
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(9 * view.scale, 0);
      ctx.lineTo(-6 * view.scale, -7 * view.scale);
      ctx.lineTo(-6 * view.scale, 7 * view.scale);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawObjectiveMarker(ctx, view, point, time, label) {
  if (!point) return;
  const x = view.sx(point.x);
  const y = view.sy(point.y) - 54 * view.scale + Math.sin(time * 3.2) * 7;
  ctx.save();
  ctx.fillStyle = 'rgba(255,190,60,0.25)';
  ctx.beginPath();
  ctx.arc(view.sx(point.x), view.sy(point.y), (26 + Math.sin(time * 3.2) * 5) * view.scale, 0, Math.PI * 2);
  ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffcf4d';
  ctx.strokeStyle = '#8c5a10';
  ctx.lineWidth = 2.4;
  const s = 13 * view.scale;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.restore();
  if (label) drawWorldLabel(ctx, view.sx(point.x), y - 22 * view.scale, label, '#ffe9a8');
}

export function drawWorldLabel(ctx, x, y, text, color = '#ffffff') {
  ctx.save();
  ctx.font = '700 15px Georgia, serif';
  ctx.textAlign = 'center';
  const w = ctx.measureText(text).width + 18;
  ctx.fillStyle = 'rgba(24,30,44,0.62)';
  roundRect(ctx, x - w / 2, y - 15, w, 24, 8);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 3);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function shadow(ctx, x, y, rx, ry) {
  ctx.fillStyle = 'rgba(20,34,24,0.28)';
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawTree(ctx, view, tree, time) {
  const x = view.sx(tree.x), y = view.sy(tree.y), s = view.scale;
  shadow(ctx, x + 8 * s, y + 6 * s, tree.r * s, tree.r * 0.36 * s);
  ctx.fillStyle = '#6a4a30';
  ctx.fillRect(x - 3.4 * s, y - 8 * s, 6.8 * s, 15 * s);
  if (tree.pine) {
    const greens = ['#2e5d3a', '#386e45', '#448552'];
    for (let i = 0; i < 3; i++) {
      const w = tree.r * (1.25 - i * 0.3) * s;
      const top = y - (30 + i * 24) * s;
      ctx.fillStyle = greens[i];
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x - w, top + 36 * s);
      ctx.lineTo(x + w, top + 36 * s);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    const sway = Math.sin(time * 0.9 + tree.x * 0.01) * 1.6 * s;
    const tones = tree.hue > 0.78 ? ['#c97b3d', '#e09a4e', '#f0b96a'] : ['#3f7d3a', '#4f9a48', '#67b95c'];
    tones.forEach((tone, i) => {
      ctx.fillStyle = tone;
      ctx.beginPath();
      ctx.arc(x + sway + (i - 1) * tree.r * 0.42 * s, y - (24 + i * 7) * s, tree.r * (0.78 - i * 0.14) * s, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,240,180,0.5)';
    ctx.beginPath();
    ctx.arc(x - tree.r * 0.3 * s + sway, y - 38 * s, tree.r * 0.22 * s, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawScatter(ctx, view, scatter, time) {
  const flowerColors = ['#f2f0ff', '#ffd166', '#ef7aa0', '#b388eb', '#ff9e6a'];
  for (const t of scatter.tufts) {
    if (!view.visible(t.x, t.y, 30)) continue;
    const x = view.sx(t.x), y = view.sy(t.y);
    ctx.strokeStyle = 'rgba(46,110,52,0.65)';
    ctx.lineWidth = 1.8;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 3, y);
      ctx.quadraticCurveTo(x + i * 5 + Math.sin(time * 2 + t.sway) * 2, y - t.r, x + i * 7, y - t.r * 1.5);
      ctx.stroke();
    }
  }
  for (const f of scatter.flowers) {
    if (!view.visible(f.x, f.y, 24)) continue;
    ctx.fillStyle = flowerColors[f.c];
    ctx.beginPath();
    ctx.arc(view.sx(f.x), view.sy(f.y), f.r * view.scale, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of scatter.rocks) {
    if (!view.visible(r.x, r.y, 40)) continue;
    const x = view.sx(r.x), y = view.sy(r.y);
    shadow(ctx, x + 3, y + 3, r.r * view.scale, r.r * 0.4 * view.scale);
    ctx.fillStyle = '#8d97a0';
    ctx.beginPath();
    ctx.ellipse(x, y - r.r * 0.4 * view.scale, r.r * view.scale, r.r * 0.72 * view.scale, r.a, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#aeb8bf';
    ctx.beginPath();
    ctx.ellipse(x - r.r * 0.3 * view.scale, y - r.r * 0.62 * view.scale, r.r * 0.5 * view.scale, r.r * 0.34 * view.scale, r.a, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const m of scatter.mushrooms) {
    if (!view.visible(m.x, m.y, 24)) continue;
    const x = view.sx(m.x), y = view.sy(m.y);
    ctx.fillStyle = '#e8ddc8';
    ctx.fillRect(x - 1.6, y - m.r, 3.2, m.r);
    ctx.fillStyle = '#c24a4a';
    ctx.beginPath();
    ctx.arc(x, y - m.r, m.r, Math.PI, 0);
    ctx.fill();
  }
  for (const reed of scatter.reeds) {
    if (!view.visible(reed.x, reed.y, 30)) continue;
    const x = view.sx(reed.x), y = view.sy(reed.y);
    ctx.strokeStyle = '#4a7d55';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 4, y);
      ctx.quadraticCurveTo(x + i * 6, y - reed.h * 0.6, x + i * 8 + Math.sin(time * 1.6 + reed.x) * 2, y - reed.h);
      ctx.stroke();
    }
  }
}

export function drawLampPost(ctx, view, lamp, darkness, lit = true) {
  const x = view.sx(lamp.x), y = view.sy(lamp.y), s = view.scale;
  if (lit) drawGlow(ctx, x, y - 30 * s, 64 * s, 0.25 + darkness * 0.95);
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - 30 * s);
  ctx.stroke();
  ctx.fillStyle = lit ? '#ffd98a' : '#7a8288';
  ctx.strokeStyle = '#4a3a2a';
  ctx.lineWidth = 1.8;
  roundRect(ctx, x - 6 * s, y - 42 * s, 12 * s, 15 * s, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4a3a2a';
  ctx.beginPath();
  ctx.moveTo(x - 8 * s, y - 42 * s);
  ctx.lineTo(x, y - 50 * s);
  ctx.lineTo(x + 8 * s, y - 42 * s);
  ctx.closePath();
  ctx.fill();
}

export function drawBuilding(ctx, view, b, darkness, time) {
  const x = view.sx(b.x - b.w / 2), y = view.sy(b.y - b.h / 2), s = view.scale;
  const w = b.w * s, h = b.h * s;
  shadow(ctx, x + w / 2 + 7 * s, y + h + 4 * s, w * 0.56, 10 * s);
  ctx.fillStyle = b.wall;
  ctx.fillRect(x, y + h * 0.34, w, h * 0.66);
  ctx.fillStyle = b.roof;
  ctx.beginPath();
  ctx.moveTo(x - 7 * s, y + h * 0.4);
  ctx.lineTo(x + w / 2, y - h * 0.24);
  ctx.lineTo(x + w + 7 * s, y + h * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.beginPath();
  ctx.moveTo(x + w / 2, y - h * 0.24);
  ctx.lineTo(x + w + 7 * s, y + h * 0.4);
  ctx.lineTo(x + w / 2, y + h * 0.4);
  ctx.closePath();
  ctx.fill();
  // Chimney with drifting smoke.
  ctx.fillStyle = '#9a8a7a';
  ctx.fillRect(x + w * 0.72, y - h * 0.12, 9 * s, 20 * s);
  ctx.fillStyle = 'rgba(240,244,248,0.55)';
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.24 + i / 3 + b.x * 0.001) % 1;
    ctx.beginPath();
    ctx.arc(x + w * 0.72 + 5 * s + t * 16 * s, y - h * 0.16 - t * 34 * s, (4 + t * 8) * s, 0, Math.PI * 2);
    ctx.fill();
  }
  // Door and glowing windows.
  ctx.fillStyle = '#6a4a30';
  roundRect(ctx, x + w * 0.44, y + h * 0.62, w * 0.15, h * 0.38, 5 * s);
  ctx.fill();
  for (const wx of [0.16, 0.72]) {
    if (darkness > 0.2) drawGlow(ctx, x + w * (wx + 0.06), y + h * 0.58, 30 * s, darkness * 0.8);
    ctx.fillStyle = darkness > 0.2 ? '#ffd98a' : '#bfe0ea';
    ctx.strokeStyle = '#6a4a30';
    ctx.lineWidth = 2;
    ctx.fillRect(x + w * wx, y + h * 0.5, w * 0.13, h * 0.17);
    ctx.strokeRect(x + w * wx, y + h * 0.5, w * 0.13, h * 0.17);
  }
}

export function drawBridge(ctx, view) {
  const bx = 1950, by = 1080, s = view.scale;
  const x = view.sx(bx), y = view.sy(by);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.42);
  ctx.translate(-x, -y);
  ctx.fillStyle = '#a8845c';
  roundRect(ctx, x - 105 * s, y - 30 * s, 210 * s, 60 * s, 10 * s);
  ctx.fill();
  ctx.strokeStyle = '#7d5f3d';
  ctx.lineWidth = 2.4 * s;
  for (let i = -4; i <= 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 23 * s, y - 30 * s);
    ctx.lineTo(x + i * 23 * s, y + 30 * s);
    ctx.stroke();
  }
  for (const side of [-34, 34]) {
    ctx.strokeStyle = '#6a4a30';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(x - 105 * s, y + side * s);
    ctx.quadraticCurveTo(x, y + (side - Math.sign(side) * 12) * s, x + 105 * s, y + side * s);
    ctx.stroke();
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 25 * s, y + side * s);
      ctx.lineTo(x + i * 25 * s, y + (side - Math.sign(side) * 4) * s);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawLighthouse(ctx, view, darkness, time) {
  const x = view.sx(520), y = view.sy(2050), s = view.scale;
  if (darkness > 0.15) {
    const ang = time * 0.45;
    const grad = ctx.createRadialGradient(x, y - 150 * s, 4, x, y - 150 * s, 340 * s);
    grad.addColorStop(0, `rgba(255,240,180,${0.35 * darkness})`);
    grad.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, y - 150 * s);
    ctx.arc(x, y - 150 * s, 340 * s, ang - 0.16, ang + 0.16);
    ctx.closePath();
    ctx.fill();
  }
  shadow(ctx, x + 10 * s, y + 6 * s, 44 * s, 12 * s);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i % 2 ? '#e8e2d4' : '#c24a4a';
    const w = (46 - i * 4.5) * s;
    ctx.fillRect(x - w / 2, y - (i + 1) * 30 * s, w, 30 * s);
  }
  ctx.fillStyle = '#33404f';
  ctx.fillRect(x - 19 * s, y - 176 * s, 38 * s, 28 * s);
  drawGlow(ctx, x, y - 162 * s, 52 * s, 0.35 + darkness);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(x, y - 162 * s, 10 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#22303f';
  ctx.beginPath();
  ctx.moveTo(x - 24 * s, y - 176 * s);
  ctx.lineTo(x, y - 204 * s);
  ctx.lineTo(x + 24 * s, y - 176 * s);
  ctx.closePath();
  ctx.fill();
}

export function drawWindmill(ctx, view, time) {
  const x = view.sx(2350), y = view.sy(1450), s = view.scale;
  shadow(ctx, x + 12 * s, y + 6 * s, 52 * s, 13 * s);
  ctx.fillStyle = '#efe3c8';
  ctx.beginPath();
  ctx.moveTo(x - 36 * s, y);
  ctx.lineTo(x - 22 * s, y - 118 * s);
  ctx.lineTo(x + 22 * s, y - 118 * s);
  ctx.lineTo(x + 36 * s, y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#a05a35';
  ctx.beginPath();
  ctx.moveTo(x - 28 * s, y - 116 * s);
  ctx.lineTo(x, y - 152 * s);
  ctx.lineTo(x + 28 * s, y - 116 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6a4a30';
  roundRect(ctx, x - 11 * s, y - 44 * s, 22 * s, 44 * s, 8 * s);
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - 7 * s, y - 92 * s, 14 * s, 16 * s);
  // Four lattice sails, turning slowly.
  ctx.save();
  ctx.translate(x, y - 128 * s);
  ctx.rotate(time * 0.5);
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.strokeStyle = '#7d5f3d';
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -86 * s);
    ctx.stroke();
    ctx.fillStyle = 'rgba(250,244,224,0.92)';
    ctx.fillRect(2 * s, -86 * s, 26 * s, 62 * s);
    ctx.strokeStyle = 'rgba(125,95,61,0.7)';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(2 * s, -86 * s, 26 * s, 62 * s);
  }
  ctx.restore();
  ctx.fillStyle = '#5a4028';
  ctx.beginPath();
  ctx.arc(x, y - 128 * s, 8 * s, 0, Math.PI * 2);
  ctx.fill();
}

export function drawShrine(ctx, view, time) {
  const x = view.sx(760), y = view.sy(620), s = view.scale;
  shadow(ctx, x, y + 8 * s, 78 * s, 16 * s);
  ctx.fillStyle = '#9aa4a8';
  ctx.fillRect(x - 74 * s, y - 6 * s, 148 * s, 14 * s);
  ctx.fillRect(x - 58 * s, y - 20 * s, 116 * s, 14 * s);
  // Vermilion gate.
  ctx.fillStyle = '#b5543c';
  ctx.fillRect(x - 52 * s, y - 104 * s, 12 * s, 92 * s);
  ctx.fillRect(x + 40 * s, y - 104 * s, 12 * s, 92 * s);
  ctx.fillRect(x - 72 * s, y - 118 * s, 144 * s, 13 * s);
  ctx.fillRect(x - 58 * s, y - 88 * s, 116 * s, 10 * s);
  // Two stone foxes.
  for (const side of [-1, 1]) {
    const fx = x + side * 88 * s;
    ctx.fillStyle = '#aeb6ba';
    ctx.beginPath();
    ctx.ellipse(fx, y - 16 * s, 15 * s, 19 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(fx, y - 42 * s, 11 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 10 * s, y - 48 * s);
    ctx.lineTo(fx - 6 * s, y - 64 * s);
    ctx.lineTo(fx - 1 * s, y - 50 * s);
    ctx.moveTo(fx + 10 * s, y - 48 * s);
    ctx.lineTo(fx + 6 * s, y - 64 * s);
    ctx.lineTo(fx + 1 * s, y - 50 * s);
    ctx.fill();
    ctx.strokeStyle = '#aeb6ba';
    ctx.lineWidth = 7 * s;
    ctx.beginPath();
    ctx.moveTo(fx + side * 12 * s, y - 8 * s);
    ctx.quadraticCurveTo(fx + side * 30 * s, y - 26 * s, fx + side * 24 * s, y - 48 * s);
    ctx.stroke();
  }
  drawGlow(ctx, x, y - 60 * s, 60 * s, 0.35 + 0.15 * Math.sin(time * 2));
}

export function drawRuins(ctx, view, bellRung, time) {
  const x = view.sx(3050), y = view.sy(820), s = view.scale;
  // Flooded hall pool.
  ctx.fillStyle = '#3d8aa8';
  ctx.beginPath();
  ctx.ellipse(x, y + 26 * s, 128 * s, 46 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(220,245,255,0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y + 26 * s, (30 + i * 26 + Math.sin(time * 1.8 + i) * 4) * s, (11 + i * 9) * s, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Broken colonnade.
  const heights = [118, 84, 132, 60, 104, 76];
  heights.forEach((hgt, i) => {
    const px = x + (i - 2.5) * 52 * s;
    shadow(ctx, px + 5 * s, y + 4 * s, 20 * s, 6 * s);
    ctx.fillStyle = i % 2 ? '#b8bcb0' : '#c6cabe';
    ctx.fillRect(px - 13 * s, y - hgt * s, 26 * s, hgt * s);
    ctx.fillStyle = '#9aa08e';
    ctx.fillRect(px - 17 * s, y - hgt * s - 9 * s, 34 * s, 10 * s);
    ctx.strokeStyle = 'rgba(90,96,84,0.55)';
    ctx.lineWidth = 1.6;
    for (let f = -1; f <= 1; f++) {
      ctx.beginPath();
      ctx.moveTo(px + f * 8 * s, y - hgt * s + 6 * s);
      ctx.lineTo(px + f * 8 * s, y - 4 * s);
      ctx.stroke();
    }
  });
  // Arch and the Sunken Bell itself.
  ctx.strokeStyle = '#a8ad9e';
  ctx.lineWidth = 15 * s;
  ctx.beginPath();
  ctx.arc(x, y - 58 * s, 62 * s, Math.PI, 0);
  ctx.stroke();
  const sway = bellRung ? Math.sin(time * 2.6) * 0.24 : Math.sin(time * 0.8) * 0.05;
  ctx.save();
  ctx.translate(x, y - 118 * s);
  ctx.rotate(sway);
  ctx.strokeStyle = '#6a5a3a';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 22 * s);
  ctx.stroke();
  const bellGrad = ctx.createLinearGradient(-26 * s, 0, 26 * s, 0);
  bellGrad.addColorStop(0, '#8c6f2e');
  bellGrad.addColorStop(0.5, '#e8c96a');
  bellGrad.addColorStop(1, '#8c6f2e');
  ctx.fillStyle = bellGrad;
  ctx.beginPath();
  ctx.moveTo(-14 * s, 22 * s);
  ctx.quadraticCurveTo(-30 * s, 58 * s, -34 * s, 76 * s);
  ctx.lineTo(34 * s, 76 * s);
  ctx.quadraticCurveTo(30 * s, 58 * s, 14 * s, 22 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6a521f';
  ctx.beginPath();
  ctx.arc(0, 82 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (bellRung) drawGlow(ctx, x, y - 60 * s, 120 * s, 0.8);
}

export function drawObservatory(ctx, view, time) {
  const x = view.sx(2650), y = view.sy(360), s = view.scale;
  shadow(ctx, x + 10 * s, y + 6 * s, 62 * s, 14 * s);
  ctx.fillStyle = '#d8dee8';
  ctx.fillRect(x - 48 * s, y - 74 * s, 96 * s, 74 * s);
  ctx.fillStyle = '#5a6a8c';
  ctx.beginPath();
  ctx.arc(x, y - 74 * s, 52 * s, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#33404f';
  ctx.save();
  ctx.translate(x, y - 96 * s);
  ctx.rotate(-0.62 + Math.sin(time * 0.22) * 0.08);
  ctx.fillRect(0, -9 * s, 92 * s, 18 * s);
  ctx.fillStyle = '#c9a84c';
  ctx.fillRect(84 * s, -12 * s, 12 * s, 24 * s);
  ctx.restore();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - 30 * s, y - 52 * s, 16 * s, 20 * s);
  ctx.fillRect(x + 16 * s, y - 52 * s, 16 * s, 20 * s);
  ctx.fillStyle = '#44548c';
  roundRect(ctx, x - 10 * s, y - 40 * s, 20 * s, 40 * s, 8 * s);
  ctx.fill();
}

export function drawFerryDock(ctx, view, time) {
  const x = view.sx(2700), y = view.sy(2150), s = view.scale;
  ctx.fillStyle = '#a8845c';
  ctx.fillRect(x - 16 * s, y - 10 * s, 150 * s, 30 * s);
  ctx.strokeStyle = '#7d5f3d';
  ctx.lineWidth = 2.2 * s;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 26 * s, y - 10 * s);
    ctx.lineTo(x + i * 26 * s, y + 20 * s);
    ctx.stroke();
  }
  for (const px of [-8, 128]) {
    ctx.fillStyle = '#6a4a30';
    ctx.fillRect(x + px * s, y - 34 * s, 8 * s, 58 * s);
  }
  drawGlow(ctx, x + 132 * s, y - 44 * s, 52 * s, 0.55);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(x + 132 * s, y - 44 * s, 7 * s, 0, Math.PI * 2);
  ctx.fill();
  // Moored ferry raft bobbing on the fen water.
  const bob = Math.sin(time * 1.7) * 3 * s;
  ctx.fillStyle = '#8c6a44';
  roundRect(ctx, x + 58 * s, y + 34 * s + bob, 96 * s, 34 * s, 8 * s);
  ctx.fill();
  ctx.strokeStyle = '#6a4a30';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(x + 106 * s, y + 34 * s + bob);
  ctx.lineTo(x + 106 * s, y - 34 * s + bob);
  ctx.stroke();
  ctx.fillStyle = '#f0e6cc';
  ctx.beginPath();
  ctx.moveTo(x + 108 * s, y - 32 * s + bob);
  ctx.lineTo(x + 108 * s, y + 22 * s + bob);
  ctx.lineTo(x + 146 * s, y + 22 * s + bob);
  ctx.closePath();
  ctx.fill();
}

export function drawGreatOak(ctx, view, litCount, darkness, time) {
  const x = view.sx(1500), y = view.sy(1500), s = view.scale;
  shadow(ctx, x + 16 * s, y + 10 * s, 110 * s, 26 * s);
  ctx.fillStyle = '#5f4128';
  ctx.beginPath();
  ctx.moveTo(x - 20 * s, y + 8 * s);
  ctx.quadraticCurveTo(x - 12 * s, y - 70 * s, x - 34 * s, y - 118 * s);
  ctx.lineTo(x - 12 * s, y - 124 * s);
  ctx.quadraticCurveTo(x, y - 84 * s, x + 14 * s, y - 126 * s);
  ctx.lineTo(x + 36 * s, y - 116 * s);
  ctx.quadraticCurveTo(x + 14 * s, y - 66 * s, x + 22 * s, y + 8 * s);
  ctx.closePath();
  ctx.fill();
  const tones = ['#2e6a34', '#3d8544', '#54a658'];
  const blobs = [[-78, -128, 58], [0, -168, 74], [80, -126, 58], [-38, -104, 50], [42, -100, 52]];
  blobs.forEach(([bx, by, r], i) => {
    ctx.fillStyle = tones[i % 3];
    ctx.beginPath();
    ctx.arc(x + bx * s + Math.sin(time * 0.7 + i) * 2 * s, y + by * s, r * s, 0, Math.PI * 2);
    ctx.fill();
  });
  // The nine lanterns of the vale's promise.
  for (let i = 0; i < 9; i++) {
    const ang = (i / 9) * Math.PI * 2 + 0.4;
    const lx = x + Math.cos(ang) * 86 * s;
    const ly = y - 118 * s + Math.sin(ang) * 42 * s + Math.sin(time * 1.8 + i * 1.3) * 3 * s;
    const lit = i < litCount;
    if (lit) drawGlow(ctx, lx, ly, 46 * s, 0.4 + darkness * 0.9);
    ctx.strokeStyle = 'rgba(60,44,28,0.8)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(lx, ly - 20 * s);
    ctx.lineTo(lx, ly - 7 * s);
    ctx.stroke();
    ctx.fillStyle = lit ? '#ffd98a' : '#8a9296';
    ctx.strokeStyle = '#5a4028';
    roundRect(ctx, lx - 7 * s, ly - 7 * s, 14 * s, 17 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawCollectible(ctx, view, item, kind, time) {
  const x = view.sx(item.x);
  const y = view.sy(item.y) + Math.sin(time * 2.6 + item.x * 0.02) * 4;
  const s = view.scale;
  if (kind === 'shard') {
    drawGlow(ctx, x, y, 42 * s, 0.8);
    ctx.fillStyle = '#ff9e4d';
    ctx.strokeStyle = '#b5541e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * s);
    ctx.lineTo(x + 10 * s, y + 4 * s);
    ctx.lineTo(x, y + 15 * s);
    ctx.lineTo(x - 10 * s, y + 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe2b0';
    ctx.beginPath();
    ctx.moveTo(x, y - 16 * s);
    ctx.lineTo(x + 5 * s, y);
    ctx.lineTo(x, y + 8 * s);
    ctx.lineTo(x - 5 * s, y);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'petal') {
    drawGlow(ctx, x, y, 44 * s, 0.75);
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2 + time * 0.6;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(ang) * 9 * s, y + Math.sin(ang) * 9 * s, 8 * s, 5 * s, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffe98a';
    ctx.beginPath();
    ctx.arc(x, y, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  } else {
    drawGlow(ctx, x, y, 30 * s, 0.55);
    ctx.fillStyle = '#ffd94d';
    ctx.strokeStyle = '#b8860b';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = (i % 2 ? 6 : 13) * s;
      const px = x + Math.cos(ang) * r, py = y + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

export function drawChest(ctx, view, chest, opened) {
  const x = view.sx(chest.x), y = view.sy(chest.y), s = view.scale;
  shadow(ctx, x, y + 8 * s, 26 * s, 8 * s);
  ctx.fillStyle = '#7d5230';
  roundRect(ctx, x - 22 * s, y - 16 * s, 44 * s, 26 * s, 4 * s);
  ctx.fill();
  ctx.fillStyle = opened ? '#5f3d22' : '#96683c';
  ctx.beginPath();
  ctx.arc(x, y - 16 * s, 22 * s, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#e8c96a';
  ctx.fillRect(x - 4 * s, y - 20 * s, 8 * s, 14 * s);
  if (!opened) drawGlow(ctx, x, y - 18 * s, 38 * s, 0.5);
}

// One painter for every person in the vale: cloak, hat, scarf, walking legs,
// and for the player a lantern staff that lights the road at night.
export function drawPerson(ctx, view, person, opts = {}) {
  const s = view.scale;
  const x = view.sx(person.x);
  const bob = person.moving ? Math.abs(Math.sin(person.walkPhase)) * 3.4 * s : Math.sin(opts.time * 2 + person.x) * 0.8;
  const y = view.sy(person.y) - bob;
  const face = person.facing >= 0 ? 1 : -1;
  shadow(ctx, view.sx(person.x), view.sy(person.y) + 16 * s, 17 * s, 6 * s);
  if (person.moving) {
    ctx.strokeStyle = '#3a3448';
    ctx.lineWidth = 5.4 * s;
    ctx.lineCap = 'round';
    const stride = Math.sin(person.walkPhase) * 10 * s;
    ctx.beginPath();
    ctx.moveTo(x - 4 * s, y + 8 * s);
    ctx.lineTo(x - 4 * s + stride, y + 18 * s);
    ctx.moveTo(x + 5 * s, y + 8 * s);
    ctx.lineTo(x + 5 * s - stride, y + 18 * s);
    ctx.stroke();
  }
  // Cloak.
  ctx.fillStyle = person.cloak;
  ctx.beginPath();
  ctx.moveTo(x - 13 * s, y + 14 * s);
  ctx.quadraticCurveTo(x - 15 * s, y - 16 * s, x, y - 22 * s);
  ctx.quadraticCurveTo(x + 15 * s, y - 16 * s, x + 13 * s, y + 14 * s);
  ctx.quadraticCurveTo(x, y + 19 * s, x - 13 * s, y + 14 * s);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.beginPath();
  ctx.moveTo(x, y - 22 * s);
  ctx.quadraticCurveTo(x + 15 * s, y - 16 * s, x + 13 * s, y + 14 * s);
  ctx.quadraticCurveTo(x + 5 * s, y + 17 * s, x, y + 16 * s);
  ctx.closePath();
  ctx.fill();
  // Scarf.
  ctx.fillStyle = opts.scarf || '#e8c96a';
  ctx.fillRect(x - 9 * s, y - 24 * s, 18 * s, 6 * s);
  ctx.beginPath();
  ctx.moveTo(x - face * 8 * s, y - 19 * s);
  ctx.lineTo(x - face * (18 + (person.moving ? 5 : 0)) * s, y - 6 * s);
  ctx.lineTo(x - face * 6 * s, y - 8 * s);
  ctx.closePath();
  ctx.fill();
  // Head and hat.
  ctx.fillStyle = person.skin;
  ctx.beginPath();
  ctx.arc(x, y - 32 * s, 10.5 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c2838';
  ctx.beginPath();
  ctx.arc(x + face * 4 * s, y - 32 * s, 1.7 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = person.hat;
  ctx.beginPath();
  ctx.ellipse(x, y - 40 * s, 15 * s, 4.6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 40 * s);
  ctx.quadraticCurveTo(x - face * 2 * s, y - 60 * s, x + face * 10 * s, y - 56 * s);
  ctx.quadraticCurveTo(x + 9 * s, y - 46 * s, x + 9 * s, y - 40 * s);
  ctx.closePath();
  ctx.fill();
  if (opts.staff) {
    const handX = x + face * 15 * s;
    const swing = opts.swingT > 0 ? Math.sin((0.28 - opts.swingT) / 0.28 * Math.PI) * 0.9 : 0;
    ctx.save();
    ctx.translate(handX, y - 12 * s);
    ctx.rotate(face * (-0.22 - swing));
    ctx.strokeStyle = '#6a4a30';
    ctx.lineWidth = 3.6 * s;
    ctx.beginPath();
    ctx.moveTo(0, 22 * s);
    ctx.lineTo(0, -34 * s);
    ctx.stroke();
    drawGlow(ctx, 0, -42 * s, 58 * s, 0.45 + (opts.darkness || 0) * 0.9);
    ctx.fillStyle = '#ffd98a';
    ctx.strokeStyle = '#5a4028';
    ctx.lineWidth = 1.8;
    roundRect(ctx, -7 * s, -52 * s, 14 * s, 18 * s, 4 * s);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (opts.name) {
    ctx.save();
    ctx.font = '700 13px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(24,30,44,0.55)';
    const w = ctx.measureText(opts.name).width + 14;
    roundRect(ctx, x - w / 2, y - 82 * s, w, 20, 7);
    ctx.fill();
    ctx.fillStyle = '#fff6dd';
    ctx.fillText(opts.name, x, y - 82 * s + 14);
    ctx.restore();
  }
}

export function drawHorse(ctx, view, horse, rider, time) {
  const s = view.scale;
  const x = view.sx(horse.x), y = view.sy(horse.y);
  const face = horse.facing >= 0 ? 1 : -1;
  const gallop = horse.moving ? Math.sin(horse.walkPhase * 1.6) : 0;
  shadow(ctx, x, y + 20 * s, 44 * s, 10 * s);
  ctx.save();
  ctx.translate(x, y - Math.abs(gallop) * 4 * s);
  ctx.scale(face, 1);
  // Legs.
  ctx.strokeStyle = '#7d5230';
  ctx.lineWidth = 6.4 * s;
  ctx.lineCap = 'round';
  const legs = horse.moving
    ? [[-26, gallop * 18], [-18, -gallop * 16], [24, -gallop * 18], [32, gallop * 15]]
    : [[-26, 2], [-17, -2], [24, -2], [32, 3]];
  for (const [lx, swing] of legs) {
    ctx.beginPath();
    ctx.moveTo(lx * s, 6 * s);
    ctx.lineTo((lx + swing * 0.5) * s, 24 * s);
    ctx.stroke();
  }
  // Tail and body.
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 7 * s;
  ctx.beginPath();
  ctx.moveTo(-40 * s, -12 * s);
  ctx.quadraticCurveTo(-56 * s, 2 * s + gallop * 5 * s, -50 * s, 22 * s);
  ctx.stroke();
  const bodyGrad = ctx.createLinearGradient(0, -26 * s, 0, 14 * s);
  bodyGrad.addColorStop(0, '#a06a3c');
  bodyGrad.addColorStop(1, '#7d5230');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -8 * s, 44 * s, 21 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // Neck, head, mane, ear.
  ctx.fillStyle = '#96683c';
  ctx.beginPath();
  ctx.moveTo(28 * s, -22 * s);
  ctx.quadraticCurveTo(48 * s, -44 * s, 58 * s, -40 * s);
  ctx.lineTo(76 * s, -26 * s);
  ctx.quadraticCurveTo(78 * s, -16 * s, 66 * s, -14 * s);
  ctx.lineTo(46 * s, -18 * s);
  ctx.quadraticCurveTo(36 * s, -6 * s, 34 * s, 2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a3220';
  ctx.beginPath();
  ctx.moveTo(30 * s, -24 * s);
  ctx.quadraticCurveTo(44 * s, -48 * s, 56 * s, -44 * s);
  ctx.quadraticCurveTo(42 * s, -34 * s, 38 * s, -14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(52 * s, -42 * s);
  ctx.lineTo(56 * s, -56 * s);
  ctx.lineTo(61 * s, -43 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#241a10';
  ctx.beginPath();
  ctx.arc(62 * s, -30 * s, 2.6 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a4028';
  ctx.beginPath();
  ctx.arc(73 * s, -20 * s, 2.2 * s, 0, Math.PI * 2);
  ctx.fill();
  // Saddle and blanket.
  ctx.fillStyle = '#b5543c';
  roundRect(ctx, -18 * s, -30 * s, 36 * s, 18 * s, 5 * s);
  ctx.fill();
  ctx.fillStyle = '#7d3a28';
  roundRect(ctx, -12 * s, -36 * s, 24 * s, 12 * s, 5 * s);
  ctx.fill();
  ctx.restore();
  if (rider) {
    drawPerson(ctx, view, { ...rider, x: horse.x, y: horse.y - 34, moving: false }, { staff: true, darkness: 0.4, time, scarf: '#e8c96a' });
  }
  if (!rider && view.visible(horse.x, horse.y)) {
    drawWorldLabel(ctx, x, y - 84 * s, 'Bramble — press F to ride', '#ffe9a8');
  }
}

export function drawBoat(ctx, view, boat, rider, time) {
  const s = view.scale;
  const x = view.sx(boat.x), y = view.sy(boat.y) + Math.sin(time * 2) * 2.4 * s;
  const face = boat.facing >= 0 ? 1 : -1;
  ctx.strokeStyle = 'rgba(220,245,255,0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(x, y + 14 * s, 52 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(face, 1);
  ctx.fillStyle = '#8c6a44';
  ctx.beginPath();
  ctx.moveTo(-46 * s, -6 * s);
  ctx.lineTo(46 * s, -6 * s);
  ctx.quadraticCurveTo(34 * s, 18 * s, 0, 20 * s);
  ctx.quadraticCurveTo(-34 * s, 18 * s, -46 * s, -6 * s);
  ctx.fill();
  ctx.fillStyle = '#a8845c';
  ctx.fillRect(-46 * s, -12 * s, 92 * s, 8 * s);
  ctx.strokeStyle = '#6a4a30';
  ctx.lineWidth = 3.4 * s;
  ctx.beginPath();
  ctx.moveTo(0, -10 * s);
  ctx.lineTo(0, -58 * s);
  ctx.stroke();
  ctx.fillStyle = '#f0e6cc';
  ctx.beginPath();
  ctx.moveTo(3 * s, -56 * s);
  ctx.lineTo(3 * s, -14 * s);
  ctx.lineTo(38 * s, -14 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(-40 * s, -20 * s, 6 * s, 0, Math.PI * 2);
  ctx.fill();
  drawGlow(ctx, -40 * s, -20 * s, 40 * s, 0.6);
  ctx.restore();
  if (rider) drawPerson(ctx, view, { ...rider, x: boat.x - 8, y: boat.y - 18, moving: false }, { staff: true, time });
}

export function drawWisp(ctx, view, wisp, time) {
  const s = view.scale;
  const x = view.sx(wisp.x);
  const y = view.sy(wisp.y) + Math.sin(time * 3 + wisp.phase) * 7 * s;
  drawGlow(ctx, x, y, 54 * s, 0.55);
  const grad = ctx.createRadialGradient(x, y, 2, x, y, 22 * s);
  grad.addColorStop(0, 'rgba(190,220,255,0.95)');
  grad.addColorStop(0.6, 'rgba(110,140,230,0.75)');
  grad.addColorStop(1, 'rgba(80,90,200,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, 22 * s, 0, Math.PI * 2);
  ctx.fill();
  // Flickering tail.
  ctx.fillStyle = 'rgba(110,140,230,0.55)';
  ctx.beginPath();
  ctx.moveTo(x - 10 * s, y + 12 * s);
  ctx.quadraticCurveTo(x, y + (30 + Math.sin(time * 7 + wisp.phase) * 7) * s, x + 10 * s, y + 12 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#16203c';
  ctx.beginPath();
  ctx.arc(x - 6 * s, y - 2 * s, 2.8 * s, 0, Math.PI * 2);
  ctx.arc(x + 6 * s, y - 2 * s, 2.8 * s, 0, Math.PI * 2);
  ctx.fill();
}

export function drawLandmarkLabels(ctx, view, player) {
  for (const landmark of LANDMARKS) {
    if (!view.visible(landmark.x, landmark.y, 160)) continue;
    const near = Math.hypot(landmark.x - player.x, landmark.y - player.y) < 620;
    if (!near && landmark.id !== 'oak') continue;
    const yOff = landmark.id === 'lighthouse' ? -232 : landmark.id === 'oak' ? -262 : -150;
    drawWorldLabel(ctx, view.sx(landmark.x), view.sy(landmark.y) + yOff * view.scale, landmark.name, '#fff6dd');
  }
}

export function drawVillageLanterns(ctx, view, litLanterns, darkness) {
  VILLAGE_LANTERNS.forEach((lantern, i) => {
    if (view.visible(lantern.x, lantern.y, 90)) {
      drawLampPost(ctx, view, lantern, darkness, litLanterns.has(i));
    }
  });
}

export function drawBuildings(ctx, view, darkness, time) {
  for (const b of BUILDINGS) {
    if (view.visible(b.x, b.y, 170)) drawBuilding(ctx, view, b, darkness, time);
  }
}
