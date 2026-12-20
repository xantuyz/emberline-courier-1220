// Chase and cockpit cameras: one projection, FOV that breathes with speed.
export function makeCamera() {
  return { x: 0, y: 200, z: 0, heading: 0, pitch: 0, roll: 0, fov: 1.15, mode: "chase" };
}
// Forward/right/up basis from heading (0 = north, -z), pitch and roll.
export function cameraBasis(cam) {
  const ch = Math.cos(cam.heading), sh = Math.sin(cam.heading);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const fwd = [sh * cp, sp, -ch * cp];
  let right = [ch, 0, sh];
  let up = [
    right[1] * fwd[2] - right[2] * fwd[1],
    right[2] * fwd[0] - right[0] * fwd[2],
    right[0] * fwd[1] - right[1] * fwd[0],
  ];
  const cr = Math.cos(cam.roll), sr = Math.sin(cam.roll);
  const r2 = right.map((v, i) => v * cr + up[i] * sr);
  const u2 = up.map((v, i) => v * cr - right[i] * sr);
  right = r2; up = u2;
  return { fwd, right, up };
}
export function projector(cam, width, height) {
  const { fwd, right, up } = cameraBasis(cam);
  const focal = (height / 2) / Math.tan(cam.fov / 2);
  function project(x, y, z) {
    const [cx, cy, cz] = project.camSpace(x, y, z);
    if (cz < 1.2) return null;
    return project.fromCam(cx, cy, cz);
  }
  project.camSpace = (x, y, z) => {
    const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
    return [
      dx * right[0] + dy * right[1] + dz * right[2],
      dx * up[0] + dy * up[1] + dz * up[2],
      dx * fwd[0] + dy * fwd[1] + dz * fwd[2],
    ];
  };
  project.fromCam = (cx, cy, cz) => ({
    x: width / 2 + (cx / cz) * focal, y: height / 2 - (cy / cz) * focal, depth: cz,
  });
  return project;
}
// The chase camera trails low and wide so the plane sits in the lower third;
// it lags roll by half so banking never fights the pilot.
export function updateCamera(cam, plane, dt) {
  const speedK = Math.min(1, plane.speed / 85);
  cam.fov += ((1.08 + speedK * 0.16) - cam.fov) * Math.min(1, dt * 2.5);
  if (cam.mode === "cockpit") {
    cam.x = plane.x; cam.y = plane.y + 1.1; cam.z = plane.z;
    cam.heading = plane.heading; cam.pitch = plane.pitch * 0.92; cam.roll = plane.roll * 0.85;
    return;
  }
  const back = 16.8 + plane.speed * 0.066, lift = 4.6 + plane.speed * 0.02;
  const tx = plane.x - Math.sin(plane.heading) * back;
  const tz = plane.z + Math.cos(plane.heading) * back;
  const ty = plane.y + lift;
  const k = Math.min(1, dt * 4.2);
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; cam.z += (tz - cam.z) * k;
  cam.heading += angDiff(plane.heading, cam.heading) * Math.min(1, dt * 5);
  cam.pitch += ((plane.pitch * 0.55 - 0.10) - cam.pitch) * Math.min(1, dt * 4);
  cam.roll += (plane.roll * 0.45 - cam.roll) * Math.min(1, dt * 3.5);
}
export function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
