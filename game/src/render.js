// ANGIN NUSA — renderer: pseudo-3D chase camera over a procedural archipelago.
// Everything is drawn with canvas paths (no image files): ocean, 24 islands with
// volcanoes/palms/harbours, spiral thermal columns, storm walls, target rings,
// a lit-instrument courier plane in frame, and a full flight HUD
// (altitude, speed, heading compass, fuel, hull, minimap route).

import { ISLANDS, REGIONS, MISSIONS, UPGRADES, COUNTS } from './data.js';
import { bearingTo, angDiff, dist2d, clamp } from './world.js';

export const W = 1280, H = 480;
const FOCAL = 620;

function project(cam, x, z, alt) {
  const dx = x - cam.x, dz = z - cam.z;
  const s = Math.sin(cam.heading), c = Math.cos(cam.heading);
  const rx = dx * c - dz * s;          // right of the nose
  const rz = dx * s + dz * c;          // forward (north when heading=0)
  if (rz < 24) return null;
  const scale = FOCAL / rz;
  return {
    x: W / 2 + rx * scale,
    y: H * 0.52 - (alt - cam.alt) * scale - cam.pitch * 130,
    scale, depth: rz,
  };
}

function poly(ctx, pts, fill) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

function islandArt(ctx, cam, isl, t) {
  const region = REGIONS[isl.region];
  const base = project(cam, isl.x, isl.z, 0);
  if (!base || base.depth > 9000) return;
  const rPx = isl.r * base.scale;
  if (rPx < 3) return;
  const horizonY = H * 0.52 - cam.pitch * 130;

  // sand rim + green body as stacked ellipses (reads as land from chase cam)
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, rPx, rPx * 0.30, 0, 0, 6.29);
  ctx.fillStyle = region.sand; ctx.fill();
  ctx.beginPath();
  ctx.ellipse(base.x, base.y - rPx * 0.045, rPx * 0.86, rPx * 0.26, 0, 0, 6.29);
  ctx.fillStyle = region.green; ctx.fill();

  // peak / volcano cone
  const peak = project(cam, isl.x, isl.z, isl.peak * 0.82);
  if (peak && isl.peak > 60) {
    const wHalf = rPx * (isl.kind === 'ridge' ? 0.62 : 0.44);
    poly(ctx, [
      { x: base.x - wHalf, y: base.y - rPx * 0.05 },
      { x: peak.x, y: peak.y },
      { x: base.x + wHalf, y: base.y - rPx * 0.05 },
    ], isl.kind === 'volcano' ? '#57534e' : region.dark);
    poly(ctx, [
      { x: peak.x, y: peak.y },
      { x: base.x + wHalf, y: base.y - rPx * 0.05 },
      { x: base.x + wHalf * 0.25, y: base.y - rPx * 0.05 },
    ], 'rgba(0,0,0,0.22)');
    if (isl.kind === 'volcano') {
      // crater glow + smoke puffs
      ctx.beginPath();
      ctx.ellipse(peak.x, peak.y, Math.max(2, rPx * 0.07), Math.max(1, rPx * 0.025), 0, 0, 6.29);
      ctx.fillStyle = '#f97316'; ctx.fill();
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.14 + i * 0.25) % 1;
        ctx.beginPath();
        ctx.arc(peak.x + ph * rPx * 0.35, peak.y - ph * rPx * 0.42, rPx * (0.05 + ph * 0.10), 0, 6.29);
        ctx.fillStyle = `rgba(241,245,249,${0.5 - ph * 0.42})`; ctx.fill();
      }
    }
    if (isl.kind === 'terraces') {
      ctx.strokeStyle = 'rgba(254,249,195,0.8)'; ctx.lineWidth = Math.max(1, rPx * 0.02);
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.ellipse(base.x, base.y - rPx * 0.05 - i * rPx * 0.05, rPx * (0.8 - i * 0.16), rPx * (0.24 - i * 0.045), 0, 0, 6.29);
        ctx.stroke();
      }
    }
  }

  // palms / houses / harbour / lighthouse / fort — tiny silhouettes, seeded by name
  let seed = 0; for (const ch of isl.name) seed = (seed * 31 + ch.charCodeAt(0)) % 997;
  const rnd = () => { seed = (seed * 73 + 41) % 997; return seed / 997; };
  const nPalm = isl.kind === 'atoll' || isl.kind === 'palm' ? 9 : 5;
  ctx.strokeStyle = region.dark; ctx.lineWidth = Math.max(1, rPx * 0.016);
  for (let i = 0; i < nPalm; i++) {
    const a = rnd() * 6.28, rr = 0.35 + rnd() * 0.45;
    const px = base.x + Math.cos(a) * rPx * rr, py = base.y + Math.sin(a) * rPx * 0.24 * rr - rPx * 0.04;
    const hgt = rPx * (0.10 + rnd() * 0.07);
    ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + hgt * 0.2, py - hgt * 0.6, px + hgt * 0.35, py - hgt); ctx.stroke();
    ctx.beginPath();
    for (let f = 0; f < 5; f++) {
      const fa = -2.6 + f * 0.62;
      ctx.moveTo(px + hgt * 0.35, py - hgt);
      ctx.lineTo(px + hgt * 0.35 + Math.cos(fa) * hgt * 0.55, py - hgt + Math.sin(fa) * hgt * 0.4 + hgt * 0.16);
    }
    ctx.stroke();
  }
  if (isl.kind === 'harbour' || isl.kind === 'fort' || isl.kind === 'lighthouse') {
    const bw = rPx * 0.16, bh = rPx * (isl.kind === 'lighthouse' ? 0.42 : 0.18);
    ctx.fillStyle = isl.kind === 'lighthouse' ? '#f8fafc' : '#92400e';
    ctx.fillRect(base.x - bw / 2, base.y - bh, bw, bh);
    if (isl.kind === 'lighthouse') {
      ctx.fillStyle = '#dc2626'; ctx.fillRect(base.x - bw / 2, base.y - bh * 0.66, bw, bh * 0.2);
      const beam = ctx.createRadialGradient(base.x, base.y - bh, 1, base.x, base.y - bh, rPx * 0.8);
      beam.addColorStop(0, 'rgba(254,240,138,0.75)'); beam.addColorStop(1, 'rgba(254,240,138,0)');
      ctx.fillStyle = beam; ctx.beginPath(); ctx.arc(base.x, base.y - bh, rPx * 0.8, 0, 6.29); ctx.fill();
    } else {
      ctx.fillStyle = '#7c2d12';
      poly(ctx, [{ x: base.x - bw * 0.7, y: base.y - bh }, { x: base.x, y: base.y - bh * 1.5 }, { x: base.x + bw * 0.7, y: base.y - bh }], '#7c2d12');
    }
  }

  // runway strip on every island (courier strip, white dashes)
  const rw = project(cam, isl.x - isl.r * 0.42, isl.z, 8);
  const rw2 = project(cam, isl.x + isl.r * 0.42, isl.z, 8);
  if (rw && rw2 && rPx > 26) {
    ctx.strokeStyle = '#334155'; ctx.lineWidth = Math.max(2, rPx * 0.075); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(rw.x, rw.y); ctx.lineTo(rw2.x, rw2.y); ctx.stroke();
    ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = Math.max(1, rPx * 0.018);
    ctx.setLineDash([rPx * 0.07, rPx * 0.06]);
    ctx.beginPath(); ctx.moveTo(rw.x, rw.y); ctx.lineTo(rw2.x, rw2.y); ctx.stroke();
    ctx.setLineDash([]);
  }

  if (base.depth < 3600 && rPx > 30 && base.y > horizonY - 40) {
    ctx.font = `700 ${clamp(rPx * 0.11, 11, 19)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(8,47,73,0.75)';
    ctx.fillText(isl.name, base.x + 1, base.y + rPx * 0.34 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(isl.name, base.x, base.y + rPx * 0.34);
  }
}

function thermalArt(ctx, cam, th, t, active) {
  const base = project(cam, th.x, th.z, 0);
  if (!base || base.depth > 4600) return;
  const rPx = th.r * base.scale;
  if (rPx < 6) return;
  // glowing base disc
  ctx.beginPath(); ctx.ellipse(base.x, base.y, rPx, rPx * 0.3, 0, 0, 6.29);
  ctx.fillStyle = active ? 'rgba(251,191,36,0.35)' : 'rgba(125,211,252,0.20)'; ctx.fill();
  // spiral helix of rising wind ribbons — the signature twist, readable in 2s
  for (let strand = 0; strand < 3; strand++) {
    ctx.beginPath();
    for (let i = 0; i <= 42; i++) {
      const f = i / 42;
      const ang = th.phase + strand * 2.09 + f * 9.4 - t * 2.6;
      const rr = th.r * (0.82 - f * 0.34);
      const pt = project(cam, th.x + Math.cos(ang) * rr, th.z + Math.sin(ang) * rr, 30 + f * 820);
      if (!pt) continue;
      i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y);
    }
    ctx.strokeStyle = active ? 'rgba(245,158,11,0.98)' : 'rgba(251,191,36,0.72)';
    ctx.lineWidth = clamp(rPx * 0.032, 1.2, 3.6);
    ctx.stroke();
  }
  // rising leaf/bird specks
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 7; i++) {
    const f = (t * 0.22 + i / 7 + th.phase) % 1;
    const ang = th.phase + f * 12 - t * 2.6;
    const pt = project(cam, th.x + Math.cos(ang) * th.r * 0.6, th.z + Math.sin(ang) * th.r * 0.6, 40 + f * 780);
    if (pt) { ctx.beginPath(); ctx.arc(pt.x, pt.y, clamp(pt.scale * 7, 1, 3.4), 0, 6.29); ctx.fill(); }
  }
  if (base.depth < 1900) {
    ctx.font = `800 ${clamp(rPx * 0.14, 10, 17)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillStyle = active ? '#f59e0b' : '#b45309';
    ctx.fillText(active ? 'THERMAL ▲ NAIK GRATIS' : 'thermal ▲', base.x, base.y - rPx * 1.55);
  }
}

