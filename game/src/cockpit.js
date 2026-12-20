// Cockpit view: lit steam gauges, yoke, throttle quadrant and windshield frame.
// Press C in flight to swap the chase camera for the pilot's seat.
import { headingDeg, clamp } from './world.js';
import { papiLights, approachInfo } from './landing.js';

const FONT = '"Liberation Sans","Segoe UI",system-ui,sans-serif';
const GOLD = '#ffd166', CREAM = '#fff6e3';

function gauge(ctx, x, y, r, label, frac, value, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = '#0b1c2a'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.65)'; ctx.lineWidth = 2.4; ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = i % 5 === 0 ? CREAM : 'rgba(220,240,255,.55)';
    ctx.lineWidth = i % 5 === 0 ? 2.6 : 1.4;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
    ctx.lineTo(x + Math.cos(a) * r * 0.92, y + Math.sin(a) * r * 0.92);
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + clamp(frac, 0, 1) * Math.PI * 1.5;
  ctx.strokeStyle = color; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * r * 0.74, y + Math.sin(na) * r * 0.74); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.12, 0, 7); ctx.fillStyle = GOLD; ctx.fill();
  ctx.font = `800 ${Math.max(10, r * 0.30)}px ${FONT}`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = CREAM;
  ctx.fillText(value, x, y + r * 0.52);
  ctx.font = `800 ${Math.max(8, r * 0.22)}px ${FONT}`; ctx.fillStyle = '#9fd3e8';
  ctx.fillText(label, x, y - r * 0.52);
}

function attitudeBall(ctx, x, y, r, w) {
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  ctx.translate(x, y); ctx.rotate(-w.plane.bank);
  ctx.translate(0, w.plane.pitch * r * 1.1);
  ctx.fillStyle = '#2f7fb8'; ctx.fillRect(-r - 8, -r - 16, (r + 8) * 2, r + 16);
  ctx.fillStyle = '#8a5a33'; ctx.fillRect(-r - 8, 0, (r + 8) * 2, r + 16);
  ctx.fillStyle = '#fff'; ctx.fillRect(-r - 8, -1.4, (r + 8) * 2, 2.8);
  ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.6;
  for (const off of [-0.5, -0.25, 0.25, 0.5]) {
    ctx.beginPath(); ctx.moveTo(-r * 0.34, off * r); ctx.lineTo(r * 0.34, off * r); ctx.stroke();
  }
  ctx.restore();
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.strokeStyle = 'rgba(255,209,102,.75)'; ctx.lineWidth = 2.6; ctx.stroke();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3.6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - r * 0.68, y); ctx.lineTo(x - r * 0.24, y); ctx.lineTo(x, y + r * 0.16);
  ctx.lineTo(x + r * 0.24, y); ctx.lineTo(x + r * 0.68, y); ctx.stroke();
}

