// ASTRAL DRIFT — configuration: every tunable number lives here so the
// rest of the game reads plain values instead of magic constants.

const CFG = {
  // World and view.
  WORLD_W: 6400,
  WORLD_H: 4200,
  VIEW_W: 1280,
  VIEW_H: 800,
  SEED: 20261204,

  // Ship physics (pixels, seconds, radians).
  THRUST: 150,          // base acceleration while thrusting
  TURN_RATE: 3.4,       // radians per second
  MAX_SPEED: 340,       // soft cap, raised by engine upgrades
  DRAG: 0.10,           // gentle damping so drift decays slowly
  BRAKE: 220,           // deceleration while braking

  // Fuel.
  FUEL_MAX: 100,
  FUEL_THRUST_BURN: 2.1,   // per second at full thrust
  FUEL_SCAN_BURN: 1.1,     // per second while the scanner runs
  FUEL_RESCUE_REFILL: 25,  // what the tug leaves in the tank
  RESCUE_FEE: 15,          // credits the tug charges
  RESCUE_DELAY: 6,         // seconds adrift with no fuel before rescue

  // Scanner and survey.
  SCAN_RADIUS: 420,        // base scanner reach
  SCAN_RANGE_BONUS: 170,   // per scanner level
  SURVEY_RANGE: 250,       // extra reach beyond a planet's radius
  SURVEY_TIME: 4.0,        // seconds of holding survey to finish a world
  MINE_TIME: 1.6,          // seconds of holding survey on one rock

  // Cargo and economy.
  CARGO_MAX: 60,
  CARGO_BONUS: 40,         // per cargo level
  PRICE: { ore: 3, gas: 5, crystal: 12, bio: 20 },
  REFUEL_PRICE: 1,         // credits per unit of fuel
  START_CREDITS: 25,

  // Shields.
  SHIELD_MAX: 50,
  SHIELD_BONUS: 40,        // per shield level
  SHIELD_REGEN: 1.5,       // per second, only while docked or idle
  FLARE_DRAIN: 4,          // shield per second during a solar flare

  // Time: one sol is 90 real seconds.
  SOL_SECONDS: 90,

  // Solar flare cycle.
  FLARE_PERIOD: 80,        // seconds between flares
  FLARE_WARN: 8,           // warning seconds before a flare starts
  FLARE_LENGTH: 12,        // seconds a flare lasts

  // Camera.
  CAM_EASE: 4.5,           // how fast the camera catches the ship
  CAM_LOOKAHEAD: 0.35,     // fraction of velocity added ahead
  ZOOM_MIN: 0.82,          // zoomed out at top speed
  ZOOM_MAX: 1.0,

  // Colours.
  COL: {
    bg0: '#04081a',
    bg1: '#0a1230',
    hud: '#d7ecff',
    hudDim: '#8fb4d8',
    gold: '#ffc94d',
    cyan: '#54e0ff',
    green: '#7dff9a',
    red: '#ff5d6c',
    panel: 'rgba(8, 18, 44, 0.92)',
    panelEdge: '#2c4a72',
  },
};

// Upgrade tracks: three levels each, bought at Port Meridian with
// credits plus resources. Cost and effect grow with the level.
const UPGRADES = {
  engine: {
    name: 'Engine', icon: '▲',
    desc: 'Stronger thrust, higher top speed.',
    levels: [
      { credits: 40, ore: 5, gas: 0, crystal: 0, bio: 0 },
      { credits: 90, ore: 10, gas: 4, crystal: 0, bio: 0 },
      { credits: 160, ore: 15, gas: 8, crystal: 0, bio: 0 },
    ],
  },
  tank: {
    name: 'Fuel Tank', icon: '▮',
    desc: 'Bigger tank, longer legs between refuels.',
    levels: [
      { credits: 35, ore: 4, gas: 0, crystal: 0, bio: 0 },
      { credits: 80, ore: 8, gas: 0, crystal: 0, bio: 0 },
      { credits: 140, ore: 12, gas: 4, crystal: 0, bio: 0 },
    ],
  },
  scanner: {
    name: 'Scanner', icon: '◎',
    desc: 'Longer scan reach, finds hidden things sooner.',
    levels: [
      { credits: 45, ore: 0, gas: 0, crystal: 4, bio: 0 },
      { credits: 100, ore: 0, gas: 0, crystal: 8, bio: 0 },
      { credits: 170, ore: 0, gas: 4, crystal: 12, bio: 0 },
    ],
  },
  cargo: {
    name: 'Cargo Hold', icon: '▦',
    desc: 'Carry more before you must sell.',
    levels: [
      { credits: 30, ore: 6, gas: 0, crystal: 0, bio: 0 },
      { credits: 70, ore: 10, gas: 4, crystal: 0, bio: 0 },
      { credits: 130, ore: 14, gas: 6, crystal: 0, bio: 0 },
    ],
  },
  shields: {
    name: 'Shields', icon: '⬢',
    desc: 'More shield, faster recovery, flare-proof.',
    levels: [
      { credits: 50, ore: 0, gas: 0, crystal: 5, bio: 0 },
      { credits: 110, ore: 0, gas: 0, crystal: 10, bio: 0 },
      { credits: 180, ore: 0, gas: 0, crystal: 14, bio: 6 },
    ],
  },
};
