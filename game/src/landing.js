// Landing system: gear, approach glidepath, PAPI lights, flare and touchdown grading.
// After the gold-ring delivery the sortie ends with a real landing on the island strip.
import { ISLANDS } from './data.js';

export function makeLandingState() {
  return { gearDown: false, phase: 'cruise', grade: '', touchdownVs: 0, approachScore: 0 };
}

export function runwayFor(islandIdx) {
  const isl = ISLANDS[islandIdx];
  const angle = islandIdx * 0.77 + 0.4;
  return {
    island: isl, angle,
    cx: isl.x + Math.cos(angle) * isl.r * 0.18,
    cy: isl.y - Math.sin(angle) * isl.r * 0.18,
    length: isl.r * 0.95, width: isl.r * 0.17, alt: 26,
  };
}

export function approachInfo(w) {
  const rwy = runwayFor(w.mission.to);
  const dx = w.plane.x - rwy.cx, dy = w.plane.y - rwy.cy;
  const along = dx * Math.sin(rwy.angle) + dy * Math.cos(rwy.angle);
  const across = dx * Math.cos(rwy.angle) - dy * Math.sin(rwy.angle);
  const dist = Math.hypot(dx, dy);
  const glideAlt = rwy.alt + Math.max(0, -along) * 0.055;
  return { rwy, along, across, dist, glideAlt, altError: w.plane.alt - glideAlt };
}

// PAPI: 2 white / 2 red = on glidepath. Returns [whiteCount, label].
export function papiLights(altError) {
  if (altError > 150) return [4, 'TOO HIGH — descend'];
  if (altError > 55) return [3, 'Slightly high'];
  if (altError > -55) return [2, 'ON GLIDEPATH'];
  if (altError > -150) return [1, 'Slightly low'];
  return [0, 'TOO LOW — climb!'];
}

export function gradeTouchdown(vspeed, speed, across) {
  const sink = Math.abs(vspeed * 3.2);
  if (sink < 1.6 && speed < 68 && Math.abs(across) < 60) return ['GREASED IT!', 300];
  if (sink < 3.2 && speed < 80) return ['Smooth landing', 200];
  if (sink < 5.5) return ['Firm arrival', 100];
  return ['Hard landing — hull checked', 25];
}

export function stepLanding(w, dt) {
  const L = w.landing;
  if (!L) return;
  const info = approachInfo(w);
  if (w.cargo === 'carried' && info.dist < 2600 && w.plane.alt < 950) L.phase = 'approach';
  if (L.phase === 'approach') {
    const [, label] = papiLights(info.altError);
    if (label === 'ON GLIDEPATH' && Math.abs(info.across) < 220) L.approachScore += dt * 4;
    if (!L.gearDown && info.dist < 1500 && w.plane.alt < 620) {
      w.message = 'GEAR! Press G before touchdown';
      w.messageT = Math.max(w.messageT, 1.2);
    }
  }
  // Touchdown on the strip: low, slow, gear down, roughly aligned.
  const onStrip = Math.abs(info.along) < info.rwy.length / 2 && Math.abs(info.across) < info.rwy.width;
  if (onStrip && w.plane.alt <= info.rwy.alt + 34 && w.plane.speed < 92 && L.phase === 'approach') {
    const [grade, bonus] = gradeTouchdown(w.plane.vspeed, w.plane.speed, info.across);
    L.grade = L.gearDown ? grade : 'BELLY LANDING — no gear!';
    L.touchdownVs = w.plane.vspeed;
    L.phase = 'landed';
    w.score += (L.gearDown ? bonus : 0) + Math.round(L.approachScore);
    if (!L.gearDown) w.plane.hull -= 18;
    w.message = `${L.grade} +${L.gearDown ? bonus : 0}`;
    w.messageT = 4;
  }
}
