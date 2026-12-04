// ASTRAL DRIFT — mission board: accept, track and pay missions.
// Each mission's goal is checked against the live game state, so a
// mission completes the moment its condition becomes true.

function newMissions() {
  return MISSION_DEFS.map((d) => ({
    id: d.id, title: d.title, giver: d.giver, text: d.text, goal: d.goal,
    reward: d.reward, accepted: d.id === 'first-light' || d.id === 'flagship',
    done: false, claimed: false,
  }));
}

// Progress text for the tracker: how far along this mission is.
function missionProgress(m, G) {
  const surveyed = G.sector.planets.filter((p) => p.surveyed).length;
  switch (m.id) {
    case 'first-light': return surveyed + '/1 surveyed';
    case 'ore-haul': return Math.min(G.stats.oreSold, 25) + '/25 Ore sold';
    case 'lost-probe': return G.flags.probeFound ? 'probe found' : 'not found yet';
    case 'far-rim': {
      const morvain = G.sector.planets.find((p) => p.name === 'Morvain');
      return morvain && morvain.surveyed ? 'Morvain surveyed' : 'survey Morvain';
    }
    case 'crystal-harvest': return Math.min(G.ship.cargo.crystal, 10) + '/10 Crystal held';
    case 'flagship': return surveyed + '/10 surveyed' + (G.ship.cargo.bio >= 5 ? ', Bio ready' : '');
    default: return '';
  }
}

// Is this mission's goal true right now?
function missionComplete(m, G) {
  const surveyed = G.sector.planets.filter((p) => p.surveyed).length;
  switch (m.id) {
    case 'first-light': return surveyed >= 1;
    case 'ore-haul': return G.stats.oreSold >= 25;
    case 'lost-probe': return G.flags.probeFound;
    case 'far-rim': {
      const morvain = G.sector.planets.find((p) => p.name === 'Morvain');
      return !!(morvain && morvain.surveyed);
    }
    case 'crystal-harvest': return G.ship.cargo.crystal >= 10;
    case 'flagship': {
      const morvain = G.sector.planets.find((p) => p.name === 'Morvain');
      return surveyed >= 10 && G.ship.cargo.bio >= 5 && G.ship.docked && !!morvain;
    }
    default: return false;
  }
}

// Check every accepted mission; pay out the ones that just completed.
function checkMissions(G) {
  for (const m of G.missions) {
    if (!m.accepted || m.done) continue;
    if (!missionComplete(m, G)) continue;
    m.done = true;
    G.ship.credits += m.reward.credits;
    for (const r of ['ore', 'gas', 'crystal', 'bio']) {
      if (m.reward[r]) addCargo(G.ship, { [r]: m.reward[r] });
    }
    logDiscovery(G, 'MISSION', 'Mission complete: ' + m.title + ' (+' + m.reward.credits + ' cr)');
    toast(G, 'Mission complete: ' + m.title + '  +' + m.reward.credits + ' cr');
    SFX.mission(G.audio);
    if (m.id === 'flagship') {
      G.flags.campaignDone = true;
      logDiscovery(G, 'CHART', 'The Veyr Sector is fully charted. Campaign complete!');
      toast(G, 'CAMPAIGN COMPLETE — the Veyr Sector is charted!');
    }
  }
}
