// ASTRAL DRIFT — sector generation. One fixed seed builds the same
// Veyr Sector every run: the same ten worlds, fields and anomalies in
// the same places, so a route learned once stays learned.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sectorDistance(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

// Build the whole sector from the seed: station, planets, asteroid
// fields, anomalies and hidden caches.
function buildSector() {
  const rng = mulberry32(CFG.SEED);
  const cx = CFG.WORLD_W / 2, cy = CFG.WORLD_H / 2;

  const station = {
    kind: 'station', name: 'Port Meridian',
    x: cx, y: cy, radius: 90, angle: 0,
  };

  // Ten worlds on a loose ring around the station, each at its own
  // angle and distance, jittered by the seed so the layout feels
  // organic while staying deterministic.
  const planets = PLANET_DEFS.map((def, i) => {
    const angle = (i / PLANET_DEFS.length) * Math.PI * 2 + (rng() - 0.5) * 0.35;
    const dist = 850 + (i % 3) * 620 + rng() * 380;
    const radius = def.type === 'gasgiant' ? 150 : 62 + rng() * 58;
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist * 0.78;
    const type = PLANET_TYPES[def.type];
    // Surface detail, seeded per planet: craters and cloud puffs.
    const craters = [];
    const nCraters = 5 + Math.floor(rng() * 5);
    for (let c = 0; c < nCraters; c++) {
      craters.push({
        a: rng() * Math.PI * 2,
        d: rng() * 0.62,
        r: 0.08 + rng() * 0.16,
        shade: rng() > 0.5 ? 0.22 : -0.18,
      });
    }
    const clouds = [];
    const nClouds = 3 + Math.floor(rng() * 4);
    for (let c = 0; c < nClouds; c++) {
      clouds.push({ a: rng() * Math.PI * 2, d: rng() * 0.55, r: 0.18 + rng() * 0.22 });
    }
    return {
      kind: 'planet', name: def.name, type: def.type, typeDef: type,
      yield: def.yield, rings: !!def.rings,
      x, y, radius, angle, spin: (rng() - 0.5) * 0.25,
      craters, clouds,
      scanned: false, surveyed: false, surveyProgress: 0,
      glowPhase: rng() * Math.PI * 2,
    };
  });

  // Three asteroid fields, each a loose cluster of mineable rocks.
  const fields = [];
  const fieldSpots = [
    { a: 0.5, d: 1500 }, { a: 2.4, d: 1900 }, { a: 4.4, d: 1650 },
  ];
  for (const spot of fieldSpots) {
    const fx = cx + Math.cos(spot.a) * spot.d;
    const fy = cy + Math.sin(spot.a) * spot.d * 0.78;
    const rocks = [];
    for (let i = 0; i < 12; i++) {
      rocks.push({
        x: fx + (rng() - 0.5) * 560,
        y: fy + (rng() - 0.5) * 420,
        r: 14 + rng() * 22,
        rot: rng() * Math.PI * 2,
        spin: (rng() - 0.5) * 0.6,
        verts: 7 + Math.floor(rng() * 3),
        seed: rng() * 100,
        ore: 4 + Math.floor(rng() * 5),
        mined: false,
      });
    }
    fields.push({ x: fx, y: fy, rocks });
  }

  // Anomalies: one derelict to salvage, one wormhole, one lost probe
  // (hidden until scanned), three hidden caches (hidden until scanned).
  const anomalies = [
    {
      kind: 'derelict', name: 'Derelict Freighter', x: cx + 1150, y: cy - 1050,
      radius: 40, found: true, used: false, angle: 0.6,
    },
    {
      kind: 'wormhole', name: 'Wormhole', x: cx - 1750, y: cy + 950,
      radius: 55, found: true, used: false, angle: 0,
    },
    {
      kind: 'probe', name: 'Lost Probe', x: cx + 2050, y: cy + 1150,
      radius: 26, found: false, used: false, angle: 0,
    },
    {
      kind: 'cache', name: 'Crystal Cache', x: cx - 950, y: cy - 1450,
      radius: 24, found: false, used: false, angle: 0, loot: { crystal: 8 },
    },
    {
      kind: 'cache', name: 'Bio Cache', x: cx + 1750, y: cy - 350,
      radius: 24, found: false, used: false, angle: 0, loot: { bio: 5 },
    },
    {
      kind: 'cache', name: 'Supply Cache', x: cx - 2050, y: cy - 250,
      radius: 24, found: false, used: false, angle: 0, loot: { ore: 10, gas: 6 },
    },
  ];

  // Nebula washes: big soft colour fields fixed in world space.
  const nebulae = [];
  const nebCols = ['90,60,180', '30,120,160', '180,50,110', '40,90,200', '150,80,40'];
  for (let i = 0; i < 6; i++) {
    nebulae.push({
      x: rng() * CFG.WORLD_W, y: rng() * CFG.WORLD_H,
      r: 700 + rng() * 900, col: nebCols[i % nebCols.length],
      drift: (rng() - 0.5) * 6,
    });
  }

  // Starfield in three parallax layers, fixed in world space.
  const stars = [[], [], []];
  const counts = [420, 260, 140];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < counts[layer]; i++) {
      stars[layer].push({
        x: rng() * CFG.WORLD_W, y: rng() * CFG.WORLD_H,
        r: 0.6 + rng() * (layer === 2 ? 1.6 : 1.0),
        tw: rng() * Math.PI * 2,
        warm: rng() > 0.75,
      });
    }
  }

  return { station, planets, fields, anomalies, nebulae, stars, rng };
}

// Nearest planet within reach, or null.
function nearestPlanet(sector, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const p of sector.planets) {
    const d = sectorDistance(x, y, p.x, p.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

// Nearest unmined rock within reach, or null.
function nearestRock(sector, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const f of sector.fields) {
    for (const r of f.rocks) {
      if (r.mined) continue;
      const d = sectorDistance(x, y, r.x, r.y) - r.r;
      if (d < bestD) { bestD = d; best = r; }
    }
  }
  return best;
}

// Nearest anomaly of any kind within reach, or null.
function nearestAnomaly(sector, x, y, maxDist) {
  let best = null, bestD = maxDist;
  for (const a of sector.anomalies) {
    if (!a.found || a.used) continue;
    const d = sectorDistance(x, y, a.x, a.y) - a.radius;
    if (d < bestD) { bestD = d; best = a; }
  }
  return best;
}
