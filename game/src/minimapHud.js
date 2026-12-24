// The interface layer: quest tracker, minimap with the golden route, the
// full world map, dialogue, help and the title/ending screens. The HUD is
// designed so a single screenshot proves the brief — a map, a character, a
// route, landmarks and a task are all readable at once.

import { BIOMES, LANDMARKS, ROAD_EDGES, ROAD_NODES, WORLD_HEIGHT, WORLD_WIDTH, biomeAt, compassDirection } from './worldMap.js';
import { roundRect } from './renderVale.js';

const INK = '#fff6dd';
const PANEL = 'rgba(22,28,42,0.78)';
const GOLD = '#ffcf4d';

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = 'rgba(255,207,77,0.55)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawQuestTracker(ctx, state, objective) {
  const stage = state.quest.current();
  panel(ctx, 14, 14, 392, stage ? 92 : 66);
  ctx.save();
  ctx.fillStyle = GOLD;
  ctx.font = '700 13px Georgia, serif';
  ctx.fillText(stage ? `TASK ${state.quest.stageIndex + 1} OF 7 — ${stage.title.toUpperCase()}` : 'THE VALE IS LIT', 30, 38);
  ctx.fillStyle = INK;
  ctx.font = '600 16.5px Georgia, serif';
  wrapText(ctx, state.quest.trackerLine(), 30, 62, 362, 20, 2);
  if (stage && objective) {
    const dx = objective.x - state.player.x;
    const dy = objective.y - state.player.y;
    const metres = Math.round(Math.hypot(dx, dy) / 10);
    ctx.fillStyle = '#cfe0f2';
    ctx.font = '13.5px Georgia, serif';
    ctx.fillText(`${stage.place} · ${metres} m ${compassDirection(dx, dy)} · follow the golden route`, 30, 94);
  }
  ctx.restore();
}

export function drawVitals(ctx, state, view) {
  const y = view.h - 74;
  panel(ctx, 14, y, 330, 60);
  ctx.save();
  // Health hearts.
  for (let i = 0; i < 5; i++) {
    drawHeart(ctx, 38 + i * 26, y + 24, 10, state.player.health > i * 20);
  }
  // Stamina bar.
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, 176, y + 15, 150, 11, 6);
  ctx.fill();
  ctx.fillStyle = '#7dd87d';
  roundRect(ctx, 176, y + 15, 150 * Math.max(0, state.player.stamina / 100), 11, 6);
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.font = '600 14.5px Georgia, serif';
  ctx.fillText(`★ ${state.coins} star-coins    ◆ ${state.shardCount} shards    ❀ ${state.petalCount} moonpetals`, 30, y + 50);
  ctx.restore();
}

function drawHeart(ctx, x, y, r, filled) {
  ctx.save();
  ctx.fillStyle = filled ? '#ef5a6a' : 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.9);
  ctx.bezierCurveTo(x - r * 1.5, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.35);
  ctx.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.5, y - r * 0.2, x, y + r * 0.9);
  ctx.fill();
  ctx.restore();
}

export function drawMinimap(ctx, state, view, objective, route) {
  const w = 212, h = 154;
  const x = view.w - w - 14, y = 14;
  panel(ctx, x - 6, y - 6, w + 12, h + 44);
  drawMapCanvas(ctx, x, y, w, h, state, objective, route, false);
  ctx.save();
  ctx.fillStyle = INK;
  ctx.font = '600 13.5px Georgia, serif';
  ctx.fillText(`${state.sky.clockLabel()} · ${state.sky.weather}`, x + 2, y + h + 26);
  ctx.fillStyle = GOLD;
  ctx.font = '700 12px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('M — MAP', x + w - 2, y + h + 26);
  ctx.restore();
}