function stormArt(ctx, cam, s, t) {
  const base = project(cam, s.x, s.z, 0);
  if (!base || base.depth > 9000) return;
  const rPx = s.r * base.scale;
  if (rPx < 8) return;
  // solid storm wall: dark cloud band from sea to sky, rain curtain below
  const wallTop = base.y - rPx * 1.35, wallBot = base.y - rPx * 0.18;
  const wg = ctx.createLinearGradient(0, wallTop, 0, wallBot);
  wg.addColorStop(0, 'rgba(15,23,42,0.96)'); wg.addColorStop(0.7, 'rgba(51,65,85,0.92)'); wg.addColorStop(1, 'rgba(71,85,105,0.55)');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.ellipse(base.x, (wallTop + wallBot) / 2, rPx * 1.02, (wallBot - wallTop) / 2, 0, 0, 6.29);
  ctx.fill();
  for (let i = 0; i < 11; i++) {
    const cx = base.x - rPx + (i / 10) * rPx * 2;
    const cy = wallTop + rPx * 0.16 + Math.sin(i * 2.3 + t * 0.7) * rPx * 0.07;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rPx * 0.30, rPx * 0.20, 0, 0, 6.29);
    ctx.fillStyle = i % 2 ? 'rgba(30,41,59,0.97)' : 'rgba(51,65,85,0.97)';
    ctx.fill();
  }
  // rain curtain + lightning
  ctx.strokeStyle = 'rgba(148,197,255,0.5)'; ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const rx = base.x - rPx + (i / 25) * rPx * 2;
    const ry = base.y - rPx * 0.5 + ((t * 260 + i * 37) % (rPx * 0.55));
    ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 13);
  }
  ctx.stroke();
  if (Math.sin(t * 2.7 + s.phase * 9) > 0.93) {
    ctx.strokeStyle = '#fde68a'; ctx.lineWidth = 3; ctx.beginPath();
    let lx = base.x, ly = base.y - rPx * 1.15;
    ctx.moveTo(lx, ly);
    for (let i = 0; i < 5; i++) { lx += (i % 2 ? -16 : 13); ly += rPx * 0.24; ctx.lineTo(lx, ly); }
    ctx.stroke();
  }
  if (base.depth < 4600) {
    ctx.font = `800 ${clamp(rPx * 0.11, 10, 16)}px system-ui, sans-serif`;
    ctx.textAlign = 'center'; ctx.fillStyle = '#fca5a5';
    ctx.fillText('⚠ DINDING BADAI', base.x, base.y - rPx * 1.52);
  }
}

