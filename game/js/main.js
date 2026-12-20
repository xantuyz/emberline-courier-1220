// Emberline Courier — main loop: four dusk sorties over one canyon map.
// Ring run, parcel drops, a PAPI landing and a gusty lantern run, with
// barrel-roll aerobatics, combo scoring and a campaign logbook.
import { makePlane, stepFlight } from "./flight-model.js";
import { riverX, RUNWAY } from "./canyon-terrain.js";
import { makeCamera, projector, updateCamera } from "./chase-cockpit-camera.js";
import { drawSky } from "./sky-sunset.js";
import { drawWorld, drawRunwayLights, drawVillageWindows } from "./canyon-world-render.js";
import { drawPlane, drawParcel } from "./bush-plane.js";
import { drawHud, formatTime } from "./hud-tapes.js";
import { drawCockpit } from "./cockpit-instruments.js";
import { makeInput } from "./keyboard-mouse-input.js";
import { startRingRun, updateRingRun } from "./ring-run-mission.js";
import { startParcelDrop, updateParcelDrop, releaseParcel } from "./parcel-drop-crosswind.js";
import { startLanding, updateLanding, papiWhites } from "./landing-papi-score.js";
import { makeAudio } from "./engine-audio-synth.js";
import { makeAerobatics, startBarrelRoll, updateAerobatics,
         seedSmokeTrail, drawSmokeTrail } from "./aerobatics-combo-smoke.js";
import { startLanternRun, updateLanternRun, gustWind } from "./lantern-gust-sortie.js";
import { loadLogbook, recordFlight, logbookLines } from "./campaign-logbook.js";

const canvas = document.getElementById("view");
const ctx = canvas.getContext("2d");
const W = canvas.width, H = canvas.height;
const audio = makeAudio();
const params = new URLSearchParams(location.search);
const shotMode = params.get("shot");

