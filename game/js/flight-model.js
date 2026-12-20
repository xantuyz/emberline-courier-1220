// Arcade flight model with discipline: energy, stall buffet, flap drag,
// coordinated banked turns, crosswind drift, fuel burn and hull damage.
import { terrainHeight, isWater, RUNWAY } from "./canyon-terrain.js";

export function makePlane() {
  return {
    x: RUNWAY.x, y: RUNWAY.elev + 2, z: RUNWAY.z + 210,
    heading: 0, pitch: 0, roll: 0, rollVisual: 0, speed: 0, throttle: 0,
    vy: 0, flap: 0, gearDown: true, onGround: true,
    fuel: 100, hull: 100, stalled: false, crashed: null, propAngle: 0,
  };
}
export const STALL_SPEED = 24;      // m/s, flaps shave it to ~19
export function stallSpeed(p) { return STALL_SPEED - p.flap * 5; }

// input: {pitch -1..1, roll -1..1, throttleDelta, brake}
export function stepFlight(p, input, wind, dt) {
  if (p.crashed) return;
  p.throttle = clamp(p.throttle + input.throttleDelta * dt * 0.55, 0, 1);
  const targetRoll = input.roll * 1.05;
  p.roll += (targetRoll - p.roll) * Math.min(1, dt * 3.2);
  const authority = clamp(p.speed / 46, 0.25, 1); // controls answer, weakly when slow
  p.pitch += input.pitch * dt * 0.85 * authority;
  p.pitch += (-p.pitch * 0.35) * dt;              // gentle pitch stability
  p.pitch = clamp(p.pitch, -0.62, 0.55);
  if (p.stalled) p.pitch -= dt * 0.9;             // nose drops in the stall

  // Energy: thrust vs drag vs gravity along the flight path.
  const thrust = p.throttle * 23;
  const drag = 0.0050 * p.speed * p.speed + p.flap * 2.6 + (input.brake ? 7 : 0);
  p.speed += (thrust - drag - Math.sin(p.pitch) * 9.8) * dt;
  p.speed = clamp(p.speed, 0, 118);

  p.stalled = !p.onGround && p.speed < stallSpeed(p);
  const liftK = clamp((p.speed - stallSpeed(p) * 0.55) / 30, 0, 1.25);
  let climb = Math.sin(p.pitch) * p.speed * liftK;
  if (p.stalled) climb = -7 - (stallSpeed(p) - p.speed) * 0.55; // mush and sink
  climb += thermalLift(p) ;
  p.vy += (climb - p.vy) * Math.min(1, dt * 2.6);

  // Coordinated turn: bank makes the turn, speed sets the radius.
  if (!p.onGround) p.heading += (Math.tan(p.roll) * 9.8 / Math.max(22, p.speed)) * dt;
  else p.heading += input.roll * dt * clamp(p.speed / 30, 0, 1) * 0.5;

  const vx = Math.sin(p.heading) * Math.cos(p.pitch) * p.speed + wind.x;
  const vz = -Math.cos(p.heading) * Math.cos(p.pitch) * p.speed + wind.z;
  p.x += vx * dt; p.z += vz * dt; p.y += p.vy * dt;
  p.propAngle += dt * (6 + p.throttle * 95);
  p.fuel = Math.max(0, p.fuel - dt * (0.22 + p.throttle * 1.15));
  if (p.fuel <= 0) p.throttle = Math.max(0, p.throttle - dt * 0.8);

  const ground = terrainHeight(p.x, p.z);
  const floorY = ground + 1.6;
  if (p.y <= floorY) {
    const onRunway = Math.abs(p.x - RUNWAY.x) < RUNWAY.width / 2 + 4 &&
                     Math.abs(p.z - RUNWAY.z) < RUNWAY.length / 2;
    const sink = -p.vy;
    if (isWater(p.x, p.z) && p.speed > 14) return crash(p, "Ditched in the river");
    if (!onRunway && p.speed > 34) return crash(p, "Flew into the canyon wall");
    if (sink > 9.5) return crash(p, "Hard landing — gear folded");
    if (sink > 5.2) { p.hull -= (sink - 5.2) * 9; }
    if (Math.abs(p.roll) > 0.55 && p.speed > 20) return crash(p, "Wingtip strike");
    p.y = floorY; p.vy = 0; p.onGround = true;
    p.pitch += (0 - p.pitch) * Math.min(1, dt * 6);
    p.roll += (0 - p.roll) * Math.min(1, dt * 6);
    if (input.brake || p.throttle < 0.05) p.speed = Math.max(0, p.speed - dt * 16);
    if (!onRunway && p.speed > 6) p.speed = Math.max(0, p.speed - dt * 22); // rough ground
  } else if (p.y > floorY + 2.5) {
    p.onGround = false;
  }
  if (p.hull <= 0) crash(p, "Airframe gave up");
}
function thermalLift(p) {
  // Evening thermals over the sun-baked mesa east of the river: a free
  // climb for pilots who route over the hot rock instead of the canyon.
  if (p.x > 420 && p.y > 150 && p.y < 330) return 1.9;
  if (p.x > 300 && p.y > 170 && p.y < 300) return 0.8;
  return 0;
}
function crash(p, why) { p.crashed = why; p.speed = 0; p.throttle = 0; }
export function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
export function headingDeg(p) {
  return ((p.heading * 180 / Math.PI) % 360 + 360) % 360;
}