function ringArt(ctx, cam, ring, t, kind) {
  const c = project(cam, ring.x, ring.z, ring.alt);
  if (!c || c.depth > 9000) return;
  const rPx = ring.r * c.scale;
  if (rPx < 4) return;
  const pulse = 1 + Math.sin(t * 4) * 0.05;
  // light pillar to the sea so the target reads from far away
  const foot = project(cam, ring.x, ring.z, 0);
  if (foot && kind === 'target') {
    const g = ctx.createLinearGradient(0, c.y, 0, foot.y);
    g.addColorStop(0, 'rgba(251,191,36,0.55)'); g.addColorStop(1, 'rgba(251,191,36,0.02)');
    ctx.fillStyle = g;
    ctx.fillRect(c.x - Math.max(2, rPx * 0.16), c.y, Math.max(4, rPx * 0.32), foot.y - c.y);
  }
  ctx.beginPath(); ctx.arc(c.x, c.y, rPx * pulse, 0, 6.29);
  ctx.strokeStyle = kind === 'target' ? '#f59e0b' : 'rgba(52,211,153,0.75)';
  ctx.lineWidth = clamp(rPx * 0.14, 2.5, 9); ctx.stroke();
  ctx.beginPath(); ctx.arc(c.x, c.y, rPx * 0.82 * pulse, 0, 6.29);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = clamp(rPx * 0.05, 1, 3.5); ctx.stroke();
  if (kind === 'target') {
    // parcel icon in the middle
    const s = clamp(rPx * 0.42, 7, 30);
    ctx.fillStyle = '#b45309'; ctx.fillRect(c.x - s / 2, c.y - s / 2 + Math.sin(t * 3) * 3, s, s * 0.82);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(c.x - s * 0.08, c.y - s / 2 + Math.sin(t * 3) * 3, s * 0.16, s * 0.82);
  }
}

