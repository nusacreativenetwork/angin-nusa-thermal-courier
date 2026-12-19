// ANGIN NUSA — screenshot staging: deterministic scenes rendered by the game's
// own code (used by ?shot= in the browser and by the repo's shot tool in Node).
// Each scene places the plane on a real mission route so the twist reads in 2s:
// chase view, spiral thermal, gold target ring over the destination island,
// storm wall, and the full altitude/speed/heading HUD.

import { newProfile, startMission, step, botInput, bearingTo } from './world.js';
import { ISLANDS } from './data.js';

function staged(missionIdx, back, alt) {
  const profile = newProfile();
  profile.coins = 640; profile.unlocked = 24;
  profile.upgrades = { engine: 2, wing: 2, tank: 1, hull: 1 };
  const state = startMission(profile, missionIdx);
  const to = ISLANDS[state.mission.to];
  const from = ISLANDS[state.mission.from];
  state.phase = 'deliver';
  state.targetRing = { x: to.x, z: to.z, alt: Math.max(330, to.peak * 0.82 + 170), r: 125 };
  const ang = bearingTo(from.x, from.z, to.x, to.z);
  state.plane.x = to.x - Math.sin(ang) * back;
  state.plane.z = to.z - Math.cos(ang) * back;
  state.plane.heading = ang;
  state.plane.alt = alt;
  return { state, profile, to, from, ang };
}

export function stageShot(name) {
  if (name === 'cover') {
    const { state, profile, to, ang } = staged(5, 1650, 460);
    // one hero thermal just left of the nose, destination ring ahead-right
    const th = state.thermals[0];
    th.x = state.plane.x + Math.sin(ang - 0.32) * 820;
    th.z = state.plane.z + Math.cos(ang - 0.32) * 820;
    state.thermals = [th];
    state.rings = state.rings.slice(0, 2);
    state.plane.speed = 74; state.plane.throttle = 0.78; state.plane.roll = -0.24;
    state.score = 840; state.ringsHit = 3;
    state.message = 'Naik spiral thermal, antar paket ke ' + to.name;
    state.msgT = 9;
    return { state, profile, t: 2.4 };
  }
  if (name === 'thermal') {
    const { state, profile, to, ang } = staged(11, 1900, 400);
    const th = state.thermals[0];
    th.x = state.plane.x + Math.sin(ang + 0.1) * 520;
    th.z = state.plane.z + Math.cos(ang + 0.1) * 520;
    state.thermals = [th];
    state.rings = [];
    state.plane.speed = 58; state.plane.throttle = 0.22; state.plane.roll = 0.4; state.plane.pitch = 0.3;
    state.inThermal = true; state.score = 1260; state.ringsHit = 4;
    state.message = 'Di dalam thermal: naik gratis, bahan bakar awet';
    state.msgT = 9;
    void to;
    return { state, profile, t: 4.1 };
  }
  if (name === 'storm') {
    const { state, profile, ang } = staged(2, 2300, 540);
    const s = state.storms[0] || { x: 0, z: 0, r: 520, phase: 1 };
    s.x = state.plane.x + Math.sin(ang + 0.06) * 1150;
    s.z = state.plane.z + Math.cos(ang + 0.06) * 1150;
    s.r = 560;
    state.storms = [s];
    const th = state.thermals[0];
    th.x = state.plane.x + Math.sin(ang - 0.55) * 900;
    th.z = state.plane.z + Math.cos(ang - 0.55) * 900;
    state.thermals = [th];
    state.rings = [];
    state.plane.speed = 82; state.plane.throttle = 0.9; state.plane.roll = 0.18;
    state.score = 610; state.ringsHit = 2; state.hull = 78;
    state.message = 'Dinding badai di depan — putari atau naik di atasnya';
    state.msgT = 9;
    return { state, profile, t: 1.7 };
  }
  if (name === 'title') {
    const { state, profile, ang } = staged(5, 2100, 500);
    const th = state.thermals[0];
    th.x = state.plane.x + Math.sin(ang - 0.3) * 950;
    th.z = state.plane.z + Math.cos(ang - 0.3) * 950;
    state.thermals = [th];
    state.rings = [];
    state.plane.speed = 70; state.plane.roll = -0.16;
    state.msgT = 0;
    return { state, profile, t: 3.2 };
  }
  // win: fly mission 6 with the autopilot, fall back to a staged result
  const profile = newProfile();
  const state = startMission(profile, 5);
  for (let i = 0; i < 60 * 180 && !['done', 'crashed', 'dry'].includes(state.phase); i++) step(state, botInput(state), 1 / 60);
  if (state.phase !== 'done') {
    state.phase = 'done'; state.stars = 3; state.score = 1840;
    state.reward = 168; state.ringsHit = 5; state.thermalTime = 21;
  }
  state.message = 'Terkirim ke ' + ISLANDS[state.mission.to].name + '!';
  return { state, profile, t: 5.0 };
}
