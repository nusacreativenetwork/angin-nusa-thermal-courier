// Archipelago air traffic: rival couriers and seaplanes sharing the sky.
// Deterministic routes between islands; near misses pay a traffic bonus.
import { ISLANDS } from './data.js';

export const TRAFFIC_COLORS = ['#2a9d8f', '#e9c46a', '#7bd3f7', '#ef476f', '#95d5b2'];

export function makeTraffic(seed = 7) {
  const routes = [[0, 8], [5, 13], [2, 15], [18, 21], [7, 11], [16, 23]];
  return routes.map(([from, to], i) => ({
    from, to,
    t: ((seed * 37 + i * 29) % 100) / 100,
    speed: 0.008 + (i % 3) * 0.0022,
    alt: 760 + (i % 4) * 190,
    color: TRAFFIC_COLORS[i % TRAFFIC_COLORS.length],
    name: ['Rival courier', 'Mail seaplane', 'Fish trader', 'Clinic flight', 'Tour plane', 'Cargo twin'][i],
    warned: false,
  }));
}

export function trafficPosition(tr) {
  const a = ISLANDS[tr.from], b = ISLANDS[tr.to];
  const ping = tr.t < 0.5 ? tr.t * 2 : 2 - tr.t * 2;
  return {
    x: a.x + (b.x - a.x) * ping,
    y: a.y + (b.y - a.y) * ping,
    heading: Math.atan2(b.x - a.x, b.y - a.y) + (tr.t < 0.5 ? 0 : Math.PI),
  };
}

export function stepTraffic(w, dt) {
  if (!w.traffic) return;
  for (const tr of w.traffic) {
    tr.t = (tr.t + tr.speed * dt) % 1;
    const pos = trafficPosition(tr);
    const d = Math.hypot(w.plane.x - pos.x, w.plane.y - pos.y);
    const close = d < 420 && Math.abs(w.plane.alt - tr.alt) < 180;
    if (close && !tr.warned) {
      tr.warned = true;
      w.score += 60;
      w.message = `TRAFFIC! ${tr.name} passing — near-miss bonus +60`;
      w.messageT = 3.2;
    }
    if (d > 900) tr.warned = false;
  }
}

export function drawTrafficPlane(ctx, x, y, scale, heading, bank, color, time) {
  const s = Math.max(4, scale * 46);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(bank * 0.5);
  ctx.scale(s / 46, s / 46);
  // contrail
  ctx.strokeStyle = 'rgba(255,255,255,.55)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 44, 4);
    ctx.quadraticCurveTo(side * 56, 34, side * 48, 66);
    ctx.stroke();
  }
  // wing
  ctx.beginPath();
  ctx.moveTo(-48, 2); ctx.lineTo(-8, -8); ctx.lineTo(8, -8); ctx.lineTo(48, 2);
  ctx.lineTo(44, 10); ctx.lineTo(-44, 10); ctx.closePath();
  ctx.fillStyle = color; ctx.fill();
  ctx.strokeStyle = 'rgba(10,30,44,.75)'; ctx.lineWidth = 1.8; ctx.stroke();
  // fuselage + canopy
  ctx.beginPath(); ctx.ellipse(0, 2, 9, 24, 0, 0, 7);
  ctx.fillStyle = '#fff3da'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -8, 5.5, 9, 0, 0, 7);
  ctx.fillStyle = '#17456e'; ctx.fill();
  // tail
  ctx.beginPath();
  ctx.moveTo(-18, 24); ctx.lineTo(18, 24); ctx.lineTo(13, 30); ctx.lineTo(-13, 30);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  // prop blur + nav lights
  ctx.beginPath(); ctx.ellipse(0, -24, 17, 4, 0, 0, 7);
  ctx.fillStyle = 'rgba(30,40,50,.35)'; ctx.fill();
  ctx.beginPath(); ctx.arc(-46, 5, 2.6, 0, 7); ctx.fillStyle = '#ff4757'; ctx.fill();
  ctx.beginPath(); ctx.arc(46, 5, 2.6, 0, 7); ctx.fillStyle = '#2ed573'; ctx.fill();
  ctx.restore();
}