const state = {
  mode: "menu", sortie: 1, sortieName: "Canyon Ring Run",
  plane: makePlane(), cam: makeCamera(),
  wind: { x: 2.5, z: 0.5 }, rings: null, ringIndex: 0,
  zones: null, zoneIndex: 0, dropTarget: null, parcel: null, carrying: false,
  score: 0, time: 0, objective: "", message: "", messageT: 0,
  papi: 2, touchdown: null, lastVy: 0, paused: false, endTimer: 0,
  aero: makeAerobatics(), gold: 2100, silver: 1500, gustPhase: 0,
  logbook: loadLogbook(),
  finish(title, lines) { finishSortie(title, lines); },
};
const SORTIES = {
  1: { name: "Canyon Ring Run", wind: { x: 2.5, z: 0.5 }, gold: 2100, silver: 1500 },
  2: { name: "Cliff Post Drop", wind: { x: 6.5, z: 1.2 }, gold: 1250, silver: 850 },
  3: { name: "Last-Light Landing", wind: { x: -4.2, z: 0.4 }, gold: 950, silver: 650 },
  4: { name: "Lantern Gust Run", wind: { x: 5.2, z: 0.8 }, gold: 2900, silver: 2000 },
};
function spawn(sortie) {
  const p = state.plane = makePlane();
  state.rings = null; state.dropTarget = null; state.parcel = null;
  state.carrying = false; state.touchdown = null;
  state.score = 0; state.time = 0; state.message = ""; state.endTimer = 0;
  state.wind = { ...SORTIES[sortie].wind };
  state.sortieName = SORTIES[sortie].name;
  state.gold = SORTIES[sortie].gold; state.silver = SORTIES[sortie].silver;
  state.aero = makeAerobatics();
  if (sortie === 1) {
    Object.assign(p, { x: riverX(1540), y: 152, z: 1540, heading: 0.06,
                       speed: 54, throttle: 0.74, onGround: false });
    startRingRun(state);
  } else if (sortie === 2) {
    Object.assign(p, { x: riverX(1080), y: 215, z: 1080, heading: 0,
                       speed: 49, throttle: 0.66, onGround: false, fuel: 88 });
    startParcelDrop(state);
  } else if (sortie === 3) {
    Object.assign(p, { x: RUNWAY.x + 34, y: RUNWAY.elev + 96, z: RUNWAY.z + 1280,
                       heading: -0.03, pitch: -0.04, speed: 43, throttle: 0.34,
                       flap: 1, onGround: false, fuel: 34 });
    startLanding(state);
  } else {
    Object.assign(p, { x: riverX(1620), y: 158, z: 1620, heading: 0.04,
                       speed: 56, throttle: 0.78, onGround: false, fuel: 58 });
    startLanternRun(state);
  }
  snapCamera();
}
function snapCamera() {
  const p = state.plane, cam = state.cam;
  cam.heading = p.heading; cam.pitch = p.pitch * 0.55 - 0.10; cam.roll = p.roll * 0.45;
  const back = 16.8 + p.speed * 0.066, lift = 4.6 + p.speed * 0.02;
  cam.x = p.x - Math.sin(p.heading) * back;
  cam.z = p.z + Math.cos(p.heading) * back;
  cam.y = p.y + lift;
  if (cam.mode === "cockpit") updateCamera(cam, p, 1);
}
function startSortie(n) {
  state.sortie = n;
  state.mode = "flying";
  state.paused = false;
  spawn(n);
  document.getElementById("menu").classList.add("hidden");
  document.getElementById("results").classList.add("hidden");
  audio.unlock();
}
function finishSortie(title, lines) {
  if (state.mode !== "flying") return;
  state.mode = "results";
  const s = SORTIES[state.sortie];
  const medal = state.score >= s.gold ? "Gold" : state.score >= s.silver ? "Silver" : "Bronze";
  document.getElementById("result-kicker").textContent =
    `${state.sortieName.toUpperCase()} · ${formatTime(state.time)}`;
  document.getElementById("result-title").textContent = `${title} — ${medal}`;
  recordFlight(state.logbook, state.sortie, state.score, medal);
  const book = logbookLines(state.logbook,
    ["Ring Run best", "Parcel Drop best", "Landing best", "Lantern Run best"]);
  document.getElementById("result-lines").innerHTML =
    lines.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join("") +
    `<div>Final score<b>${state.score}</b></div>` +
    book.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join("");
  document.getElementById("results").classList.remove("hidden");
  audio.event("finish");
}
function crashSortie() {
  state.mode = "results";
  document.getElementById("result-kicker").textContent = state.sortieName.toUpperCase();
  document.getElementById("result-title").textContent = state.plane.crashed;
  document.getElementById("result-lines").innerHTML =
    `<div>Score banked<b>${state.score}</b></div>` +
    `<div>Airborne<b>${formatTime(state.time)}</b></div>` +
    `<div>Fuel left<b>${Math.round(state.plane.fuel)}%</b></div>`;
  document.getElementById("results").classList.remove("hidden");
  audio.event("crash");
}
const input = makeInput(canvas, {
  onFirstGesture: () => audio.unlock(),
  onWheel: (d) => { state.plane.throttle = Math.max(0, Math.min(1, state.plane.throttle + d)); },
  onKey(code) {
    audio.unlock();
    if (code === "Digit1") startSortie(1);
    else if (code === "Digit2") startSortie(2);
    else if (code === "Digit3") startSortie(3);
    else if (code === "Digit4") startSortie(4);
    else if (code === "KeyQ" || code === "KeyE") {
      const events = [];
      startBarrelRoll(state, code === "KeyQ" ? -1 : 1, events);
      events.forEach((e) => audio.event(e));
    }
    else if (code === "KeyC") {
      state.cam.mode = state.cam.mode === "chase" ? "cockpit" : "chase";
      snapCamera();
    } else if (code === "KeyF") {
      state.plane.flap = state.plane.flap > 0.5 ? 0 : 1;
      toast(state.plane.flap ? "Flaps down" : "Flaps up");
    } else if (code === "Space" && state.mode === "flying" && state.sortie === 2) {
      const events = []; releaseParcel(state, events);
      events.forEach((e) => audio.event(e));
    } else if (code === "KeyP" && state.mode === "flying") {
      state.paused = !state.paused;
      toast(state.paused ? "Paused" : "Flying");
    } else if (code === "KeyR" && state.mode !== "menu") startSortie(state.sortie);
    else if (code === "KeyM") toast(audio.toggleMute() ? "Muted" : "Sound on");
    else if (code === "Escape") showMenu();
  },
});
function toast(text) {
  const el = document.getElementById("toast");
  el.textContent = text;
  el.classList.remove("hidden");
  setTimeout(() => el.classList.add("hidden"), 1400);
}
function showMenu() {
  state.mode = "menu";
  document.getElementById("results").classList.add("hidden");
  document.getElementById("menu").classList.remove("hidden");
  menuScene();
}
document.querySelectorAll("[data-sortie]").forEach((b) =>
  b.addEventListener("click", () => startSortie(Number(b.dataset.sortie))));
document.getElementById("again").addEventListener("click", () => startSortie(state.sortie));
document.getElementById("tomenu").addEventListener("click", showMenu);

