// ASTRAL DRIFT — the DOM interface: HUD counters, fuel and survey
// bars, discovery log, mission tracker, planet card, toasts, and the
// Port Meridian station panel (refuel, sell, upgrades, missions).

function $(id) { return document.getElementById(id); }

function initUI(G) {
  buildUpgradeList(G);
  buildMissionBoard(G);
  $('btn-launch').addEventListener('click', () => startGame(G));
  $('btn-resume').addEventListener('click', () => togglePause(G));
  $('btn-restart').addEventListener('click', () => restartGame(G));
  $('btn-close-station').addEventListener('click', () => closeStation(G));
  $('btn-refuel').addEventListener('click', () => refuelShip(G));
  $('btn-sell').addEventListener('click', () => sellCargo(G));
  $('btn-scan').addEventListener('click', () => { G.input.keys.add('scan'); setTimeout(() => G.input.keys.delete('scan'), 900); });
  $('btn-dock').addEventListener('click', () => tryDock(G));
  $('btn-mute').addEventListener('click', () => toggleMute(G));
  $('btn-help').addEventListener('click', () => { $('title-screen').classList.remove('hidden'); G.mode = 'title'; });
  $('station-panel').addEventListener('click', (e) => {
    const buy = e.target.closest('[data-buy]');
    if (buy) {
      const ok = buyUpgrade(G.ship, buy.dataset.buy);
      if (ok) { SFX.buy(G.audio); buildUpgradeList(G); updateHUD(G); }
      else { SFX.deny(G.audio); toast(G, 'Not enough credits or resources.'); }
      return;
    }
    const acc = e.target.closest('[data-accept]');
    if (acc) {
      const m = G.missions.find((x) => x.id === acc.dataset.accept);
      if (m) { m.accepted = true; SFX.buy(G.audio); buildMissionBoard(G); updateHUD(G); }
    }
  });
}

function updateHUD(G) {
  const ship = G.ship;
  for (const r of ['ore', 'gas', 'crystal', 'bio']) {
    $('res-' + r).textContent = ship.cargo[r];
  }
  $('res-credits').textContent = ship.credits;
  $('res-cargo').textContent = cargoUsed(ship) + '/' + shipCargoMax(ship);
  const fuelMax = shipFuelMax(ship);
  $('fuel-fill').style.width = (100 * ship.fuel / fuelMax).toFixed(1) + '%';
  $('fuel-text').textContent = 'FUEL ' + Math.ceil(ship.fuel) + '/' + fuelMax;
  $('fuel-fill').classList.toggle('low', ship.fuel < fuelMax * 0.25);
  const shieldMax = shipShieldMax(ship);
  $('shield-fill').style.width = (100 * ship.shield / shieldMax).toFixed(1) + '%';
  $('shield-text').textContent = 'SHIELD ' + Math.ceil(ship.shield) + '/' + shieldMax;
  const surveyed = G.sector.planets.filter((p) => p.surveyed).length;
  $('survey-fill').style.width = (surveyed * 10) + '%';
  $('survey-text').textContent = 'SURVEY ' + (surveyed * 10) + '%  ·  ' + surveyed + '/10 worlds';
  $('sol-text').textContent = 'SOL ' + G.sol + '  ·  ' + G.clockText;
  $('flare-text').textContent = G.flare.state === 'warn'
    ? '⚠ SOLAR FLARE IN ' + Math.ceil(G.flare.timer) + 's'
    : G.flare.state === 'active' ? '☀ SOLAR FLARE — SHIELDS DRAINING' : '';

  // Mission tracker: accepted missions with live progress.
  const tracker = $('mission-tracker');
  const active = G.missions.filter((m) => m.accepted && !m.done);
  tracker.innerHTML = active.length === 0
    ? '<div class="mt-title">MISSIONS</div><div class="mt-empty">No active missions — dock at Port Meridian.</div>'
    : '<div class="mt-title">MISSIONS</div>' + active.map((m) =>
      '<div class="mt-row"><b>' + m.title + '</b><span>' + missionProgress(m, G) + '</span></div>').join('');

  // Dock button: visible only near the station.
  const nearStation = sectorDistance(ship.x, ship.y, G.sector.station.x, G.sector.station.y) < 260;
  $('btn-dock').classList.toggle('hidden', !nearStation || ship.docked || G.mode !== 'play');
  $('btn-scan').classList.toggle('scanning', ship.scanning);

  // Planet card: data for the nearest scanned world in reach.
  const near = nearestPlanet(G.sector, ship.x, ship.y, 600);
  const card = $('planet-card');
  if (near && near.scanned && G.mode === 'play') {
    const y = near.yield;
    card.classList.remove('hidden');
    $('pc-name').textContent = near.name + ' — ' + near.typeDef.label;
    $('pc-hazard').textContent = 'Hazard: ' + near.typeDef.hazard;
    $('pc-yield').textContent = 'Ore ' + y.ore + ' · Gas ' + y.gas + ' · Crystal ' + y.crystal + ' · Bio ' + y.bio;
    $('pc-status').textContent = near.surveyed
      ? '✓ SURVEYED'
      : (ship.surveyTarget === near ? 'SURVEYING… ' + Math.round(100 * ship.surveyTime / CFG.SURVEY_TIME) + '%' : 'Hold F to survey');
  } else {
    card.classList.add('hidden');
  }

  // Campaign banner.
  $('campaign-banner').classList.toggle('hidden', !G.flags.campaignDone);
}

