// The fish of Emberlake: 14 original species across five rarity tiers,
// plus the tackle-shop upgrade tracks. Colours drive the procedural fish art.
export const RARITY = [
  { name: 'Common',    color: '#cfd8dc', stars: 1, weight: 100 },
  { name: 'Uncommon',  color: '#7fe0a8', stars: 2, weight: 46 },
  { name: 'Rare',      color: '#6fc3ff', stars: 3, weight: 18 },
  { name: 'Epic',      color: '#c792ff', stars: 4, weight: 6 },
  { name: 'Legendary', color: '#ffd166', stars: 5, weight: 1.6 },
];

// zone: 0 shallows, 1 mid-water, 2 deep channel (far casts reach deeper fish)
// fight: how hard it pulls during the reel-in. value: coins per kilogram-ish.
export const SPECIES = [
  { id: 'minnow',   name: 'Pebble Minnow',     rarity: 0, zone: 0, kg: [0.08, 0.4],  value: 26,  fight: 0.25, len: 0.55,
    body: '#9fb4c0', belly: '#e8f1f4', fin: '#7d97a6', pattern: 'plain',   accent: '#5d7c8c' },
  { id: 'sunperch', name: 'Sunperch',          rarity: 0, zone: 0, kg: [0.2, 0.9],   value: 34,  fight: 0.35, len: 0.7,
    body: '#f2a541', belly: '#ffe3ae', fin: '#d97b29', pattern: 'stripes', accent: '#b45a1b' },
  { id: 'dace',     name: 'Reed Dace',         rarity: 0, zone: 0, kg: [0.15, 0.7],  value: 30,  fight: 0.3,  len: 0.75,
    body: '#8fae7a', belly: '#eef3d8', fin: '#6d8c57', pattern: 'spots',   accent: '#4c6b3a' },
  { id: 'mudcat',   name: 'Mudcat',            rarity: 0, zone: 1, kg: [0.5, 2.2],   value: 22,  fight: 0.55, len: 0.95,
    body: '#6b5b73', belly: '#cbb8c9', fin: '#4e4059', pattern: 'plain',   accent: '#3a2f45', whiskers: true },
  { id: 'trout',    name: 'Copperfin Trout',   rarity: 1, zone: 1, kg: [0.6, 2.6],   value: 42,  fight: 0.65, len: 1.0,
    body: '#c97b4a', belly: '#f7ddc0', fin: '#a85a2e', pattern: 'spots',   accent: '#7c3f1d' },
  { id: 'eel',      name: 'Velvet Eel',        rarity: 1, zone: 1, kg: [0.4, 1.8],   value: 55,  fight: 0.7,  len: 1.35,
    body: '#3e6b6f', belly: '#bfe0d8', fin: '#2c4f55', pattern: 'plain',   accent: '#1e3a40', eel: true },
  { id: 'carp',     name: 'Glass Carp',        rarity: 1, zone: 0, kg: [0.8, 3.4],   value: 38,  fight: 0.6,  len: 1.05,
    body: '#d9c27a', belly: '#fbf0cd', fin: '#b89a4e', pattern: 'scales',  accent: '#96762f' },
  { id: 'pike',     name: 'Lantern Pike',      rarity: 1, zone: 2, kg: [1.0, 4.2],   value: 48,  fight: 0.85, len: 1.3,
    body: '#4e7d5a', belly: '#e6f0c8', fin: '#37593f', pattern: 'spots',   accent: '#ffd166', pike: true },
  { id: 'salmon',   name: 'Aurora Salmon',     rarity: 2, zone: 2, kg: [1.5, 5.5],   value: 74,  fight: 1.0,  len: 1.25,
    body: '#e88ca0', belly: '#ffe0e6', fin: '#b84a68', pattern: 'stripes', accent: '#9c4a6b' },
  { id: 'sturgeon', name: 'Moonlace Sturgeon', rarity: 2, zone: 2, kg: [3.0, 9.0],   value: 66,  fight: 1.1,  len: 1.5,
    body: '#7d8fb0', belly: '#e3ebf7', fin: '#5a6c8c', pattern: 'scales',  accent: '#f4f7ff' },
  { id: 'obsidian', name: 'Obsidian Catfish',  rarity: 2, zone: 1, kg: [2.0, 7.0],   value: 70,  fight: 1.05, len: 1.3,
    body: '#2e2a3d', belly: '#8d84a8', fin: '#1d1a29', pattern: 'glow',    accent: '#ff9e5e', whiskers: true },
  { id: 'koi',      name: 'Golden Ember Koi',  rarity: 3, zone: 1, kg: [1.2, 4.0],   value: 150, fight: 1.15, len: 1.2,
    body: '#ffb703', belly: '#fff3c4', fin: '#fb8500', pattern: 'spots',   accent: '#e63946' },
  { id: 'serpent',  name: 'Starfall Serpent',  rarity: 3, zone: 2, kg: [2.5, 8.0],   value: 165, fight: 1.35, len: 1.7,
    body: '#4a3aff', belly: '#cfc8ff', fin: '#2d1fb8', pattern: 'glow',    accent: '#ffe66d', eel: true },
  { id: 'leviathan', name: 'The Dusk Leviathan', rarity: 4, zone: 2, kg: [8.0, 22.0], value: 190, fight: 1.6,  len: 1.9,
    body: '#5e2b97', belly: '#e6ccff', fin: '#3d1a66', pattern: 'glow',    accent: '#ffb703', whiskers: true },
];