function planeArt(ctx, state, t) {
  const p = state.plane;
  const cx = W / 2, cy = H * 0.66 + Math.sin(t * 2.1) * 3 + p.pitch * -26;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-p.roll * 0.72);
  const s = 1.55;
  ctx.scale(s, s);
  // shadow-side wing + main wing (batik-red courier livery)
  poly(ctx, [{ x: -118, y: 16 }, { x: -18, y: 2 }, { x: -14, y: 14 }, { x: -104, y: 30 }], '#991b1b');
  poly(ctx, [{ x: 118, y: 16 }, { x: 18, y: 2 }, { x: 14, y: 14 }, { x: 104, y: 30 }], '#dc2626');
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(-118, 14, 14, 5); ctx.fillRect(104, 14, 14, 5);
  // tail
  poly(ctx, [{ x: -34, y: 34 }, { x: 0, y: 24 }, { x: 34, y: 34 }, { x: 26, y: 42 }, { x: -26, y: 42 }], '#b91c1c');
  poly(ctx, [{ x: -4, y: 26 }, { x: 0, y: -2 }, { x: 5, y: 26 }], '#7f1d1d');
  // fuselage
  const body = ctx.createLinearGradient(-20, 0, 20, 0);
  body.addColorStop(0, '#e7e5e4'); body.addColorStop(0.5, '#ffffff'); body.addColorStop(1, '#d6d3d1');
  ctx.beginPath(); ctx.ellipse(0, 16, 19, 34, 0, 0, 6.29); ctx.fillStyle = body; ctx.fill();
  ctx.fillStyle = '#dc2626'; ctx.fillRect(-19, 26, 38, 6);
  // canopy with lit instruments glow
  poly(ctx, [{ x: -9, y: -6 }, { x: 0, y: -26 }, { x: 9, y: -6 }], '#f5f5f4');
  ctx.beginPath(); ctx.ellipse(0, 2, 11, 16, 0, 0, 6.29);
  const glass = ctx.createLinearGradient(0, -15, 0, 19);
  glass.addColorStop(0, '#bae6fd'); glass.addColorStop(0.6, '#0369a1'); glass.addColorStop(1, '#082f49');
  ctx.fillStyle = glass; ctx.fill();
  ctx.fillStyle = 'rgba(251,191,36,0.95)';
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-6 + i * 4, 11, 1.5, 0, 6.29); ctx.fill(); }
  ctx.fillStyle = 'rgba(52,211,153,0.95)';
  ctx.beginPath(); ctx.arc(0, 6, 1.8, 0, 6.29); ctx.fill();
  // parcel strapped behind canopy when carrying
  if (state.phase === 'deliver') {
    ctx.fillStyle = '#b45309'; ctx.fillRect(-10, 20, 20, 13);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(-2, 20, 4, 13);
  }
  // prop blur at nose (top, away from camera)
  ctx.beginPath(); ctx.ellipse(0, -20, 30, 4.5, Math.sin(t * 40) * 0.12, 0, 6.29);
  ctx.fillStyle = 'rgba(15,23,42,0.35)'; ctx.fill();
  // nav lights
  const blink = Math.sin(t * 6) > 0;
  ctx.fillStyle = blink ? '#ef4444' : '#7f1d1d';
  ctx.beginPath(); ctx.arc(-118, 17, 3.4, 0, 6.29); ctx.fill();
  ctx.fillStyle = blink ? '#22c55e' : '#14532d';
  ctx.beginPath(); ctx.arc(118, 17, 3.4, 0, 6.29); ctx.fill();
  ctx.restore();

  // speed streaks
  if (p.speed > 62) {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * 6.28 + t * 0.6;
      const r1 = 210 + (i % 3) * 60, r2 = r1 + 46;
      ctx.moveTo(W / 2 + Math.cos(a) * r1 * 1.7, H * 0.55 + Math.sin(a) * r1 * 0.62);
      ctx.lineTo(W / 2 + Math.cos(a) * r2 * 1.7, H * 0.55 + Math.sin(a) * r2 * 0.62);
    }
    ctx.stroke();
  }
}

function gauge(ctx, x, y, r, frac, label, value, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29);
  ctx.fillStyle = 'rgba(8,47,73,0.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(186,230,253,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r - 5, Math.PI * 0.75, Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5);
  ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff'; ctx.font = `800 ${r * 0.42}px system-ui, sans-serif`;
  ctx.fillText(value, x, y + r * 0.14);
  ctx.fillStyle = '#bae6fd'; ctx.font = `700 ${r * 0.26}px system-ui, sans-serif`;
  ctx.fillText(label, x, y + r * 0.52);
}