// Shared map painter for the minimap and the full-screen world map: biome
// washes, the road network, the golden route, landmark pins and the player.
export function drawMapCanvas(ctx, x, y, w, h, state, objective, route, labelled) {
  const mx = (wx) => x + (wx / WORLD_WIDTH) * w;
  const my = (wy) => y + (wy / WORLD_HEIGHT) * h;
  ctx.save();
  roundRect(ctx, x, y, w, h, 9);
  ctx.clip();
  const cell = labelled ? 26 : 15;
  for (let gy = 0; gy < h; gy += cell) {
    for (let gx = 0; gx < w; gx += cell) {
      const wx = ((gx + cell / 2) / w) * WORLD_WIDTH;
      const wy = ((gy + cell / 2) / h) * WORLD_HEIGHT;
      ctx.fillStyle = BIOMES[biomeAt(wx, wy)].ground;
      ctx.fillRect(x + gx, y + gy, cell + 1, cell + 1);
    }
  }
  // Roads.
  ctx.strokeStyle = 'rgba(240,226,196,0.9)';
  ctx.lineWidth = labelled ? 3.4 : 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [a, b] of ROAD_EDGES) {
    ctx.moveTo(mx(ROAD_NODES[a][0]), my(ROAD_NODES[a][1]));
    ctx.lineTo(mx(ROAD_NODES[b][0]), my(ROAD_NODES[b][1]));
  }
  ctx.stroke();
  // Golden route to the task.
  if (route && route.length > 1) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = labelled ? 4.4 : 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    route.forEach((p, i) => (i === 0 ? ctx.moveTo(mx(p.x), my(p.y)) : ctx.lineTo(mx(p.x), my(p.y))));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Landmark pins.
  for (const landmark of LANDMARKS) {
    const px = mx(landmark.x), py = my(landmark.y);
    ctx.fillStyle = '#fff6dd';
    ctx.strokeStyle = '#5a4028';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(px, py, labelled ? 5.5 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (labelled) {
      ctx.fillStyle = 'rgba(22,28,42,0.85)';
      ctx.font = '700 12.5px Georgia, serif';
      ctx.textAlign = 'center';
      const label = landmark.name.replace('The ', '');
      const tw = ctx.measureText(label).width + 10;
      roundRect(ctx, px - tw / 2, py - 26, tw, 18, 6);
      ctx.fill();
      ctx.fillStyle = INK;
      ctx.fillText(label, px, py - 13);
    }
  }
  // Objective diamond.
  if (objective) {
    ctx.save();
    ctx.translate(mx(objective.x), my(objective.y));
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = GOLD;
    ctx.strokeStyle = '#8c5a10';
    const s = labelled ? 13 : 10;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.restore();
  }
  // Player arrow.
  const px = mx(state.player.x), py = my(state.player.y);
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(Math.atan2(state.player.vy || 0.001, state.player.vx || 1));
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#22304a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(labelled ? 11 : 9, 0);
  ctx.lineTo(-7, -6);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-7, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // Compass rose.
  ctx.fillStyle = 'rgba(22,28,42,0.75)';
  ctx.beginPath();
  ctx.arc(x + w - 20, y + 20, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = GOLD;
  ctx.font = '700 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', x + w - 20, y + 25);
  ctx.restore();
}

