// Deep Drift — Star Chart Expedition: tuning constants and content tables.
// Everything the other modules need to agree on lives here: world size,
// sector definitions, planet flavour, and the refit upgrade pool.

export const WORLD_W = 2600;
export const WORLD_H = 1700;

export const START_FUEL = 100;
export const START_HULL = 100;
export const START_CREDITS = 0;

export const SCAN_SECONDS = 2.4;      // hold-E time to chart one planet
export const SCAN_RANGE_PAD = 110;    // scan works within planet radius + this
export const CORE_FUEL = 18;          // fuel restored per data core
export const CORE_CREDITS = 25;       // credits per data core
export const PLANET_CREDITS = 60;     // credits per charted planet
export const ASTEROID_DAMAGE = 12;    // hull lost per asteroid hit

export const SECTORS = [
  {
    name: "Sector 1 — Verdant Reach",
    planets: 4,
    requiredScans: 3,
    cores: 6,
    asteroids: 7,
    hue: 150,
  },
  {
    name: "Sector 2 — Ember Drift",
    planets: 5,
    requiredScans: 4,
    cores: 7,
    asteroids: 11,
    hue: 18,
  },
  {
    name: "Sector 3 — The Hollow Deep",
    planets: 6,
    requiredScans: 5,
    cores: 8,
    asteroids: 15,
    hue: 265,
  },
];

export const PLANET_NAMES = [
  "Thale", "Ondine", "Kestrel Minor", "Vesper", "Tallow", "Mireille",
  "Cinderfall", "Halcyon", "Rook", "Sable Verge", "Iona", "Pell",
  "Umbral", "Fenn", "Orison", "Caldera", "Lumen", "Tarn",
];

export const PLANET_TYPES = [
  { kind: "ocean world", note: "tidal charts logged; rich in volatiles" },
  { kind: "desert world", note: "dune seas mapped; ore traces found" },
  { kind: "ice world", note: "subglacial ocean pinged; clean water ice" },
  { kind: "jungle world", note: "canopy biosignatures confirmed" },
  { kind: "volcanic world", note: "lava tubes charted; geothermal vents" },
  { kind: "barren rock", note: "regolith sampled; nothing but silence" },
  { kind: "gas giant", note: "storm bands timed; helium-3 skim viable" },
  { kind: "ringed world", note: "ring shepherds catalogued; safe lane found" },
];

export const UPGRADES = [
  { id: "tank", name: "Aux Fuel Tank", desc: "+40 max fuel and refuel to full." },
  { id: "plating", name: "Hull Plating", desc: "+30 max hull and repair 40 hull now." },
  { id: "scanner", name: "Fast Scanner", desc: "Planet scans finish 40% faster." },
  { id: "scoop", name: "Core Scoop", desc: "Data cores pay 50% more credits." },
  { id: "thruster", name: "Ion Thrusters", desc: "+25% thrust, 20% less fuel burn." },
  { id: "deflector", name: "Deflector Field", desc: "Asteroid hits deal half damage." },
  { id: "nav", name: "Survey Nav", desc: "Uncharted planets show on the minimap." },
  { id: "recycler", name: "Fuel Recycler", desc: "Charting a planet restores 12 fuel." },
];
