// ANGIN NUSA renderer: pseudo-3D chase view on Canvas2D. Same code runs in browser & Node shots.
import { ISLANDS, REGIONS, UPGRADES, MISSIONS, CONTENT_LINE, TWIST_LINE } from './data.js';
import { clamp, lerp, mulberry, headingDeg, angleDiff, distToRing, bearingToRing } from './world.js';
import { trafficPosition, drawTrafficPlane } from './traffic.js';
import { drawCockpit } from './cockpit.js';

const FONT='"Liberation Sans","Segoe UI",system-ui,sans-serif';
const INK='#10222e', GOLD='#ffd166', CREAM='#fff6e3';
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function panel(ctx,x,y,w,h,alpha=0.78){ctx.save();ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=14;ctx.shadowOffsetY=4;
  rr(ctx,x,y,w,h,14);ctx.fillStyle=`rgba(10,28,42,${alpha})`;ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle='rgba(255,209,102,.55)';ctx.lineWidth=1.4;ctx.stroke();ctx.restore();}
function text(ctx,s,x,y,size,color=CREAM,align='left',weight=700){ctx.font=`${weight} ${size}px ${FONT}`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(s,x,y);}
function clean(s){return String(s).replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F]/gu,'').trim();}

export function makeCam(w,W,H){
  const p=w.plane, sinH=Math.sin(p.heading), cosH=Math.cos(p.heading);
  const focal=H*1.06, cx=W/2, horizon=H*0.415+p.pitch*H*0.16, camAlt=p.alt+95;
  const tilt=Math.tan(-p.bank*0.38);
  return {W,H,focal,cx,horizon,camAlt,tilt,
    proj(x,y,alt=0){const dx=x-p.x,dy=y-p.y;const f=dx*sinH+dy*cosH,r=dx*cosH-dy*sinH;const depth=f+70;
      const sx=cx+r*focal/depth; const sy=horizon+(camAlt-alt)*focal/depth*0.62+(sx-cx)*tilt;
      return {x:sx,y:sy,f,r,depth,scale:focal/depth};}};
}

