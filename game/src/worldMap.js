// Embermere Vale — the world itself: one continuous 3600x2600 vale you can cross
// end to end on foot or horseback, with no loading screens and no walls between
// districts. Biomes are decided by geography (coast, lake, hills, marsh), roads
// stitch the landmarks together, and a waypoint graph lets the golden route
// ribbon lead the player along real roads to the active task.

export const WORLD_WIDTH = 3600;
export const WORLD_HEIGHT = 2600;

export const BIOMES = {
  deepWater:  { name: 'Embermere Sea',    ground: '#1d5f7a', speck: '#2a7d9c' },
  water:      { name: 'Shallows',         ground: '#2e86a8', speck: '#57b6cf' },
  sand:       { name: 'Pale Shore',       ground: '#e8d29a', speck: '#d9bd7c' },
  meadow:     { name: 'Lantern Meadow',   ground: '#79b657', speck: '#8fc96c' },
  field:      { name: 'Saffron Fields',   ground: '#d9b84f', speck: '#c7a53c' },
  forest:     { name: 'Pinehollow',       ground: '#4c8a4e', speck: '#3d7442' },
  hills:      { name: 'Amber Hills',      ground: '#a8a35c', speck: '#948c4a' },
  highland:   { name: 'Frostpeak Slopes', ground: '#b9c4c2', speck: '#a3b2b0' },
  marsh:      { name: 'Marshlight Fen',   ground: '#5d8a6a', speck: '#4a7357' },
  village:    { name: 'Embermere Village',ground: '#cbb98a', speck: '#bda678' },
  ruins:      { name: 'Sunken Bell Ruins',ground: '#9aa08e', speck: '#868c7a' },
};

// Landmarks are the named places the route, the map and the quest chain all
// agree on. Every one is drawn distinctly and labelled in the world.
export const LANDMARKS = [
  { id: 'village',    name: 'Embermere Village',    x: 1500, y: 1650, icon: 'house',     blurb: 'Lantern-lit homes around the great oak.' },
  { id: 'lighthouse', name: 'Tidewatch Lighthouse', x: 520,  y: 2050, icon: 'lighthouse',blurb: 'Its beam sweeps the Embermere Sea.' },
  { id: 'shrine',     name: 'Pinehollow Shrine',    x: 760,  y: 620,  icon: 'shrine',    blurb: 'Stone foxes guard the ember shards.' },
  { id: 'windmill',   name: 'Saffron Windmill',     x: 2350, y: 1450, icon: 'windmill',  blurb: 'Miller Bram grinds the vale\'s grain.' },
  { id: 'ruins',      name: 'Sunken Bell Ruins',    x: 3050, y: 820,  icon: 'ruins',     blurb: 'A drowned temple; its bell still rings.' },
  { id: 'observatory',name: 'Frostpeak Observatory',x: 2650, y: 360,  icon: 'telescope', blurb: 'Star charts and a very cold telescope.' },
  { id: 'ferry',      name: 'Marshlight Ferry',     x: 2700, y: 2150, icon: 'ferry',     blurb: 'Moonpetals bloom where the fen glows.' },
  { id: 'bridge',     name: 'Stonebridge',          x: 1950, y: 1080, icon: 'bridge',    blurb: 'The old road crosses the Mirror River.' },
  { id: 'oak',        name: 'The Great Lantern Oak',x: 1500, y: 1500, icon: 'oak',       blurb: 'Nine lanterns hang from its branches.' },
];

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id) || LANDMARKS[0];
}

// The road network: polylines the renderer strokes as dirt roads and the
// route-finder walks as a graph. Nodes are shared by index so junctions join.
export const ROAD_NODES = [
  [520, 2050], [900, 1980], [1250, 1820], [1500, 1650], [1500, 1500], // coast -> village -> oak
  [1150, 1380], [900, 1050], [760, 620],                              // village -> shrine
  [1750, 1320], [1950, 1080], [2300, 950], [2700, 880], [3050, 820],  // village -> bridge -> ruins
  [2050, 1500], [2350, 1450], [2550, 1780], [2700, 2150],             // village -> windmill -> ferry
  [2250, 700], [2650, 360],                                           // bridge road -> observatory
  [900, 1980], [1150, 1380],                                          // shore shortcut (dup coords join)
];
export const ROAD_EDGES = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [3, 5], [5, 6], [6, 7],
  [3, 8], [8, 9], [9, 10], [10, 11], [11, 12],
  [3, 13], [13, 14], [14, 15], [15, 16],
  [10, 17], [17, 18],
  [1, 20], [20, 5],
];

