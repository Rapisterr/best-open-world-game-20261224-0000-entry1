// The people and stories of Embermere Vale. NPCs wander near their homes,
// speak in character, and several of them carry the quest chain forward —
// the world feels inhabited because its tasks come from its neighbours.

export const NPCS = [
  {
    id: 'mira', name: 'Elder Mira', role: 'Keeper of the Nine Lanterns',
    home: { x: 1430, y: 1610 }, cloak: '#7a4a8c', hat: '#5a3568', skin: '#e8b48c',
    lines: [
      'The vale dims, little lantern-bearer. Nine lanterns, nine promises.',
      'Follow the golden route — the roads remember where you are needed.',
      'When the Sunken Bell rings, every lantern in the vale answers.',
    ],
  },
  {
    id: 'bram', name: 'Miller Bram', role: 'Saffron Windmill',
    home: { x: 2320, y: 1520 }, cloak: '#c07a35', hat: '#8c5a24', skin: '#d99a6c',
    lines: [
      'Mind the sails, they have opinions about hats.',
      'Grain in, flour out, and the wind does the gossiping.',
      'You rode Bramble here? That horse outruns weather.',
    ],
  },
  {
    id: 'wren', name: 'Wren', role: 'Lanternwright\'s apprentice',
    home: { x: 1620, y: 1620 }, cloak: '#3f8c7d', hat: '#2c6659', skin: '#f0c8a0',
    lines: [
      'I polished every lantern twice. Twice! For luck.',
      'Ember shards hum if you hold them near your ear. Try it.',
      'If a wisp chases you, swing your staff — they hate bright ideas.',
    ],
  },
  {
    id: 'sol', name: 'Keeper Sol', role: 'Tidewatch Lighthouse',
    home: { x: 600, y: 1980 }, cloak: '#b5543c', hat: '#7d3a28', skin: '#c98a5e',
    lines: [
      'The beam turns, the ships turn with it. Fair arrangement.',
      'Storms out at sea smell of iron and oranges. Strange, I know.',
      'The rowboat is yours whenever the water calls.',
    ],
  },
  {
    id: 'fen', name: 'Fen', role: 'Marshlight ferryman',
    home: { x: 2660, y: 2200 }, cloak: '#4a7d6a', hat: '#33594c', skin: '#e0aa80',
    lines: [
      'Moonpetals only open when the fen is glowing. Patience, traveller.',
      'The ferry crosses where the river forgets its name.',
      'Mind the reeds — the frogs here charge tolls in songs.',
    ],
  },
  {
    id: 'astra', name: 'Astra', role: 'Frostpeak astronomer',
    home: { x: 2620, y: 430 }, cloak: '#44548c', hat: '#2e3a66', skin: '#f0c8a0',
    lines: [
      'I charted a new star last night. I named it after my kettle.',
      'From up here the whole vale is one lit map. Beautiful, yes?',
      'The observatory lens sees the ruins bell. It is… waiting.',
    ],
  },
  {
    id: 'pip', name: 'Pip', role: 'Village courier (age nine)',
    home: { x: 1540, y: 1720 }, cloak: '#d9a03c', hat: '#a8762a', skin: '#e8b48c',
    lines: [
      'I can run to Stonebridge and back before lunch. Probably.',
      'Bramble the horse likes apples. And applause.',
      'Did you see the wisps? I am NOT scared of them. Much.',
    ],
  },
  {
    id: 'sable', name: 'Sable', role: 'Shrine gardener',
    home: { x: 820, y: 700 }, cloak: '#4c6a4e', hat: '#354c37', skin: '#d99a6c',
    lines: [
      'The stone foxes were here before the pines. Rude of the pines.',
      'Ember shards fall where the old light pooled. Look for the glow.',
      'Leave a flower at the shrine and the forest leaves you be.',
    ],
  },
];

export function npcById(id) {
  return NPCS.find((n) => n.id === id);
}

// Lore plaques at landmarks: pressing E near one reads its story, which also
// teaches the geography the quest chain will ask the player to cross.
export const LORE_PLAQUES = [
  { x: 1500, y: 1460, title: 'The Great Lantern Oak', text: 'Nine lanterns were hung here the winter the river froze. One for each promise the vale made to itself. When all nine burn, the Sunken Bell can be heard from the shore.' },
  { x: 520, y: 1980, title: 'Tidewatch Lighthouse', text: 'Built from a ship that refused to sink. Keeper Sol swears the beam once guided a whale home, and the whale left a thank-you note in barnacles.' },
  { x: 760, y: 560, title: 'Pinehollow Shrine', text: 'Two stone foxes face the sunrise. Travellers leave flowers; the forest, in return, leaves the road where it was.' },
  { x: 2350, y: 1380, title: 'Saffron Windmill', text: 'The sails turn even on windless days, very slowly, as if remembering. Bram insists this is normal and changes the subject.' },
  { x: 3050, y: 760, title: 'Sunken Bell Ruins', text: 'A temple that slid, politely, into the hillside a century ago. Its bell hangs below the waterline of a flooded hall, and still rings true.' },
  { x: 2650, y: 300, title: 'Frostpeak Observatory', text: 'Astra\'s telescope was ground from a fallen star and three jars of patience. On clear nights it shows the vale its own reflection, lit.' },
  { x: 2700, y: 2080, title: 'Marshlight Ferry', text: 'The ferry rope is braided with moonpetal stems. Fen says the fen glows brighter for passengers who hum.' },
  { x: 1950, y: 1020, title: 'Stonebridge', text: 'Every stone was carried here by someone who owed the river a favour. The river considers the debt settled, mostly.' },
];

// Collectibles that reward leaving the road: ember shards in the forest,
// moonpetals in the fen, and star-coins hidden across the whole vale.
export const EMBER_SHARDS = [
  { x: 640, y: 480 }, { x: 900, y: 520 }, { x: 700, y: 860 },
  { x: 1020, y: 760 }, { x: 560, y: 980 }, { x: 1120, y: 420 },
];
export const MOONPETALS = [
  { x: 2520, y: 2050 }, { x: 2820, y: 2280 }, { x: 3050, y: 2100 },
  { x: 2620, y: 2380 }, { x: 3180, y: 2320 },
];
export const STAR_COINS = [
  [1050, 1750], [1250, 1200], [1750, 900], [2150, 620], [2900, 560],
  [3250, 1150], [3000, 1600], [2200, 1950], [1750, 2150], [950, 2250],
  [480, 1450], [1350, 650], [2480, 1080], [3350, 1900], [1900, 420],
].map(([x, y], i) => ({ id: i, x, y }));

export const TREASURE_CHESTS = [
  { x: 480, y: 1680, coins: 12, label: 'a sailor\'s chest' },
  { x: 3220, y: 640, coins: 18, label: 'a hill cache' },
  { x: 1180, y: 330, coins: 15, label: 'a fox-den cache' },
];

// The three village lanterns of the second task, placed so the player learns
// the village streets before the road takes them further.
export const VILLAGE_LANTERNS = [
  { x: 1380, y: 1490, name: 'North lantern' },
  { x: 1640, y: 1680, name: 'Inn lantern' },
  { x: 1440, y: 1810, name: 'Bakery lantern' },
];