function drawSky(ctx,w,cam){
  const {W,H}=cam; const stormy=w.weather.storm>0.5;
  const g=ctx.createLinearGradient(0,0,0,cam.horizon+40);
  if(stormy){g.addColorStop(0,'#22344a');g.addColorStop(.55,'#4a6178');g.addColorStop(1,'#9aa7a8');}
  else{g.addColorStop(0,'#17456e');g.addColorStop(.38,'#2f7fb8');g.addColorStop(.72,'#7fc3dd');g.addColorStop(.93,'#f9d976');g.addColorStop(1,'#ffb26b');}
  ctx.fillStyle=g;ctx.fillRect(0,0,W,cam.horizon+60);
  // Sun (fixed world azimuth, golden hour) + glow
  const sunBearing=4.35, rel=angleDiff(sunBearing,w.plane.heading);
  if(Math.abs(rel)<1.5 && !stormy){
    const sx=cam.cx+Math.tan(rel)*cam.focal*0.8, sy=cam.horizon-H*0.16;
    const glow=ctx.createRadialGradient(sx,sy,4,sx,sy,H*0.42);
    glow.addColorStop(0,'rgba(255,236,170,.95)');glow.addColorStop(.18,'rgba(255,205,110,.55)');glow.addColorStop(1,'rgba(255,180,90,0)');
    ctx.fillStyle=glow;ctx.fillRect(sx-H*0.45,sy-H*0.45,H*0.9,H*0.9);
    ctx.beginPath();ctx.arc(sx,sy,H*0.045,0,7);ctx.fillStyle='#fff3c4';ctx.fill();
    ctx.beginPath();ctx.arc(sx,sy,H*0.034,0,7);ctx.fillStyle='#ffe89a';ctx.fill();
    // Lens flare ghosts toward screen centre
    for(const [t,fr,al] of [[0.35,26,.14],[0.62,15,.18],[0.95,40,.09],[1.3,11,.16]]){
      const fx=sx+(cam.cx-sx)*t, fy=sy+(H*0.52-sy)*t;
      ctx.beginPath();ctx.arc(fx,fy,fr,0,7);ctx.strokeStyle=`rgba(255,226,160,${al+0.10})`;ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.arc(fx,fy,fr,0,7);ctx.fillStyle=`rgba(255,214,140,${al*0.55})`;ctx.fill();}
  }
  // Distant island ridges on the horizon (parallax depth)
  if(!stormy){
    const ridge=(base,amp,col,seed)=>{const r2=mulberry(seed);ctx.beginPath();ctx.moveTo(-20,cam.horizon+6);
      for(let x=-20;x<=W+20;x+=46){const y=cam.horizon+2-Math.abs(Math.sin(x*0.004+seed))*amp-r2()*amp*0.45;
        ctx.lineTo(x,y);}ctx.lineTo(W+20,cam.horizon+6);ctx.closePath();ctx.fillStyle=col;ctx.fill();};
    ridge(0,H*0.075,'rgba(64,104,140,.42)',31);
    ridge(0,H*0.045,'rgba(46,88,116,.55)',77);
  }
  // Bird flock (deterministic drift)
  if(!stormy){ctx.strokeStyle='rgba(20,44,62,.75)';ctx.lineWidth=2.1;ctx.lineCap='round';
    for(let i=0;i<7;i++){const bx=((i*173+w.time*26)%(W+240))-120, by=H*0.16+((i*53)%70)+Math.sin(w.time*2+i)*4;
      const flap=Math.sin(w.time*7+i*1.7)*4.5, bs=8+(i%3)*2.4;
      ctx.beginPath();ctx.moveTo(bx-bs,by-flap);ctx.quadraticCurveTo(bx-bs*0.4,by+2.5,bx,by);
      ctx.quadraticCurveTo(bx+bs*0.4,by+2.5,bx+bs,by-flap);ctx.stroke();}}
  // Distant cloud bands
  const rnd=mulberry(99);
  ctx.save();
  for(let i=0;i<14;i++){const bx=((rnd()*1.4-0.2)*W - w.plane.heading*160)% (W*1.3);const by=H*(0.05+rnd()*0.24);const s=40+rnd()*90;
    ctx.fillStyle=stormy?'rgba(40,52,68,.5)':'rgba(255,244,220,.35)';
    for(let k=0;k<5;k++){ctx.beginPath();ctx.ellipse(bx+(k-2)*s*0.55,by+Math.sin(k*2.1)*s*0.12,s*0.62,s*0.20,0,0,7);ctx.fill();}}
  ctx.restore();
}
function drawSea(ctx,w,cam){
  const {W,H}=cam, stormy=w.weather.storm>0.5;
  const g=ctx.createLinearGradient(0,cam.horizon,0,H);
  if(stormy){g.addColorStop(0,'#33505e');g.addColorStop(.4,'#1e3d4c');g.addColorStop(1,'#10262f');}
  else{g.addColorStop(0,'#3fa7b8');g.addColorStop(.25,'#1f7f9e');g.addColorStop(.65,'#0f5d84');g.addColorStop(1,'#0a4468');}
  ctx.save();ctx.beginPath();ctx.moveTo(0,cam.horizon-cam.cx*cam.tilt);ctx.lineTo(W,cam.horizon+cam.cx*cam.tilt);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.clip();
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // Sun glitter path
  const rel=angleDiff(4.35,w.plane.heading);
  if(Math.abs(rel)<1.2 && !stormy){
    const gx=cam.cx+Math.tan(rel)*cam.focal*0.8;
    const rnd=mulberry(1234);
    for(let i=0;i<150;i++){const t=rnd();const y=cam.horizon+Math.pow(t,1.6)*(H-cam.horizon);
      const spread=14+t*190;const x=gx+(rnd()-0.5)*spread*2+(y-cam.horizon)*cam.tilt;
      ctx.strokeStyle=`rgba(255,${205+Math.floor(rnd()*40)},130,${0.10+t*0.5})`;ctx.lineWidth=1+t*2.4;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+8+t*42,y);ctx.stroke();}
  }
  // Perspective wave grid (world-locked)
  const p=w.plane, step=420;
  ctx.lineWidth=1.2;
  for(let gx=Math.floor((p.x-7000)/step)*step; gx<p.x+7000; gx+=step){
    ctx.beginPath();let started=false;
    for(let gy=p.y-7000; gy<=p.y+7000; gy+=350){const q=cam.proj(gx,gy,0);
      if(q.f>60&&q.x>-80&&q.x<W+80&&q.y<H+40){if(!started){ctx.moveTo(q.x,q.y);started=true;}else ctx.lineTo(q.x,q.y);}else started=false;}
    ctx.strokeStyle='rgba(190,240,255,.13)';ctx.stroke();
  }
  for(let gy=Math.floor((p.y-7000)/step)*step; gy<p.y+7000; gy+=step){
    ctx.beginPath();let started=false;
    for(let gx=p.x-7000; gx<=p.x+7000; gx+=350){const q=cam.proj(gx,gy,0);
      if(q.f>60&&q.x>-80&&q.x<W+80&&q.y<H+40){if(!started){ctx.moveTo(q.x,q.y);started=true;}else ctx.lineTo(q.x,q.y);}else started=false;}
    ctx.strokeStyle='rgba(190,240,255,.10)';ctx.stroke();
  }
  // Whitecap sparkles
  const rnd=mulberry(777);
  for(let i=0;i<90;i++){const wx=p.x+(rnd()-0.5)*9000, wy=p.y+(rnd()-0.5)*9000;const q=cam.proj(wx,wy,0);
    if(q.f>200&&q.x>0&&q.x<W&&q.y>cam.horizon&&q.y<H){ctx.strokeStyle=`rgba(255,255,255,${clamp(q.scale*0.5,0.05,0.4)})`;
      ctx.lineWidth=Math.max(1,q.scale*2);ctx.beginPath();ctx.moveTo(q.x,q.y);ctx.lineTo(q.x+10*q.scale*3,q.y);ctx.stroke();}}
  ctx.restore();
}
function palm(ctx,x,y,s,lean,rnd){
  ctx.strokeStyle='#6b4a2a';ctx.lineWidth=Math.max(1.4,s*0.09);ctx.beginPath();
  ctx.moveTo(x,y);ctx.quadraticCurveTo(x+lean*s*0.3,y-s*0.7,x+lean*s*0.55,y-s);ctx.stroke();
  const tx=x+lean*s*0.55,ty=y-s;
  ctx.strokeStyle='#1e7a46';ctx.lineWidth=Math.max(1.2,s*0.07);
  for(let i=0;i<7;i++){const a=-Math.PI*0.95+i*(Math.PI*0.95/6)+rnd()*0.2;
    ctx.beginPath();ctx.moveTo(tx,ty);ctx.quadraticCurveTo(tx+Math.cos(a)*s*0.55,ty+Math.sin(a)*s*0.4-s*0.18,tx+Math.cos(a)*s*0.85,ty+Math.sin(a)*s*0.55+s*0.22);ctx.stroke();}
  ctx.fillStyle='#7a4a21';ctx.beginPath();ctx.arc(tx,ty+s*0.06,s*0.09,0,7);ctx.fill();
}
function drawIsland(ctx,w,cam,isl,idx){
  const q=cam.proj(isl.x,isl.y,0);
  if(q.f<-isl.r*0.6) return;
  const rx=isl.r*q.scale; if(rx<2||q.x<-rx*1.6||q.x>cam.W+rx*1.6) return;
  const ry=rx*0.30, peakH=isl.h*q.scale*0.62, baseY=q.y;
  const rnd=mulberry(idx*131+17);
  const far=clamp(q.f/9000,0,0.55);
  ctx.save();
  // Shallow halo + sand
  ctx.beginPath();ctx.ellipse(q.x,baseY+ry*0.12,rx*1.18,ry*1.22,0,0,7);ctx.fillStyle='rgba(94,219,208,.40)';ctx.fill();
  // Animated foam surf rings
  for(let fr=0;fr<3;fr++){const ph=((w.time*0.22+fr/3+idx*0.13)%1);
    ctx.beginPath();ctx.ellipse(q.x,baseY+ry*0.10,rx*(1.04+ph*0.30),ry*(1.08+ph*0.34),0,0,7);
    ctx.strokeStyle=`rgba(255,255,255,${0.55*(1-ph)})`;ctx.lineWidth=Math.max(1.2,rx*0.014);
    ctx.setLineDash([rx*0.16,rx*0.10]);ctx.lineDashOffset=-w.time*14-fr*30;ctx.stroke();ctx.setLineDash([]);}
  ctx.beginPath();ctx.ellipse(q.x,baseY,rx,ry,0,0,7);
  const sand=ctx.createLinearGradient(q.x-rx,baseY-ry,q.x+rx,baseY+ry);
  sand.addColorStop(0,'#f7e3ac');sand.addColorStop(.6,'#eecf8d');sand.addColorStop(1,'#d9ae67');
  ctx.fillStyle=sand;ctx.fill();ctx.strokeStyle='rgba(255,255,255,.65)';ctx.lineWidth=Math.max(1,rx*0.012);ctx.stroke();
  // Layered green elevation
  const layers=[[.86,.34,'#3f9e57'],[.68,.52,'#2f8a4a'],[.48,.72,'#23703c'],[.30,.92,'#1a5c31']];
  for(const [fr,hf,col] of layers){
    ctx.beginPath();ctx.ellipse(q.x+(rnd()-0.5)*rx*0.08,baseY-peakH*hf*0.55,rx*fr,ry*fr+peakH*0.30*hf,0,Math.PI,0);
    ctx.lineTo(q.x+rx*fr,baseY);ctx.lineTo(q.x-rx*fr,baseY);ctx.closePath();
    ctx.fillStyle=col;ctx.globalAlpha=1-far*0.5;ctx.fill();ctx.globalAlpha=1;
  }
  // Sunlit slope highlight
  ctx.beginPath();ctx.ellipse(q.x-rx*0.18,baseY-peakH*0.34,rx*0.42,ry*0.5+peakH*0.22,0,Math.PI,0);
  ctx.lineTo(q.x+rx*0.24,baseY);ctx.lineTo(q.x-rx*0.6,baseY);ctx.closePath();
  ctx.fillStyle='rgba(255,220,140,.20)';ctx.fill();
  if(isl.kind==='volcano'||isl.h>430){
    const px=q.x+(rnd()-0.5)*rx*0.2, py=baseY-peakH;
    const grad=ctx.createLinearGradient(px-rx*0.42,py,px+rx*0.42,baseY);
    grad.addColorStop(0,'#7d6a58');grad.addColorStop(.45,'#5d4c3e');grad.addColorStop(1,'#3e3229');
    ctx.beginPath();ctx.moveTo(px-rx*0.44,baseY-ry*0.2);ctx.lineTo(px-rx*0.07,py);ctx.lineTo(px+rx*0.09,py);ctx.lineTo(px+rx*0.46,baseY-ry*0.2);ctx.closePath();
    ctx.fillStyle=grad;ctx.fill();
    ctx.beginPath();ctx.ellipse(px+rx*0.01,py,rx*0.085,ry*0.16+2,0,0,7);ctx.fillStyle='#2c211a';ctx.fill();
    ctx.beginPath();ctx.ellipse(px+rx*0.01,py,rx*0.045,ry*0.09+1,0,0,7);ctx.fillStyle='#ff7a3c';ctx.fill();
    // Lava streak + smoke
    ctx.strokeStyle='rgba(255,122,60,.85)';ctx.lineWidth=Math.max(1.2,rx*0.016);
    ctx.beginPath();ctx.moveTo(px,py+3);ctx.quadraticCurveTo(px+rx*0.1,py+peakH*0.4,px+rx*0.2,baseY-ry*0.5);ctx.stroke();
    for(let i=0;i<5;i++){const t=((w.time*0.08+i/5)%1);const sx=px+t*rx*0.5, sy=py-t*peakH*0.75-8;
      ctx.beginPath();ctx.arc(sx,sy,rx*(0.05+t*0.13),0,7);ctx.fillStyle=`rgba(240,240,238,${0.5-t*0.38})`;ctx.fill();}
  }
  // Runway (perspective quad in world space)
  const ra=idx*0.77+0.4, rdx=Math.sin(ra), rdy=Math.cos(ra), pxn=Math.cos(ra), pyn=-Math.sin(ra);
  const rl=isl.r*0.95, rw2=isl.r*0.085, rcx=isl.x+pxn*isl.r*0.18, rcy=isl.y+pyn*isl.r*0.18;
  const corners=[[rcx-rdx*rl/2-pxn*rw2,rcy-rdy*rl/2-pyn*rw2],[rcx+rdx*rl/2-pxn*rw2,rcy+rdy*rl/2-pyn*rw2],
                 [rcx+rdx*rl/2+pxn*rw2,rcy+rdy*rl/2+pyn*rw2],[rcx-rdx*rl/2+pxn*rw2,rcy-rdy*rl/2+pyn*rw2]]
                 .map(([x,y])=>cam.proj(x,y,26));
  if(corners.every(c=>c.f>-100)){
    ctx.beginPath();corners.forEach((c,i)=>i?ctx.lineTo(c.x,c.y):ctx.moveTo(c.x,c.y));ctx.closePath();
    ctx.fillStyle='#39424c';ctx.fill();ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=Math.max(1,rx*0.008);ctx.stroke();
    ctx.strokeStyle='#fff';ctx.setLineDash([Math.max(3,rx*0.05),Math.max(3,rx*0.04)]);ctx.lineWidth=Math.max(1.2,rx*0.014);
    const c1=cam.proj(rcx-rdx*rl/2,rcy-rdy*rl/2,28), c2=cam.proj(rcx+rdx*rl/2,rcy+rdy*rl/2,28);
    ctx.beginPath();ctx.moveTo(c1.x,c1.y);ctx.lineTo(c2.x,c2.y);ctx.stroke();ctx.setLineDash([]);
    for(let i=0;i<=6;i++){const t=i/6;const lp=cam.proj(lerp(rcx-rdx*rl/2,rcx+rdx*rl/2,t)-pxn*rw2*1.25,lerp(rcy-rdy*rl/2,rcy+rdy*rl/2,t)-pyn*rw2*1.25,30);
      const rp=cam.proj(lerp(rcx-rdx*rl/2,rcx+rdx*rl/2,t)+pxn*rw2*1.25,lerp(rcy-rdy*rl/2,rcy+rdy*rl/2,t)+pyn*rw2*1.25,30);
      ctx.fillStyle='#ffe27a';for(const pt of [lp,rp]){ctx.beginPath();ctx.arc(pt.x,pt.y,Math.max(1.2,rx*0.012),0,7);ctx.fill();}}
  }
  // Dressing by kind
  const detail=clamp(rx/150,0,1);
  if(detail>0.12){
    const nPalm=isl.kind==='palm'?11:6;
    for(let i=0;i<nPalm;i++){const a=rnd()*6.28, rr2=0.55+rnd()*0.38;
      const tx=q.x+Math.cos(a)*rx*rr2, ty=baseY+Math.sin(a)*ry*rr2-peakH*0.10;
      palm(ctx,tx,ty,clamp(rx*0.16,5,44),rnd()>0.5?1:-1,rnd);}
    if(isl.kind==='village'||isl.kind==='port'){
      for(let i=0;i<9;i++){const hx=q.x+(rnd()-0.5)*rx*1.15, hy=baseY+(rnd()-0.3)*ry*0.9-peakH*0.08;
        const hs=clamp(rx*0.075,3,20);
        ctx.fillStyle=['#fff3d6','#ffe0b2','#f6c9a0'][i%3];ctx.fillRect(hx-hs/2,hy-hs*0.7,hs,hs*0.7);
        ctx.beginPath();ctx.moveTo(hx-hs*0.62,hy-hs*0.7);ctx.lineTo(hx,hy-hs*1.25);ctx.lineTo(hx+hs*0.62,hy-hs*0.7);ctx.closePath();
        ctx.fillStyle=i%2?'#c94f38':'#8a4a2b';ctx.fill();}
    }
    if(isl.kind==='port'){
      ctx.strokeStyle='#7a5a38';ctx.lineWidth=Math.max(2,rx*0.03);
      ctx.beginPath();ctx.moveTo(q.x+rx*0.3,baseY+ry*0.55);ctx.lineTo(q.x+rx*0.95,baseY+ry*1.25);ctx.stroke();
      for(let i=0;i<3;i++){const bx=q.x+rx*(0.62+i*0.2),by=baseY+ry*(0.95+i*0.14),bs=clamp(rx*0.13,4,30);
        ctx.fillStyle=['#d94f3d','#2a9d8f','#e9c46a'][i];
        ctx.beginPath();ctx.moveTo(bx-bs,by);ctx.lineTo(bx+bs,by);ctx.lineTo(bx+bs*0.6,by+bs*0.42);ctx.lineTo(bx-bs*0.6,by+bs*0.42);ctx.closePath();ctx.fill();
        ctx.strokeStyle='#5b4232';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(bx,by);ctx.lineTo(bx,by-bs*1.15);ctx.stroke();
        ctx.beginPath();ctx.moveTo(bx,by-bs*1.15);ctx.lineTo(bx+bs*0.75,by-bs*0.12);ctx.lineTo(bx,by-bs*0.12);ctx.closePath();ctx.fillStyle='#fff8ea';ctx.fill();}
    }
    if(isl.kind==='lighthouse'){
      const lx=q.x+rx*0.52, ly=baseY-ry*0.25, lh=clamp(rx*0.52,14,110), lw=lh*0.20;
      for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#e63946':'#fff8ea';
        const yy=ly-lh*(i+1)/5, ww=lw*(1-i*0.09);ctx.fillRect(lx-ww/2,yy,ww,lh/5+1);}
      ctx.fillStyle='#22303c';ctx.fillRect(lx-lw*0.42,ly-lh-lh*0.13,lw*0.84,lh*0.13);
      const beamA=Math.sin(w.time*0.7+idx)*0.5;
      const bg=ctx.createRadialGradient(lx,ly-lh,2,lx,ly-lh,lh*1.7);
      bg.addColorStop(0,'rgba(255,240,170,.75)');bg.addColorStop(1,'rgba(255,240,170,0)');
      ctx.save();ctx.translate(lx,ly-lh);ctx.rotate(beamA);ctx.fillStyle=bg;
      ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(lh*1.7,-lh*0.22);ctx.lineTo(lh*1.7,lh*0.22);ctx.closePath();ctx.fill();ctx.restore();
      ctx.beginPath();ctx.arc(lx,ly-lh,lw*0.3,0,7);ctx.fillStyle='#fff2b0';ctx.fill();
    }
    if(isl.kind==='rock'||isl.kind==='storm'){
      for(let i=0;i<6;i++){const gx=q.x+(rnd()-0.5)*rx*1.3, gy=baseY+(rnd()-0.4)*ry-peakH*0.12, gs=clamp(rx*0.13,4,34)*(0.6+rnd()*0.7);
        ctx.beginPath();ctx.moveTo(gx-gs,gy);ctx.lineTo(gx-gs*0.3,gy-gs*1.15);ctx.lineTo(gx+gs*0.45,gy-gs*0.8);ctx.lineTo(gx+gs,gy);ctx.closePath();
        ctx.fillStyle=i%2?'#6d7a80':'#55636b';ctx.fill();
        ctx.beginPath();ctx.moveTo(gx-gs*0.3,gy-gs*1.15);ctx.lineTo(gx+gs*0.45,gy-gs*0.8);ctx.lineTo(gx,gy);ctx.closePath();
        ctx.fillStyle='rgba(255,255,255,.18)';ctx.fill();}
    }
  }
  // Name label for near / destination islands
  const isDest=idx===w.mission.to||idx===w.mission.from;
  if(!w._title&&(rx>105||isDest)&&q.f>0&&q.f<6500&&q.x>95&&q.x<cam.W-95&&baseY+ry+16<cam.H-152&&!(Math.abs(q.x-cam.cx)<310&&baseY>cam.H*0.60)){
    const label=isl.name.toUpperCase();
    ctx.font=`800 ${clamp(rx*0.085,11,17)}px ${FONT}`;
    const tw=ctx.measureText(label).width;
    const ly=baseY+ry+16;
    const lx2=clamp(q.x,tw/2+12,cam.W-tw/2-12);
    rr(ctx,lx2-tw/2-9,ly-11,tw+18,22,11);ctx.fillStyle=isDest?'rgba(120,72,0,.82)':'rgba(8,30,44,.66)';ctx.fill();
    if(isDest){ctx.strokeStyle=GOLD;ctx.lineWidth=1.2;ctx.stroke();}
    text(ctx,label,lx2,ly+0.5,clamp(rx*0.085,11,17),isDest?'#ffe9b0':'#eaf7ff','center',800);
  }
  ctx.restore();
}