function hud(ctx, state, t) {
  const p = state.plane;
  const altFt = Math.round(p.alt * 3.281);
  const knots = Math.round(p.speed * 1.944);
  const headingDeg = Math.round(((p.heading * 180 / Math.PI) % 360 + 360) % 360);

  gauge(ctx, 76, H - 76, 54, p.alt / 1150, 'ALT ft', String(altFt), '#38bdf8');
  gauge(ctx, 196, H - 76, 54, p.speed / 110, 'SPEED kt', String(knots), '#34d399');
  gauge(ctx, W - 76, H - 76, 54, state.fuel / state.fuelMax, 'FUEL', `${Math.ceil(state.fuel)}s`,
    state.fuel < state.fuelMax * 0.25 ? '#ef4444' : '#f59e0b');

  // compass tape (heading) top-centre
  ctx.fillStyle = 'rgba(8,47,73,0.78)';
  roundRect(ctx, W / 2 - 190, 12, 380, 40, 10); ctx.fill();
  ctx.textAlign = 'center';
  for (let k = -3; k <= 3; k++) {
    const deg = (((Math.round(headingDeg / 30) + k) * 30) % 360 + 360) % 360;
    const d = ((deg - headingDeg + 540) % 360) - 180;
    const x = W / 2 + d * 2.9;
    const label = deg === 0 ? 'U' : deg === 90 ? 'T' : deg === 180 ? 'S' : deg === 270 ? 'B' : String(Math.round(deg / 10));
    ctx.fillStyle = deg % 90 === 0 ? '#fbbf24' : '#e0f2fe';
    ctx.font = `800 ${deg % 90 === 0 ? 19 : 13}px system-ui, sans-serif`;
    ctx.fillText(label, x, 38);
  }
  ctx.fillStyle = '#f59e0b';
  poly(ctx, [{ x: W / 2 - 8, y: 52 }, { x: W / 2 + 8, y: 52 }, { x: W / 2, y: 62 }], '#f59e0b');
  ctx.font = '800 15px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
  ctx.fillText(`HDG ${String(headingDeg).padStart(3, '0')}°`, W / 2, 78);

  // artificial horizon mini
  ctx.save();
  ctx.beginPath(); ctx.arc(316, H - 76, 40, 0, 6.29); ctx.clip();
  ctx.translate(316, H - 76); ctx.rotate(-p.roll * 0.8);
  ctx.fillStyle = '#38bdf8'; ctx.fillRect(-60, -60 + p.pitch * 46, 120, 60);
  ctx.fillStyle = '#92400e'; ctx.fillRect(-60, p.pitch * 46, 120, 60);
  ctx.restore();
  ctx.beginPath(); ctx.arc(316, H - 76, 40, 0, 6.29);
  ctx.strokeStyle = 'rgba(186,230,253,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = 3; ctx.beginPath();
  ctx.moveTo(292, H - 76); ctx.lineTo(308, H - 76); ctx.moveTo(324, H - 76); ctx.lineTo(340, H - 76); ctx.stroke();

  // mission card top-left
  const target = ISLANDS[state.phase === 'pickup' ? state.mission.from : state.mission.to];
  const dTarget = Math.round(dist2d(p.x, p.z, target.x, target.z));
  const brg = Math.round(((bearingTo(p.x, p.z, target.x, target.z) * 180 / Math.PI) % 360 + 360) % 360);
  ctx.fillStyle = 'rgba(8,47,73,0.80)';
  roundRect(ctx, 14, 12, 392, 92, 12); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fbbf24'; ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillText(`MISI ${state.mission.id}/60 · ${state.weather.name}`, 28, 36);
  ctx.fillStyle = '#ffffff'; ctx.font = '700 15.5px system-ui, sans-serif';
  ctx.fillText(state.phase === 'pickup'
    ? `📦 Ambil ${state.mission.cargo} di ${target.name}`
    : `📦 Antar ke ${target.name}`, 28, 60);
  ctx.fillStyle = '#bae6fd'; ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText(`${(dTarget / 1000).toFixed(1)} km · arah ${String(brg).padStart(3, '0')}° · skor ${Math.round(state.score)} · ring ${state.ringsHit}/6`, 28, 84);
  // hull bar
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(28, 92, 180, 6);
  ctx.fillStyle = state.hull > 45 ? '#34d399' : '#ef4444';
  ctx.fillRect(28, 92, 180 * clamp(state.hull / 100, 0, 1), 6);

  // target direction arrow at screen edge / centre
  const diff = angDiff(bearingTo(p.x, p.z, target.x, target.z), p.heading);
  ctx.save();
  ctx.translate(W / 2, 118); ctx.rotate(diff);
  poly(ctx, [{ x: 0, y: -17 }, { x: 10, y: 10 }, { x: 0, y: 4 }, { x: -10, y: 10 }], '#f59e0b');
  ctx.restore();

  // minimap top-right: archipelago + route + plane
  const mx = W - 252, my = 12, mw = 238, mh = 128;
  ctx.fillStyle = 'rgba(8,47,73,0.80)'; roundRect(ctx, mx, my, mw, mh, 12); ctx.fill();
  const mapX = (x) => mx + 12 + ((x + 6000) / 12200) * (mw - 24);
  const mapY = (z) => my + mh - 12 - ((z + 3000) / 7200) * (mh - 24);
  const a = ISLANDS[state.mission.from], b = ISLANDS[state.mission.to];
  ctx.strokeStyle = 'rgba(251,191,36,0.9)'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
  ctx.beginPath(); ctx.moveTo(mapX(a.x), mapY(a.z)); ctx.lineTo(mapX(b.x), mapY(b.z)); ctx.stroke();
  ctx.setLineDash([]);
  for (const isl of ISLANDS) {
    ctx.beginPath(); ctx.arc(mapX(isl.x), mapY(isl.z), 4.4, 0, 6.29);
    ctx.fillStyle = REGIONS[isl.region].green; ctx.fill();
    ctx.strokeStyle = REGIONS[isl.region].sand; ctx.lineWidth = 1.4; ctx.stroke();
  }
  for (const th of state.thermals) {
    ctx.beginPath(); ctx.arc(mapX(th.x), mapY(th.z), 3, 0, 6.29);
    ctx.strokeStyle = '#7dd3fc'; ctx.lineWidth = 1.6; ctx.stroke();
  }
  ctx.save();
  ctx.translate(mapX(p.x), mapY(p.z)); ctx.rotate(p.heading);
  poly(ctx, [{ x: 0, y: -8 }, { x: 5, y: 6 }, { x: -5, y: 6 }], '#ffffff');
  ctx.restore();
  ctx.fillStyle = '#bae6fd'; ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('PETA NUSANTARA · ○ thermal', mx + 12, my + 16);

  if (state.inThermal) {
    ctx.textAlign = 'center';
    ctx.font = '900 26px system-ui, sans-serif';
    ctx.fillStyle = '#f59e0b';
    ctx.fillText('▲ THERMAL — NAIK TANPA BAHAN BAKAR ▲', W / 2, H - 128);
  }
  if (state.msgT > 0 && state.message) {
    ctx.textAlign = 'center';
    ctx.font = '800 20px system-ui, sans-serif';
    const wText = ctx.measureText(state.message).width + 44;
    ctx.fillStyle = 'rgba(8,47,73,0.85)';
    roundRect(ctx, W / 2 - wText / 2, H - 108, wText, 36, 18); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(state.message, W / 2, H - 84);
  }
  void t;
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawFlight(ctx, state, t, opts = {}) {
  const p = state.plane;
  const region = REGIONS[ISLANDS[state.mission.to].region];
  const cam = {
    x: p.x - Math.sin(p.heading) * 60,
    z: p.z - Math.cos(p.heading) * 60,
    alt: p.alt + 26, heading: p.heading, pitch: p.pitch,
  };
  ctx.save();
  if (state.shake > 0) ctx.translate((Math.random() - 0.5) * state.shake * 14, (Math.random() - 0.5) * state.shake * 10);

  // sky + sun
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62);
  sky.addColorStop(0, region.sky[0]); sky.addColorStop(1, region.sky[1]);
  ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, H + 40);
  const sunA = angDiff(2.4, p.heading);
  if (Math.abs(sunA) < 1.2) {
    const sx = W / 2 + Math.sin(sunA) * 560, sy = 86 - p.pitch * 90;
    const g = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
    g.addColorStop(0, 'rgba(254,240,138,0.95)'); g.addColorStop(0.25, 'rgba(253,224,71,0.55)'); g.addColorStop(1, 'rgba(253,224,71,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx, sy, 130, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fef9c3'; ctx.beginPath(); ctx.arc(sx, sy, 30, 0, 6.29); ctx.fill();
  }
  // distant cloud banks
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 14; i++) {
    const cx = ((i * 263 + 90 - p.heading * 420) % (W + 300) + W + 300) % (W + 300) - 150;
    const cy = 44 + (i % 4) * 34 - p.pitch * 60;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 62 + (i % 3) * 26, 15 + (i % 3) * 5, 0, 0, 6.29);
    ctx.ellipse(cx + 44, cy + 5, 44, 12, 0, 0, 6.29);
    ctx.fill();
  }

  // ocean
  const horizonY = H * 0.52 - p.pitch * 130;
  const sea = ctx.createLinearGradient(0, horizonY, 0, H);
  sea.addColorStop(0, region.sea); sea.addColorStop(1, '#082f49');
  ctx.fillStyle = sea; ctx.fillRect(-20, horizonY, W + 40, H - horizonY + 20);
  // whitecap grid projected on the sea plane (gives speed + altitude feel)
  ctx.strokeStyle = 'rgba(224,242,254,0.20)'; ctx.lineWidth = 1.4;
  const grid = 420;
  const gx0 = Math.round(p.x / grid) * grid, gz0 = Math.round(p.z / grid) * grid;
  ctx.beginPath();
  for (let i = -9; i <= 9; i++) {
    let prev = null;
    for (let j = 1; j <= 14; j++) {
      const pt = project(cam, gx0 + i * grid, gz0 + j * grid - grid * 2, 0);
      if (pt && prev) { ctx.moveTo(prev.x, prev.y); ctx.lineTo(pt.x, pt.y); }
      prev = pt;
    }
    prev = null;
    for (let j = -9; j <= 9; j++) {
      const pt = project(cam, gx0 + j * grid, gz0 + i * grid + grid * 4, 0);
      if (pt && prev) { ctx.moveTo(prev.x, prev.y); ctx.lineTo(pt.x, pt.y); }
      prev = pt;
    }
  }
  ctx.stroke();

  // world objects far → near
  const drawables = [];
  for (const isl of ISLANDS) drawables.push({ d: dist2d(p.x, p.z, isl.x, isl.z), fn: () => islandArt(ctx, cam, isl, t) });
  for (const th of state.thermals) drawables.push({ d: dist2d(p.x, p.z, th.x, th.z), fn: () => thermalArt(ctx, cam, th, t, state.inThermal && dist2d(p.x, p.z, th.x, th.z) < th.r * 1.6) });
  for (const s of state.storms) drawables.push({ d: dist2d(p.x, p.z, s.x, s.z), fn: () => stormArt(ctx, cam, s, t) });
  for (const r of state.rings) if (!r.taken) drawables.push({ d: dist2d(p.x, p.z, r.x, r.z), fn: () => ringArt(ctx, cam, r, t, 'bonus') });
  drawables.push({ d: dist2d(p.x, p.z, state.targetRing.x, state.targetRing.z), fn: () => ringArt(ctx, cam, state.targetRing, t, 'target') });
  drawables.sort((a, b) => b.d - a.d).forEach((o) => o.fn());

  if (state.weather.tint) { ctx.fillStyle = state.weather.tint; ctx.fillRect(-20, -20, W + 40, H + 40); }

  planeArt(ctx, state, t);
  ctx.restore();
  if (opts.hud !== false) hud(ctx, state, t);
}