export function roadNodePoint(index) {
  const [x, y] = ROAD_NODES[index];
  return { x, y };
}

function nearestRoadNode(x, y) {
  let best = 0, bestD = Infinity;
  ROAD_NODES.forEach(([nx, ny], i) => {
    const d = (nx - x) ** 2 + (ny - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  });
  return best;
}

// Dijkstra over the road graph: the route the player sees is the route a
// traveller would actually walk, bending at junctions instead of beelining
// through the lake.
export function findRoadRoute(fromX, fromY, toX, toY) {
  const start = nearestRoadNode(fromX, fromY);
  const goal = nearestRoadNode(toX, toY);
  const dist = new Array(ROAD_NODES.length).fill(Infinity);
  const prev = new Array(ROAD_NODES.length).fill(-1);
  const done = new Set();
  dist[start] = 0;
  const neighbours = ROAD_NODES.map(() => []);
  for (const [a, b] of ROAD_EDGES) {
    const w = Math.hypot(ROAD_NODES[a][0] - ROAD_NODES[b][0], ROAD_NODES[a][1] - ROAD_NODES[b][1]);
    neighbours[a].push([b, w]);
    neighbours[b].push([a, w]);
  }
  while (done.size < ROAD_NODES.length) {
    let u = -1, du = Infinity;
    for (let i = 0; i < dist.length; i++) if (!done.has(i) && dist[i] < du) { du = dist[i]; u = i; }
    if (u < 0) break;
    done.add(u);
    if (u === goal) break;
    for (const [v, w] of neighbours[u]) {
      if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; prev[v] = u; }
    }
  }
  const path = [];
  let cur = goal;
  while (cur >= 0) { path.unshift(roadNodePoint(cur)); if (cur === start) break; cur = prev[cur]; }
  return [{ x: fromX, y: fromY }, ...path, { x: toX, y: toY }];
}

export function routeLength(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return total;
}

// --- geography -------------------------------------------------------------
// The coast is a curve, the Mirror River runs north-south through Stonebridge,
// and a lake sits south-east. Everything else is elevation-flavoured biome.
export function coastXAt(y) {
  return 420 + 180 * Math.sin(y / 620) + 90 * Math.sin(y / 211 + 1.7);
}
export function riverXAt(y) {
  return 1950 + 130 * Math.sin(y / 540 + 0.6);
}
export const LAKE = { x: 2920, y: 1980, rx: 430, ry: 300 };

export function isWaterAt(x, y) {
  if (x < coastXAt(y)) return true;
  const dx = (x - LAKE.x) / LAKE.rx, dy = (y - LAKE.y) / LAKE.ry;
  if (dx * dx + dy * dy < 1) return true;
  if (Math.abs(x - riverXAt(y)) < 46 && y > 240) return true;
  return false;
}
export function isDeepWaterAt(x, y) {
  return x < coastXAt(y) - 170;
}

export function biomeAt(x, y) {
  if (isDeepWaterAt(x, y)) return 'deepWater';
  if (isWaterAt(x, y)) return 'water';
  if (x < coastXAt(y) + 95) return 'sand';
  const lakeD = Math.hypot((x - LAKE.x) / (LAKE.rx + 130), (y - LAKE.y) / (LAKE.ry + 130));
  if (lakeD < 1.12 || (x > 2350 && y > 1850)) return 'marsh';
  if (Math.hypot(x - 1500, y - 1600) < 330) return 'village';
  if (Math.hypot(x - 3050, y - 820) < 300) return 'ruins';
  if (y < 520 && x > 2050) return 'highland';
  if (x > 2050 && y < 1250) return 'hills';
  if (x < 1250 && y < 1150) return 'forest';
  if (x > 1980 && x < 2720 && y > 1180 && y < 1780) return 'field';
  return 'meadow';
}

