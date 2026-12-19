// ANGIN NUSA — flight simulation: chase-cam courier plane over the archipelago.
// Pure state + step(); render.js draws it, main.js feeds it keys. Deterministic
// per mission seed so the autotest bot and screenshot staging are stable.

import { ISLANDS, MISSIONS, WEATHERS, UPGRADES } from './data.js';

export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bearingTo(x, z, tx, tz) {
  // heading: 0 = north (+z), clockwise east (+x)
  return Math.atan2(tx - x, tz - z);
}
export function angDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
export const dist2d = (x, z, tx, tz) => Math.hypot(tx - x, tz - z);

export function newProfile() {
  return { coins: 0, unlocked: 1, upgrades: { engine: 0, wing: 0, tank: 0, hull: 0 }, stars: {} };
}

export function startMission(profile, missionIdx) {
  const mission = MISSIONS[missionIdx];
  const weather = WEATHERS[mission.weather];
  const rng = mulberry(1000 + mission.id * 77);
  const from = ISLANDS[mission.from], to = ISLANDS[mission.to];

  // Thermals: spiral columns along the route, offset so the pilot must hunt them.
  const thermals = [];
  const nT = 5 + Math.floor(mission.dist / 700);
  for (let i = 0; i < nT; i++) {
    const t = (i + 0.5) / nT;
    const px = from.x + (to.x - from.x) * t, pz = from.z + (to.z - from.z) * t;
    const off = (rng() - 0.5) * 1400;
    const ang = bearingTo(from.x, from.z, to.x, to.z) + Math.PI / 2;
    thermals.push({
      x: px + Math.sin(ang) * off, z: pz + Math.cos(ang) * off,
      r: 190 + rng() * 90, strength: (7 + rng() * 5) * weather.thermal, phase: rng() * 6.28,
    });
  }
  // Storm walls: dark bands across the route on stormy missions.
  const storms = [];
  const nS = weather.storm > 0.6 ? 3 : weather.storm > 0.15 ? 1 : 0;
  for (let i = 0; i < nS; i++) {
    const t = 0.3 + i * 0.25 + rng() * 0.08;
    storms.push({
      x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t,
      r: 420 + rng() * 260, phase: rng() * 6.28,
    });
  }
  // Bonus rings (optional score) strung along the route at cruise altitude.
  const rings = [];
  for (let i = 0; i < 6; i++) {
    const t = (i + 1) / 7;
    rings.push({
      x: from.x + (to.x - from.x) * t + (rng() - 0.5) * 500,
      z: from.z + (to.z - from.z) * t + (rng() - 0.5) * 500,
      alt: 260 + rng() * 260, r: 85, taken: false,
    });
  }

  const up = profile.upgrades;
  return {
    mission, weather, thermals, storms, rings,
    plane: {
      x: from.x, z: from.z - from.r * 1.15, alt: Math.max(360, from.peak * 0.82 + 190),
      heading: bearingTo(from.x, from.z, to.x, to.z),
      speed: 52, pitch: 0, roll: 0, throttle: 0.62,
    },
    fuel: mission.fuel * (1 + up.tank * 0.16),
    fuelMax: mission.fuel * (1 + up.tank * 0.16),
    hull: 100, phase: 'pickup', // pickup -> deliver -> done | crashed | dry
    time: 0, score: 0, ringsHit: 0, thermalTime: 0, inThermal: false,
    message: `Ambil paket ${mission.cargo} di ${from.name} — terbang lewat ring emas`,
    msgT: 6, shake: 0, windDir: rng() * 6.28,
    targetRing: { x: from.x, z: from.z, alt: Math.max(330, from.peak * 0.82 + 170), r: 120 },
    upgrades: { ...up },
  };
}

export function targetOf(state) {
  const isl = ISLANDS[state.phase === 'pickup' ? state.mission.from : state.mission.to];
  return isl;
}