function drawThermal(ctx,w,cam,t){
  const base=cam.proj(t.x,t.y,0); if(base.f<-300) return;
  const top=cam.proj(t.x,t.y,1900);
  const rx=t.r*base.scale; if(rx<4) return;
  const active=w.inThermal && Math.hypot(w.plane.x-t.x,w.plane.y-t.y)<t.r;
  ctx.save();
  // Light pillar
  const g=ctx.createLinearGradient(0,top.y,0,base.y);
  g.addColorStop(0,'rgba(255,209,102,0)');g.addColorStop(.7,`rgba(255,196,64,${active?0.20:0.10})`);g.addColorStop(1,`rgba(255,170,40,${active?0.30:0.16})`);
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(base.x-rx*0.62,base.y);ctx.lineTo(top.x-rx*0.34,top.y);
  ctx.lineTo(top.x+rx*0.34,top.y);ctx.lineTo(base.x+rx*0.62,base.y);ctx.closePath();ctx.fill();
  // Base glow ring on sea
  ctx.beginPath();ctx.ellipse(base.x,base.y,rx*0.72,rx*0.22,0,0,7);
  ctx.strokeStyle=`rgba(255,209,102,${active?0.95:0.6})`;ctx.lineWidth=Math.max(1.6,rx*0.035);ctx.stroke();
  ctx.beginPath();ctx.ellipse(base.x,base.y,rx*0.45,rx*0.14,0,0,7);
  ctx.strokeStyle='rgba(255,240,190,.55)';ctx.lineWidth=Math.max(1,rx*0.02);ctx.stroke();
  // Double helix spiral
  for(let strand=0;strand<2;strand++){
    ctx.beginPath();let started=false;
    for(let i=0;i<=64;i++){const f=i/64;const alt=f*1850;
      const a=f*Math.PI*5.2+t.phase+strand*Math.PI+w.time*0.9;
      const rad=t.r*0.40*(1-f*0.35);
      const q=cam.proj(t.x+Math.sin(a)*rad,t.y+Math.cos(a)*rad,alt);
      if(q.f>-100){if(!started){ctx.moveTo(q.x,q.y);started=true;}else ctx.lineTo(q.x,q.y);}}
    ctx.strokeStyle=strand?'rgba(255,236,170,.60)':'rgba(255,190,60,.88)';
    ctx.lineWidth=clamp(rx*0.04,1.6,5);ctx.shadowColor='rgba(255,190,60,.9)';ctx.shadowBlur=active?13:8;ctx.stroke();ctx.shadowBlur=0;
  }
  // Rising particles
  const rnd=mulberry(Math.floor(t.phase*1000));
  for(let i=0;i<26;i++){const f=((w.time*0.14+rnd())%1);const a=rnd()*6.28+w.time*1.6+f*7;
    const rad=t.r*0.5*(0.3+rnd()*0.7);
    const q=cam.proj(t.x+Math.sin(a)*rad,t.y+Math.cos(a)*rad,f*1800);
    if(q.f>0){ctx.beginPath();ctx.arc(q.x,q.y,clamp(q.scale*7,1,4.5),0,7);
      ctx.fillStyle=`rgba(255,232,160,${0.9-f*0.6})`;ctx.fill();}}
  // Label (kept clear of the aircraft: above the spiral midpoint, offset right)
  if(base.f>250&&base.f<5200&&rx>26&&!w.suppressThermalLabel&&!w._title){
    const mid=cam.proj(t.x,t.y,1150);
    const label=active?'+THERMAL LIFT — free climb!':'THERMAL';
    ctx.font=`800 ${active?17:13}px ${FONT}`;const tw=ctx.measureText(label).width;
    const lx=clamp(mid.x+rx*0.55,tw/2+14,cam.W-tw/2-14), ly=clamp(mid.y-8,96,cam.H-170);
    if((ly<175&&lx<450)||mid.x<95||mid.x>cam.W-95) {ctx.restore();return;}
    rr(ctx,lx-tw/2-12,ly-15,tw+24,30,15);ctx.fillStyle=active?'rgba(122,72,0,.92)':'rgba(10,32,46,.78)';ctx.fill();
    ctx.strokeStyle=GOLD;ctx.lineWidth=1.4;ctx.stroke();
    text(ctx,label,lx,ly+1,active?17:13,active?'#fff0bd':'#ffe2a0','center',800);
  }
  ctx.restore();
}
function drawStorm(ctx,w,cam,s){
  const base=cam.proj(s.x,s.y,0); if(base.f<-400) return;
  const rx=s.r*base.scale; if(rx<5) return;
  const top=cam.proj(s.x,s.y,1750);
  ctx.save();
  // Rain curtain
  const g=ctx.createLinearGradient(0,top.y,0,base.y);
  g.addColorStop(0,'rgba(38,52,68,.06)');g.addColorStop(.55,'rgba(38,58,76,.42)');g.addColorStop(1,'rgba(30,48,64,.58)');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(base.x-rx*0.95,base.y);ctx.lineTo(top.x-rx*0.8,top.y);
  ctx.lineTo(top.x+rx*0.8,top.y);ctx.lineTo(base.x+rx*0.95,base.y);ctx.closePath();ctx.fill();
  // Rain streaks
  const rnd=mulberry(Math.floor(s.phase*997));
  ctx.strokeStyle='rgba(190,220,240,.4)';ctx.lineWidth=1.3;
  for(let i=0;i<Math.min(90,rx*0.7);i++){const fx=(rnd()-0.5)*1.7, fy=rnd();
    const x=lerp(base.x,top.x,fy)+fx*rx*(1-fy*0.15), y=lerp(base.y,top.y,fy);
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-rx*0.035,y+Math.max(7,rx*0.09));ctx.stroke();}
  // Dark cloud wall (layered puffs)
  for(let layer=0;layer<3;layer++){
    const cy=top.y+rx*0.13*layer, cr=rx*(0.215-layer*0.03);
    for(let i=0;i<9;i++){const cx2=top.x+(i-4)*rx*0.21+Math.sin(i*3.7+layer)*rx*0.05;
      const grad=ctx.createRadialGradient(cx2-cr*0.3,cy-cr*0.45,cr*0.1,cx2,cy,cr);
      grad.addColorStop(0,layer?'#4c5e70':'#5d7184');grad.addColorStop(.7,'#33465a');grad.addColorStop(1,'#22364a');
      ctx.beginPath();ctx.arc(cx2,cy,cr*(0.85+((i*37)%10)/38),0,7);ctx.fillStyle=grad;ctx.fill();}}
  // Lightning (flickers deterministically)
  const flick=Math.sin(w.time*2.7+s.phase*9)>0.72||w.shot==='storm';
  if(flick&&rx>30){
    const lx=top.x+rx*0.18;let ly=top.y+rx*0.28;
    ctx.beginPath();ctx.moveTo(lx,ly);
    const pts=[[0.06,0.3],[-0.05,0.52],[0.09,0.78],[0.0,1.05]];
    for(const [dx,dy] of pts)ctx.lineTo(lx+dx*rx,top.y+rx*0.28+dy*rx*0.85);
    ctx.strokeStyle='rgba(255,244,170,.95)';ctx.lineWidth=Math.max(2,rx*0.02);
    ctx.shadowColor='#ffe97a';ctx.shadowBlur=18;ctx.stroke();ctx.shadowBlur=0;
    ctx.strokeStyle='rgba(255,255,255,.9)';ctx.lineWidth=Math.max(1,rx*0.008);ctx.stroke();
  }
  if(base.f>300&&base.f<5600&&rx>40&&s===w.storms[0]&&!w._title&&top.x<cam.W-70&&top.x>70){
    const label='STORM WALL';
    ctx.font=`800 14px ${FONT}`;const tw=ctx.measureText(label).width;
    const lx=clamp(top.x,tw/2+14,cam.W-tw/2-14), ly=clamp(top.y-rx*0.30,152,cam.H-220);
    rr(ctx,lx-tw/2-12,ly-15,tw+24,30,15);ctx.fillStyle='rgba(64,16,22,.9)';ctx.fill();
    ctx.strokeStyle='#ff8fa3';ctx.lineWidth=1.4;ctx.stroke();
    text(ctx,label,lx,ly+1,14,'#ffd6dd','center',800);
  }
  ctx.restore();
}
function drawRing(ctx,w,cam){
  const q=cam.proj(w.ring.x,w.ring.y,w.ring.alt);
  const dist=distToRing(w);
  ctx.save();
  if(q.f>40){
    const R=clamp(300*q.scale,16,190);
    // Pillar of light to ground
    const gnd=cam.proj(w.ring.x,w.ring.y,0);
    const g=ctx.createLinearGradient(0,q.y,0,gnd.y);
    g.addColorStop(0,'rgba(255,209,102,.5)');g.addColorStop(1,'rgba(255,209,102,.03)');
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(q.x-R*0.16,q.y);ctx.lineTo(q.x+R*0.16,q.y);
    ctx.lineTo(gnd.x+R*0.4,gnd.y);ctx.lineTo(gnd.x-R*0.4,gnd.y);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.ellipse(gnd.x,gnd.y,R*0.55,R*0.17,0,0,7);
    ctx.strokeStyle='rgba(255,209,102,.8)';ctx.lineWidth=2.4;ctx.stroke();
    // Ring torus
    ctx.shadowColor='rgba(255,190,60,.95)';ctx.shadowBlur=22;
    ctx.beginPath();ctx.ellipse(q.x,q.y,R,R*0.94,0,0,7);
    ctx.strokeStyle='#ffb703';ctx.lineWidth=clamp(R*0.13,4,17);ctx.stroke();
    ctx.shadowBlur=0;
    ctx.beginPath();ctx.ellipse(q.x,q.y,R,R*0.94,0,0,7);
    ctx.strokeStyle='#ffe9b0';ctx.lineWidth=clamp(R*0.045,1.6,6);ctx.stroke();
    // Rotating chevrons
    for(let i=0;i<8;i++){const a=w.time*1.4+i*Math.PI/4;
      const cx2=q.x+Math.cos(a)*R, cy2=q.y+Math.sin(a)*R*0.94;
      ctx.save();ctx.translate(cx2,cy2);ctx.rotate(a+Math.PI/2);
      ctx.beginPath();ctx.moveTo(0,-R*0.11);ctx.lineTo(R*0.09,R*0.07);ctx.lineTo(-R*0.09,R*0.07);ctx.closePath();
      ctx.fillStyle='#fff3c4';ctx.fill();ctx.restore();}
    // Label above ring
    if(!w._title){ const label=(w.ring.kind==='pickup'?'PICK UP':'DELIVER')+` · ${(dist/100).toFixed(1)} km`;
    ctx.font='800 15px '+FONT;const tw=ctx.measureText(label).width;
    const ly=Math.max(q.y-R-38,150);
    rr(ctx,q.x-tw/2-12,ly-15,tw+24,30,15);ctx.fillStyle='rgba(122,72,0,.92)';ctx.fill();
    ctx.strokeStyle=GOLD;ctx.lineWidth=1.4;ctx.stroke();
    text(ctx,label,q.x,ly+1,15,'#fff0bd','center',800); }
  } else {
    // Off-screen / behind: edge arrow toward bearing
    const rel=angleDiff(bearingToRing(w),w.plane.heading);
    const ex=cam.cx+Math.sin(rel)*cam.W*0.40, ey=cam.H*0.34-Math.cos(rel)*cam.H*0.10;
    ctx.save();ctx.translate(ex,ey);ctx.rotate(rel);
    ctx.beginPath();ctx.moveTo(0,-26);ctx.lineTo(17,14);ctx.lineTo(0,5);ctx.lineTo(-17,14);ctx.closePath();
    ctx.fillStyle=GOLD;ctx.fill();ctx.strokeStyle='#7a4800';ctx.lineWidth=2;ctx.stroke();ctx.restore();
    text(ctx,`${(dist/100).toFixed(1)} km`,ex,ey+34,15,'#ffe9b0','center',800);
  }
  ctx.restore();
}
function drawGates(ctx,w,cam){
  if(!w.gates) return;
  w.gates.forEach((gate,i)=>{
    if(gate.done||i>w.gateIdx+1) return; // only next gate (+ faint preview of the one after)
    const q=cam.proj(gate.x,gate.y,gate.alt); if(q.f<60) return;
    const R=clamp(270*q.scale,13,150), next=i===w.gateIdx;
    ctx.save();
    ctx.shadowColor=next?'rgba(64,224,255,.95)':'rgba(64,180,220,.5)';ctx.shadowBlur=next?20:8;
    ctx.beginPath();ctx.ellipse(q.x,q.y,R,R*0.94,0,0,7);
    ctx.strokeStyle=next?'#22d3ee':'rgba(103,197,230,.75)';ctx.lineWidth=clamp(R*0.11,3.5,14);ctx.stroke();
    ctx.shadowBlur=0;
    ctx.beginPath();ctx.ellipse(q.x,q.y,R,R*0.94,0,0,7);
    ctx.strokeStyle='rgba(230,250,255,.9)';ctx.lineWidth=clamp(R*0.038,1.4,5);ctx.stroke();
    // Pylons with flags
    for(const side of [-1,1]){const gnd=cam.proj(gate.x+side*gate.r*0.92,gate.y,0);
      ctx.strokeStyle='rgba(20,60,80,.65)';ctx.lineWidth=clamp(R*0.05,1.6,5);
      ctx.beginPath();ctx.moveTo(q.x+side*R,q.y);ctx.lineTo(gnd.x,gnd.y);ctx.stroke();
      ctx.beginPath();ctx.moveTo(q.x+side*R,q.y-R*0.06);ctx.lineTo(q.x+side*R+side*R*0.34,q.y+R*0.05);
      ctx.lineTo(q.x+side*R,q.y+R*0.16);ctx.closePath();
      ctx.fillStyle=next?'#f43f5e':'rgba(244,63,94,.7)';ctx.fill();}
    if(next&&!w._title&&R>26){
      const label=`RACE GATE ${i+1}/${w.gates.length}`;
      ctx.font='800 14px '+FONT;const tw=ctx.measureText(label).width;
      const ly=Math.max(q.y-R-34,150), lx=clamp(q.x,tw/2+14,cam.W-tw/2-14);
      rr(ctx,lx-tw/2-12,ly-15,tw+24,30,15);ctx.fillStyle='rgba(6,58,78,.92)';ctx.fill();
      ctx.strokeStyle='#22d3ee';ctx.lineWidth=1.4;ctx.stroke();
      text(ctx,label,lx,ly+1,14,'#c9f4ff','center',800);}
    ctx.restore();
  });
}
function drawClouds(ctx,w,cam){
  const sorted=[...w.clouds].map(c=>({c,q:cam.proj(c.x,c.y,c.alt)})).filter(o=>o.q.f>150).sort((a,b)=>b.q.f-a.q.f);
  for(const {c,q} of sorted){
    const s=clamp(330*c.s*q.scale,6,185); if(q.x<-s*2||q.x>cam.W+s*2) continue;
    const rnd=mulberry(Math.floor(c.seed*100));
    const dark=w.weather.storm>0.5;
    // shadow on sea
    const sh=cam.proj(c.x+260,c.y-180,0);
    if(sh.f>0){ctx.beginPath();ctx.ellipse(sh.x,sh.y,s*0.95,s*0.24,0,0,7);ctx.fillStyle='rgba(6,40,60,.20)';ctx.fill();}
    for(let layer=0;layer<2;layer++){
      for(let i=0;i<7;i++){const px=q.x+(i-3)*s*0.34+(rnd()-0.5)*s*0.14;
        const py=q.y-layer*s*0.16+Math.sin(i*2.3+c.seed)*s*0.06;
        const pr=s*(0.34-Math.abs(i-3)*0.035)*(layer?0.78:1);
        const grad=ctx.createRadialGradient(px-pr*0.35,py-pr*0.55,pr*0.12,px,py,pr);
        if(dark){grad.addColorStop(0,'#7d8fa0');grad.addColorStop(.65,'#54687c');grad.addColorStop(1,'rgba(62,82,102,.92)');}
        else{grad.addColorStop(0,'#ffffff');grad.addColorStop(.55,'#ffeedd');grad.addColorStop(1,'rgba(255,214,178,.94)');}
        ctx.beginPath();ctx.ellipse(px,py,pr,pr*0.60,0,0,7);ctx.fillStyle=grad;ctx.fill();}}
    // warm underside
    ctx.beginPath();ctx.ellipse(q.x,q.y+s*0.20,s*0.95,s*0.20,0,0,Math.PI);
    ctx.fillStyle=dark?'rgba(40,56,72,.35)':'rgba(255,176,120,.30)';ctx.fill();
  }
}
function drawTraffic(ctx,w,cam){
  if(!w.traffic) return;
  for(const tr of w.traffic){
    const pos=trafficPosition(tr);
    const q=cam.proj(pos.x,pos.y,tr.alt);
    if(q.f<180||q.x<-90||q.x>cam.W+90||q.y<40||q.y>cam.H-130) continue;
    drawTrafficPlane(ctx,q.x,q.y,q.scale,pos.heading,Math.sin(w.time*0.9+tr.t*20)*0.18,tr.color,w.time);
    if(q.scale>0.16&&!w._title){
      ctx.font='800 11px '+FONT;const tw=ctx.measureText(tr.name.toUpperCase()).width;
      rr(ctx,q.x-tw/2-8,q.y-58,tw+16,20,10);ctx.fillStyle='rgba(8,30,44,.72)';ctx.fill();
      text(ctx,tr.name.toUpperCase(),q.x,q.y-47.5,11,'#cfeaf7','center',800);
    }
  }
}
function drawPlane(ctx,w,cam){
  const {W,H}=cam,p=w.plane;
  const cx=W/2, cy=H*0.665+Math.sin(w.time*1.7)*3-p.pitch*26;
  const S=H/750; // design scale
  // Shadow on sea below
  const sh=cam.proj(p.x+230,p.y-190,0);
  if(sh.f>-50){ctx.save();ctx.translate(clamp(sh.x,cx-300,cx+320),clamp(sh.y,cy+96,H-36));ctx.rotate(-p.bank*0.55);
    ctx.fillStyle='rgba(4,34,52,.36)';
    ctx.beginPath();ctx.ellipse(0,0,168*S,17*S,0,0,7);ctx.fill();            // wing shadow
    ctx.beginPath();ctx.ellipse(0,4*S,30*S,52*S,0,0,7);ctx.fill();          // fuselage shadow
    ctx.beginPath();ctx.ellipse(0,48*S,64*S,11*S,0,0,7);ctx.fill();         // tail shadow
    ctx.restore();}
  ctx.save();ctx.translate(cx,cy);ctx.rotate(p.bank*0.95);ctx.scale(S,S*0.80); // foreshorten: rear chase view, not top-down
  // Wingtip contrails streaming toward camera
  if(p.speed>46){for(const side of [-1,1]){
    for(let pass=0;pass<3;pass++){ctx.beginPath();
      for(let i=0;i<=18;i++){const t=i/18;
        const vx=side*(238+t*96+Math.sin(t*7+w.time*6+side)*7*t), vy=-14+t*300;
        i?ctx.lineTo(vx,vy):ctx.moveTo(vx,vy);}
      ctx.strokeStyle=w.inThermal?`rgba(255,230,160,${0.34-pass*0.10})`:`rgba(255,255,255,${0.40-pass*0.12})`;
      ctx.lineWidth=9-pass*2.6;ctx.lineCap='round';ctx.stroke();}}}
  ctx.lineJoin='round';
  // Wingtip vortices in thermal / hard bank
  if(w.inThermal||Math.abs(p.bank)>0.45){
    for(const side of [-1,1]){ctx.beginPath();
      for(let i=0;i<=16;i++){const t=i/16;const vx=side*(238+t*70), vy=18+t*88+Math.sin(t*9+w.time*8)*7;
        i?ctx.lineTo(vx,vy):ctx.moveTo(vx,vy);}
      ctx.strokeStyle=w.inThermal?'rgba(255,226,150,.75)':'rgba(255,255,255,.55)';
      ctx.lineWidth=3.2;ctx.stroke();}
  }
  // Prop blur (front, seen over the nose) + spinner
  ctx.beginPath();ctx.ellipse(0,-90,78,20,0,0,7);ctx.fillStyle='rgba(30,40,50,.30)';ctx.fill();
  ctx.beginPath();ctx.ellipse(0,-90,78,20,0,0,7);ctx.strokeStyle='rgba(240,248,255,.5)';ctx.lineWidth=2;ctx.stroke();
  for(let i=0;i<3;i++){const a=p.prop+i*2.094;
    ctx.save();ctx.translate(0,-90);ctx.rotate(0);ctx.scale(1,0.27);ctx.rotate(a);
    ctx.beginPath();ctx.ellipse(36,0,38,7,0,0,7);ctx.fillStyle='rgba(38,32,28,.55)';ctx.fill();ctx.restore();}
  // Main wing (swept, red with cream tips + roundels)
  for(const side of [-1,1]){
    const wg=ctx.createLinearGradient(0,-30,0,42);
    wg.addColorStop(0,'#e84a3c');wg.addColorStop(.55,'#c93327');wg.addColorStop(1,'#96231c');
    ctx.beginPath();
    ctx.moveTo(side*26,-22);ctx.lineTo(side*192,-48);ctx.quadraticCurveTo(side*244,-52,side*248,-34);
    ctx.quadraticCurveTo(side*248,-16,side*196,2);ctx.lineTo(side*30,34);ctx.closePath();
    ctx.fillStyle=wg;ctx.fill();ctx.strokeStyle='rgba(70,14,10,.8)';ctx.lineWidth=2.4;ctx.stroke();
    // cream tip
    ctx.beginPath();ctx.moveTo(side*192,-48);ctx.quadraticCurveTo(side*244,-52,side*248,-34);
    ctx.quadraticCurveTo(side*248,-16,side*196,2);ctx.lineTo(side*192,-48);ctx.closePath();
    ctx.fillStyle='#fff1d6';ctx.fill();
    // aileron line + roundel
    ctx.strokeStyle='rgba(90,18,12,.55)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(side*70,16);ctx.lineTo(side*188,-4);ctx.stroke();
    ctx.beginPath();ctx.ellipse(side*148,-20,21,10,side*-0.16,0,7);ctx.fillStyle='#fff6e3';ctx.fill();
    ctx.beginPath();ctx.ellipse(side*148,-20,13,6.2,side*-0.16,0,7);ctx.fillStyle='#1d6f9f';ctx.fill();
    ctx.beginPath();ctx.ellipse(side*148,-20,5.5,2.8,side*-0.16,0,7);ctx.fillStyle=GOLD;ctx.fill();
    // nav light
    ctx.beginPath();ctx.arc(side*242,-33,5,0,7);ctx.fillStyle=side<0?'#ff4757':'#2ed573';
    ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.fill();ctx.shadowBlur=0;
  }
  // Fuselage (tapered, shaded)
  const fg=ctx.createLinearGradient(-46,0,46,0);
  fg.addColorStop(0,'#d8c9a8');fg.addColorStop(.28,'#fff3da');fg.addColorStop(.55,'#ffedcb');fg.addColorStop(1,'#c9b48c');
  ctx.beginPath();
  ctx.moveTo(0,-104);ctx.quadraticCurveTo(30,-96,40,-52);ctx.quadraticCurveTo(47,-6,40,44);
  ctx.quadraticCurveTo(34,86,16,104);ctx.lineTo(-16,104);ctx.quadraticCurveTo(-34,86,-40,44);
  ctx.quadraticCurveTo(-47,-6,-40,-52);ctx.quadraticCurveTo(-30,-96,0,-104);ctx.closePath();
  ctx.fillStyle=fg;ctx.fill();ctx.strokeStyle='rgba(92,70,40,.85)';ctx.lineWidth=2.6;ctx.stroke();
  // Cheatline stripe
  ctx.beginPath();ctx.moveTo(-41,6);ctx.quadraticCurveTo(0,20,41,6);ctx.lineTo(40,24);ctx.quadraticCurveTo(0,38,-40,24);ctx.closePath();
  ctx.fillStyle='#c93327';ctx.fill();
  // Canopy glass with sky reflection
  const cg=ctx.createLinearGradient(-24,-84,24,-30);
  cg.addColorStop(0,'#bfe9ff');cg.addColorStop(.45,'#3d8fc4');cg.addColorStop(1,'#17456e');
  ctx.beginPath();ctx.ellipse(0,-56,25,34,0,0,7);ctx.fillStyle=cg;ctx.fill();
  ctx.strokeStyle='rgba(16,42,62,.9)';ctx.lineWidth=2.6;ctx.stroke();
  ctx.beginPath();ctx.ellipse(-9,-70,8,17,-0.35,0,7);ctx.fillStyle='rgba(255,255,255,.75)';ctx.fill();
  ctx.strokeStyle='rgba(16,42,62,.65)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(0,-90);ctx.lineTo(0,-24);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-24,-52);ctx.quadraticCurveTo(0,-42,24,-52);ctx.stroke();
  // Pilot helmet hint
  ctx.beginPath();ctx.arc(0,-52,10,Math.PI,0);ctx.fillStyle='#e84a3c';ctx.fill();
  ctx.fillStyle='#fff1d6';ctx.fillRect(-10,-54,20,4);
  // Spinner + exhausts
  ctx.beginPath();ctx.ellipse(0,-96,11,14,0,0,7);ctx.fillStyle='#39424c';ctx.fill();
  ctx.beginPath();ctx.ellipse(-3,-101,4,6,0,0,7);ctx.fillStyle='rgba(255,255,255,.7)';ctx.fill();
  for(const side of [-1,1]){ctx.fillStyle='#4a4238';rr(ctx,side*34-4,34,9,20,4);ctx.fill();
    if(p.throttle>0.25){for(let i=0;i<3;i++){const t=((w.time*1.6+i/3)%1);
      ctx.beginPath();ctx.arc(side*(38+t*16),58+t*46,4+t*11,0,7);
      ctx.fillStyle=`rgba(245,245,240,${0.34-t*0.3})`;ctx.fill();}}}
  // Tail: fin + stabilizer
  for(const side of [-1,1]){
    ctx.beginPath();ctx.moveTo(side*12,86);ctx.lineTo(side*92,104);ctx.quadraticCurveTo(side*104,108,side*100,118);
    ctx.lineTo(side*16,112);ctx.closePath();
    const tg=ctx.createLinearGradient(0,84,0,120);tg.addColorStop(0,'#e84a3c');tg.addColorStop(1,'#96231c');
    ctx.fillStyle=tg;ctx.fill();ctx.strokeStyle='rgba(70,14,10,.8)';ctx.lineWidth=2.2;ctx.stroke();}
  ctx.beginPath();ctx.moveTo(-7,58);ctx.quadraticCurveTo(0,26,7,58);ctx.lineTo(9,112);ctx.lineTo(-9,112);ctx.closePath();
  const vg=ctx.createLinearGradient(-9,0,9,0);vg.addColorStop(0,'#a8261e');vg.addColorStop(.5,'#e84a3c');vg.addColorStop(1,'#8c2019');
  ctx.fillStyle=vg;ctx.fill();ctx.strokeStyle='rgba(70,14,10,.85)';ctx.lineWidth=2.2;ctx.stroke();
  text(ctx,'N',0,86,17,'#fff6e3','center',800);
  // Cargo crate strapped under belly (visible when carrying)
  if(w.cargo==='carried'){
    ctx.save();ctx.translate(0,72);
    ctx.fillStyle='#b07a3f';rr(ctx,-27,-4,54,36,5);ctx.fill();
    ctx.strokeStyle='#6e4a22';ctx.lineWidth=2.4;ctx.stroke();
    ctx.strokeStyle='rgba(110,74,34,.8)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(-27,8);ctx.lineTo(27,8);ctx.moveTo(-27,20);ctx.lineTo(27,20);ctx.stroke();
    ctx.strokeStyle='#39424c';ctx.lineWidth=3.4;
    ctx.beginPath();ctx.moveTo(-16,-6);ctx.lineTo(-16,34);ctx.moveTo(16,-6);ctx.lineTo(16,34);ctx.stroke();
    rr(ctx,-15,10,30,13,2);ctx.fillStyle='#fff6e3';ctx.fill();
    text(ctx,'POS',0,17,10,'#7a3b16','center',800);
    ctx.restore();
  }
  // Landing gear hint
  for(const side of [-1,1]){ctx.strokeStyle='#39424c';ctx.lineWidth=4;
    ctx.beginPath();ctx.moveTo(side*24,40);ctx.lineTo(side*34,66);ctx.stroke();
    ctx.beginPath();ctx.ellipse(side*36,72,8,11,0,0,7);ctx.fillStyle='#22282e';ctx.fill();
    ctx.beginPath();ctx.ellipse(side*36,72,3.4,5,0,0,7);ctx.fillStyle='#9aa7b1';ctx.fill();}
  ctx.restore();
}