// Deterministic scatter: the same vale every visit, seeded so screenshots and
// play agree. A tiny mulberry32 keeps us dependency-free.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function scatterWorld(seed = 20261224) {
  const rand = seededRandom(seed);
  const trees = [], rocks = [], flowers = [], tufts = [], reeds = [], lamps = [], mushrooms = [];
  const nearRoad = (x, y, pad) => ROAD_EDGES.some(([a, b]) =>
    distanceToSegment(x, y, ROAD_NODES[a][0], ROAD_NODES[a][1], ROAD_NODES[b][0], ROAD_NODES[b][1]) < pad);
  const nearLandmark = (x, y, pad) => LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < pad);

  for (let i = 0; i < 2600; i++) {
    const x = 60 + rand() * (WORLD_WIDTH - 120);
    const y = 60 + rand() * (WORLD_HEIGHT - 120);
    const biome = biomeAt(x, y);
    if (biome === 'water' || biome === 'deepWater') continue;
    const roll = rand();
    if ((biome === 'forest' && roll < 0.82) || (biome === 'meadow' && roll < 0.3) ||
        (biome === 'marsh' && roll < 0.34) || (biome === 'hills' && roll < 0.22)) {
      if (!nearRoad(x, y, 58) && !nearLandmark(x, y, 120)) {
        trees.push({ x, y, r: 20 + rand() * 17, hue: rand(), pine: biome === 'forest' || biome === 'highland' });
      }
    } else if (roll < 0.42 && biome !== 'village') {
      rocks.push({ x, y, r: 7 + rand() * 13, a: rand() * Math.PI });
    } else if (roll < 0.72) {
      flowers.push({ x, y, c: Math.floor(rand() * 5), r: 2.4 + rand() * 2.4 });
    } else {
      tufts.push({ x, y, r: 5 + rand() * 7, sway: rand() * Math.PI * 2 });
    }
    if (biome === 'forest' && rand() < 0.16) mushrooms.push({ x, y, r: 4 + rand() * 5 });
    if ((biome === 'marsh' || biome === 'sand') && rand() < 0.5) reeds.push({ x, y, h: 16 + rand() * 18 });
  }
  // Lantern posts line every road so night travel reads at a glance.
  for (const [a, b] of ROAD_EDGES) {
    const [ax, ay] = ROAD_NODES[a], [bx, by] = ROAD_NODES[b];
    const len = Math.hypot(bx - ax, by - ay);
    const steps = Math.floor(len / 240);
    for (let s = 1; s <= steps; s++) {
      const t = s / (steps + 1);
      const side = s % 2 === 0 ? 34 : -34;
      const nx = -(by - ay) / len, ny = (bx - ax) / len;
      lamps.push({ x: ax + (bx - ax) * t + nx * side, y: ay + (by - ay) * t + ny * side });
    }
  }
  return { trees, rocks, flowers, tufts, reeds, lamps, mushrooms };
}

export function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

// Village houses and field barns, hand-placed so streets feel inhabited.
export const BUILDINGS = [
  { x: 1330, y: 1560, w: 92, h: 72, roof: '#b5543c', wall: '#f0e2c4', name: 'Elder Mira\'s house' },
  { x: 1660, y: 1540, w: 86, h: 68, roof: '#7a5aa0', wall: '#efe6d2', name: 'The Lanternwright' },
  { x: 1310, y: 1740, w: 80, h: 64, roof: '#3f7d8c', wall: '#f3ead6', name: 'Fisher\'s cottage' },
  { x: 1680, y: 1760, w: 96, h: 74, roof: '#c07a35', wall: '#f0e2c4', name: 'Embermere Inn' },
  { x: 1490, y: 1860, w: 78, h: 60, roof: '#8c4a5a', wall: '#efe6d2', name: 'Bakery' },
  { x: 2280, y: 1560, w: 84, h: 62, roof: '#a05a35', wall: '#ead9b8', name: 'Saffron barn' },
  { x: 2460, y: 1340, w: 72, h: 56, roof: '#7d6a3a', wall: '#ead9b8', name: 'Miller\'s store' },
  { x: 640,  y: 1960, w: 74, h: 58, roof: '#3f7d8c', wall: '#f3ead6', name: 'Keeper\'s cottage' },
  { x: 860,  y: 760,  w: 70, h: 54, roof: '#4c6a4e', wall: '#e8e0c8', name: 'Shrine hut' },
  { x: 2560, y: 470,  w: 76, h: 58, roof: '#5a6a8c', wall: '#e2e6ee', name: 'Observatory lodge' },
  { x: 2610, y: 2260, w: 72, h: 56, roof: '#4a7d6a', wall: '#e8e4cc', name: 'Ferryman\'s hut' },
];

export function clampToWorld(entity, margin = 30) {
  entity.x = Math.max(margin, Math.min(WORLD_WIDTH - margin, entity.x));
  entity.y = Math.max(margin, Math.min(WORLD_HEIGHT - margin, entity.y));
}

export function compassDirection(dx, dy) {
  const names = ['east', 'south-east', 'south', 'south-west', 'west', 'north-west', 'north', 'north-east'];
  const idx = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return names[((idx % 8) + 8) % 8];
}
