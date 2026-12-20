// Sortie 3 — Last-Light Landing: PAPI glidepath lights, touchdown scoring
// on sink rate, centreline and speed, with fuel as the clock.
import { RUNWAY } from "./canyon-terrain.js";

// Whites showing on the PAPI: 2 = on glidepath, 4 = high, 0 = low.
export function papiWhites(plane) {
  const distToThreshold = plane.z - (RUNWAY.z + RUNWAY.length / 2 - 90);
  if (distToThreshold < 30 || distToThreshold > 3200) return 2;
  const idealY = RUNWAY.elev + Math.tan(0.052) * distToThreshold; // 3 degree path
  const err = (plane.y - idealY) / Math.max(40, distToThreshold);
  if (err > 0.028) return 4;
  if (err > 0.009) return 3;
  if (err > -0.009) return 2;
  if (err > -0.028) return 1;
  return 0;
}
export function startLanding(state) {
  state.objective = "Land northbound on the mesa strip — two whites, two reds";
  state.touchdown = null;
}
export function updateLanding(state, dt, events) {
  const p = state.plane;
  state.papi = papiWhites(p);
  if (!state.touchdown && p.onGround && p.speed > 8 &&
      Math.abs(p.x - RUNWAY.x) < RUNWAY.width && Math.abs(p.z - RUNWAY.z) < RUNWAY.length / 2) {
    state.touchdown = {
      sink: Math.abs(state.lastVy || 0), offset: Math.abs(p.x - RUNWAY.x),
      speed: p.speed, zone: Math.abs(p.z - (RUNWAY.z + RUNWAY.length / 2 - 120)),
    };
    events.push("touchdown");
    state.message = "Touchdown — brake with Space";
    state.messageT = 2.4;
  }
  if (state.touchdown && p.onGround && p.speed < 1.5) {
    const t = state.touchdown;
    const sinkPts = Math.max(0, 400 - t.sink * 62);
    const linePts = Math.max(0, 300 - t.offset * 17);
    const zonePts = Math.max(0, 300 - t.zone * 1.5);
    const fuelPts = Math.round(p.fuel * 2);
    state.score += Math.round(sinkPts + linePts + zonePts + fuelPts);
    state.finish("Parked before dark", [
      ["Touchdown sink", `${t.sink.toFixed(1)} m/s`],
      ["Centreline offset", `${t.offset.toFixed(1)} m`],
      ["Touchdown speed", `${Math.round(t.speed * 1.944)} kt`],
      ["Fuel to spare", `${Math.round(p.fuel)}%`],
      ["Hull remaining", `${Math.round(p.hull)}%`],
    ]);
  } else if (!state.touchdown) {
    const dist = Math.max(0, p.z - (RUNWAY.z + RUNWAY.length / 2));
    state.objective = dist > 60
      ? `Final approach — threshold ${Math.round(dist)} m · PAPI ${state.papi} white`
      : "Over the numbers — flare gently";
  }
}