export function drawTitle(ctx, state, t, profile) {
  drawFlight(ctx, state, t, { hud: false });
  ctx.fillStyle = 'rgba(8,47,73,0.42)'; ctx.fillRect(0, 0, W, 196);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24'; ctx.font = '900 74px Georgia, serif';
  ctx.fillText('ANGIN NUSA', W / 2, 88);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 27px system-ui, sans-serif';
  ctx.fillText('THERMAL COURIER — antar paket antar-pulau, naik lewat spiral thermal', W / 2, 130);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#bae6fd';
  ctx.fillText(`${COUNTS.islands} pulau · ${COUNTS.regions} wilayah · ${COUNTS.missions} misi · ${COUNTS.weathers} cuaca · upgrade pesawat · dinding badai`, W / 2, 164);
  ctx.fillStyle = 'rgba(8,47,73,0.88)';
  roundRect(ctx, W / 2 - 430, H - 62, 860, 48, 24); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(`ENTER terbang misi ${Math.min(profile.unlocked, 60)} · H hanggar/upgrade · M peta misi · ←→ belok · ↑↓ pitch · W/S gas`, W / 2, H - 31);
}

export function drawHangar(ctx, profile, sel) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0c4a6e'); g.addColorStop(1, '#082f49');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24'; ctx.font = '900 46px Georgia, serif';
  ctx.fillText('HANGAR KURIR NUSA', W / 2, 64);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText(`🪙 ${profile.coins} koin · misi terbuka ${Math.min(profile.unlocked, 60)}/60 · ENTER beli · ESC kembali`, W / 2, 100);
  UPGRADES.forEach((u, i) => {
    const x = 90 + i * 285, y = 140;
    ctx.fillStyle = i === sel ? 'rgba(245,158,11,0.92)' : 'rgba(255,255,255,0.12)';
    roundRect(ctx, x, y, 255, 210, 18); ctx.fill();
    ctx.fillStyle = i === sel ? '#451a03' : '#ffffff';
    ctx.font = '900 23px system-ui, sans-serif';
    wrapText(ctx, u.name, x + 127, y + 44, 225, 28);
    ctx.font = '700 16px system-ui, sans-serif';
    wrapText(ctx, u.desc, x + 127, y + 112, 220, 21);
    const lvl = profile.upgrades[u.id];
    for (let k = 0; k < u.max; k++) {
      ctx.fillStyle = k < lvl ? '#34d399' : 'rgba(255,255,255,0.35)';
      roundRect(ctx, x + 32 + k * 50, y + 142, 40, 14, 7); ctx.fill();
    }
    ctx.fillStyle = i === sel ? '#451a03' : '#fbbf24';
    ctx.font = '900 20px system-ui, sans-serif';
    ctx.fillText(lvl >= u.max ? 'MAKSIMUM' : `🪙 ${u.cost[lvl + 1]}`, x + 127, y + 192);
  });
  ctx.fillStyle = '#bae6fd'; ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('Thermal menaikkan pesawat tanpa bahan bakar — sayap thermal membuat spiralnya lebih lebar & kuat.', W / 2, 410);
}