export function drawCockpit(ctx, w, W, H) {
  const p = w.plane;
  // Windshield pillars + glareshield
  const dashY = H * 0.635;
  ctx.fillStyle = 'rgba(8,20,32,.96)';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, dashY + 46);
  ctx.quadraticCurveTo(W * 0.5, dashY - 58, W, dashY + 46);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.5)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, dashY + 46);
  ctx.quadraticCurveTo(W * 0.5, dashY - 58, W, dashY + 46); ctx.stroke();
  for (const side of [0, 1]) {
    const bx = side ? W : 0, tx = side ? W * 0.905 : W * 0.095;
    ctx.beginPath();
    ctx.moveTo(bx, dashY + 60); ctx.lineTo(tx, -10);
    ctx.lineTo(tx + (side ? 34 : -34), -10); ctx.lineTo(bx + (side ? -6 : 6), dashY + 90);
    ctx.closePath(); ctx.fillStyle = 'rgba(8,20,32,.94)'; ctx.fill();
  }
  // Centre post
  ctx.fillStyle = 'rgba(8,20,32,.9)';
  ctx.fillRect(W / 2 - 5, -6, 10, H * 0.17);
  // Riveted panel plate
  const py = dashY + 26;
  ctx.fillStyle = '#12293d';
  ctx.beginPath(); ctx.roundRect(W * 0.16, py, W * 0.68, H - py - 14, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(159,211,232,.35)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = 'rgba(255,246,227,.5)';
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.arc(W * 0.175 + i * W * 0.65 / 15, py + 12, 2.4, 0, 7); ctx.fill();
  }
  // Six-pack gauges
  const gr = Math.min(50, H * 0.070), gy = py + gr + 22;
  const gx = i => W * 0.5 + (i - 2.5) * gr * 2.28;
  gauge(ctx, gx(0), gy, gr, 'SPEED kt', p.speed / 160, String(Math.round(p.speed)), '#95d5b2');
  attitudeBall(ctx, gx(1), gy, gr, w);
  gauge(ctx, gx(2), gy, gr, 'ALT m', (p.alt % 1000) / 1000, String(Math.round(p.alt)), '#7bd3f7');
  gauge(ctx, gx(3), gy, gr, 'HDG', headingDeg(p.heading) / 360,
    String(Math.round(headingDeg(p.heading)) % 360).padStart(3, '0') + '°', GOLD);
  gauge(ctx, gx(4), gy, gr, 'V/S m/s', 0.5 + p.vspeed / 24,
    (p.vspeed >= 0 ? '+' : '') + (p.vspeed * 3.2).toFixed(0), p.vspeed >= 0 ? '#95d5b2' : '#ffb3ab');
  gauge(ctx, gx(5), gy, gr, 'FUEL L', p.fuel / p.fuelMax, String(Math.round(p.fuel)),
    p.fuel / p.fuelMax < 0.22 ? '#ff5d47' : '#ffb703');
  // Yoke (turns with bank, pushes with pitch)
  const yx = W * 0.5, yy = H - 94 + p.pitch * 14;
  ctx.save(); ctx.translate(yx, yy); ctx.rotate(p.bank * 0.85);
  ctx.strokeStyle = '#2b1c10'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-118, -34); ctx.quadraticCurveTo(-118, 22, -52, 30);
  ctx.lineTo(52, 30); ctx.quadraticCurveTo(118, 22, 118, -34); ctx.stroke();
  ctx.strokeStyle = '#5b3a1e'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(-118, -34); ctx.quadraticCurveTo(-118, 22, -52, 30);
  ctx.lineTo(52, 30); ctx.quadraticCurveTo(118, 22, 118, -34); ctx.stroke();
  ctx.fillStyle = '#39424c';
  ctx.beginPath(); ctx.roundRect(-34, 8, 68, 34, 9); ctx.fill();
  ctx.font = `800 17px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = GOLD; ctx.fillText('NUSA', 0, 26);
  ctx.restore();
  // Throttle quadrant (left) + gear lever (right)
  const qx = W * 0.175, qy = H - 126;
  ctx.fillStyle = '#0b1c2a';
  ctx.beginPath(); ctx.roundRect(qx - 30, qy - 8, 60, 104, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.5)'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,227,.6)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(qx, qy + 12); ctx.lineTo(qx, qy + 80); ctx.stroke();
  const ty = qy + 80 - p.throttle * 68;
  ctx.fillStyle = '#c93327';
  ctx.beginPath(); ctx.roundRect(qx - 19, ty - 11, 38, 22, 8); ctx.fill();
  ctx.font = `800 11px ${FONT}`; ctx.textAlign = 'center'; ctx.fillStyle = '#9fd3e8';
  ctx.fillText('THR', qx, qy + 94);
  const lx = W * 0.825;
  ctx.fillStyle = '#0b1c2a';
  ctx.beginPath(); ctx.roundRect(lx - 30, qy - 8, 60, 104, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,102,.5)'; ctx.stroke();
  const gearDown = w.landing && w.landing.gearDown;
  ctx.strokeStyle = '#cfeaf7'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(lx, qy + 74);
  ctx.lineTo(lx, qy + (gearDown ? 30 : 52)); ctx.stroke();
  ctx.beginPath(); ctx.arc(lx, qy + (gearDown ? 24 : 46), 12, 0, 7);
  ctx.fillStyle = gearDown ? '#2ed573' : '#ff5d47'; ctx.fill();
  ctx.font = `800 11px ${FONT}`; ctx.fillStyle = '#9fd3e8';
  ctx.fillText(gearDown ? 'GEAR DN' : 'GEAR UP', lx, qy + 94);
  // PAPI + approach callout on the glareshield
  const info = approachInfo(w);
  const [whites, label] = papiLights(info.altError);
  const px = W / 2, py2 = dashY - 30;
  ctx.fillStyle = 'rgba(8,24,38,.88)';
  ctx.beginPath(); ctx.roundRect(px - 196, py2 - 24, 392, 48, 24); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.8; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(px - 168 + i * 30, py2, 10, 0, 7);
    ctx.fillStyle = i < whites ? '#ffffff' : '#ff3348'; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.5)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
  ctx.font = `800 16px ${FONT}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = label === 'ON GLIDEPATH' ? '#95d5b2' : '#ffe9b0';
  ctx.fillText(`PAPI · ${label}`, px - 42, py2 + 1);
}
