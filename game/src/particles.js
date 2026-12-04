// ASTRAL DRIFT — particles and floating text: engine trail, pickup
// sparkles, hazard bursts, scan rings and the little gain labels that
// float up whenever something is collected.

function newParticles() {
  return { list: [], rings: [], texts: [] };
}

function spawnParticle(P, x, y, vx, vy, life, size, color, drag) {
  if (P.list.length > 420) P.list.shift();
  P.list.push({ x, y, vx, vy, life, maxLife: life, size, color, drag: drag || 0.98 });
}

function burst(P, x, y, color, count, speed, life) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = (0.3 + Math.random() * 0.7) * speed;
    spawnParticle(P, x, y, Math.cos(a) * s, Math.sin(a) * s,
      life * (0.5 + Math.random() * 0.5), 1.5 + Math.random() * 2.5, color, 0.96);
  }
}

function spawnRing(P, x, y, color, maxR, life) {
  P.rings.push({ x, y, color, r: 8, maxR, life, maxLife: life });
}

function floatText(P, x, y, text, color) {
  if (P.texts.length > 24) P.texts.shift();
  P.texts.push({ x, y, text, color, life: 1.6, maxLife: 1.6 });
}

function stepParticles(P, dt) {
  for (let i = P.list.length - 1; i >= 0; i--) {
    const p = P.list[i];
    p.life -= dt;
    if (p.life <= 0) { P.list.splice(i, 1); continue; }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= p.drag;
    p.vy *= p.drag;
  }
  for (let i = P.rings.length - 1; i >= 0; i--) {
    const r = P.rings[i];
    r.life -= dt;
    if (r.life <= 0) { P.rings.splice(i, 1); continue; }
    const t = 1 - r.life / r.maxLife;
    r.r = 8 + (r.maxR - 8) * (1 - Math.pow(1 - t, 3));
  }
  for (let i = P.texts.length - 1; i >= 0; i--) {
    const t = P.texts[i];
    t.life -= dt;
    if (t.life <= 0) { P.texts.splice(i, 1); continue; }
    t.y -= 34 * dt;
  }
}
