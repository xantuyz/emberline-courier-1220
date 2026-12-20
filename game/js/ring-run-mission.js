// Sortie 1 — Canyon Ring Run: eight amber rings down the river, scored by
// how cleanly you thread each centre, against the clock.
import { ringCourse } from "./canyon-terrain.js";
import { comboRingBonus } from "./aerobatics-combo-smoke.js";

export function startRingRun(state) {
  state.rings = ringCourse();
  state.ringIndex = 0;
  state.objective = "Ring 1 of 8 — follow the river north";
}
export function updateRingRun(state, dt, events) {
  const ring = state.rings[state.ringIndex];
  if (!ring) return;
  const p = state.plane;
  const dist = Math.hypot(p.x - ring.x, p.y - ring.y, p.z - ring.z);
  if (dist < ring.radius * 1.25) {
    const offset = Math.hypot(p.x - ring.x, p.y - ring.y) / ring.radius;
    ring.done = true;
    if (offset < 0.38) { ring.quality = "Clean"; state.score += comboRingBonus(state, 300); events.push("ring-clean"); }
    else if (offset < 0.85) { ring.quality = "Threaded"; state.score += 180; events.push("ring-ok"); }
    else { ring.quality = "Clipped the rim"; state.score += 80; p.hull -= 3; events.push("ring-clip"); }
    state.message = `${ring.quality}! Ring ${state.ringIndex + 1} of 8`;
    state.messageT = 2.2;
    state.ringIndex++;
    if (state.ringIndex >= state.rings.length) {
      const timeBonus = Math.max(0, Math.round(900 - state.time * 4));
      state.score += timeBonus;
      state.finish("Canyon run complete", [
        ["Rings threaded", `${state.rings.filter((r) => r.done).length} / 8`],
        ["Clean centres", `${state.rings.filter((r) => r.quality === "Clean").length}`],
        ["Time", `${state.time.toFixed(1)} s`],
        ["Time bonus", `+${timeBonus}`],
        ["Hull remaining", `${Math.round(p.hull)}%`],
      ]);
    } else {
      state.objective = `Ring ${state.ringIndex + 1} of 8 — ${Math.round(dist)} m ahead`;
    }
  } else if (p.z < ring.z - 130 && p.heading < 1.2) {
    // Sailed past it: turn back, the ring stays live.
    state.objective = `Ring ${state.ringIndex + 1} is behind you — turn back`;
  } else {
    state.objective = `Ring ${state.ringIndex + 1} of 8 — ${Math.round(dist)} m ahead`;
  }
}
