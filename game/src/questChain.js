// The quest chain: six linked tasks that pull the player across the whole
// vale — village, forest, fields, fen, ruins, and home again. Each task has
// a clear objective the golden route points at, a tracker line for the HUD,
// and a completion beat with dialogue, so progress is always legible.

import { landmarkById } from './worldMap.js';
import { VILLAGE_LANTERNS } from './landmarkLore.js';

export const QUEST_STAGES = [
  {
    id: 'meet-mira',
    title: 'The Dimming Vale',
    objective: 'Speak with Elder Mira by the Great Lantern Oak',
    target: { x: 1430, y: 1610 },
    place: 'Embermere Village',
    reward: 'The lantern staff',
  },
  {
    id: 'light-lanterns',
    title: 'Three Small Promises',
    objective: 'Light the village lanterns',
    target: { x: VILLAGE_LANTERNS[0].x, y: VILLAGE_LANTERNS[0].y },
    place: 'Embermere Village',
    needed: 3,
    reward: 'Wren\'s gratitude (+10 star-coins)',
  },
  {
    id: 'gather-shards',
    title: 'Embers of Pinehollow',
    objective: 'Gather ember shards in Pinehollow forest',
    target: { x: 760, y: 620 },
    place: 'Pinehollow Shrine',
    needed: 5,
    reward: 'A brighter staff flame',
  },
  {
    id: 'deliver-grain',
    title: 'Bread for the Road',
    objective: 'Ride to the Saffron Windmill and speak with Miller Bram',
    target: { x: 2320, y: 1520 },
    place: 'Saffron Windmill',
    reward: 'Bram\'s saddle charm (faster horse)',
  },
  {
    id: 'moonpetals',
    title: 'Where the Fen Glows',
    objective: 'Collect moonpetals at Marshlight Ferry',
    target: { x: 2700, y: 2150 },
    place: 'Marshlight Ferry',
    needed: 4,
    reward: 'Fen\'s ferry blessing',
  },
  {
    id: 'ring-bell',
    title: 'The Sunken Bell',
    objective: 'Ring the Sunken Bell in the eastern ruins',
    target: { x: 3050, y: 820 },
    place: 'Sunken Bell Ruins',
    reward: 'The vale answers',
  },
  {
    id: 'great-lantern',
    title: 'Nine Lanterns Burning',
    objective: 'Return and light the Great Lantern Oak',
    target: { x: 1500, y: 1500 },
    place: 'The Great Lantern Oak',
    reward: 'Dawn over Embermere',
  },
];

export class QuestChain {
  constructor() {
    this.stageIndex = 0;
    this.progress = 0;
    this.completed = [];
    this.finished = false;
  }

  current() {
    return this.finished ? null : QUEST_STAGES[this.stageIndex];
  }

  trackerLine() {
    const stage = this.current();
    if (!stage) return 'The vale is lit. Roam freely, lantern-bearer.';
    const count = stage.needed ? `  (${Math.min(this.progress, stage.needed)}/${stage.needed})` : '';
    return `${stage.objective}${count}`;
  }

  objectivePoint(state) {
    const stage = this.current();
    if (!stage) return null;
    if (stage.id === 'light-lanterns') {
      const next = VILLAGE_LANTERNS.find((l, i) => !state.litLanterns.has(i));
      if (next) return { x: next.x, y: next.y };
    }
    if (stage.id === 'gather-shards') {
      const next = state.shards.find((s) => !s.taken);
      if (next) return { x: next.x, y: next.y };
    }
    if (stage.id === 'moonpetals') {
      const next = state.petals.find((p) => !p.taken);
      if (next) return { x: next.x, y: next.y };
    }
    return stage.target;
  }

  advance(state, announce) {
    const stage = this.current();
    if (!stage) return;
    this.completed.push(stage.id);
    announce(`Task complete: ${stage.title} — ${stage.reward}`);
    this.stageIndex += 1;
    this.progress = 0;
    if (this.stageIndex >= QUEST_STAGES.length) {
      this.finished = true;
      state.ending = true;
    }
  }

  // Returns true when an interaction completed (or advanced) the current task.
  onInteract(state, kind, payload, announce) {
    const stage = this.current();
    if (!stage) return false;
    if (stage.id === 'meet-mira' && kind === 'npc' && payload === 'mira') {
      this.advance(state, announce);
      return true;
    }
    if (stage.id === 'light-lanterns' && kind === 'lantern') {
      this.progress += 1;
      announce(`Lantern lit (${this.progress}/3). The street breathes again.`);
      if (this.progress >= stage.needed) this.advance(state, announce);
      return true;
    }
    if (stage.id === 'deliver-grain' && kind === 'npc' && payload === 'bram') {
      state.horseCharm = true;
      this.advance(state, announce);
      return true;
    }
    if (stage.id === 'ring-bell' && kind === 'bell') {
      this.advance(state, announce);
      return true;
    }
    if (stage.id === 'great-lantern' && kind === 'oak') {
      this.advance(state, announce);
      return true;
    }
    return false;
  }

  onCollect(state, kind, announce) {
    const stage = this.current();
    if (!stage) return;
    if (stage.id === 'gather-shards' && kind === 'shard') {
      this.progress += 1;
      announce(`Ember shard gathered (${this.progress}/5). It hums warmly.`);
      if (this.progress >= stage.needed) this.advance(state, announce);
    }
    if (stage.id === 'moonpetals' && kind === 'petal') {
      this.progress += 1;
      announce(`Moonpetal gathered (${this.progress}/4). It glows silver-blue.`);
      if (this.progress >= stage.needed) this.advance(state, announce);
    }
  }

  summaryRows() {
    return QUEST_STAGES.map((stage, i) => ({
      title: stage.title,
      place: stage.place,
      state: this.finished || i < this.stageIndex ? 'done' : i === this.stageIndex ? 'active' : 'ahead',
    }));
  }
}

export function nearestLandmarkName(x, y) {
  let best = null, bestD = Infinity;
  for (const id of ['village', 'lighthouse', 'shrine', 'windmill', 'ruins', 'observatory', 'ferry', 'bridge', 'oak']) {
    const l = landmarkById(id);
    const d = Math.hypot(l.x - x, l.y - y);
    if (d < bestD) { bestD = d; best = l; }
  }
  return bestD < 420 ? best.name : 'The open vale';
}