export function drawMap(ctx, profile, sel) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#075985'); g.addColorStop(1, '#082f49');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fbbf24'; ctx.font = '900 42px Georgia, serif';
  ctx.fillText('PETA MISI NUSANTARA', W / 2, 56);
  const mapX = (x) => 70 + ((x + 6000) / 12200) * (W - 140);
  const mapY = (z) => H - 90 - ((z + 3000) / 7200) * (H - 210);
  const m = MISSIONS[sel];
  ctx.strokeStyle = 'rgba(251,191,36,0.95)'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(mapX(ISLANDS[m.from].x), mapY(ISLANDS[m.from].z));
  ctx.lineTo(mapX(ISLANDS[m.to].x), mapY(ISLANDS[m.to].z));
  ctx.stroke(); ctx.setLineDash([]);
  for (const isl of ISLANDS) {
    ctx.beginPath(); ctx.ellipse(mapX(isl.x), mapY(isl.z), 26, 13, 0, 0, 6.29);
    ctx.fillStyle = REGIONS[isl.region].green; ctx.fill();
    ctx.strokeStyle = REGIONS[isl.region].sand; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText(isl.name, mapX(isl.x), mapY(isl.z) + 28);
  }
  ctx.fillStyle = 'rgba(8,47,73,0.92)';
  roundRect(ctx, W / 2 - 470, H - 76, 940, 58, 16); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 20px system-ui, sans-serif';
  const locked = sel + 1 > profile.unlocked;
  ctx.fillText(`◀ ▶ Misi ${m.id}/60: ${m.title} · ${(m.dist / 1000).toFixed(1)} km · hadiah 🪙${m.reward}${locked ? ' · 🔒 terkunci' : ' · ENTER terbang'} · ESC kembali`, W / 2, H - 40);
}