// input: {pitch:-1..1, roll:-1..1, throttle:-1..1}  (pitch + = climb)
export function step(state, input, dt) {
  if (state.phase === 'done' || state.phase === 'crashed' || state.phase === 'dry') return state;
  const p = state.plane, up = state.upgrades;
  state.time += dt;
  if (state.msgT > 0) state.msgT -= dt;

  // --- flight model: arcade but honest (energy, stall, thermal lift) ---
  p.throttle = clamp(p.throttle + input.throttle * dt * 0.55, 0, 1);
  const maxSpeed = 78 + up.engine * 7;
  const targetSpeed = 26 + p.throttle * (maxSpeed - 26) - p.pitch * 16;
  p.speed += (targetSpeed - p.speed) * Math.min(1, dt * 0.55);
  p.roll += ((input.roll * 0.95) - p.roll) * Math.min(1, dt * 4.5);
  p.pitch += ((input.pitch * 0.55) - p.pitch) * Math.min(1, dt * 3.2);
  p.heading += Math.sin(p.roll) * dt * (0.62 + p.speed / 220);

  // thermal lift: inside a spiral column the air itself carries you up, free.
  state.inThermal = false;
  let lift = 0;
  const wingR = 1 + up.wing * 0.22;
  for (const t of state.thermals) {
    const d = dist2d(p.x, p.z, t.x, t.z);
    if (d < t.r * wingR && p.alt < 950) {
      const core = 1 - d / (t.r * wingR);
      lift = Math.max(lift, t.strength * (0.45 + core) * (1 + up.wing * 0.14));
      state.inThermal = true;
    }
  }
  if (state.inThermal) { state.thermalTime += dt; state.score += dt * 6; }

  const climb = p.pitch * p.speed * 0.52 + lift - (p.speed < 34 ? (34 - p.speed) * 0.55 : 0);
  p.alt += climb * dt;

  // wind + storm turbulence
  const w = state.weather;
  p.x += Math.sin(state.windDir) * w.wind * dt;
  p.z += Math.cos(state.windDir) * w.wind * dt;
  state.shake = Math.max(0, state.shake - dt * 2.2);
  for (const s of state.storms) {
    const d = dist2d(p.x, p.z, s.x, s.z);
    if (d < s.r && p.alt < 780) {
      const bite = (1 - d / s.r) * (1 - up.hull * 0.16);
      state.hull -= bite * dt * 13;
      state.shake = Math.min(1, state.shake + dt * 3);
      p.heading += Math.sin(state.time * 7 + s.phase) * dt * 0.5 * bite;
      p.alt -= bite * dt * 26;
      if (state.msgT <= 0) { state.message = 'Dinding badai! Naik lewat thermal atau putari tepinya'; state.msgT = 3; }
    }
  }

  p.x += Math.sin(p.heading) * p.speed * dt;
  p.z += Math.cos(p.heading) * p.speed * dt;

  // fuel: throttle burns it; gliding in a thermal is nearly free
  const burn = (0.34 + p.throttle * 1.05) * (state.inThermal ? 0.25 : 1);
  state.fuel -= burn * dt;

  // sea / terrain collision
  const ground = groundHeight(p.x, p.z);
  if (p.alt <= ground + 6) {
    if (ground > 4 && p.speed < 46 && Math.abs(p.pitch) < 0.25) {
      p.alt = ground + 6; p.speed = Math.max(0, p.speed - dt * 30); // rough landing roll
      if (p.speed < 8) { state.phase = 'crashed'; state.message = 'Mendarat darurat — paket tidak sampai.'; }
    } else {
      state.phase = 'crashed';
      state.message = ground > 4 ? 'Menabrak lereng pulau.' : 'Jatuh ke laut. Thermal adalah temanmu.';
    }
    return state;
  }
  p.alt = Math.min(p.alt, 1150);
  if (state.hull <= 0) { state.phase = 'crashed'; state.message = 'Rangka patah diterjang badai.'; return state; }
  if (state.fuel <= 0 && !state.inThermal && p.alt < 120) {
    state.phase = 'dry'; state.message = 'Bahan bakar habis. Naik thermal untuk menghemat bahan bakar.';
    return state;
  }
  state.fuel = Math.max(0, state.fuel);

  // bonus rings
  for (const r of state.rings) {
    if (!r.taken && dist2d(p.x, p.z, r.x, r.z) < r.r && Math.abs(p.alt - r.alt) < 95) {
      r.taken = true; state.ringsHit++; state.score += 120;
      state.message = `Ring bonus! +120 (${state.ringsHit}/6)`; state.msgT = 2.5;
    }
  }

  // objective ring: pickup, then delivery
  const tr = state.targetRing;
  if (dist2d(p.x, p.z, tr.x, tr.z) < tr.r && Math.abs(p.alt - tr.alt) < 185) {
    if (state.phase === 'pickup') {
      const to = ISLANDS[state.mission.to];
      state.phase = 'deliver';
      state.targetRing = { x: to.x, z: to.z, alt: Math.max(330, to.peak * 0.82 + 170), r: 125 };
      state.score += 200;
      state.message = `Paket ${state.mission.cargo} terambil! Antar ke ${to.name} (${state.mission.note})`;
      state.msgT = 5;
    } else if (state.phase === 'deliver') {
      state.phase = 'done';
      const timeBonus = Math.max(0, Math.round((state.mission.par * 2.2 - state.time) * 4));
      const fuelBonus = Math.round(state.fuel * 5);
      state.score += 500 + timeBonus + fuelBonus + state.hull * 2;
      state.reward = state.mission.reward + state.ringsHit * 15 + Math.round(state.fuel);
      state.stars = state.score > 1500 ? 3 : state.score > 1000 ? 2 : 1;
      state.message = `Terkirim ke ${ISLANDS[state.mission.to].name}!`;
    }
  }
  return state;
}