function menuScene() {
  spawn(1);
  const p = state.plane;
  Object.assign(p, { x: riverX(640) - 12, y: 122, z: 650, heading: 0.1, roll: -0.3, speed: 57 });
  state.rings[0].done = true; state.ringIndex = 1;
  snapCamera();
}
// Deterministic scenic poses for the entry screenshots: real renders of the
// game itself, frozen mid-sortie so the cover can be composed honestly.
function shotScene(n) {
  document.getElementById("menu").classList.add("hidden");
  state.mode = "flying";
  if (n === 1) {
    spawn(1);
    const p = state.plane, ring = state.rings[2];
    Object.assign(p, { x: ring.x - 20, y: ring.y + 7, z: ring.z + 188, heading: 0.105,
                       roll: -0.24, pitch: 0.01, speed: 58, throttle: 0.78, fuel: 82 });
    state.rings[0].done = true; state.rings[1].done = true;
    state.ringIndex = 2; state.score = 1560; state.time = 74;
    state.aero.combo = 3; state.aero.gLoad = 1.8; state.aero.rolls = 1;
    state.objective = "Ring 3 of 8 — 188 m ahead";
    state.message = "Clean! Ring 2 of 8 · combo x3"; state.messageT = 99;
  } else if (n === 2) {
    spawn(3);
    const p = state.plane;
    Object.assign(p, { x: RUNWAY.x + 5, y: RUNWAY.elev + 11, z: RUNWAY.z + 335,
                       heading: -0.012, pitch: -0.04, roll: 0.04, speed: 41,
                       throttle: 0.38, fuel: 31 });
    state.cam.mode = "cockpit";
    state.score = 0; state.time = 96;
    state.objective = "Final approach — threshold 335 m · PAPI 2W 2R";
  } else if (n === 3) {
    spawn(2);
    const p = state.plane, zone = state.dropTarget;
    Object.assign(p, { x: zone.x + 322, y: 266, z: zone.z + 300, heading: -0.7,
                       roll: -0.34, pitch: -0.13, speed: 47, throttle: 0.62, fuel: 71 });
    state.carrying = false;
    state.parcel = { x: zone.x + 92, y: 178, z: zone.z + 104, vx: 8, vz: -14, vy: -6 };
    state.score = 1250; state.time = 132;
    state.aero.combo = 2; state.aero.gLoad = 1.5;
    state.objective = `${zone.name} beacon 150 m · parcel away`;
    state.message = "Parcel away!"; state.messageT = 99;
  } else {
    spawn(4);
    const p = state.plane, gate = state.rings[5];
    Object.assign(p, { x: gate.x - 26, y: gate.y + 10, z: gate.z + 205, heading: 0.12,
                       roll: -0.18, rollVisual: 0.85, pitch: 0.02, speed: 61,
                       throttle: 0.84, fuel: 44, hull: 92 });
    state.rings.forEach((r, i) => { r.done = i < 5; });
    state.ringIndex = 5; state.score = 2380; state.time = 151;
    state.aero.combo = 4; state.aero.gLoad = 3.4; state.aero.rolls = 2;
    seedSmokeTrail(state);
    state.objective = "Lantern 6 of 10 — gusting crosswind";
    state.message = "Barrel roll! +480 · combo x4"; state.messageT = 99;
  }
  state.papi = papiWhites(state.plane);
  snapCamera();
}
function step(dt) {
  if (state.mode !== "flying" || state.paused || shotMode) return;
  state.time += dt;
  state.lastVy = state.plane.vy;
  const events = [];
  const wind = state.sortie === 4 ? gustWind(state, dt) : state.wind;
  stepFlight(state.plane, input.read(), wind, dt);
  updateAerobatics(state, dt, events);
  if (state.sortie === 1) updateRingRun(state, dt, events);
  else if (state.sortie === 2) updateParcelDrop(state, dt, events);
  else if (state.sortie === 3) updateLanding(state, dt, events);
  else updateLanternRun(state, dt, events);
  state.papi = papiWhites(state.plane);
  events.forEach((e) => audio.event(e));
  if (state.messageT > 0) { state.messageT -= dt; if (state.messageT <= 0) state.message = ""; }
  if (state.plane.crashed && state.mode === "flying") {
    state.endTimer += dt;
    state.message = state.plane.crashed;
    if (state.endTimer > 1.4) crashSortie();
  }
  audio.update(state.plane);
}
function render(time, dt = 1 / 60) {
  const cam = state.cam;
  if (!shotMode) updateCamera(cam, state.plane, Math.min(0.05, dt));
  else if (cam.mode === "cockpit") updateCamera(cam, state.plane, 1);
  state.plane.propAngle += shotMode ? 0.9 : 0;
  drawSky(ctx, W, H, cam, time);
  const project = projector(cam, W, H);
  drawWorld(ctx, project, cam, state, time);
  drawRunwayLights(ctx, project, state);
  drawVillageWindows(ctx, project, time);
  drawParcel(ctx, project, state.parcel);
  drawSmokeTrail(ctx, project, state);
  if (cam.mode === "chase") {
    drawPlane(ctx, project, state.plane, state.carrying, time);
  } else {
    drawCockpit(ctx, W, H, state, time);
  }
  if (state.mode !== "menu") drawHud(ctx, W, H, state);
}
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  step(dt);
  render(now / 1000, dt);
  requestAnimationFrame(frame);
}
if (shotMode) shotScene(Number(shotMode));
else menuScene();
requestAnimationFrame(frame);
