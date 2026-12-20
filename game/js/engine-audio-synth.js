// Synthesised audio only: engine hum tracking throttle, wind rush, chimes.
export function makeAudio() {
  let ctx = null, engine = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    engine = ctx.createOscillator();
    engine.type = "sawtooth";
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  }
  function tone(freq, dur, type = "sine", vol = 0.16, when = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    const t = ctx.currentTime + when;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    unlock: ensure,
    toggleMute() { muted = !muted; return muted; },
    update(plane) {
      if (!ctx || !engine) return;
      engine.frequency.value = 52 + plane.throttle * 88 + plane.speed * 0.22;
      engineGain.gain.value = muted ? 0 : 0.015 + plane.throttle * 0.05;
    },
    event(name) {
      if (!ctx || muted) return;
      if (name === "ring-clean") { tone(880, 0.22); tone(1318, 0.3, "sine", 0.14, 0.09); }
      else if (name === "ring-ok") tone(740, 0.2);
      else if (name === "ring-clip") tone(196, 0.28, "square", 0.1);
      else if (name === "drop") tone(520, 0.16, "triangle", 0.12);
      else if (name === "drop-good") { tone(784, 0.2); tone(1046, 0.32, "sine", 0.14, 0.1); }
      else if (name === "drop-far") tone(392, 0.24, "triangle", 0.12);
      else if (name === "touchdown") tone(98, 0.3, "sine", 0.24);
      else if (name === "finish") [659, 784, 988, 1318].forEach((f, i) => tone(f, 0.34, "triangle", 0.15, i * 0.13));
      else if (name === "crash") tone(64, 0.7, "sawtooth", 0.22);
    },
  };
}