export function groundHeight(x, z) {
  let h = 0;
  for (const isl of ISLANDS) {
    const d = dist2d(x, z, isl.x, isl.z);
    if (d < isl.r) {
      const t = 1 - d / isl.r;
      h = Math.max(h, isl.peak * t * t * 0.82 + 10 * t);
    }
  }
  return h;
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Autopilot used by ?autotest=1: steer to the objective, hunt thermals when low.
export function botInput(state) {
  const p = state.plane;
  let tx = state.targetRing.x, tz = state.targetRing.z, tAlt = state.targetRing.alt;
  if (p.alt < 270) {
    let best = null, bd = 1e9;
    for (const t of state.thermals) {
      const d = dist2d(p.x, p.z, t.x, t.z);
      if (d < bd) { bd = d; best = t; }
    }
    if (best && bd > 60 && bd < 1500) { tx = best.x; tz = best.z; tAlt = 640; }
  }
  // skirt storm walls
  for (const s of state.storms) {
    const d = dist2d(p.x, p.z, s.x, s.z);
    if (d < s.r + 260 && p.alt < 800) { tx += (p.x - s.x) * 1.4; tz += (p.z - s.z) * 1.4; tAlt = 850; }
  }
  const want = bearingTo(p.x, p.z, tx, tz);
  const diff = angDiff(want, p.heading);
  return {
    roll: clamp(diff * 1.6, -1, 1),
    pitch: clamp((tAlt - p.alt) / 160, -0.8, 0.9),
    throttle: state.inThermal ? -1 : (p.alt < tAlt - 60 ? 1 : 0.15),
  };
}

export function buyUpgrade(profile, id) {
  const def = UPGRADES.find((u) => u.id === id);
  const lvl = profile.upgrades[id];
  if (!def || lvl >= def.max) return false;
  const cost = def.cost[lvl + 1];
  if (profile.coins < cost) return false;
  profile.coins -= cost;
  profile.upgrades[id] = lvl + 1;
  return true;
}
