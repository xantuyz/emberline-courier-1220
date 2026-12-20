// Aerobatics: Q/E barrel rolls with a smoke trail, G-meter load and a
// combo multiplier that rewards clean rings flown in quick succession.
export function makeAerobatics() {
  return { rollT: -1, rollDir: 1, combo: 1, comboT: 0, rolls: 0, gLoad: 1, trail: [] };
}
// Start a barrel roll if airborne and fast enough to carry it through.
export function startBarrelRoll(state, dir, events) {
  const p = state.plane, a = state.aero;
  if (state.mode !== "flying" || p.onGround || a.rollT >= 0) return false;
  if (p.speed < 34) { state.message = "Too slow to roll — dive first"; state.messageT = 1.6; return false; }
  a.rollT = 0; a.rollDir = dir;
  events.push("ring-ok");
  return true;
}
// Advance the roll, bleed a little energy, bank the bonus on completion.
export function updateAerobatics(state, dt, events) {
  const p = state.plane, a = state.aero;
  a.gLoad += ((1 + Math.abs(Math.tan(p.roll)) * 0.55) - a.gLoad) * Math.min(1, dt * 5);
  if (a.comboT > 0) { a.comboT -= dt; if (a.comboT <= 0) a.combo = 1; }
  if (a.rollT >= 0) {
    a.rollT += dt / 1.15; // a full roll takes just over a second
    const t = Math.min(1, a.rollT);
    p.rollVisual = a.rollDir * t * Math.PI * 2;
    p.speed = Math.max(20, p.speed - dt * 2.4); // rolls cost energy
    a.gLoad = 2.6 + Math.sin(t * Math.PI) * 1.1;
    if (a.rollT >= 1) {
      a.rollT = -1; p.rollVisual = 0; a.rolls++;
      const bonus = 120 * a.combo;
      state.score += bonus;
      a.combo = Math.min(5, a.combo + 1); a.comboT = 14;
      state.message = `Barrel roll! +${bonus} · combo x${a.combo}`;
      state.messageT = 2.2;
      events.push("ring-clean");
    }
  }
  // Wingtip smoke: dense while rolling, a faint ribbon in hard banks.
  const smoking = a.rollT >= 0 || Math.abs(p.roll) > 0.62;
  if (smoking && !p.onGround) {
    a.trail.push({ x: p.x, y: p.y - 0.4, z: p.z, life: 1.6 });
    if (a.trail.length > 90) a.trail.shift();
  }
  for (const s of a.trail) s.life -= dt;
  a.trail = a.trail.filter((s) => s.life > 0);
}
// Clean rings inside the combo window pay multiplied points.
export function comboRingBonus(state, base) {
  const a = state.aero;
  const paid = base * a.combo;
  a.combo = Math.min(5, a.combo + 1); a.comboT = 14;
  return paid;
}
// Seed a curling smoke ribbon behind the plane for composed scenes.
export function seedSmokeTrail(state) {
  const p = state.plane, a = state.aero;
  a.trail = [];
  for (let i = 0; i < 30; i++) {
    const back = i * 2.1, curl = Math.sin(i * 0.42) * 1.9;
    a.trail.push({
      x: p.x - Math.sin(p.heading) * back + Math.cos(p.heading) * curl,
      y: p.y - 0.4 + Math.cos(i * 0.42) * 2.6 + i * 0.05,
      z: p.z + Math.cos(p.heading) * back + Math.sin(p.heading) * curl,
      life: 1.6 - i * 0.02,
    });
  }
}
export function drawSmokeTrail(ctx, project, state) {
  const a = state.aero;
  if (!a || a.trail.length < 2) return;
  ctx.lineCap = "round";
  for (let i = 1; i < a.trail.length; i++) {
    const s0 = a.trail[i - 1], s1 = a.trail[i];
    const q0 = project(s0.x, s0.y, s0.z), q1 = project(s1.x, s1.y, s1.z);
    if (!q0 || !q1) continue;
    const fade = Math.max(0, Math.min(1, s1.life / 1.6));
    ctx.strokeStyle = `rgba(255,224,190,${0.55 * fade})`;
    ctx.lineWidth = Math.max(1.8, Math.min(11, 330 / q1.depth) * (1.7 - fade));
    ctx.beginPath(); ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); ctx.stroke();
  }
}