function drawCompass(ctx,w,cam){
  const W=cam.W, pw=Math.min(380,W*0.34), x=W/2-pw/2, y=16, h=54;
  panel(ctx,x,y,pw,h,0.82);
  const hdg=headingDeg(w.plane.heading);
  ctx.save();rr(ctx,x+6,y+5,pw-12,h-10,9);ctx.clip();
  ctx.fillStyle='rgba(6,20,32,.92)';ctx.fillRect(x,y,pw,h);
  const pxPerDeg=pw/110;
  for(let d=-70;d<=70;d+=5){
    const deg=((Math.round((hdg+d)/5)*5)%360+360)%360;
    const off=((deg-hdg+540)%360)-180;
    const tx=W/2+off*pxPerDeg;
    if(tx<x+8||tx>x+pw-8) continue;
    const major=deg%30===0, card=deg%90===0;
    ctx.strokeStyle=card?GOLD:'rgba(220,240,255,.75)';ctx.lineWidth=card?2.6:1.4;
    ctx.beginPath();ctx.moveTo(tx,y+h-12);ctx.lineTo(tx,y+h-(major?26:19));ctx.stroke();
    if(major){
      const label={0:'N',90:'E',180:'S',270:'W'}[deg]||String(deg/10).padStart(2,'0');
      text(ctx,label,tx,y+23,card?19:14,card?GOLD:'#dff2ff','center',800);
    }
  }
  // Ring bearing bug
  const rel=angleDiff(bearingToRing(w),w.plane.heading)*180/Math.PI;
  if(Math.abs(rel)<54){const bx=W/2+rel*pxPerDeg;
    ctx.beginPath();ctx.moveTo(bx,y+h-6);ctx.lineTo(bx-7,y+h-17);ctx.lineTo(bx+7,y+h-17);ctx.closePath();
    ctx.fillStyle=GOLD;ctx.fill();}
  ctx.restore();
  // Centre lubber + HDG readout chip (dark bg = high contrast)
  ctx.beginPath();ctx.moveTo(W/2-8,y+1);ctx.lineTo(W/2+8,y+1);ctx.lineTo(W/2,y+12);ctx.closePath();
  ctx.fillStyle='#ff5d47';ctx.fill();ctx.strokeStyle='#fff';ctx.lineWidth=1.2;ctx.stroke();
  ctx.strokeStyle='rgba(255,93,71,.85)';ctx.lineWidth=2;
  ctx.beginPath();ctx.moveTo(W/2,y+15);ctx.lineTo(W/2,y+h-8);ctx.stroke();
}
function drawMinimap(ctx,w,cam){
  const s=158,x=cam.W-s-16,y=16;
  panel(ctx,x,y,s,s,0.80);
  const mapX=v=>x+10+(v+6500)/13000*(s-20), mapY=v=>y+s-10-(v+4200)/10200*(s-20);
  ctx.save();rr(ctx,x+5,y+5,s-10,s-10,10);ctx.clip();
  ctx.fillStyle='#0d3a56';ctx.fillRect(x,y,s,s);
  ctx.strokeStyle='rgba(140,210,240,.16)';ctx.lineWidth=1;
  for(let i=1;i<4;i++){ctx.beginPath();ctx.moveTo(x+s*i/4,y);ctx.lineTo(x+s*i/4,y+s);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x,y+s*i/4);ctx.lineTo(x+s,y+s*i/4);ctx.stroke();}
  // Route
  const a=ISLANDS[w.mission.from],b=ISLANDS[w.mission.to];
  ctx.strokeStyle='rgba(255,209,102,.85)';ctx.lineWidth=1.8;ctx.setLineDash([5,4]);
  ctx.beginPath();ctx.moveTo(mapX(a.x),mapY(a.y));ctx.lineTo(mapX(b.x),mapY(b.y));ctx.stroke();ctx.setLineDash([]);
  ISLANDS.forEach((isl,i)=>{const region=REGIONS.find(r=>r.id===isl.region);
    ctx.beginPath();ctx.arc(mapX(isl.x),mapY(isl.y),Math.max(2.6,isl.r/260),0,7);
    ctx.fillStyle=region?region.color:'#9be15d';ctx.fill();
    if(i===w.mission.to||i===w.mission.from){ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.stroke();}});
  for(const t of w.thermals){ctx.beginPath();ctx.arc(mapX(t.x),mapY(t.y),4.6,0,7);
    ctx.strokeStyle='rgba(255,209,102,.9)';ctx.lineWidth=1.6;ctx.stroke();}
  for(const st of w.storms){ctx.beginPath();ctx.arc(mapX(st.x),mapY(st.y),Math.max(6,st.r/150),0,7);
    ctx.fillStyle='rgba(52,64,84,.78)';ctx.fill();ctx.strokeStyle='#ff8fa3';ctx.lineWidth=1.2;ctx.stroke();}
  if(w.gates) w.gates.forEach((g,i)=>{if(g.done)return;
    ctx.beginPath();ctx.arc(mapX(g.x),mapY(g.y),i===w.gateIdx?5:3.6,0,7);
    ctx.strokeStyle='#22d3ee';ctx.lineWidth=i===w.gateIdx?2.4:1.5;ctx.stroke();});
  // Ring + plane arrow
  ctx.beginPath();ctx.arc(mapX(w.ring.x),mapY(w.ring.y),6.5,0,7);
  ctx.strokeStyle=GOLD;ctx.lineWidth=2.6;ctx.stroke();
  ctx.save();ctx.translate(mapX(w.plane.x),mapY(w.plane.y));ctx.rotate(w.plane.heading);
  ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(6,7);ctx.lineTo(0,3);ctx.lineTo(-6,7);ctx.closePath();
  ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle='#c93327';ctx.lineWidth=1.6;ctx.stroke();ctx.restore();
  ctx.restore();
  text(ctx,'N',x+s-17,y+17,14,GOLD,'center',800);
  text(ctx,'MAP',x+30,y+17,11,'#bfe3f5','center',800);
}
function bar(ctx,x,y,w2,h,frac,color,label,value){
  text(ctx,label,x,y+h/2,12,'#bfe3f5','left',800);
  const bx=x+52,bw=w2-52-64;
  rr(ctx,bx,y,bw,h,6);ctx.fillStyle='rgba(255,255,255,.14)';ctx.fill();
  rr(ctx,bx,y,Math.max(8,bw*clamp(frac,0,1)),h,6);ctx.fillStyle=color;ctx.fill();
  text(ctx,value,x+w2,y+h/2,13,CREAM,'right',800);
}
function drawHUD(ctx,w,cam,opts={}){
  const {W,H}=cam,p=w.plane;
  drawCompass(ctx,w,cam); drawMinimap(ctx,w,cam);
  // Mission / title card (top-left) — title integrated into gameplay frame
  const cw=384,ch=126;
  if(!w.cockpit){ panel(ctx,16,16,cw,ch,0.80);
  ctx.fillStyle='#c93327';rr(ctx,16,16,8,ch,4);ctx.fill();
  text(ctx,'ANGIN NUSA — Thermal Courier',38,40,22,'#fff6e3','left',800);
  text(ctx,'deliver packages island to island',38,66,14.5,'#cfeaf7','left',600);
  text(ctx,'ride thermal spirals · dodge storm walls',38,86,14.5,'#cfeaf7','left',600);
  text(ctx,CONTENT_LINE,38,110,13.5,GOLD,'left',800);
  text(ctx,`M${w.mission.id} · ${w.mission.cargo} · GATES ${w.stats?w.stats.gates:0}/${w.gates?w.gates.length:5} · C cockpit · G gear`,38,128,12.5,'#9fd3e8','left',700); }
  // Destination chip under minimap
  const dest=ISLANDS[w.mission.to];
  const chip=`${w.cargo==='pickup'?'PICK UP':w.cargo==='carried'?'DELIVER':'DONE'} → ${dest.name} · ${(distToRing(w)/100).toFixed(1)} km`;
  ctx.font='800 14px '+FONT;const tw=ctx.measureText(chip).width;
  panel(ctx,W-tw-52,182,tw+36,34,0.82);
  text(ctx,chip,W-tw-34,200,14,'#ffe9b0','left',800);
  // Banner message (centre, clear of compass & plane)
  const banner=opts.banner||(w.messageT>0?clean(w.message):'');
  if(banner){
    ctx.font='800 19px '+FONT;const bw=ctx.measureText(banner).width+44;
    const bx=W/2-bw/2,by=92;
    rr(ctx,bx,by,bw,42,21);ctx.fillStyle=opts.bannerWarn?'rgba(110,18,26,.93)':'rgba(122,72,0,.93)';ctx.fill();
    ctx.strokeStyle=opts.bannerWarn?'#ff8fa3':GOLD;ctx.lineWidth=1.8;ctx.stroke();
    text(ctx,banner,W/2,by+22,19,'#fff6e3','center',800);
  }
  if(w.stall){text(ctx,'STALL! Nose down — add throttle',W/2,152,19,'#ff8fa3','center',800);}
  // Flight-path marker
  ctx.save();ctx.translate(W/2,H*0.44-p.pitch*40);
  ctx.strokeStyle='rgba(255,246,227,.92)';ctx.lineWidth=2.6;
  ctx.beginPath();ctx.arc(0,0,11,0,7);ctx.stroke();
  ctx.beginPath();ctx.moveTo(-34,0);ctx.lineTo(-15,0);ctx.moveTo(15,0);ctx.lineTo(34,0);ctx.moveTo(0,-11);ctx.lineTo(0,-22);ctx.stroke();
  ctx.restore();
  if(!w.cockpit){
  // Bottom-left: ALT / SPEED / HDG big readouts
  const gw=404,gh=118,gx=16,gy=H-gh-16;
  panel(ctx,gx,gy,gw,gh,0.84);
  const cols=[['ALT',`${Math.round(p.alt)}`,'m','#7bd3f7'],['SPEED',`${Math.round(p.speed)}`,'kt','#95d5b2'],
              ['HDG',String(Math.round(headingDeg(p.heading))%360).padStart(3,'0'),'°',GOLD]];
  cols.forEach(([label,val,unit,color],i)=>{
    const cx2=gx+72+i*132;
    text(ctx,label,cx2,gy+26,14,color,'center',800);
    text(ctx,val,cx2-10,gy+66,42,'#ffffff','center',800);
    ctx.font='800 42px '+FONT;const vw=ctx.measureText(val).width;
    text(ctx,unit,cx2-10+vw/2+16,gy+76,17,color,'center',800);
    if(i<2){ctx.strokeStyle='rgba(255,255,255,.18)';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.moveTo(gx+138+i*132,gy+16);ctx.lineTo(gx+138+i*132,gy+gh-16);ctx.stroke();}
  });
  const vsArrow=p.vspeed>0.6?'▲':p.vspeed<-0.6?'▼':'■';
  text(ctx,`${vsArrow} ${Math.abs(p.vspeed*3.2).toFixed(0)} m/s`,gx+72,gy+102,13,p.vspeed>=0?'#95d5b2':'#ffb3ab','center',800);
  text(ctx,w.weather.name,gx+204,gy+102,13,'#bfe3f5','center',700);
  text(ctx,`score ${Math.round(w.score)}`,gx+336,gy+102,13,GOLD,'center',800);
  // Artificial horizon (bottom centre)
  const hx=W/2,hy=H-78,hr=44;
  panel(ctx,hx-62,H-140,124,124,0.80);
  ctx.save();ctx.beginPath();ctx.arc(hx,hy,hr,0,7);ctx.clip();
  ctx.translate(hx,hy);ctx.rotate(-p.bank);ctx.translate(0,p.pitch*52);
  ctx.fillStyle='#2f7fb8';ctx.fillRect(-hr-20,-hr-30,(hr+20)*2,hr+30);
  ctx.fillStyle='#8a5a33';ctx.fillRect(-hr-20,0,(hr+20)*2,hr+30);
  ctx.fillStyle='#fff';ctx.fillRect(-hr-20,-1.4,(hr+20)*2,2.8);
  ctx.strokeStyle='rgba(255,255,255,.75)';ctx.lineWidth=1.6;
  for(const off of [-24,-12,12,24]){ctx.beginPath();ctx.moveTo(-15,off);ctx.lineTo(15,off);ctx.stroke();}
  ctx.restore();
  ctx.beginPath();ctx.arc(hx,hy,hr,0,7);ctx.strokeStyle='rgba(255,209,102,.8)';ctx.lineWidth=2.2;ctx.stroke();
  ctx.strokeStyle=GOLD;ctx.lineWidth=3.4;
  ctx.beginPath();ctx.moveTo(hx-30,hy);ctx.lineTo(hx-10,hy);ctx.lineTo(hx,hy+7);ctx.lineTo(hx+10,hy);ctx.lineTo(hx+30,hy);ctx.stroke();
  text(ctx,'HORIZON',hx,H-30,10.5,'#bfe3f5','center',800);
  // Bottom-right: fuel / hull / throttle
  const rw=330,rh=118,rx2=W-rw-16,ry=H-rh-16;
  panel(ctx,rx2,ry,rw,rh,0.84);
  bar(ctx,rx2+18,ry+16,rw-36,17,p.fuel/p.fuelMax,p.fuel/p.fuelMax<0.22?'#ff5d47':'#ffb703','FUEL',`${Math.round(p.fuel)} L`);
  bar(ctx,rx2+18,ry+46,rw-36,17,p.hull/p.hullMax,p.hull/p.hullMax<0.35?'#ff5d47':'#2ec4b6','HULL',`${Math.round(p.hull)}`);
  bar(ctx,rx2+18,ry+76,rw-36,17,p.throttle,'#7bd3f7','THR',`${Math.round(p.throttle*100)}%`);
  const chip2=w.inThermal?'THERMAL LIFT ACTIVE':w.inStorm?'INSIDE THE STORM!':w.cargo==='carried'?'CARGO ON BOARD':'HEADING TO GOLD RING';
  text(ctx,chip2,rx2+rw/2,ry+108,12.5,w.inStorm?'#ff8fa3':w.inThermal?'#ffe27a':'#bfe3f5','center',800);
  } // end chase-view bottom panels (cockpit gauges replace them)
  // Rain overlay
  if(w.weather.rain>0){
    const rnd=mulberry(Math.floor(w.time*24)+5);
    ctx.strokeStyle=`rgba(200,228,248,${0.28*w.weather.rain})`;ctx.lineWidth=1.4;
    for(let i=0;i<130*w.weather.rain;i++){const x=rnd()*W,y=rnd()*H;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-7,y+22);ctx.stroke();}
  }
  if(w.weather.fog>0){const fg=ctx.createLinearGradient(0,H*0.2,0,H*0.75);
    fg.addColorStop(0,`rgba(226,238,242,${0.20*w.weather.fog})`);fg.addColorStop(1,'rgba(226,238,242,0)');
    ctx.fillStyle=fg;ctx.fillRect(0,0,W,H);}
}
export function drawScene(ctx,w,W,H,opts={}){
  const cam=makeCam(w,W,H);
  drawSky(ctx,w,cam);
  drawSea(ctx,w,cam);
  // Islands far -> near
  ISLANDS.map((isl,i)=>({isl,i,f:cam.proj(isl.x,isl.y,0).f}))
    .sort((a,b)=>b.f-a.f).forEach(({isl,i})=>drawIsland(ctx,w,cam,isl,i));
  drawClouds(ctx,w,cam);
  for(const s of w.storms) drawStorm(ctx,w,cam,s);
  for(const t of w.thermals) drawThermal(ctx,w,cam,t);
  drawGates(ctx,w,cam);
  drawRing(ctx,w,cam);
  drawTraffic(ctx,w,cam);
  if(!(opts.cockpit||w.cockpit)) drawPlane(ctx,w,cam);
  // Golden vignette
  const vg=ctx.createRadialGradient(W/2,H/2,H*0.42,W/2,H/2,H*0.95);
  vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(20,16,40,.34)');
  ctx.fillStyle=vg;ctx.fillRect(0,0,W,H);
  if(opts.cockpit||w.cockpit) drawCockpit(ctx,w,W,H);
  if(opts.hud!==false) drawHUD(ctx,w,cam,opts);
}
export function titleButtons(W,H){
  return [
    {id:'fly',x:W*0.055,y:H*0.735,w:250,h:58,label:'FLY'},
    {id:'prev',x:W*0.055,y:H*0.645,w:118,h:44,label:'‹ MISSION'},
    {id:'next',x:W*0.055+132,y:H*0.645,w:118,h:44,label:'MISSION ›'},
  ];
}
export function drawTitle(ctx,w,W,H,save={}){
  w._title=true; drawScene(ctx,w,W,H,{hud:false}); delete w._title;
  const shade=ctx.createLinearGradient(0,0,W,0);
  shade.addColorStop(0,'rgba(6,22,38,.88)');shade.addColorStop(.46,'rgba(6,22,38,.62)');shade.addColorStop(.75,'rgba(6,22,38,.10)');shade.addColorStop(1,'rgba(6,22,38,.28)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,W,H);
  const x=W*0.055;
  text(ctx,'NUSA CREATIVE NETWORK',x,64,14,'#9fd3e8','left',800);
  text(ctx,'ANGIN NUSA',x,122,76,'#fff6e3','left',800);
  text(ctx,'— Thermal Courier',x+4,176,34,GOLD,'left',800);
  text(ctx,'deliver packages island to island · ride thermal spirals',x,222,18,'#e6f4fb','left',600);
  text(ctx,'thread race gates · dodge storm walls',x,250,18,'#e6f4fb','left',600);
  // Content chips
  const chips=['24 islands','60 missions','cockpit view','landings'];
  let chipX=x;
  for(const c of chips){ctx.font='800 15px '+FONT;const tw=ctx.measureText(c).width+30;
    rr(ctx,chipX,282,tw,36,18);ctx.fillStyle='rgba(255,209,102,.16)';ctx.fill();
    ctx.strokeStyle='rgba(255,209,102,.75)';ctx.lineWidth=1.4;ctx.stroke();
    text(ctx,c,chipX+tw/2,301,15,'#ffe9b0','center',800);chipX+=tw+10;}
  // Selected mission card
  const m=w.mission;
  panel(ctx,x,H*0.455,430,118,0.86);
  text(ctx,`MISSION ${m.id} · ${m.title.split(': ')[1]}`,x+22,H*0.455+30,19,'#fff6e3','left',800);
  text(ctx,`Cargo: ${m.cargo} for ${m.client}`,x+22,H*0.455+60,15.5,'#cfeaf7','left',600);
  text(ctx,`${m.dist.toFixed(1)} km · ${w.weather.name} · reward ${m.reward} coins`,x+22,H*0.455+88,15.5,GOLD,'left',700);
  // Buttons
  for(const b of titleButtons(W,H)){
    rr(ctx,b.x,b.y,b.w,b.h,14);
    ctx.fillStyle=b.id==='fly'?'#ffb703':'rgba(16,42,62,.9)';ctx.fill();
    ctx.strokeStyle=b.id==='fly'?'#ffe9b0':'rgba(159,211,232,.7)';ctx.lineWidth=1.8;ctx.stroke();
    text(ctx,b.label,b.x+b.w/2,b.y+b.h/2+1,b.id==='fly'?24:17,b.id==='fly'?'#4a2c00':'#e6f4fb','center',800);
  }
  text(ctx,`Coins: ${save.coins||0} · Missions done: ${(save.done||[]).length}/60`,x,H*0.735+92,15,'#cfeaf7','left',700);
  text(ctx,'W/S throttle · ↑↓ pitch · ←→ bank · C cockpit · G gear · A autopilot',x,H-34,14.5,'rgba(230,244,251,.88)','left',600);
  // Right: archipelago map + hangar depth panel
  const px=W*0.585,py=40,pw=W*0.375,ph=H*0.645;
  panel(ctx,px,py,pw,ph,0.86);
  text(ctx,'NUSA ARCHIPELAGO MAP',px+22,py+32,17,'#fff6e3','left',800);
  text(ctx,'5 regions · 24 islands',px+pw-22,py+32,13,'#9fd3e8','right',700);
  const mx=v=>px+26+(v+6500)/13000*(pw-52), my=v=>py+56+(1-(v+4200)/10200)*(ph*0.36);
  const a=ISLANDS[m.from],b=ISLANDS[m.to];
  ctx.strokeStyle='rgba(255,209,102,.9)';ctx.lineWidth=2.4;ctx.setLineDash([7,5]);
  ctx.beginPath();ctx.moveTo(mx(a.x),my(a.y));ctx.lineTo(mx(b.x),my(b.y));ctx.stroke();ctx.setLineDash([]);
  ISLANDS.forEach((isl,i)=>{const region=REGIONS.find(r=>r.id===isl.region);
    ctx.beginPath();ctx.arc(mx(isl.x),my(isl.y),Math.max(4.5,isl.r/150),0,7);
    ctx.fillStyle=region?region.color:'#9be15d';ctx.fill();ctx.strokeStyle='rgba(6,22,38,.8)';ctx.lineWidth=1.4;ctx.stroke();
    if(i===m.from||i===m.to){ctx.beginPath();ctx.arc(mx(isl.x),my(isl.y),Math.max(9,isl.r/110),0,7);
      ctx.strokeStyle='#fff';ctx.lineWidth=2.2;ctx.stroke();}});
  text(ctx,a.name,mx(a.x),my(a.y)-20,13,'#fff','center',800);
  text(ctx,b.name,mx(b.x),my(b.y)-20,13,GOLD,'center',800);
  // Region legend
  let lx=px+22;let ly=py+ph*0.36+80;
  for(const r of REGIONS){ctx.font='700 12px '+FONT;const rw3=ctx.measureText(r.name).width+42;
    if(lx+rw3>px+pw-14){lx=px+22;ly+=24;}
    ctx.beginPath();ctx.arc(lx+6,ly,6,0,7);ctx.fillStyle=r.color;ctx.fill();
    text(ctx,r.name,lx+18,ly,12,'#dceef7','left',700);lx+=rw3;}
  // Hangar upgrades
  text(ctx,'HANGAR — UPGRADES',px+22,ly+34,16,'#fff6e3','left',800);
  text(ctx,'click a row to upgrade',px+pw-22,ly+34,12,'#9fd3e8','right',600);
  UPGRADES.forEach((u,i)=>{
    const uy=ly+60+i*36, lvl=(save.upgrades&&save.upgrades[u.id])||0;
    rr(ctx,px+18,uy-16,pw-36,34,10);ctx.fillStyle='rgba(255,255,255,.07)';ctx.fill();
    ctx.strokeStyle='rgba(255,209,102,.35)';ctx.lineWidth=1.2;ctx.stroke();
    text(ctx,u.name,px+34,uy+2,15,'#fff6e3','left',800);
    text(ctx,u.levels[lvl],px+128,uy+2,13.5,'#cfeaf7','left',600);
    for(let k=0;k<4;k++){rr(ctx,px+pw-196+k*26,uy-8,20,16,4);
      ctx.fillStyle=k<lvl?GOLD:'rgba(255,255,255,.16)';ctx.fill();}
    text(ctx,lvl>=4?'MAX':`${80+lvl*70} coins`,px+pw-34,uy+2,12.5,GOLD,'right',800);
  });
  // Mission strip bottom-right
  const sy=py+ph+18;
  panel(ctx,px,sy,pw,H-sy-30,0.84);
  text(ctx,'60 DELIVERY MISSIONS',px+22,sy+28,15,'#fff6e3','left',800);
  for(let i=0;i<5;i++){const mm=i===0?m:MISSIONS[(m.id-1+i)%60];
    const done=(save.done||[]).includes(mm.id);
    text(ctx,`${done?'✓':'○'} ${mm.title}`,px+22,sy+58+i*26,13.5,i===0?GOLD:'#cfeaf7','left',i===0?800:600);
    text(ctx,`${mm.reward} coins`,px+pw-22,sy+58+i*26,13,'#9fd3e8','right',700);}
}
export function drawEnd(ctx,w,W,H){
  drawScene(ctx,w,W,H,{hud:true});
  ctx.fillStyle='rgba(6,22,38,.55)';ctx.fillRect(0,0,W,H);
  const pw=520,ph=330,x=W/2-pw/2,y=H/2-ph/2;
  panel(ctx,x,y,pw,ph,0.94);
  const win=w.state==='delivered';
  text(ctx,win?'PACKAGE DELIVERED!':'FLIGHT FAILED',W/2,y+58,36,win?GOLD:'#ff8fa3','center',800);
  text(ctx,clean(w.message),W/2,y+102,17,'#e6f4fb','center',600);
  const rows=[['Score',Math.round(w.score)],['Time',`${Math.round(w.time)} s`],
    ['Time in thermals',`${Math.round(w.stats.thermalTime)} s`],
    ['Race gates',`${w.stats.gates}/${w.gates?w.gates.length:5}`],
    ['Fuel left',`${Math.round(w.plane.fuel)} L`],['Hull',`${Math.round(w.plane.hull)}`]];
  rows.forEach(([k,v],i)=>{text(ctx,k,x+56,y+142+i*30,16,'#bfe3f5','left',600);
    text(ctx,String(v),x+pw-56,y+142+i*30,17,'#fff6e3','right',800);});
  text(ctx,'Enter / click — back to hangar',W/2,y+ph-30,15,GOLD,'center',800);
}
