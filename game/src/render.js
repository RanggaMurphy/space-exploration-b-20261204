// ASTRAL DRIFT — all canvas drawing: parallax starfield, nebulae,
// planets with breathing glow and surface detail, the station, the
// ship with its flickering thruster, particles, scan rings and the
// minimap. The camera eases after the ship with a lookahead and a
// touch of zoom-out at speed.

function worldToScreen(G, x, y) {
  const cam = G.cam;
  return {
    x: (x - cam.x) * cam.zoom + CFG.VIEW_W / 2 + cam.shakeX,
    y: (y - cam.y) * cam.zoom + CFG.VIEW_H / 2 + cam.shakeY,
  };
}

function onScreen(G, x, y, pad) {
  const s = worldToScreen(G, x, y);
  return s.x > -pad && s.x < CFG.VIEW_W + pad && s.y > -pad && s.y < CFG.VIEW_H + pad;
}

function render(G) {
  const ctx = G.ctx;
  const t = G.time;
  const cam = G.cam;

  // Deep space background.
  const bg = ctx.createLinearGradient(0, 0, 0, CFG.VIEW_H);
  bg.addColorStop(0, CFG.COL.bg1);
  bg.addColorStop(1, CFG.COL.bg0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);

  // Nebula washes, fixed in world space, drifting almost imperceptibly.
  for (const n of G.sector.nebulae) {
    const s = worldToScreen(G, n.x + Math.sin(t * 0.02 + n.r) * n.drift, n.y);
    if (s.x < -n.r || s.x > CFG.VIEW_W + n.r || s.y < -n.r || s.y > CFG.VIEW_H + n.r) continue;
    const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, n.r * cam.zoom);
    g.addColorStop(0, 'rgba(' + n.col + ',0.16)');
    g.addColorStop(1, 'rgba(' + n.col + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(s.x - n.r * cam.zoom, s.y - n.r * cam.zoom, n.r * 2 * cam.zoom, n.r * 2 * cam.zoom);
  }

  // Parallax starfield: three layers at different depths, twinkling.
  for (let layer = 0; layer < 3; layer++) {
    const depth = [0.25, 0.5, 0.85][layer];
    for (const st of G.sector.stars[layer]) {
      const sx = (st.x - cam.x * depth) * cam.zoom + CFG.VIEW_W / 2;
      const sy = (st.y - cam.y * depth) * cam.zoom + CFG.VIEW_H / 2;
      if (sx < -4 || sx > CFG.VIEW_W + 4 || sy < -4 || sy > CFG.VIEW_H + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(t * 1.7 + st.tw);
      ctx.globalAlpha = tw * (0.5 + layer * 0.25);
      ctx.fillStyle = st.warm ? '#ffe9c0' : '#d7ecff';
      ctx.beginPath();
      ctx.arc(sx, sy, st.r * cam.zoom, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // World edge: a faint boundary ring so the sector reads as a place.
  const edge = worldToScreen(G, CFG.WORLD_W / 2, CFG.WORLD_H / 2);
  ctx.strokeStyle = 'rgba(84, 224, 255, 0.10)';
  ctx.lineWidth = 2;
  ctx.strokeRect(edge.x - (CFG.WORLD_W / 2) * cam.zoom, edge.y - (CFG.WORLD_H / 2) * cam.zoom,
    CFG.WORLD_W * cam.zoom, CFG.WORLD_H * cam.zoom);

  drawAnomalies(G);
  drawFields(G);
  drawStation(G);
  for (const p of G.sector.planets) drawPlanet(G, p);
  drawShip(G);
  drawParticles(G);
  drawScanAndSurvey(G);

  // Solar flare wash over everything while a flare burns.
  if (G.flare.state === 'active') {
    const a = 0.10 + 0.05 * Math.sin(t * 6);
    ctx.fillStyle = 'rgba(255, 120, 60, ' + a.toFixed(3) + ')';
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
  }

  // Vignette for depth.
  const vg = ctx.createRadialGradient(CFG.VIEW_W / 2, CFG.VIEW_H / 2, CFG.VIEW_H * 0.45,
    CFG.VIEW_W / 2, CFG.VIEW_H / 2, CFG.VIEW_H * 0.85);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,10,0.35)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
}

function drawPlanet(G, p) {
  const ctx = G.ctx;
  const s = worldToScreen(G, p.x, p.y);
  const r = p.radius * G.cam.zoom;
  if (s.x < -r - 160 || s.x > CFG.VIEW_W + r + 160 || s.y < -r - 160 || s.y > CFG.VIEW_H + r + 160) return;
  const t = G.time;
  const type = p.typeDef;

  // Breathing glow.
  const pulse = 0.10 + 0.045 * Math.sin(t * 1.1 + p.glowPhase);
  const glow = ctx.createRadialGradient(s.x, s.y, r * 0.4, s.x, s.y, r * 2.1);
  glow.addColorStop(0, type.glow + '33');
  glow.addColorStop(1, type.glow + '00');
  ctx.globalAlpha = 0.6 + pulse * 4;
  ctx.fillStyle = glow;
  ctx.fillRect(s.x - r * 2.1, s.y - r * 2.1, r * 4.2, r * 4.2);
  ctx.globalAlpha = 1;

  // Rings behind the body for ringed worlds.
  if (p.rings) drawRings(ctx, s.x, s.y, r, p.angle, false);

  // Body: light from the upper left.
  const body = ctx.createRadialGradient(s.x - r * 0.35, s.y - r * 0.4, r * 0.1, s.x, s.y, r);
  body.addColorStop(0, type.base);
  body.addColorStop(0.75, type.base);
  body.addColorStop(1, type.deep);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.fill();

  // Surface detail: craters and clouds, turning slowly with the world.
  const spin = p.spin * t;
  ctx.save();
  ctx.beginPath();
  ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
  ctx.clip();
  for (const c of p.craters) {
    const a = c.a + spin;
    const cx = s.x + Math.cos(a) * c.d * r;
    const cy = s.y + Math.sin(a) * c.d * r;
    ctx.fillStyle = c.shade > 0 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.20)';
    ctx.beginPath();
    ctx.arc(cx, cy, c.r * r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  for (const c of p.clouds) {
    const a = c.a + spin * 1.6;
    const cx = s.x + Math.cos(a) * c.d * r;
    const cy = s.y + Math.sin(a) * c.d * r;
    ctx.beginPath();
    ctx.ellipse(cx, cy, c.r * r, c.r * r * 0.42, a, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.type === 'ice') {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - r * 0.86, r * 0.55, r * 0.2, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(s.x, s.y + r * 0.88, r * 0.5, r * 0.18, 0, 0, Math.PI * 2); ctx.fill();
  }
  if (p.type === 'lava') {
    ctx.strokeStyle = 'rgba(255, 200, 80, 0.75)';
    ctx.lineWidth = Math.max(1.5, r * 0.03);
    for (let i = 0; i < 3; i++) {
      const a0 = p.glowPhase + i * 2.1 + spin;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r * (0.45 + i * 0.18), a0, a0 + 1.1);
      ctx.stroke();
    }
  }
  // Night side shading.
  const night = ctx.createRadialGradient(s.x + r * 0.5, s.y + r * 0.55, r * 0.2, s.x, s.y, r * 1.05);
  night.addColorStop(0, 'rgba(0,0,10,0)');
  night.addColorStop(1, 'rgba(0,0,10,0.42)');
  ctx.fillStyle = night;
  ctx.fillRect(s.x - r, s.y - r, r * 2, r * 2);
  ctx.restore();

  // Rings in front of the body.
  if (p.rings) drawRings(ctx, s.x, s.y, r, p.angle, true);

  // Atmosphere halo.
  ctx.strokeStyle = type.atmo;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  ctx.beginPath();
  ctx.arc(s.x, s.y, r * 1.04, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Surveyed: a gold orbit ring. Scanned: name label.
  if (p.surveyed) {
    ctx.strokeStyle = 'rgba(255, 201, 77, 0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(s.x, s.y, r + 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  if (p.scanned || p.surveyed) {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = p.surveyed ? CFG.COL.gold : CFG.COL.hud;
    ctx.fillText(p.name.toUpperCase(), s.x, s.y - r - 16);
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillStyle = CFG.COL.hudDim;
    const sub = p.surveyed ? 'SURVEYED ✓  ' + type.label : type.label + '  ·  ' + type.hazard;
    ctx.fillText(sub, s.x, s.y - r - 2);
  } else {
    // Unscanned: a faint question marker so the player knows to look.
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(215, 236, 255, 0.55)';
    ctx.fillText('?', s.x, s.y - r - 12);
  }

  // Survey progress ring while surveying this world.
  if (G.ship.surveyTarget === p && G.ship.surveyKind === 'planet') {
    const frac = G.ship.surveyTime / CFG.SURVEY_TIME;
    ctx.strokeStyle = CFG.COL.cyan;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r + 18, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
    ctx.stroke();
  }
}

function drawRings(ctx, x, y, r, angle, front) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.42 + angle * 0.05);
  ctx.scale(1, 0.32);
  ctx.strokeStyle = 'rgba(232, 205, 150, 0.75)';
  ctx.lineWidth = r * 0.10;
  ctx.beginPath();
  if (front) ctx.arc(0, 0, r * 1.55, 0, Math.PI);
  else ctx.arc(0, 0, r * 1.55, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(232, 205, 150, 0.35)';
  ctx.lineWidth = r * 0.05;
  ctx.beginPath();
  if (front) ctx.arc(0, 0, r * 1.85, 0, Math.PI);
  else ctx.arc(0, 0, r * 1.85, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawStation(G) {
  const ctx = G.ctx;
  const st = G.sector.station;
  const s = worldToScreen(G, st.x, st.y);
  const r = st.radius * G.cam.zoom;
  if (s.x < -r - 200 || s.x > CFG.VIEW_W + r + 200 || s.y < -r - 200 || s.y > CFG.VIEW_H + r + 200) return;
  const t = G.time;

  // Docking radius hint.
  ctx.strokeStyle = 'rgba(255, 201, 77, 0.30)';
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(s.x, s.y, 260 * G.cam.zoom, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Station glow and ring, slowly turning.
  const glow = ctx.createRadialGradient(s.x, s.y, r * 0.3, s.x, s.y, r * 2);
  glow.addColorStop(0, 'rgba(255, 201, 77, 0.20)');
  glow.addColorStop(1, 'rgba(255, 201, 77, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(s.x - r * 2, s.y - r * 2, r * 4, r * 4);

  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(t * 0.12);
  ctx.strokeStyle = '#c8a24d';
  ctx.lineWidth = Math.max(2, r * 0.08);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#8a7440';
  ctx.lineWidth = Math.max(1.5, r * 0.05);
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(i * Math.PI / 2) * r, Math.sin(i * Math.PI / 2) * r);
    ctx.stroke();
  }
  ctx.restore();

  // Hub and blinking dock lights.
  ctx.fillStyle = '#2a2113';
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = CFG.COL.gold;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.34, 0, Math.PI * 2); ctx.stroke();
  const blink = Math.sin(t * 3) > 0;
  ctx.fillStyle = blink ? '#ff5d6c' : '#7a2a30';
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + t * 0.12;
    ctx.beginPath();
    ctx.arc(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = CFG.COL.gold;
  ctx.fillText('PORT MERIDIAN', s.x, s.y - r - 16);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = CFG.COL.hudDim;
  ctx.fillText('dock · refuel · sell · upgrade · missions', s.x, s.y - r - 2);

  // Dock prompt when in range and not docked.
  const d = sectorDistance(G.ship.x, G.ship.y, st.x, st.y);
  if (d < 260 && !G.ship.docked && G.mode === 'play') {
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillStyle = '#0a1230';
    const label = 'Press E to dock';
    const w = ctx.measureText(label).width + 22;
    ctx.fillStyle = 'rgba(255, 201, 77, 0.95)';
    ctx.beginPath();
    ctx.roundRect(s.x - w / 2, s.y + r + 14, w, 26, 13);
    ctx.fill();
    ctx.fillStyle = '#0a1230';
    ctx.fillText(label, s.x, s.y + r + 32);
  }
}

function drawFields(G) {
  const ctx = G.ctx;
  for (const f of G.sector.fields) {
    for (const rock of f.rocks) {
      if (rock.mined) continue;
      const s = worldToScreen(G, rock.x, rock.y);
      const r = rock.r * G.cam.zoom;
      if (s.x < -r - 40 || s.x > CFG.VIEW_W + r + 40 || s.y < -r - 40 || s.y > CFG.VIEW_H + r + 40) continue;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(rock.rot + G.time * rock.spin * 0.1);
      ctx.beginPath();
      for (let i = 0; i < rock.verts; i++) {
        const a = (i / rock.verts) * Math.PI * 2;
        const rr = r * (0.72 + 0.28 * Math.sin(rock.seed + i * 2.7));
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fillStyle = '#6a5a48';
      ctx.fill();
      ctx.strokeStyle = '#a08a6a';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = 'rgba(201, 160, 106, 0.8)';
      ctx.beginPath();
      ctx.arc(-r * 0.2, -r * 0.15, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      if (G.ship.surveyTarget === rock && G.ship.surveyKind === 'rock') {
        const frac = G.ship.surveyTime / CFG.MINE_TIME;
        ctx.strokeStyle = CFG.COL.gold;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, r + 8, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
        ctx.stroke();
      }
    }
  }
}

function drawAnomalies(G) {
  const ctx = G.ctx;
  for (const a of G.sector.anomalies) {
    if (!a.found || a.used) continue;
    const s = worldToScreen(G, a.x, a.y);
    const r = a.radius * G.cam.zoom;
    if (s.x < -r - 80 || s.x > CFG.VIEW_W + r + 80 || s.y < -r - 80 || s.y > CFG.VIEW_H + r + 80) continue;
    if (a.kind === 'wormhole') {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(G.time * 0.8);
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i === 0 ? 'rgba(192, 125, 255, 0.8)' : 'rgba(84, 224, 255, 0.5)';
        ctx.lineWidth = 3 - i * 0.7;
        ctx.beginPath();
        ctx.arc(0, 0, r * (0.5 + i * 0.28), i * 1.2, i * 1.2 + Math.PI * 1.4);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = '#0a0618';
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.34, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c07dff';
      ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.34, 0, Math.PI * 2); ctx.stroke();
    } else if (a.kind === 'derelict') {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(a.angle);
      ctx.fillStyle = '#7a7468';
      ctx.beginPath();
      ctx.moveTo(-r, -r * 0.35); ctx.lineTo(r * 0.4, -r * 0.5); ctx.lineTo(r, 0);
      ctx.lineTo(r * 0.4, r * 0.5); ctx.lineTo(-r, r * 0.35); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#c9bda0';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
      const blink = Math.sin(G.time * 2.5) > 0.4;
      ctx.fillStyle = blink ? '#ff5d6c' : '#5a1e24';
      ctx.beginPath(); ctx.arc(s.x + r * 0.5, s.y - r * 0.3, 3, 0, Math.PI * 2); ctx.fill();
    } else {
      // Probe and caches: a pulsing diamond marker.
      const pulse = 0.5 + 0.5 * Math.sin(G.time * 2.4);
      ctx.strokeStyle = 'rgba(84, 224, 255, ' + (0.35 + pulse * 0.5).toFixed(2) + ')';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.x, s.y, r + pulse * 8, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = CFG.COL.cyan;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-7, -7, 14, 14);
      ctx.restore();
    }
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = CFG.COL.hud;
    ctx.fillText(a.name.toUpperCase(), s.x, s.y - r - 12);
  }
}

function drawShip(G) {
  const ctx = G.ctx;
  const ship = G.ship;
  const s = worldToScreen(G, ship.x, ship.y);
  const t = G.time;

  // Thruster flame: flickering, longer with thrust.
  if (ship.thrusting) {
    const flick = 0.75 + Math.random() * 0.5;
    const len = 34 * flick;
    const backX = s.x - Math.cos(ship.angle) * 14;
    const backY = s.y - Math.sin(ship.angle) * 14;
    const grad = ctx.createLinearGradient(backX, backY,
      backX - Math.cos(ship.angle) * len, backY - Math.sin(ship.angle) * len);
    grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    grad.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    grad.addColorStop(1, 'rgba(255, 80, 30, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(backX, backY);
    const px = -Math.cos(ship.angle), py = -Math.sin(ship.angle);
    const nx = -py, ny = px;
    ctx.lineTo(backX + px * len + nx * 7 * flick, backY + py * len + ny * 7 * flick);
    ctx.lineTo(backX + px * len * 1.25, backY + py * len * 1.25);
    ctx.lineTo(backX + px * len - nx * 7 * flick, backY + py * len - ny * 7 * flick);
    ctx.closePath();
    ctx.fill();
  }

  // Hull: a sleek survey dart, banking with the turn.
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(ship.angle + ship.bank * 0.35);
  ctx.shadowColor = 'rgba(84, 224, 255, 0.8)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#dfe9f5';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, -11);
  ctx.lineTo(-6, -4);
  ctx.lineTo(-6, 4);
  ctx.lineTo(-12, 11);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#54e0ff';
  ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(2, -5); ctx.lineTo(2, 5); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#0a2a44';
  ctx.beginPath();
  ctx.arc(6, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(84, 224, 255, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-6, -4); ctx.lineTo(-14, -13);
  ctx.moveTo(-6, 4); ctx.lineTo(-14, 13);
  ctx.stroke();
  ctx.restore();

  // Scan radius hint while scanning.
  if (ship.scanning) {
    ctx.strokeStyle = 'rgba(84, 224, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, shipScanRadius(ship) * G.cam.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawParticles(G) {
  const ctx = G.ctx;
  for (const p of G.particles.list) {
    const s = worldToScreen(G, p.x, p.y);
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, p.size * G.cam.zoom, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of G.particles.rings) {
    const s = worldToScreen(G, r.x, r.y);
    ctx.globalAlpha = Math.max(0, r.life / r.maxLife) * 0.9;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r.r * G.cam.zoom, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const ft of G.particles.texts) {
    const s = worldToScreen(G, ft.x, ft.y);
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, s.x, s.y);
  }
  ctx.globalAlpha = 1;
}

function drawScanAndSurvey(G) {
  const ctx = G.ctx;
  const ship = G.ship;
  // Survey beam: a live line from the ship to its target.
  if (ship.surveyTarget) {
    const a = worldToScreen(G, ship.x, ship.y);
    const b = worldToScreen(G, ship.surveyTarget.x, ship.surveyTarget.y);
    const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    grad.addColorStop(0, 'rgba(84, 224, 255, 0.9)');
    grad.addColorStop(1, 'rgba(84, 224, 255, 0.15)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

// Minimap on its own small canvas: the whole sector at a glance.
function renderMinimap(G) {
  const m = G.minimapCtx;
  if (!m) return;
  const W = 190, H = 130;
  m.clearRect(0, 0, W, H);
  m.fillStyle = 'rgba(6, 12, 32, 0.85)';
  m.fillRect(0, 0, W, H);
  const sx = W / CFG.WORLD_W, sy = H / CFG.WORLD_H;
  m.strokeStyle = 'rgba(84, 224, 255, 0.25)';
  m.strokeRect(0.5, 0.5, W - 1, H - 1);
  // Viewport rectangle.
  const vw = (CFG.VIEW_W / G.cam.zoom) * sx, vh = (CFG.VIEW_H / G.cam.zoom) * sy;
  m.strokeStyle = 'rgba(215, 236, 255, 0.5)';
  m.strokeRect(G.cam.x * sx - vw / 2, G.cam.y * sy - vh / 2, vw, vh);
  // Station.
  m.fillStyle = CFG.COL.gold;
  m.fillRect(G.sector.station.x * sx - 3, G.sector.station.y * sy - 3, 6, 6);
  // Planets: coloured when scanned, grey when not.
  for (const p of G.sector.planets) {
    m.fillStyle = p.surveyed ? CFG.COL.gold : p.scanned ? p.typeDef.base : '#5a6a80';
    m.beginPath();
    m.arc(p.x * sx, p.y * sy, p.surveyed ? 3.4 : 2.6, 0, Math.PI * 2);
    m.fill();
  }
  // Found anomalies.
  m.fillStyle = CFG.COL.cyan;
  for (const a of G.sector.anomalies) {
    if (!a.found || a.used) continue;
    m.beginPath();
    m.arc(a.x * sx, a.y * sy, 2.2, 0, Math.PI * 2);
    m.fill();
  }
  // The ship, always on top.
  const ship = G.ship;
  m.save();
  m.translate(ship.x * sx, ship.y * sy);
  m.rotate(ship.angle);
  m.fillStyle = '#ffffff';
  m.beginPath();
  m.moveTo(6, 0); m.lineTo(-4, -4); m.lineTo(-4, 4); m.closePath();
  m.fill();
  m.restore();
}
