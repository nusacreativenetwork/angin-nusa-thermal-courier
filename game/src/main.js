// ANGIN NUSA — Thermal Courier: main loop, screens, input, save, autotest.
// Fly a courier plane island to island: grab the parcel ring, ride spiral
// thermals to climb for free, skirt storm walls, deliver before fuel runs out.

import { MISSIONS, UPGRADES, COUNTS } from './data.js';
import { newProfile, startMission, step, botInput, buyUpgrade } from './world.js';
import { W, H, drawFlight, drawTitle, drawHangar, drawMap, drawEnd } from './render.js';
import { initAudio, updateAudio, sfx, toggleMute } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;

const params = new URLSearchParams(location.search);
let profile = load();
let screen = 'title'; // title | fly | hangar | map | end
let missionIdx = Math.min(profile.unlocked - 1, 59);
let state = startMission(profile, missionIdx);
let sel = 0, mapSel = missionIdx;
let t = 0, last = performance.now();
const keys = new Set();
let prevPhase = state.phase, prevRings = 0, prevThermal = false;

function load() {
  try {
    const raw = localStorage.getItem('angin-nusa-save');
    if (raw) return { ...newProfile(), ...JSON.parse(raw) };
  } catch { /* fresh profile */ }
  return newProfile();
}
function save() {
  try { localStorage.setItem('angin-nusa-save', JSON.stringify(profile)); } catch { /* offline ok */ }
}

function beginMission(idx) {
  missionIdx = Math.max(0, Math.min(59, idx));
  state = startMission(profile, missionIdx);
  prevPhase = state.phase; prevRings = 0; prevThermal = false;
  screen = 'fly';
}

addEventListener('keydown', (e) => {
  initAudio();
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (keys.has(k)) return;
  keys.add(k);
  if (k === 'm' && screen === 'fly') { /* map only from title */ }
  if (k === '0') toggleMute();

  if (screen === 'title') {
    if (k === 'enter' || k === ' ') beginMission(Math.min(profile.unlocked - 1, 59));
    if (k === 'h') { screen = 'hangar'; sel = 0; }
    if (k === 'm') { screen = 'map'; mapSel = Math.min(profile.unlocked - 1, 59); }
  } else if (screen === 'hangar') {
    if (k === 'arrowleft' || k === 'a') sel = (sel + UPGRADES.length - 1) % UPGRADES.length;
    if (k === 'arrowright' || k === 'd') sel = (sel + 1) % UPGRADES.length;
    if (k === 'enter') { if (buyUpgrade(profile, UPGRADES[sel].id)) { sfx.buy(); save(); } }
    if (k === 'escape' || k === 'h') screen = 'title';
  } else if (screen === 'map') {
    if (k === 'arrowleft' || k === 'a') mapSel = Math.max(0, mapSel - 1);
    if (k === 'arrowright' || k === 'd') mapSel = Math.min(59, mapSel + 1);
    if (k === 'enter' && mapSel + 1 <= profile.unlocked) beginMission(mapSel);
    if (k === 'escape' || k === 'm') screen = 'title';
  } else if (screen === 'fly') {
    if (k === 'escape') screen = 'title';
    if (k === 'r') beginMission(missionIdx);
  } else if (screen === 'end') {
    if (k === 'enter') beginMission(state.phase === 'done' ? Math.min(59, missionIdx + 1) : missionIdx);
    if (k === 'h') { screen = 'hangar'; sel = 0; }
    if (k === 'escape') screen = 'title';
  }
});
addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
canvas.addEventListener('pointerdown', () => {
  initAudio();
  if (screen === 'title') beginMission(Math.min(profile.unlocked - 1, 59));
  else if (screen === 'end') beginMission(state.phase === 'done' ? Math.min(59, missionIdx + 1) : missionIdx);
});

// mouse steering: hold and move — plane banks toward pointer, pitch by height
let mouse = null;
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouse = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height, down: e.buttons > 0 };
});

function input() {
  const has = (...ks) => ks.some((k) => keys.has(k));
  let roll = (has('arrowright', 'd') ? 1 : 0) - (has('arrowleft', 'a') ? 1 : 0);
  let pitch = (has('arrowup') ? 1 : 0) - (has('arrowdown') ? 1 : 0);
  let throttle = (has('w', 'shift') ? 1 : 0) - (has('s', 'control') ? 1 : 0);
  if (mouse && mouse.down && screen === 'fly') {
    roll = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
    pitch = Math.max(-1, Math.min(1, (0.5 - mouse.y) * 2.2));
    throttle = 0.4;
  }
  return { roll, pitch, throttle };
}

function finishMission() {
  if (state.phase === 'done') {
    profile.coins += state.reward || 0;
    profile.stars[state.mission.id] = Math.max(profile.stars[state.mission.id] || 0, state.stars || 1);
    profile.unlocked = Math.min(60, Math.max(profile.unlocked, state.mission.id + 1));
    save();
    sfx.win();
  } else {
    sfx.crash();
  }
  screen = 'end';
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  t += dt;

  if (screen === 'fly') {
    step(state, input(), dt);
    if (state.ringsHit > prevRings) { sfx.ring(); prevRings = state.ringsHit; }
    if (state.phase === 'deliver' && prevPhase === 'pickup') sfx.pickup();
    if (state.inThermal && !prevThermal) sfx.thermal();
    prevPhase = state.phase; prevThermal = state.inThermal;
    if (['done', 'crashed', 'dry'].includes(state.phase)) finishMission();
  }
  updateAudio(state, screen === 'fly');

  if (screen === 'title') {
    // gentle demo flight behind the title
    step(state, botInput(state), dt * 0.7);
    if (['done', 'crashed', 'dry'].includes(state.phase)) state = startMission(profile, missionIdx);
    drawTitle(ctx, state, t, profile);
  } else if (screen === 'fly') drawFlight(ctx, state, t);
  else if (screen === 'hangar') drawHangar(ctx, profile, sel);
  else if (screen === 'map') drawMap(ctx, profile, mapSel);
  else if (screen === 'end') drawEnd(ctx, state, t, profile);

  requestAnimationFrame(frame);
}

// --- screenshot staging + autotest (also used to verify the build headlessly) ---
if (params.has('shot')) {
  const { state: s, profile: p, t: tt } = stageShot(params.get('shot'));
  if (params.get('shot') === 'title') drawTitle(ctx, s, tt, p);
  else if (params.get('shot') === 'win') drawEnd(ctx, s, tt, p);
  else if (params.get('shot') === 'hangar') drawHangar(ctx, p, 1);
  else if (params.get('shot') === 'map') drawMap(ctx, p, 11);
  else drawFlight(ctx, s, tt);
} else if (params.has('autotest')) {
  const prof = newProfile();
  let wins = 0, crashes = 0;
  for (let m = 0; m < 12; m++) {
    const s = startMission(prof, m);
    for (let i = 0; i < 60 * 180 && !['done', 'crashed', 'dry'].includes(s.phase); i++) step(s, botInput(s), 1 / 60);
    if (s.phase === 'done') wins++; else crashes++;
  }
  ctx.fillStyle = '#082f49'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 30px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(`AUTOTEST: ${wins}/12 misi selesai oleh autopilot · ${crashes} gagal · ${COUNTS.islands} pulau · ${COUNTS.missions} misi`, W / 2, H / 2);
  document.title = `autotest wins=${wins}`;
} else {
  requestAnimationFrame(frame);
}
