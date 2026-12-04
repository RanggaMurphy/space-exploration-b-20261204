// ASTRAL DRIFT — bootstrap and the game loop. The loop owns the clock,
// the camera, scanning, surveying, anomalies, solar flares and the
// rescue tug; the other files own their own systems.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const G = {
  mode: 'title',           // title | play | station | paused
  time: 0,                 // seconds since launch (drives sol clock)
  sol: 1,
  clockText: '00:00',
  sector: buildSector(),
  ship: null,
  particles: newParticles(),
  audio: newAudio(),
  input: newInput(),
  missions: newMissions(),
  stats: { oreSold: 0, scanned: 0, surveyed: 0, salvaged: 0 },
  flags: { probeFound: false, campaignDone: false },
  flare: { state: 'idle', timer: CFG.FLARE_PERIOD },
  cam: { x: 0, y: 0, zoom: 1, shakeX: 0, shakeY: 0, shake: 0 },
  ctx: ctx,
  minimapCtx: document.getElementById('minimap').getContext('2d'),
  scanTick: 0,
  ringTick: 0,
};

G.ship = newShip(G.sector);
G.cam.x = G.ship.x;
G.cam.y = G.ship.y;

bindInput(G.input, canvas);
initUI(G);
logDiscovery(G, 'CHART', 'Welcome aboard the AURORA. Chart the Veyr Sector.');
logDiscovery(G, 'CHART', 'Port Meridian is home. Fly out, scan worlds, survey them, come back rich.');

// ---- Starting and restarting ----

function startGame() {
  audioUnlock(G.audio);
  $('title-screen').classList.add('hidden');
  G.mode = 'play';
  logDiscovery(G, 'CHART', 'Launch! The Veyr Sector awaits.');
}

function restartGame() {
  G.sector = buildSector();
  G.ship = newShip(G.sector);
  G.missions = newMissions();
  G.stats = { oreSold: 0, scanned: 0, surveyed: 0, salvaged: 0 };
  G.flags = { probeFound: false, campaignDone: false };
  G.flare = { state: 'idle', timer: CFG.FLARE_PERIOD };
  G.time = 0;
  G.particles = newParticles();
  G.cam.x = G.ship.x; G.cam.y = G.ship.y;
  $('log-list').innerHTML = '';
  $('pause-screen').classList.add('hidden');
  $('station-panel').classList.add('hidden');
  G.mode = 'play';
  logDiscovery(G, 'CHART', 'New survey run. The Veyr Sector awaits.');
}

// ---- Interaction: scanning, surveying, anomalies ----

function doScan(dt) {
  const ship = G.ship;
  const radius = shipScanRadius(ship);
  G.scanTick += dt;
  G.ringTick += dt;
  if (G.ringTick > 0.55) {
    G.ringTick = 0;
    spawnRing(G.particles, ship.x, ship.y, '#54e0ff', radius, 1.1);
  }
  if (G.scanTick < 0.35) return;
  G.scanTick = 0;
  let found = false;
  for (const p of G.sector.planets) {
    if (p.scanned) continue;
    if (sectorDistance(ship.x, ship.y, p.x, p.y) - p.radius <= radius) {
      p.scanned = true;
      G.stats.scanned += 1;
      found = true;
      logDiscovery(G, 'SCAN', 'Scanned ' + p.name + ' — ' + p.typeDef.label +
        ' (Ore ' + p.yield.ore + ', Gas ' + p.yield.gas + ', Crystal ' + p.yield.crystal + ', Bio ' + p.yield.bio + ').');
      burst(G.particles, p.x, p.y, '#54e0ff', 14, 90, 0.9);
    }
  }
  for (const a of G.sector.anomalies) {
    if (a.found) continue;
    if (sectorDistance(ship.x, ship.y, a.x, a.y) <= radius) {
      a.found = true;
      found = true;
      if (a.kind === 'probe') {
        G.flags.probeFound = true;
        logDiscovery(G, 'SCAN', 'Scanner caught a faint signal — the lost probe!');
        toast(G, 'Signal found: the lost probe!');
      } else {
        logDiscovery(G, 'SCAN', 'Scanner found a hidden ' + a.name.toLowerCase() + '.');
        toast(G, 'Hidden ' + a.name + ' found!');
      }
      burst(G.particles, a.x, a.y, '#7dff9a', 12, 80, 0.9);
    }
  }
  if (found) SFX.scan(G.audio);
}

