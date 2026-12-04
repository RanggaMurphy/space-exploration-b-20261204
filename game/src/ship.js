// ASTRAL DRIFT — the survey vessel AURORA: thrust physics with real
// drift, fuel, cargo, shields and upgrades.

function newShip(sector) {
  return {
    name: 'AURORA',
    x: sector.station.x + 170, y: sector.station.y + 60,
    vx: 0, vy: 0, angle: -Math.PI / 2, bank: 0,
    thrusting: false, turning: 0,
    fuel: CFG.FUEL_MAX,
    shield: CFG.SHIELD_MAX,
    credits: CFG.START_CREDITS,
    cargo: { ore: 0, gas: 0, crystal: 0, bio: 0 },
    upgrades: { engine: 0, tank: 0, scanner: 0, cargo: 0, shields: 0 },
    docked: false,
    drifting: 0,      // seconds spent with no fuel and no thrust
    rescued: 0,
    scanning: false,
    scanPulse: 0,     // visual pulse timer
    surveyTarget: null,
    surveyKind: null, // 'planet' | 'rock'
    surveyTime: 0,
    invuln: 0,
  };
}

function shipFuelMax(ship) {
  return CFG.FUEL_MAX + ship.upgrades.tank * 50;
}
function shipShieldMax(ship) {
  return CFG.SHIELD_MAX + ship.upgrades.shields * CFG.SHIELD_BONUS;
}
function shipCargoMax(ship) {
  return CFG.CARGO_MAX + ship.upgrades.cargo * CFG.CARGO_BONUS;
}
function shipScanRadius(ship) {
  return CFG.SCAN_RADIUS + ship.upgrades.scanner * CFG.SCAN_RANGE_BONUS;
}
function shipThrust(ship) {
  return CFG.THRUST * (1 + ship.upgrades.engine * 0.35);
}
function shipMaxSpeed(ship) {
  return CFG.MAX_SPEED * (1 + ship.upgrades.engine * 0.18);
}
function cargoUsed(ship) {
  return ship.cargo.ore + ship.cargo.gas + ship.cargo.crystal + ship.cargo.bio;
}
function cargoFree(ship) {
  return shipCargoMax(ship) - cargoUsed(ship);
}

// Add resources, respecting the hold. Returns how much actually fit.
function addCargo(ship, gains) {
  let added = 0;
  for (const key of Object.keys(gains)) {
    const room = cargoFree(ship);
    if (room <= 0) break;
    const take = Math.min(gains[key], room);
    ship.cargo[key] += take;
    added += take;
  }
  return added;
}

// One physics step. `ctl` carries the held keys; `dt` is seconds.
function stepShip(ship, ctl, dt, sector) {
  if (ship.docked) {
    ship.vx = 0; ship.vy = 0;
    ship.thrusting = false;
    return;
  }
  const thrust = shipThrust(ship);
  const maxSpeed = shipMaxSpeed(ship);

  // Turning banks the hull: the bank angle eases toward the turn.
  let turn = 0;
  if (ctl.left) turn -= 1;
  if (ctl.right) turn += 1;
  ship.turning = turn;
  ship.angle += turn * CFG.TURN_RATE * dt;
  ship.bank += ((turn * 0.42) - ship.bank) * Math.min(1, dt * 8);

  // Thrust only burns while there is fuel to burn.
  ship.thrusting = !!ctl.thrust && ship.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    ship.fuel = Math.max(0, ship.fuel - CFG.FUEL_THRUST_BURN * dt);
  }

  // Brake kills velocity without burning fuel.
  if (ctl.brake) {
    const sp = Math.hypot(ship.vx, ship.vy);
    if (sp > 0) {
      const cut = Math.min(sp, CFG.BRAKE * dt);
      ship.vx -= (ship.vx / sp) * cut;
      ship.vy -= (ship.vy / sp) * cut;
    }
  }

  // Soft speed cap and light drag: the ship drifts, it never stops dead.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > maxSpeed) {
    ship.vx *= maxSpeed / speed;
    ship.vy *= maxSpeed / speed;
  }
  const drag = Math.max(0, 1 - CFG.DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // World edge: a soft push back, with a bump shake.
  const m = 60;
  if (ship.x < m) { ship.x = m; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > CFG.WORLD_W - m) { ship.x = CFG.WORLD_W - m; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < m) { ship.y = m; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > CFG.WORLD_H - m) { ship.y = CFG.WORLD_H - m; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Scanner burns a little fuel while it runs.
  if (ship.scanning && ship.fuel > 0) {
    ship.fuel = Math.max(0, ship.fuel - CFG.FUEL_SCAN_BURN * dt);
    ship.scanPulse += dt;
  }

  // Shields recover slowly when the ship is not under fire.
  if (ship.shield < shipShieldMax(ship)) {
    ship.shield = Math.min(shipShieldMax(ship), ship.shield + CFG.SHIELD_REGEN * dt);
  }
  if (ship.invuln > 0) ship.invuln -= dt;

  // Out of fuel and barely moving: the clock runs toward a rescue tug.
  if (ship.fuel <= 0 && !ship.thrusting) {
    ship.drifting += dt;
  } else {
    ship.drifting = 0;
  }
}

// The rescue tug: tows the ship home for a fee, refills a little fuel.
function rescueShip(ship, sector) {
  ship.x = sector.station.x + 170;
  ship.y = sector.station.y + 60;
  ship.vx = 0; ship.vy = 0;
  ship.angle = -Math.PI / 2;
  ship.fuel = CFG.FUEL_RESCUE_REFILL;
  ship.drifting = 0;
  ship.rescued += 1;
  const fee = Math.min(ship.credits, CFG.RESCUE_FEE);
  ship.credits -= fee;
  return fee;
}

// Price of one upgrade level, or null when maxed.
function upgradeCost(ship, key) {
  const track = UPGRADES[key];
  const level = ship.upgrades[key];
  if (level >= track.levels.length) return null;
  return track.levels[level];
}

// Can the ship afford this level right now?
function canAfford(ship, cost) {
  if (!cost) return false;
  if (ship.credits < cost.credits) return false;
  for (const r of ['ore', 'gas', 'crystal', 'bio']) {
    if (ship.cargo[r] < (cost[r] || 0)) return false;
  }
  return true;
}

// Pay for and apply one upgrade level. Returns true on success.
function buyUpgrade(ship, key) {
  const cost = upgradeCost(ship, key);
  if (!canAfford(ship, cost)) return false;
  ship.credits -= cost.credits;
  for (const r of ['ore', 'gas', 'crystal', 'bio']) ship.cargo[r] -= cost[r] || 0;
  ship.upgrades[key] += 1;
  if (key === 'tank') ship.fuel = shipFuelMax(ship);
  if (key === 'shields') ship.shield = shipShieldMax(ship);
  return true;
}