// Pick a species for a bite: cast distance opens deeper zones, bait tilts rarity.
export function rollSpecies(rng, zone, baitTier) {
  const pool = SPECIES.filter((s) => s.zone <= zone);
  let total = 0;
  const weights = pool.map((s) => {
    let w = RARITY[s.rarity].weight;
    w *= Math.pow(1 + baitTier * 0.55, s.rarity);          // better bait, rarer fish
    if (s.zone === zone) w *= 1.7;                          // home water advantage
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= weights[i];
    if (r <= 0) return pool[i];
  }
  return pool[0];
}

export function rollCatch(rng, species) {
  const [lo, hi] = species.kg;
  const kg = lo + Math.pow(rng(), 1.6) * (hi - lo);         // big ones are rare
  const value = Math.max(3, Math.round(species.value * kg * (0.9 + rng() * 0.25)));
  return { species, kg, value };
}

// Tackle shop: three upgrade tracks, four tiers each.
export const UPGRADES = [
  { id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Willow Rod',    cost: 0,   desc: 'A bendy branch and hope.' },
      { name: 'Carbon Rod',    cost: 70,  desc: 'Farther casts, faster reels.' },
      { name: 'Emberglass Rod', cost: 180, desc: 'Dreamy, effortless reels.' },
      { name: 'Starfall Rod',  cost: 420, desc: 'Forged from a fallen star.' },
    ] },
  { id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Cotton Line',   cost: 0,   desc: 'Snaps if you look at it.' },
      { name: 'Braided Line',  cost: 60,  desc: 'Forgives a heavy hand.' },
      { name: 'Silksteel Line', cost: 160, desc: 'Holds through surges.' },
      { name: 'Moonthread Line', cost: 380, desc: 'Nearly unbreakable.' },
    ] },
  { id: 'bait', name: 'Bait', icon: 'bait',
    tiers: [
      { name: 'Garden Worms',  cost: 0,   desc: 'The classics. Slow, humble.' },
      { name: 'Glow Grubs',    cost: 55,  desc: 'Bites come quicker.' },
      { name: 'Ember Lure',    cost: 150, desc: 'Rare fish take notice.' },
      { name: 'Royal Feast',   cost: 340, desc: 'Legends queue for this.' },
    ] },
];
export const LANTERN_COST = 45;   // +25 seconds of daylight
export const LANTERN_SECONDS = 25;
