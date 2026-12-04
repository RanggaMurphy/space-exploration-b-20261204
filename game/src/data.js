// ASTRAL DRIFT — data: resources, worlds and missions. No logic here,
// only the facts the rest of the game reads.

const RESOURCES = {
  ore:     { name: 'Ore',     color: '#c9a06a', icon: '◆', desc: 'Common metal. Hull and engine work.' },
  gas:     { name: 'Gas',     color: '#7dd8ff', icon: '●', desc: 'Volatile gas. Advanced thrusters.' },
  crystal: { name: 'Crystal', color: '#c07dff', icon: '✦', desc: 'Rare lattice. Scanners and shields.' },
  bio:     { name: 'Bio',     color: '#7dff9a', icon: '❖', desc: 'Living samples. The flagship needs them.' },
};

// Ten distinct worlds. Each carries its own look, its resource mix, its
// hazard and the value surveying it adds to the sector chart.
const PLANET_TYPES = {
  lava:    { label: 'Lava World',    hazard: 'Heat',       base: '#ff5a2a', deep: '#7a1600', atmo: '#ff9a3d', glow: '#ff6a2a' },
  ice:     { label: 'Ice World',     hazard: 'Deep Cold',  base: '#cfe9ff', deep: '#4d7ea8', atmo: '#a8d8ff', glow: '#9fd4ff' },
  jungle:  { label: 'Jungle World',  hazard: 'Spores',     base: '#3fae5a', deep: '#0e4d24', atmo: '#8dffb0', glow: '#4ddb7a' },
  desert:  { label: 'Desert World',  hazard: 'Dust Storm', base: '#e0b96a', deep: '#8a5f1e', atmo: '#ffe1a0', glow: '#e8c268' },
  gasgiant:{ label: 'Gas Giant',     hazard: 'Storms',     base: '#e8a56a', deep: '#7a4a1e', atmo: '#ffd9a0', glow: '#f0b070' },
  ocean:   { label: 'Ocean World',   hazard: 'Pressure',   base: '#2a7fd8', deep: '#062a55', atmo: '#7dc4ff', glow: '#3f9dff' },
  toxic:   { label: 'Toxic World',   hazard: 'Acid Rain',  base: '#9ad84d', deep: '#3d5a0e', atmo: '#d8ff7d', glow: '#a8e84d' },
  crystal: { label: 'Crystal World', hazard: 'Radiation',  base: '#c07dff', deep: '#3d1470', atmo: '#e0b3ff', glow: '#b46bff' },
  ringed:  { label: 'Ringed World',  hazard: 'Debris',     base: '#d8b48a', deep: '#6a4a22', atmo: '#ffe8c0', glow: '#e0c090' },
  dead:    { label: 'Dead World',    hazard: 'None',       base: '#8a8f9a', deep: '#2e3138', atmo: '#b9bec8', glow: '#9aa0ad' },
};

// name, type, resource yield on survey, survey points. Positions are
// placed by world.js on a ring around Port Meridian, seeded.
const PLANET_DEFS = [
  { name: 'Pyrrhos',   type: 'lava',     yield: { ore: 18, gas: 4,  crystal: 2,  bio: 0 } },
  { name: 'Glaciem',   type: 'ice',      yield: { ore: 6,  gas: 10, crystal: 4,  bio: 2 } },
  { name: 'Verdania',  type: 'jungle',   yield: { ore: 4,  gas: 4,  crystal: 2,  bio: 14 } },
  { name: 'Aridus',    type: 'desert',   yield: { ore: 14, gas: 6,  crystal: 2,  bio: 1 } },
  { name: 'Halcyon',   type: 'gasgiant', yield: { ore: 2,  gas: 22, crystal: 3,  bio: 0 }, rings: true },
  { name: 'Thalassa',  type: 'ocean',    yield: { ore: 5,  gas: 8,  crystal: 3,  bio: 10 } },
  { name: 'Vexis',     type: 'toxic',    yield: { ore: 8,  gas: 6,  crystal: 8,  bio: 3 } },
  { name: 'Crystalla', type: 'crystal',  yield: { ore: 4,  gas: 2,  crystal: 18, bio: 1 } },
  { name: 'Aurelia',   type: 'ringed',   yield: { ore: 10, gas: 10, crystal: 6,  bio: 2 }, rings: true },
  { name: 'Morvain',   type: 'dead',     yield: { ore: 12, gas: 2,  crystal: 6,  bio: 0 } },
];

// Mission board. Each mission names its own goal; missions.js checks
// them. Rewards pay in credits and resources.
const MISSION_DEFS = [
  {
    id: 'first-light', title: 'First Light', giver: 'Port Meridian',
    text: 'Survey any one world and bring its data home.',
    goal: 'Survey 1 planet',
    reward: { credits: 30, ore: 0, gas: 0, crystal: 0, bio: 0 },
  },
  {
    id: 'ore-haul', title: 'Ore Haul', giver: 'Meridian Foundry',
    text: 'Deliver 25 Ore to the station foundry (sell it at the dock).',
    goal: 'Sell 25 Ore in total',
    reward: { credits: 40, ore: 0, gas: 5, crystal: 0, bio: 0 },
  },
  {
    id: 'lost-probe', title: 'The Lost Probe', giver: 'Survey Corps',
    text: 'A probe went silent in the outer dark. Scan deep space until you find it.',
    goal: 'Find the lost probe',
    reward: { credits: 50, ore: 0, gas: 0, crystal: 8, bio: 0 },
  },
  {
    id: 'far-rim', title: 'Chart the Far Rim', giver: 'Survey Corps',
    text: 'Survey the farthest world from Port Meridian — Morvain, the dead world.',
    goal: 'Survey Morvain',
    reward: { credits: 60, ore: 0, gas: 0, crystal: 0, bio: 0 },
  },
  {
    id: 'crystal-harvest', title: 'Crystal Harvest', giver: 'Meridian Labs',
    text: 'Bring back 10 Crystal for the new scanner array.',
    goal: 'Hold 10 Crystal at once',
    reward: { credits: 70, ore: 0, gas: 0, crystal: 0, bio: 5 },
  },
  {
    id: 'flagship', title: 'Chart the Veyr', giver: 'Survey Corps',
    text: 'Survey all ten worlds and return to Port Meridian carrying 5 Bio samples. Complete the chart.',
    goal: 'Survey 10/10 worlds, carry 5 Bio',
    reward: { credits: 150, ore: 0, gas: 0, crystal: 0, bio: 0 },
  },
];

// Flavour lines the discovery log and toasts can draw on.
const FLAVOUR = {
  surveyDone: [
    'Survey complete. Data logged to the chart.',
    'World charted. The sector map grows clearer.',
    'Survey done — another world in the book.',
  ],
  salvage: 'Salvage secured from the derelict.',
  probe: 'Probe recovered. Its black box is intact.',
  cache: 'Hidden cache found by the scanner.',
  wormhole: 'Wormhole transit complete. That was… fast.',
  flareWarn: 'SOLAR FLARE INBOUND — shields up, pilot.',
  flareEnd: 'Flare passed. Skies are quiet again.',
};