function doSurvey(dt) {
  const ship = G.ship;
  // A scanned world in reach takes priority over a rock.
  let planet = null, bestD = Infinity;
  for (const p of G.sector.planets) {
    const d = sectorDistance(ship.x, ship.y, p.x, p.y) - p.radius;
    if (d < bestD) { bestD = d; planet = p; }
  }
  const inRangePlanet = planet && planet.scanned && !planet.surveyed && bestD <= CFG.SURVEY_RANGE;
  const rock = !inRangePlanet
    ? nearestRock(G.sector, ship.x, ship.y, 170) : null;

  if (inRangePlanet) {
    if (ship.surveyTarget !== planet || ship.surveyKind !== 'planet') {
      ship.surveyTarget = planet; ship.surveyKind = 'planet'; ship.surveyTime = 0;
    }
    ship.surveyTime += dt;
    if (Math.random() < dt * 14) {
      spawnParticle(G.particles,
        planet.x + (Math.random() - 0.5) * planet.radius,
        planet.y + (Math.random() - 0.5) * planet.radius,
        (Math.random() - 0.5) * 40, -30 - Math.random() * 30,
        0.8, 2.2, '#7dff9a');
    }
    if (ship.surveyTime >= CFG.SURVEY_TIME) {
      planet.surveyed = true;
      G.stats.surveyed += 1;
      ship.surveyTarget = null; ship.surveyKind = null; ship.surveyTime = 0;
      const got = addCargo(ship, planet.yield);
      const label = Object.keys(planet.yield).filter((r) => planet.yield[r] > 0)
        .map((r) => '+' + planet.yield[r] + ' ' + RESOURCES[r].name).join(' ');
      floatText(G.particles, planet.x, planet.y - planet.radius - 10, label, CFG.COL.gold);
      burst(G.particles, planet.x, planet.y, '#ffc94d', 26, 140, 1.1);
      const line = FLAVOUR.surveyDone[Math.floor(Math.random() * FLAVOUR.surveyDone.length)];
      logDiscovery(G, 'SURVEY', planet.name + ' surveyed. ' + line + ' ' + label + '.');
      toast(G, planet.name + ' surveyed! ' + label);
      SFX.survey(G.audio);
      if (got < Object.values(planet.yield).reduce((a, b) => a + b, 0)) {
        toast(G, 'Cargo hold full — some resources left behind.');
      }
      checkMissions(G);
    }
    return;
  }
  if (rock) {
    if (ship.surveyTarget !== rock || ship.surveyKind !== 'rock') {
      ship.surveyTarget = rock; ship.surveyKind = 'rock'; ship.surveyTime = 0;
    }
    ship.surveyTime += dt;
    if (Math.random() < dt * 16) {
      spawnParticle(G.particles, rock.x + (Math.random() - 0.5) * 20, rock.y + (Math.random() - 0.5) * 20,
        (Math.random() - 0.5) * 60, (Math.random() - 0.5) * 60, 0.6, 2, '#ffc94d');
    }
    if (ship.surveyTime >= CFG.MINE_TIME) {
      rock.mined = true;
      ship.surveyTarget = null; ship.surveyKind = null; ship.surveyTime = 0;
      addCargo(ship, { ore: rock.ore });
      floatText(G.particles, rock.x, rock.y - 20, '+' + rock.ore + ' Ore', '#c9a06a');
      burst(G.particles, rock.x, rock.y, '#c9a06a', 16, 110, 0.9);
      logDiscovery(G, 'MINE', 'Mined an asteroid: +' + rock.ore + ' Ore.');
      SFX.pickup(G.audio);
      checkMissions(G);
    }
    return;
  }
  ship.surveyTarget = null; ship.surveyKind = null; ship.surveyTime = 0;
}

function doInteract() {
  const ship = G.ship;
  const st = G.sector.station;
  if (sectorDistance(ship.x, ship.y, st.x, st.y) < 260) { openStation(G); return; }
  const a = nearestAnomaly(G.sector, ship.x, ship.y, 220);
  if (!a) { toast(G, 'Nothing to interact with here.'); return; }
  if (a.kind === 'derelict') {
    a.used = true;
    G.stats.salvaged += 1;
    addCargo(ship, { ore: 8, gas: 4, crystal: 3 });
    floatText(G.particles, a.x, a.y - 30, '+8 Ore · +4 Gas · +3 Crystal', CFG.COL.gold);
    burst(G.particles, a.x, a.y, '#ffc94d', 22, 120, 1.0);
    logDiscovery(G, 'SALVAGE', FLAVOUR.salvage + ' +8 Ore, +4 Gas, +3 Crystal.');
    SFX.pickup(G.audio);
  } else if (a.kind === 'probe') {
    a.used = true;
    addCargo(ship, { crystal: 6 });
    logDiscovery(G, 'PROBE', FLAVOUR.probe + ' +6 Crystal.');
    toast(G, FLAVOUR.probe);
    SFX.survey(G.audio);
    checkMissions(G);
  } else if (a.kind === 'cache') {
    a.used = true;
    const label = Object.keys(a.loot).map((r) => '+' + a.loot[r] + ' ' + RESOURCES[r].name).join(' ');
    addCargo(ship, a.loot);
    floatText(G.particles, a.x, a.y - 30, label, CFG.COL.green);
    logDiscovery(G, 'CACHE', FLAVOUR.cache + ' ' + label + '.');
    SFX.pickup(G.audio);
    checkMissions(G);
  } else if (a.kind === 'wormhole') {
    const tx = 400 + Math.random() * (CFG.WORLD_W - 800);
    const ty = 400 + Math.random() * (CFG.WORLD_H - 800);
    burst(G.particles, ship.x, ship.y, '#c07dff', 30, 200, 1.0);
    ship.x = tx; ship.y = ty;
    ship.vx = 0; ship.vy = 0;
    ship.shield = Math.max(0, ship.shield - 10);
    G.cam.x = tx; G.cam.y = ty;
    burst(G.particles, ship.x, ship.y, '#c07dff', 30, 200, 1.0);
    logDiscovery(G, 'WORMHOLE', FLAVOUR.wormhole);
    SFX.wormhole(G.audio);
    G.cam.shake = 9;
  }
  checkMissions(G);
}