function logDiscovery(G, tag, text) {
  const list = $('log-list');
  const row = document.createElement('div');
  row.className = 'log-row';
  const stamp = document.createElement('span');
  stamp.className = 'log-time';
  stamp.textContent = 'SOL ' + G.sol;
  const tagEl = document.createElement('span');
  tagEl.className = 'log-tag';
  tagEl.textContent = tag;
  const body = document.createElement('span');
  body.className = 'log-text';
  body.textContent = text;
  row.appendChild(stamp); row.appendChild(tagEl); row.appendChild(body);
  list.prepend(row);
  while (list.children.length > 30) list.removeChild(list.lastChild);
}

function toast(G, text) {
  const box = $('toasts');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = text;
  box.appendChild(el);
  setTimeout(() => { el.classList.add('fade'); setTimeout(() => el.remove(), 400); }, 3600);
  while (box.children.length > 4) box.removeChild(box.firstChild);
}

// ---- Station panel ----

function buildUpgradeList(G) {
  const box = $('upgrade-list');
  box.innerHTML = '';
  for (const key of Object.keys(UPGRADES)) {
    const track = UPGRADES[key];
    const level = G.ship.upgrades[key];
    const cost = upgradeCost(G.ship, key);
    const row = document.createElement('div');
    row.className = 'up-row';
    const costText = cost
      ? cost.credits + ' cr' + ['ore', 'gas', 'crystal', 'bio'].filter((r) => cost[r]).map((r) => ' · ' + cost[r] + ' ' + RESOURCES[r].name).join('')
      : 'MAXED';
    row.innerHTML = '<div class="up-info"><b>' + track.icon + ' ' + track.name + '</b>' +
      '<span class="up-pips">' + [0, 1, 2].map((i) => '<i class="' + (i < level ? 'on' : '') + '"></i>').join('') + '</span>' +
      '<span class="up-desc">' + track.desc + '</span></div>' +
      '<button data-buy="' + key + '" ' + (cost ? '' : 'disabled') + '>' + costText + '</button>';
    box.appendChild(row);
  }
}

function buildMissionBoard(G) {
  const box = $('mission-list');
  box.innerHTML = '';
  for (const m of G.missions) {
    const row = document.createElement('div');
    row.className = 'ms-row' + (m.done ? ' done' : '');
    const reward = '+' + m.reward.credits + ' cr' +
      ['ore', 'gas', 'crystal', 'bio'].filter((r) => m.reward[r]).map((r) => ' · +' + m.reward[r] + ' ' + RESOURCES[r].name).join('');
    row.innerHTML = '<div class="ms-info"><b>' + m.title + '</b> <span class="ms-giver">— ' + m.giver + '</span>' +
      '<span class="ms-text">' + m.text + '</span>' +
      '<span class="ms-goal">' + m.goal + ' · ' + reward + '</span></div>' +
      (m.done ? '<span class="ms-done">✓ DONE</span>'
        : m.accepted ? '<span class="ms-acc">ACCEPTED</span>'
        : '<button data-accept="' + m.id + '">Accept</button>');
    box.appendChild(row);
  }
}

