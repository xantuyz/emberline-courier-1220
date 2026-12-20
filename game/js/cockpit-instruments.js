// Lit cockpit: glareshield, round gauges with needles, yoke and nose ahead.
import { headingDeg } from "./flight-model.js";

function gauge(ctx, x, y, r, label, frac, text, dangerFrom = 2) {
  ctx.fillStyle = "#17101f";
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,176,92,0.75)"; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const danger = i / 10 >= dangerFrom;
    ctx.strokeStyle = danger ? "#ff5a4b" : "rgba(255,233,201,0.8)";
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const a = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = "#ffb02e"; ctx.lineWidth = 4; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.74); ctx.stroke();
  ctx.fillStyle = "#ffd98a";
  ctx.beginPath(); ctx.arc(x, y, r * 0.12, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,233,201,0.85)";
  ctx.font = `700 ${Math.max(11, r * 0.24)}px Trebuchet MS, sans-serif`;
  ctx.fillText(label, x, y + r * 0.52);
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 ${Math.max(13, r * 0.3)}px Trebuchet MS, sans-serif`;
  ctx.fillText(text, x, y - r * 0.34);
}
export function drawCockpit(ctx, w, h, state, time) {
  const p = state.plane;
  const panelY = h * 0.70;
  // Nose cowling and spinner low in the frame, prop blur over it.
  ctx.fillStyle = "#e86e2c";
  ctx.beginPath();
  ctx.moveTo(w * 0.36, panelY + 6);
  ctx.quadraticCurveTo(w / 2, h * 0.585, w * 0.64, panelY + 6);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(40,30,40,0.13)";
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.60, w * 0.088, h * 0.135, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,170,0.35)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(w / 2, h * 0.60, w * 0.088, h * 0.135, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(30,22,30,0.38)"; ctx.lineWidth = 4; ctx.lineCap = "round";
  const pa = p.propAngle;
  ctx.beginPath();
  ctx.moveTo(w / 2 - Math.cos(pa) * w * 0.105, h * 0.60 - Math.sin(pa) * h * 0.145);
  ctx.lineTo(w / 2 + Math.cos(pa) * w * 0.105, h * 0.60 + Math.sin(pa) * h * 0.145);
  ctx.stroke();
  ctx.fillStyle = "#f2a541";
  ctx.beginPath(); ctx.arc(w / 2, h * 0.60, 13, 0, Math.PI * 2); ctx.fill();
  // Instrument panel with warm backlight.
  const grad = ctx.createLinearGradient(0, panelY, 0, h);
  grad.addColorStop(0, "#2e1c3a"); grad.addColorStop(1, "#170d22");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, h); ctx.lineTo(0, panelY + 34);
  ctx.quadraticCurveTo(w / 2, panelY - 42, w, panelY + 34);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(255,176,92,0.55)"; ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, panelY + 34);
  ctx.quadraticCurveTo(w / 2, panelY - 42, w, panelY + 34);
  ctx.stroke();
  const gy = panelY + (h - panelY) * 0.52, r = Math.min(64, h * 0.088);
  const altFt = Math.max(0, (p.y - 10)) * 3.28, spdKt = p.speed * 1.944;
  gauge(ctx, w * 0.30, gy, r, "AIRSPEED kt", spdKt / 220, `${Math.round(spdKt)}`, 0.82);
  gauge(ctx, w * 0.415, gy, r, "ALTITUDE ft", (altFt % 1000) / 1000, `${Math.round(altFt)}`);
  gauge(ctx, w * 0.53, gy, r, "HEADING", headingDeg(p) / 360,
        `${String(Math.round(headingDeg(p))).padStart(3, "0")}°`);
  gauge(ctx, w * 0.645, gy, r, "VERT ft/m", 0.5 + p.vy * 0.028,
        `${Math.round(p.vy * 197)}`);
  gauge(ctx, w * 0.75, gy, r * 0.82, "FUEL", p.fuel / 100, `${Math.round(p.fuel)}%`, 0);
  // Attitude ball left of the stack.
  const ax = w * 0.185, ay = gy;
  ctx.save();
  ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2); ctx.clip();
  ctx.translate(ax, ay); ctx.rotate(-p.roll);
  ctx.fillStyle = "#7a4a8c"; ctx.fillRect(-r * 1.4, -r * 1.4 + p.pitch * r * 1.6, r * 2.8, r * 1.4);
  ctx.fillStyle = "#8c4a34"; ctx.fillRect(-r * 1.4, p.pitch * r * 1.6, r * 2.8, r * 1.4);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,176,92,0.75)"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(ax, ay, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(ax - r * 0.55, ay); ctx.lineTo(ax - r * 0.16, ay);
  ctx.moveTo(ax + r * 0.16, ay); ctx.lineTo(ax + r * 0.55, ay);
  ctx.stroke();
  // Warning lamps: stall, flap, low fuel.
  const lamp = (x, label, on, color) => {
    ctx.fillStyle = on ? color : "rgba(255,255,255,0.13)";
    ctx.beginPath(); ctx.roundRect(x, panelY + 26, 86, 26, 7); ctx.fill();
    ctx.fillStyle = on ? "#2a1408" : "rgba(255,233,201,0.55)";
    ctx.font = "800 14px Trebuchet MS, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(label, x + 43, panelY + 44);
  };
  lamp(w * 0.36, "STALL", p.stalled && time % 0.6 < 0.4, "#ff5a4b");
  lamp(w * 0.435, "FLAPS", p.flap > 0.5, "#7dffce");
  lamp(w * 0.51, "LOW FUEL", p.fuel < 18, "#ffb02e");
  // Yoke that tilts with roll.
  ctx.save();
  ctx.translate(w / 2, h * 0.965); ctx.rotate(p.roll * 0.7);
  ctx.strokeStyle = "#0f0a16"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-118, 0); ctx.quadraticCurveTo(0, 34, 118, 0); ctx.stroke();
  ctx.strokeStyle = "rgba(255,176,92,0.5)"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-118, -6); ctx.quadraticCurveTo(0, 28, 118, -6); ctx.stroke();
  ctx.restore();
}
