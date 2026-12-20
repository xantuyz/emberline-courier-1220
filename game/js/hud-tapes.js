// HUD: big ALT / SPD / HDG tapes readable at thumbnail size, throttle, fuel
// and hull bars, crosswind arrow, objective banner and a river minimap.
import { headingDeg } from "./flight-model.js";
import { riverX, RUNWAY } from "./canyon-terrain.js";
import { medalPace } from "./campaign-logbook.js";

const PANEL = "rgba(24,12,34,0.72)", INK = "#ffe9c9", AMBER = "#ffb02e";
function box(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = "rgba(255,176,92,0.5)"; ctx.lineWidth = 1.4; ctx.stroke();
}
function tape(ctx, x, y, value, label, unit, step, fmt) {
  box(ctx, x, y, 118, 196);
  ctx.fillStyle = AMBER; ctx.font = "700 15px Trebuchet MS, sans-serif";
  ctx.textAlign = "center"; ctx.fillText(label, x + 59, y + 24);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 4, y + 36, 110, 118); ctx.clip();
  ctx.font = "600 19px Trebuchet MS, sans-serif";
  for (let i = -3; i <= 3; i++) {
    const v = Math.round(value / step) * step + i * step;
    if (v < 0) continue;
    const yy = y + 98 - (v - value) / step * 31;
    ctx.fillStyle = i === 0 ? "#ffffff" : "rgba(255,233,201,0.62)";
    ctx.fillText(fmt(v), x + 59, yy + 6);
    ctx.fillRect(x + 12, yy - 1, 14, 2); ctx.fillRect(x + 92, yy - 1, 14, 2);
  }
  ctx.restore();
  ctx.fillStyle = "rgba(255,176,46,0.92)";
  ctx.beginPath(); ctx.roundRect(x + 14, y + 158, 90, 30, 8); ctx.fill();
  ctx.fillStyle = "#2a1408"; ctx.font = "800 21px Trebuchet MS, sans-serif";
  ctx.fillText(`${fmt(Math.round(value))} ${unit}`, x + 59, y + 180);
}
export function drawHud(ctx, w, h, state) {
  const p = state.plane;
  const altFt = Math.max(0, (p.y - 10)) * 3.28;
  const spdKt = p.speed * 1.944;
  tape(ctx, 18, h / 2 - 118, spdKt, "SPEED", "kt", 20, (v) => `${v}`);
  tape(ctx, w - 136, h / 2 - 118, altFt, "ALTITUDE", "ft", 200, (v) => `${v}`);
  // Heading strip across the top.
  const hdg = headingDeg(p);
  box(ctx, w / 2 - 190, 14, 380, 58);
  ctx.save();
  ctx.beginPath(); ctx.rect(w / 2 - 182, 18, 364, 34); ctx.clip();
  ctx.font = "700 19px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  for (let d = -60; d <= 60; d += 15) {
    const v = ((Math.round(hdg / 15) * 15 + d) % 360 + 360) % 360;
    const xx = w / 2 + (v - hdg > 180 ? v - hdg - 360 : v - hdg < -180 ? v - hdg + 360 : v - hdg) * 3.1;
    const name = { 0: "N", 45: "NE", 90: "E", 135: "SE", 180: "S", 225: "SW", 270: "W", 315: "NW" }[v];
    ctx.fillStyle = name ? "#ffd98a" : "rgba(255,233,201,0.6)";
    ctx.fillText(name || (v % 30 === 0 ? `${v / 10}` : "·"), xx, 44);
  }
  ctx.restore();
  ctx.fillStyle = AMBER;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 9, 54); ctx.lineTo(w / 2 + 9, 54); ctx.lineTo(w / 2, 66);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffffff"; ctx.font = "800 22px Trebuchet MS, sans-serif";
  ctx.fillText(`HDG ${String(Math.round(hdg)).padStart(3, "0")}°`, w / 2, 96);
  // Objective + score + timer, top-left.
  box(ctx, 18, 14, 374, 86);
  ctx.textAlign = "left"; ctx.fillStyle = AMBER;
  ctx.font = "700 14px Trebuchet MS, sans-serif";
  ctx.fillText(state.sortieName.toUpperCase(), 34, 38);
  ctx.fillStyle = INK; ctx.font = "700 20px Trebuchet MS, sans-serif";
  ctx.fillText(state.objective, 34, 66);
  ctx.font = "600 16px Trebuchet MS, sans-serif"; ctx.fillStyle = "#f4d9b8";
  ctx.fillText(`Score ${state.score}   ·   ${formatTime(state.time)}`, 34, 90);
  // Medal pace, combo multiplier and G-load pills under the objective.
  const pace = medalPace(state.score, { gold: state.gold || 99999, silver: state.silver || 9999 });
  const pills = [
    { text: pace.label, color: pace.color },
    { text: `COMBO x${state.aero ? state.aero.combo : 1}`, color: "#7dffce" },
    { text: `${(state.aero ? state.aero.gLoad : 1).toFixed(1)} G`, color: "#ffd98a" },
  ];
  let px = 18;
  ctx.font = "800 14px Trebuchet MS, sans-serif";
  for (const pill of pills) {
    const pw = ctx.measureText(pill.text).width + 26;
    ctx.fillStyle = "rgba(24,12,34,0.72)";
    ctx.beginPath(); ctx.roundRect(px, 108, pw, 28, 14); ctx.fill();
    ctx.strokeStyle = pill.color; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = pill.color; ctx.textAlign = "center";
    ctx.fillText(pill.text, px + pw / 2, 127);
    px += pw + 8;
  }
  ctx.textAlign = "left";
  if (state.cam.mode !== "cockpit") drawBars(ctx, w, h, state);
  drawWind(ctx, w, h, state);
  drawMinimap(ctx, w, h, state);
  if (p.stalled) banner(ctx, w, h, "STALL — nose down, add power", "#ff5a4b");
  else if (p.fuel < 18 && !p.onGround) banner(ctx, w, h, "LOW FUEL — land soon", "#ffb02e");
  if (state.message) {
    ctx.font = "800 30px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
    ctx.fillStyle = "rgba(24,12,34,0.66)";
    const tw = ctx.measureText(state.message).width + 44;
    ctx.beginPath(); ctx.roundRect(w / 2 - tw / 2, h * 0.16, tw, 48, 24); ctx.fill();
    ctx.fillStyle = "#ffd98a"; ctx.fillText(state.message, w / 2, h * 0.16 + 34);
  }
  // Controls reminder, small but always honest about keyboard + mouse.
  ctx.font = "600 14.5px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,233,201,0.85)";
  ctx.fillText("Mouse yoke · wheel throttle · W/S power · F flaps · Q/E barrel roll · Space drop · C camera",
               w / 2, h - 14);
}
function banner(ctx, w, h, text, color) {
  ctx.font = "800 27px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.fillText(text, w / 2, h * 0.24);
}
function drawBars(ctx, w, h, state) {
  const p = state.plane, x = 18, y = h - 142;
  box(ctx, x, y, 238, 118);
  const bar = (label, v, color, yy) => {
    ctx.textAlign = "left"; ctx.fillStyle = INK;
    ctx.font = "700 14px Trebuchet MS, sans-serif";
    ctx.fillText(label, x + 14, yy + 4);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath(); ctx.roundRect(x + 84, yy - 8, 132, 13, 6); ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + 84, yy - 8, 132 * Math.max(0, Math.min(1, v)), 13, 6); ctx.fill();
  };
  bar("POWER", p.throttle, "#ffb02e", y + 26);
  bar("FUEL", p.fuel / 100, p.fuel < 18 ? "#ff5a4b" : "#7dffce", y + 54);
  bar("HULL", p.hull / 100, p.hull < 45 ? "#ff5a4b" : "#ffd98a", y + 82);
  ctx.fillStyle = p.flap > 0.5 ? "#7dffce" : "rgba(255,233,201,0.6)";
  ctx.font = "800 13px Trebuchet MS, sans-serif"; ctx.textAlign = "right";
  ctx.fillText(p.flap > 0.5 ? "FLAPS DOWN" : "FLAPS UP", x + 224, y + 110);
}
function drawWind(ctx, w, h, state) {
  const x = w - 150, y = 14;
  box(ctx, x, y, 132, 86);
  ctx.textAlign = "center"; ctx.fillStyle = AMBER;
  ctx.font = "700 14px Trebuchet MS, sans-serif";
  ctx.fillText("CROSSWIND", x + 66, y + 24);
  const kt = Math.round(Math.hypot(state.wind.x, state.wind.z) * 1.944);
  const ang = Math.atan2(state.wind.x, -state.wind.z);
  ctx.save(); ctx.translate(x + 40, y + 56); ctx.rotate(ang);
  ctx.fillStyle = "#7dffce";
  ctx.beginPath();
  ctx.moveTo(0, -16); ctx.lineTo(7, 4); ctx.lineTo(2.4, 4); ctx.lineTo(2.4, 15);
  ctx.lineTo(-2.4, 15); ctx.lineTo(-2.4, 4); ctx.lineTo(-7, 4);
  ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = "#ffffff"; ctx.font = "800 24px Trebuchet MS, sans-serif";
  ctx.fillText(`${kt} kt`, x + 88, y + 64);
}
function drawMinimap(ctx, w, h, state) {
  const x = w - 150, y = h - 196, mw = 132, mh = 172;
  box(ctx, x, y, mw, mh);
  const mapX = (wx) => x + mw / 2 + wx * 0.032;
  const mapY = (wz) => y + mh / 2 + wz * 0.028;
  ctx.strokeStyle = "rgba(64,200,196,0.9)"; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let z = -2600; z <= 2600; z += 160) {
    const px = mapX(riverX(z)), py = mapY(z);
    z === -2600 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.fillStyle = "#ffd98a";
  ctx.fillRect(mapX(RUNWAY.x) - 3, mapY(RUNWAY.z) - 8, 6, 16);
  if (state.rings) for (const r of state.rings) {
    ctx.fillStyle = r.done ? "#6effaa" : "#ffb02e";
    ctx.beginPath(); ctx.arc(mapX(r.x), mapY(r.z), 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (state.dropTarget) {
    ctx.fillStyle = "#7dffce";
    ctx.beginPath(); ctx.arc(mapX(state.dropTarget.x), mapY(state.dropTarget.z), 4.6, 0, Math.PI * 2); ctx.fill();
  }
  const p = state.plane;
  ctx.save(); ctx.translate(mapX(p.x), mapY(p.z)); ctx.rotate(p.heading);
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(5, 6); ctx.lineTo(0, 3); ctx.lineTo(-5, 6);
  ctx.closePath(); ctx.fill(); ctx.restore();
  ctx.fillStyle = AMBER; ctx.font = "700 12px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
  ctx.fillText("CANYON MAP", x + mw / 2, y + 16);
}
export function formatTime(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}