export function drawWorldMapOverlay(ctx, state, view, objective, route) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,17,28,0.72)';
  ctx.fillRect(0, 0, view.w, view.h);
  const panelW = Math.min(view.w - 40, 1120);
  const panelH = view.h - 36;
  const x = (view.w - panelW) / 2, y = 18;
  panel(ctx, x, y, panelW, panelH);
  ctx.fillStyle = GOLD;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('Embermere Vale — World Map', x + 26, y + 38);
  ctx.fillStyle = '#cfe0f2';
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Golden dashes: your route along the roads to the current task.  Press M to return.', x + 26, y + 60);
  const mapW = panelW * 0.64;
  const mapH = panelH - 92;
  drawMapCanvas(ctx, x + 24, y + 74, mapW, mapH, state, objective, route, true);
  // Quest chain list beside the map.
  const listX = x + mapW + 48;
  ctx.fillStyle = GOLD;
  ctx.font = '700 16px Georgia, serif';
  ctx.fillText('THE NINE LANTERNS', listX, y + 96);
  state.quest.summaryRows().forEach((row, i) => {
    const ry = y + 122 + i * 37;
    ctx.fillStyle = row.state === 'done' ? '#7dd87d' : row.state === 'active' ? GOLD : 'rgba(255,246,221,0.55)';
    ctx.font = '700 15px Georgia, serif';
    ctx.fillText(row.state === 'done' ? '✓' : row.state === 'active' ? '◆' : '·', listX, ry);
    ctx.fillStyle = row.state === 'ahead' ? 'rgba(255,246,221,0.6)' : INK;
    ctx.font = '600 15.5px Georgia, serif';
    ctx.fillText(row.title, listX + 24, ry);
    ctx.fillStyle = '#aebfd6';
    ctx.font = '13px Georgia, serif';
    ctx.fillText(row.place, listX + 24, ry + 18);
  });
  ctx.fillStyle = '#cfe0f2';
  ctx.font = '13.5px Georgia, serif';
  wrapText(ctx, 'On foot, on Bramble (F), or by rowboat — the whole vale is crossable.', listX, y + panelH - 34, panelW - mapW - 76, 18, 2);
  ctx.restore();
}

export function drawControlsHint(ctx, state, view) {
  ctx.save();
  ctx.font = '600 13px Georgia, serif';
  const text = state.riding === 'horse'
    ? 'WASD ride · Shift gallop · F dismount · M map · E talk'
    : state.riding === 'boat'
      ? 'WASD row · F step ashore · M map'
      : 'WASD move · Shift sprint · E interact · F ride Bramble · Space swing · M map · H help';
  const w = ctx.measureText(text).width + 28;
  panel(ctx, (view.w - w) / 2, view.h - 40, w, 28);
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.fillText(text, view.w / 2, view.h - 21);
  ctx.restore();
}

export function drawInteractPrompt(ctx, view, text) {
  if (!text) return;
  ctx.save();
  ctx.font = '700 15px Georgia, serif';
  const w = ctx.measureText(text).width + 34;
  panel(ctx, (view.w - w) / 2, view.h - 92, w, 34);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'center';
  ctx.fillText(text, view.w / 2, view.h - 70);
  ctx.restore();
}

export function drawDialogue(ctx, state, view) {
  const d = state.dialogue;
  if (!d) return;
  const w = Math.min(760, view.w - 80);
  const x = (view.w - w) / 2;
  const y = view.h - 168;
  panel(ctx, x, y, w, 104);
  ctx.save();
  ctx.fillStyle = GOLD;
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText(d.name, x + 24, y + 32);
  ctx.fillStyle = '#aebfd6';
  ctx.font = '13px Georgia, serif';
  ctx.fillText(d.role || '', x + 24 + ctx.measureText(d.name).width + 34, y + 32);
  ctx.fillStyle = INK;
  ctx.font = '16.5px Georgia, serif';
  wrapText(ctx, d.text, x + 24, y + 60, w - 48, 22, 2);
  ctx.fillStyle = '#cfe0f2';
  ctx.font = '12.5px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillText('E — continue', x + w - 20, y + 92);
  ctx.restore();
}

export function drawToast(ctx, state, view) {
  if (!state.toast || state.toastT <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, state.toastT);
  ctx.font = '700 16px Georgia, serif';
  const w = ctx.measureText(state.toast).width + 40;
  panel(ctx, (view.w - w) / 2, 118, w, 38);
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(state.toast, view.w / 2, 142);
  ctx.restore();
}