function openStation(G) {
  G.ship.docked = true;
  G.mode = 'station';
  $('station-panel').classList.remove('hidden');
  refreshStationPanel(G);
  SFX.dock(G.audio);
  logDiscovery(G, 'DOCK', 'Docked at Port Meridian.');
}

function closeStation(G) {
  G.ship.docked = false;
  G.mode = 'play';
  $('station-panel').classList.add('hidden');
  // Undock just outside the ring so the ship does not sit on the hub.
  const st = G.sector.station;
  G.ship.x = st.x + 170;
  G.ship.y = st.y + 60;
  G.ship.angle = -Math.PI / 2;
  logDiscovery(G, 'DOCK', 'Undocked. Fly safe, pilot.');
}

function refreshStationPanel(G) {
  const ship = G.ship;
  const missing = Math.ceil(shipFuelMax(ship) - ship.fuel);
  const cost = missing * CFG.REFUEL_PRICE;
  $('btn-refuel').textContent = missing <= 0 ? 'Tank full' : 'Refuel +' + missing + ' fuel — ' + cost + ' cr';
  $('btn-refuel').disabled = missing <= 0 || ship.credits < cost;
  const value = ship.cargo.ore * CFG.PRICE.ore + ship.cargo.gas * CFG.PRICE.gas +
    ship.cargo.crystal * CFG.PRICE.crystal + ship.cargo.bio * CFG.PRICE.bio;
  $('btn-sell').textContent = value <= 0 ? 'Hold empty' : 'Sell all cargo — +' + value + ' cr';
  $('btn-sell').disabled = value <= 0;
  $('station-credits').textContent = ship.credits + ' cr';
  buildUpgradeList(G);
  buildMissionBoard(G);
}

function refuelShip(G) {
  const ship = G.ship;
  const missing = Math.ceil(shipFuelMax(ship) - ship.fuel);
  const cost = missing * CFG.REFUEL_PRICE;
  if (missing <= 0 || ship.credits < cost) { SFX.deny(G.audio); return; }
  ship.credits -= cost;
  ship.fuel = shipFuelMax(ship);
  SFX.buy(G.audio);
  toast(G, 'Tank refuelled (+' + missing + ' fuel).');
  refreshStationPanel(G);
  updateHUD(G);
}

function sellCargo(G) {
  const ship = G.ship;
  const value = ship.cargo.ore * CFG.PRICE.ore + ship.cargo.gas * CFG.PRICE.gas +
    ship.cargo.crystal * CFG.PRICE.crystal + ship.cargo.bio * CFG.PRICE.bio;
  if (value <= 0) { SFX.deny(G.audio); return; }
  G.stats.oreSold += ship.cargo.ore;
  ship.credits += value;
  ship.cargo = { ore: 0, gas: 0, crystal: 0, bio: 0 };
  SFX.buy(G.audio);
  toast(G, 'Cargo sold for +' + value + ' credits.');
  refreshStationPanel(G);
  updateHUD(G);
  checkMissions(G);
}

function tryDock(G) {
  if (G.mode !== 'play') return;
  const d = sectorDistance(G.ship.x, G.ship.y, G.sector.station.x, G.sector.station.y);
  if (d < 260) openStation(G);
  else toast(G, 'Too far from Port Meridian to dock.');
}

function toggleMute(G) {
  G.audio.muted = !G.audio.muted;
  $('btn-mute').textContent = G.audio.muted ? '🔇 Sound off' : '🔊 Sound on';
  if (!G.audio.muted) audioUnlock(G.audio);
}

function togglePause(G) {
  if (G.mode === 'play') {
    G.mode = 'paused';
    $('pause-screen').classList.remove('hidden');
  } else if (G.mode === 'paused') {
    G.mode = 'play';
    $('pause-screen').classList.add('hidden');
  }
}
