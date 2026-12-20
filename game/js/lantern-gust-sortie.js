// Sortie 4 — Lantern Gust Run: ten lit lantern gates down the darkening
// canyon, gusting crosswind that shoves the plane off line, tight fuel.
import { riverX } from "./canyon-terrain.js";
import { comboRingBonus } from "./aerobatics-combo-smoke.js";

export function lanternCourse() {
  const zs = [1320, 1010, 700, 390, 90, -210, -520, -830, -1140, -1460];
  return zs.map((z, i) => ({
    x: riverX(z) + (i % 2 ? 58 : -52), y: 138 - i * 6, z,
    radius: 20 - Math.min(5, i * 0.6), done: false, quality: null, lantern: true,
  }));
}
export function startLanternRun(state) {
  state.rings = lanternCourse();
  state.ringIndex = 0;
  state.gustPhase = 0;
  state.objective = "Lantern 1 of 10 — gusts off the mesa";
}
// Gusts breathe on a slow sine plus a sharper kick near the canyon bends.
export function gustWind(state, dt) {
  state.gustPhase = (state.gustPhase || 0) + dt;
  const t = state.gustPhase;
  const kick = Math.pow(Math.max(0, Math.sin(t * 0.9 + 1.3)), 3) * 5.5;
  return { x: state.wind.x + Math.sin(t * 0.55) * 3.4 + kick, z: state.wind.z };
}
export function updateLanternRun(state, dt, events) {
  const ring = state.rings[state.ringIndex];
  if (!ring) return;
  const p = state.plane;
  const dist = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
  if (dist < ring.radius * 1.25) {
    const offset = Math.hypot(p.x - ring.x, p.y - ring.y) / ring.radius;
    ring.done = true;
    if (offset < 0.38) {
      ring.quality = "Clean";
      state.score += comboRingBonus(state, 260);
      events.push("ring-clean");
    } else if (offset < 0.85) { ring.quality = "Threaded"; state.score += 160; events.push("ring-ok"); }
    else { ring.quality = "Clipped the rim"; state.score += 70; p.hull -= 3; events.push("ring-clip"); }
    state.message = `${ring.quality}! Lantern ${state.ringIndex + 1} of 10`;
    state.messageT = 2.2;
    state.ringIndex++;
    if (state.ringIndex >= state.rings.length) {
      const fuelBonus = Math.round(p.fuel * 4);
      state.score += fuelBonus;
      state.finish("Lantern run complete", [
        ["Lanterns threaded", `${state.rings.filter((r) => r.done).length} / 10`],
        ["Clean centres", `${state.rings.filter((r) => r.quality === "Clean").length}`],
        ["Barrel rolls", `${state.aero.rolls}`],
        ["Fuel bonus", `+${fuelBonus}`],
        ["Hull remaining", `${Math.round(p.hull)}%`],
      ]);
    } else {
      state.objective = `Lantern ${state.ringIndex + 1} of 10 — ${Math.round(dist)} m ahead`;
    }
  } else {
    state.objective = `Lantern ${state.ringIndex + 1} of 10 — ${Math.round(dist)} m ahead`;
  }
}
