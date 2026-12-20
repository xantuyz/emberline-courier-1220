// Sortie 2 — Cliff Post Drop: three parachute parcels for three villages.
// The crosswind pushes every drop sideways; aim upwind and score by distance.
import { dropZones, terrainHeight } from "./canyon-terrain.js";

export function startParcelDrop(state) {
  state.zones = dropZones();
  state.zoneIndex = 0;
  state.parcel = null;
  state.carrying = true;
  state.dropTarget = state.zones[0];
  state.objective = `Drop the parcel over ${state.dropTarget.name} (Space)`;
}
export function releaseParcel(state, events) {
  if (!state.carrying || state.parcel || state.plane.onGround) return;
  const p = state.plane;
  state.carrying = false;
  state.parcel = {
    x: p.x, y: p.y - 2, z: p.z,
    vx: Math.sin(p.heading) * p.speed * 0.55,
    vz: -Math.cos(p.heading) * p.speed * 0.55, vy: -2,
  };
  events.push("drop");
  state.message = "Parcel away!";
  state.messageT = 1.6;
}
export function updateParcelDrop(state, dt, events) {
  const parcel = state.parcel;
  if (parcel) {
    // Canopy drag bleeds forward speed; the wind takes over as it sinks.
    parcel.vx += (state.wind.x * 1.25 - parcel.vx) * dt * 0.55;
    parcel.vz += (state.wind.z * 1.25 - parcel.vz) * dt * 0.55;
    parcel.vy += (-6.2 - parcel.vy) * dt * 1.4;
    parcel.x += parcel.vx * dt;
    parcel.z += parcel.vz * dt;
    parcel.y += parcel.vy * dt;
    const ground = terrainHeight(parcel.x, parcel.z);
    if (parcel.y <= ground + 1) {
      const zone = state.dropTarget;
      const miss = Math.hypot(parcel.x - zone.x, parcel.z - zone.z);
      zone.delivered = miss;
      const points = miss < 26 ? 500 : miss < 55 ? 340 : miss < 110 ? 190 : miss < 220 ? 80 : 25;
      state.score += points;
      state.message = miss < 26 ? `Bullseye at ${zone.name}! +${points}`
        : `${Math.round(miss)} m from ${zone.name} · +${points}`;
      state.messageT = 2.6;
      events.push(miss < 55 ? "drop-good" : "drop-far");
      state.parcel = null;
      state.zoneIndex++;
      if (state.zoneIndex >= state.zones.length) {
        state.dropTarget = null;
        state.finish("All post delivered", state.zones.map((z) => [
          z.name, `${Math.round(z.delivered)} m from the beacon`,
        ]).concat([["Fuel remaining", `${Math.round(state.plane.fuel)}%`]]));
      } else {
        state.dropTarget = state.zones[state.zoneIndex];
        state.carrying = true; // next sack is winched up from the cargo bay
        state.objective = `Next: ${state.dropTarget.name} — aim upwind, Space to drop`;
      }
    }
  } else if (state.dropTarget) {
    const p = state.plane, zone = state.dropTarget;
    const dist = Math.hypot(p.x - zone.x, p.z - zone.z);
    state.objective = `${zone.name} beacon ${Math.round(dist)} m · Space drops the parcel`;
  }
}
