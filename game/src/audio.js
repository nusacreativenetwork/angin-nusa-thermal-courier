// ANGIN NUSA — generative audio: engine hum, wind, thermal chime, delivery fanfare.
// WebAudio synthesis only; no audio files. Starts on first key/click (autoplay rules).

let ctx = null, engine = null, wind = null, muted = false;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 82;
    const osc2 = ctx.createOscillator(); osc2.type = 'square'; osc2.frequency.value = 41;
    const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    const gain = ctx.createGain(); gain.gain.value = 0.0;
    osc.connect(filt); osc2.connect(filt); filt.connect(gain); gain.connect(ctx.destination);
    osc.start(); osc2.start();
    engine = { osc, osc2, gain, filt };

    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 0.6;
    const wg = ctx.createGain(); wg.gain.value = 0.0;
    src.connect(bp); bp.connect(wg); wg.connect(ctx.destination);
    src.start();
    wind = { gain: wg, bp };
  } catch { ctx = null; }
}

export function updateAudio(state, flying) {
  if (!ctx || !engine) return;
  const t = ctx.currentTime;
  const p = state.plane;
  const target = muted || !flying ? 0 : 0.028 + p.throttle * 0.05;
  engine.gain.gain.setTargetAtTime(target, t, 0.12);
  engine.osc.frequency.setTargetAtTime(64 + p.throttle * 72 + p.speed * 0.35, t, 0.1);
  engine.osc2.frequency.setTargetAtTime(32 + p.throttle * 36, t, 0.1);
  wind.gain.gain.setTargetAtTime(muted || !flying ? 0 : clamp01(p.speed / 900) + (state.inThermal ? 0.035 : 0), t, 0.15);
  wind.bp.frequency.setTargetAtTime(state.inThermal ? 1150 : 620 + p.speed * 4, t, 0.2);
}
const clamp01 = (v) => Math.max(0, Math.min(0.14, v));

function tone(freq, dur, type = 'sine', vol = 0.12, when = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

export const sfx = {
  ring: () => { tone(880, 0.18, 'sine', 0.12); tone(1318, 0.24, 'sine', 0.1, 0.07); },
  pickup: () => { tone(523, 0.16, 'triangle', 0.14); tone(784, 0.22, 'triangle', 0.14, 0.1); },
  thermal: () => tone(1046, 0.35, 'sine', 0.05),
  win: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, i * 0.13)),
  crash: () => tone(90, 0.6, 'sawtooth', 0.16),
  buy: () => { tone(988, 0.14, 'square', 0.06); tone(1318, 0.2, 'square', 0.06, 0.08); },
};
export function toggleMute() { muted = !muted; return muted; }