export function drawEnd(ctx, state, t, profile) {
  drawFlight(ctx, state, t);
  ctx.fillStyle = 'rgba(8,47,73,0.55)'; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const win = state.phase === 'done';
  ctx.font = '900 62px Georgia, serif';
  ctx.fillStyle = win ? '#fbbf24' : '#fca5a5';
  ctx.fillText(win ? 'PAKET TERKIRIM! 📦' : 'MISI GAGAL', W / 2, 120);
  ctx.fillStyle = '#ffffff'; ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(state.message, W / 2, 166);
  if (win) {
    ctx.font = '900 44px system-ui, sans-serif'; ctx.fillStyle = '#fde68a';
    ctx.fillText('★★★'.slice(0, state.stars) + '☆☆☆'.slice(0, 3 - state.stars), W / 2, 228);
    ctx.font = '800 22px system-ui, sans-serif'; ctx.fillStyle = '#ffffff';
    ctx.fillText(`Skor ${Math.round(state.score)} · ring ${state.ringsHit}/6 · thermal ${Math.round(state.thermalTime)} dtk · sisa bahan bakar ${Math.ceil(state.fuel)} dtk · 🪙 +${state.reward}`, W / 2, 272);
  }
  ctx.fillStyle = 'rgba(8,47,73,0.92)';
  roundRect(ctx, W / 2 - 400, H - 86, 800, 52, 26); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.font = '800 20px system-ui, sans-serif';
  ctx.fillText(win ? 'ENTER misi berikutnya · H hanggar · ESC judul' : 'ENTER coba lagi · H hanggar · ESC judul', W / 2, H - 53);
  void profile;
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { ctx.fillText(line.trim(), x, yy); line = ''; yy += lh; }
    line += w + ' ';
  }
  ctx.fillText(line.trim(), x, yy);
}