// ---- Solar flares ----

function stepFlare(dt) {
  const f = G.flare;
  if (f.state === 'idle') {
    f.timer -= dt;
    if (f.timer <= 0) { f.state = 'warn'; f.timer = CFG.FLARE_WARN; toast(G, FLAVOUR.flareWarn); SFX.alarm(G.audio); }
  } else if (f.state === 'warn') {
    f.timer -= dt;
    if (f.timer <= 0) { f.state = 'active'; f.timer = CFG.FLARE_LENGTH; }
  } else {
    f.timer -= dt;
    const ship = G.ship;
    if (!ship.docked) {
      if (ship.shield > 0) ship.shield = Math.max(0, ship.shield - CFG.FLARE_DRAIN * dt);
      else ship.fuel = Math.max(0, ship.fuel - 1.0 * dt);
    }
    if (f.timer <= 0) {
      f.state = 'idle'; f.timer = CFG.FLARE_PERIOD;
      logDiscovery(G, 'FLARE', FLAVOUR.flareEnd);
      toast(G, FLAVOUR.flareEnd);
    }
  }
}

// ---- Camera ----

function stepCamera(dt) {
  const ship = G.ship;
  const cam = G.cam;
  const tx = ship.x + ship.vx * CFG.CAM_LOOKAHEAD;
  const ty = ship.y + ship.vy * CFG.CAM_LOOKAHEAD;
  const k = 1 - Math.exp(-CFG.CAM_EASE * dt);
  cam.x += (tx - cam.x) * k;
  cam.y += (ty - cam.y) * k;
  const speed = Math.hypot(ship.vx, ship.vy);
  const targetZoom = CFG.ZOOM_MAX - (CFG.ZOOM_MAX - CFG.ZOOM_MIN) * Math.min(1, speed / shipMaxSpeed(ship));
  cam.zoom += (targetZoom - cam.zoom) * Math.min(1, dt * 2.5);
  if (cam.shake > 0) {
    cam.shake = Math.max(0, cam.shake - dt * 26);
    cam.shakeX = (Math.random() - 0.5) * cam.shake;
    cam.shakeY = (Math.random() - 0.5) * cam.shake;
  } else {
    cam.shakeX = 0; cam.shakeY = 0;
  }
}

// ---- Main loop ----