export function drawTitleScreen(ctx, view, time) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, 0, view.h);
  grad.addColorStop(0, 'rgba(14,20,36,0.42)');
  grad.addColorStop(0.55, 'rgba(14,20,36,0.18)');
  grad.addColorStop(1, 'rgba(14,20,36,0.66)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, view.w, view.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('A N   O P E N - W O R L D   A D V E N T U R E', view.w / 2, view.h * 0.2);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 64px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.fillText('Embermere Vale', view.w / 2, view.h * 0.2 + 66);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('The Nine Lanterns — cross the vale, ring the Sunken Bell, bring back the dawn', view.w / 2, view.h * 0.2 + 102);
  const pulse = 0.75 + 0.25 * Math.sin(time * 3);
  ctx.fillStyle = `rgba(255,207,77,${pulse})`;
  ctx.font = '700 20px Georgia, serif';
  ctx.fillText('Press Enter or click to begin', view.w / 2, view.h - 96);
  ctx.fillStyle = 'rgba(255,246,221,0.92)';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('WASD move · Shift sprint · E interact · F ride your horse · Space swing staff · M world map · H help · N sound', view.w / 2, view.h - 62);
  ctx.restore();
}

export function drawHelpOverlay(ctx, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(12,17,28,0.7)';
  ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(680, view.w - 60);
  const h = Math.min(400, view.h - 40);
  const x = (view.w - w) / 2, y = (view.h - h) / 2;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = GOLD;
  ctx.font = '700 24px Georgia, serif';
  ctx.fillText('How to roam Embermere Vale', x + 30, y + 44);
  const lines = [
    'WASD / arrows — walk the vale        Shift — sprint (stamina)',
    'E — talk, read plaques, light lanterns, ring the bell',
    'F — ride Bramble the horse, or take the rowboat on water',
    'Space / mouse click — swing your lantern staff at wisps',
    'M — world map with your route        H — this help        N — sound',
    '',
    'Follow the golden route to the current task, or wander:',
    'star-coins, treasure chests and lore plaques reward detours.',
    'Day turns to dusk, rain and mist drift through, and the',
    'lighthouse beam sweeps the sea after dark. Complete all',
    'seven tasks to light the nine lanterns and finish the tale.',
  ];
  ctx.fillStyle = INK;
  ctx.font = '16px Georgia, serif';
  lines.forEach((line, i) => ctx.fillText(line, x + 30, y + 84 + i * 26));
  ctx.restore();
}

export function drawEndingOverlay(ctx, state, view) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,24,40,0.55)';
  ctx.fillRect(0, 0, view.w, view.h);
  const w = Math.min(720, view.w - 60);
  const x = (view.w - w) / 2;
  const y = Math.max(24, view.h / 2 - 150);
  panel(ctx, x, y, w, 300);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = '700 15px Georgia, serif';
  ctx.fillText('T H E   N I N E   L A N T E R N S   B U R N', view.w / 2, y + 48);
  ctx.fillStyle = '#fff6dd';
  ctx.font = '700 40px Georgia, serif';
  ctx.fillText('Dawn over Embermere', view.w / 2, y + 98);
  ctx.font = '16.5px Georgia, serif';
  ctx.fillStyle = INK;
  wrapText(ctx, 'The Sunken Bell rang, the vale answered, and every lantern from Tidewatch to Frostpeak burns again. The roads are yours now, lantern-bearer.', x + 60, y + 136, w - 120, 24, 3);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText(`★ ${state.coins} star-coins · ◆ ${state.shardCount} shards · ❀ ${state.petalCount} moonpetals · ${state.wispsBanished} wisps banished`, view.w / 2, y + 222);
  ctx.fillStyle = '#cfe0f2';
  ctx.font = '15px Georgia, serif';
  ctx.fillText('Keep roaming freely, or press R to begin the tale again.', view.w / 2, y + 258);
  ctx.restore();
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = String(text).split(' ');
  let line = '';
  let drawn = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn += 1;
      line = word;
      if (drawn >= maxLines) return;
    } else {
      line = test;
    }
  }
  if (line && drawn < maxLines) ctx.fillText(line, x, y + drawn * lineHeight);
}