let lastTs = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;

  if (G.mode === 'play') {
    G.time += dt;
    // Defensive: a non-finite position (never expected) resets to home
    // instead of poisoning the camera and every gradient.
    if (!Number.isFinite(G.ship.x) || !Number.isFinite(G.ship.y) ||
        !Number.isFinite(G.ship.vx) || !Number.isFinite(G.ship.vy)) {
      G.ship.x = G.sector.station.x + 170;
      G.ship.y = G.sector.station.y + 60;
      G.ship.vx = 0; G.ship.vy = 0;
      G.cam.x = G.ship.x; G.cam.y = G.ship.y;
    }
    G.sol = Math.floor(G.time / CFG.SOL_SECONDS) + 1;
    const inSol = G.time % CFG.SOL_SECONDS;
    G.clockText = String(Math.floor(inSol / 60)).padStart(2, '0') + ':' +
      String(Math.floor(inSol % 60)).padStart(2, '0');

    const ctl = readControls(G.input);
    G.ship.scanning = ctl.scan && G.ship.fuel > 0;
    stepShip(G.ship, ctl, dt, G.sector);
    audioSetThrust(G.audio, G.ship.thrusting);

    // Engine trail: a fading dot at the tail every frame while thrusting.
    if (G.ship.thrusting && Math.random() < 0.9) {
      const bx = G.ship.x - Math.cos(G.ship.angle) * 16;
      const by = G.ship.y - Math.sin(G.ship.angle) * 16;
      spawnParticle(G.particles, bx + (Math.random() - 0.5) * 6, by + (Math.random() - 0.5) * 6,
        -G.ship.vx * 0.15 + (Math.random() - 0.5) * 24, -G.ship.vy * 0.15 + (Math.random() - 0.5) * 24,
        0.55, 2.4, Math.random() > 0.5 ? '#ff9a3d' : '#ffc94d');
    }

    if (G.ship.scanning) doScan(dt);
    if (ctl.survey) doSurvey(dt);
    else { G.ship.surveyTarget = null; G.ship.surveyKind = null; G.ship.surveyTime = 0; }

    if (wasPressed(G.input, 'interact')) doInteract();
    if (wasPressed(G.input, 'pause')) togglePause(G);
    if (wasPressed(G.input, 'mute')) toggleMute(G);
    if (wasPressed(G.input, 'restart')) restartGame();

    stepFlare(dt);
    stepParticles(G.particles, dt);
    stepCamera(dt);

    // Out of fuel and adrift: the rescue tug comes for you.
    if (G.ship.drifting > CFG.RESCUE_DELAY) {
      const fee = rescueShip(G.ship, G.sector);
      burst(G.particles, G.ship.x, G.ship.y, '#7dff9a', 24, 130, 1.0);
      logDiscovery(G, 'RESCUE', 'Rescue tug towed the AURORA home (−' + fee + ' cr). Fuel refilled to ' + CFG.FUEL_RESCUE_REFILL + '.');
      toast(G, 'Rescue tug brought you home (−' + fee + ' cr).');
      SFX.dock(G.audio);
      G.cam.x = G.ship.x; G.cam.y = G.ship.y;
    }

    checkMissions(G);
  } else if (G.mode === 'title') {
    // Slow drift around the station behind the title screen.
    G.time += dt * 0.4;
    G.cam.x = G.sector.station.x + Math.cos(G.time * 0.05) * 420;
    G.cam.y = G.sector.station.y + Math.sin(G.time * 0.05) * 300;
    stepParticles(G.particles, dt);
    if (wasPressed(G.input, 'interact') || G.input.mouse.clicked) startGame();
  } else if (G.mode === 'station') {
    stepParticles(G.particles, dt);
    if (wasPressed(G.input, 'interact') || wasPressed(G.input, 'pause')) closeStation(G);
  } else if (G.mode === 'paused') {
    if (wasPressed(G.input, 'pause')) togglePause(G);
  }

  endFrameInput(G.input);
  render(G);
  renderMinimap(G);
  updateHUD(G);
}

requestAnimationFrame(frame);

// ---- Test hook: lets a playtester aim the ship and read the state.
// It only moves the ship and reads values; the game itself does the rest.
window.__ASTRAL__ = {
  state() {
    return {
      mode: G.mode,
      sol: G.sol,
      fuel: Math.round(G.ship.fuel),
      shield: Math.round(G.ship.shield),
      credits: G.ship.credits,
      cargo: { ...G.ship.cargo },
      upgrades: { ...G.ship.upgrades },
      rescued: G.ship.rescued,
      surveyed: G.sector.planets.filter((p) => p.surveyed).length,
      scanned: G.sector.planets.filter((p) => p.scanned).length,
      survey: { kind: G.ship.surveyKind, t: +G.ship.surveyTime.toFixed(2) },
      ship: { x: Math.round(G.ship.x), y: Math.round(G.ship.y) },
      logCount: document.getElementById('log-list').children.length,
      station: { x: G.sector.station.x, y: G.sector.station.y },
      planets: G.sector.planets.map((p) => ({
        name: p.name, x: Math.round(p.x), y: Math.round(p.y),
        radius: p.radius, scanned: p.scanned, surveyed: p.surveyed,
      })),
      anomalies: G.sector.anomalies.map((a) => ({
        name: a.name, kind: a.kind, x: Math.round(a.x), y: Math.round(a.y),
        radius: a.radius, found: a.found, used: a.used,
      })),
      fields: G.sector.fields.map((f) => ({ x: Math.round(f.x), y: Math.round(f.y) })),
      rocks: G.sector.fields.flatMap((f) => f.rocks.filter((r) => !r.mined)
        .map((r) => ({ x: Math.round(r.x), y: Math.round(r.y), r: r.r }))),
    };
  },
  warp(x, y, angle) {
    G.ship.x = x; G.ship.y = y;
    G.ship.vx = 0; G.ship.vy = 0;
    if (typeof angle === 'number') G.ship.angle = angle;
    G.cam.x = x; G.cam.y = y;
  },
  dock() { openStation(G); },
  undock() { closeStation(G); },
  setFuel(n) { G.ship.fuel = n; },
  give(res, n) { addCargo(G.ship, { [res]: n }); },
};
