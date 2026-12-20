// Flight model + world simulation. Pure logic (no DOM) so Node autotest can import it.
import { ISLANDS, MISSIONS, WEATHERS } from './data.js';
import { makeTraffic, stepTraffic } from './traffic.js';
import { makeLandingState, stepLanding } from './landing.js';

export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const lerp=(a,b,t)=>a+(b-a)*t;
export function mulberry(seed){let s=seed>>>0;return()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
export const headingDeg=h=>((h*180/Math.PI)%360+360)%360;
export function angleDiff(a,b){let d=a-b;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;return d;}

export function makeWorld(missionIdx=0, upgrades={engine:0,tank:0,hull:0,wing:0}, seed=7){
  const m = MISSIONS[clamp(missionIdx,0,59)];
  const a=ISLANDS[m.from], b=ISLANDS[m.to];
  const weather = WEATHERS.find(w=>w.id===m.weather) || WEATHERS[0];
  const rnd = mulberry(seed*1000+m.id);
  // Thermals scattered along the route + a few free ones.
  const thermals=[];
  for(let i=0;i<7;i++){
    const t=0.12+0.76*(i/6)+(rnd()-0.5)*0.06;
    thermals.push({x:lerp(a.x,b.x,t)+(rnd()-0.5)*900, y:lerp(a.y,b.y,t)+(rnd()-0.5)*900, r:340+rnd()*160, power:(2.6+rnd()*2.2)*weather.thermal, phase:rnd()*6.28});
  }
  // Storm cells (walls) offset from route, denser in bad weather.
  const storms=[];
  const nStorm = weather.storm>0.5?5:weather.storm>0?2:1;
  for(let i=0;i<nStorm;i++){
    const t=0.25+0.6*rnd();
    const side=rnd()>0.5?1:-1;
    storms.push({x:lerp(a.x,b.x,t)+side*(700+rnd()*900), y:lerp(a.y,b.y,t)+(rnd()-0.5)*1400, r:650+rnd()*450, phase:rnd()*6.28});
  }
  const clouds=[];
  for(let i=0;i<46;i++) clouds.push({x:-6500+rnd()*13000, y:-4200+rnd()*10000, alt:950+rnd()*750, s:0.7+rnd()*1.5, seed:rnd()*100});
  // Race gates: 5 slalom gates along the route. Thread them in order for score + time bonus.
  const gates=[];
  const pxn=Math.cos(Math.atan2(b.x-a.x,b.y-a.y)), pyn=-Math.sin(Math.atan2(b.x-a.x,b.y-a.y));
  for(let i=0;i<5;i++){
    const t=0.18+0.16*i, off=(i%2?1:-1)*(200+rnd()*220);
    gates.push({x:lerp(a.x,b.x,t)+pxn*off, y:lerp(a.y,b.y,t)+pyn*off,
                alt:620+((i*173)%420), r:340, done:false});
  }
  const heading=Math.atan2(b.x-a.x, b.y-a.y); // 0 = north (+y), clockwise
  return {
    mission:m, weather, upgrades:{...upgrades}, seed,
    plane:{ x:a.x, y:a.y, alt:520, heading, speed:72, throttle:0.62, pitch:0, bank:0, vspeed:0,
            fuel: 40+upgrades.tank*22, fuelMax:40+upgrades.tank*22,
            hull: 100+upgrades.hull*25, hullMax:100+upgrades.hull*25, prop:0 },
    cargo:'pickup', // pickup -> carried -> delivered
    ring:{ x:a.x, y:a.y, alt:a.h+340, kind:'pickup' },
    thermals, storms, clouds, gates, gateIdx:0,
    traffic: makeTraffic(seed), landing: makeLandingState(), cockpit:false,
    time:0, score:0, message:'', messageT:0, inThermal:false, inStorm:false, stall:false,
    state:'flying', // flying | delivered | crashed
    stats:{thermalTime:0, fuelUsed:0, minHull:100, gates:0},
  };
}
export function setRingToDestination(w){
  const b=ISLANDS[w.mission.to];
  w.ring={x:b.x,y:b.y,alt:b.h+340,kind:'deliver'};
}
export function stepWorld(w, input, dt){
  if(w.state!=='flying') return w;
  const p=w.plane, up=w.upgrades;
  dt=Math.min(dt,0.05); w.time+=dt; p.prop+=dt*(8+p.throttle*40);
  // Controls: input {pitch:-1..1 (up+), bank:-1..1, throttle:-1..1}
  p.throttle=clamp(p.throttle+(input.throttle||0)*dt*0.55,0,1);
  const targetBank=clamp(input.bank||0,-1,1)*0.85;
  p.bank=lerp(p.bank,targetBank,1-Math.exp(-dt*3.2));
  const targetPitch=clamp(input.pitch||0,-1,1)*0.42;
  p.pitch=lerp(p.pitch,targetPitch,1-Math.exp(-dt*2.6));
  // Speed: engine vs drag vs climb.
  const maxSpeed=118+up.engine*14;
  const accel=(p.throttle*maxSpeed - p.speed)*0.35 - Math.sin(p.pitch)*46;
  p.speed=clamp(p.speed+accel*dt,0,175);
  const stallSpeed=44-up.wing*3;
  w.stall=p.speed<stallSpeed;
  // Turn from bank; wind drift.
  const turnRate=Math.tan(p.bank)*0.55*clamp(p.speed/80,0.3,1.4);
  p.heading+=turnRate*dt;
  const v=p.speed*0.514; // knots -> m/s-ish world units/s scaled
  const windDir=2.2, wind=w.weather.wind*0.35;
  p.x+=Math.sin(p.heading)*v*dt*2.1 + Math.sin(windDir)*wind*dt;
  p.y+=Math.cos(p.heading)*v*dt*2.1 + Math.cos(windDir)*wind*dt;
  // Vertical: pitch lift, sink, thermal, stall drop.
  let vs=Math.sin(p.pitch)*p.speed*0.16 - 1.6 + (p.throttle-0.45)*2.2;
  w.inThermal=false;
  for(const t of w.thermals){
    const d=Math.hypot(p.x-t.x,p.y-t.y);
    if(d<t.r && p.alt<2400){ const k=1-d/t.r; vs+=t.power*(0.4+0.6*k)*(1+up.wing*0.16); w.inThermal=true; }
  }
  if(w.inThermal){ w.stats.thermalTime+=dt; w.score+=dt*6; }
  if(w.stall) vs-=7;
  p.vspeed=lerp(p.vspeed,vs,1-Math.exp(-dt*2));
  p.alt+=p.vspeed*dt*3.2;
  // Fuel: throttle burns; thermal climbing is free (that's the twist).
  const burn=(0.22+p.throttle*1.05)*(w.inThermal?0.30:1)*dt*0.30;
  p.fuel=Math.max(0,p.fuel-burn); w.stats.fuelUsed+=burn;
  if(p.fuel<=0){ p.throttle=0; say(w,'OUT OF FUEL! Glide to the ring!'); }
  // Storm damage + turbulence.
  w.inStorm=false;
  for(const s of w.storms){
    const d=Math.hypot(p.x-s.x,p.y-s.y);
    if(d<s.r){ w.inStorm=true; const k=1-d/s.r;
      p.hull-=(1.4+4.6*k)*w.weather.storm*dt*(1-up.hull*0.11);
      p.bank+=Math.sin(w.time*7+s.phase)*dt*0.7*k;
      p.alt+=Math.sin(w.time*5.3+s.phase)*dt*26*k;
    }
  }
  if(w.inStorm) say(w,'STORM WALL — get out now!');
  w.stats.minHull=Math.min(w.stats.minHull,p.hull);
  // Ground / sea / island collision.
  const ground=groundHeight(p.x,p.y);
  if(p.alt<=Math.max(24,ground+18)){
    if(p.speed<62 && Math.abs(p.vspeed)<6 && ground>40){ p.alt=ground+18; p.speed*=0.92; say(w,'Rough beach landing…'); }
    else { w.state='crashed'; say(w, ground>40?'You hit the island!':'Down in the sea!'); }
  }
  if(p.hull<=0){ w.state='crashed'; say(w,'Hull torn apart by the storm!'); }
  p.alt=clamp(p.alt,0,3200);
  // Ring pickup / delivery.
  const rd=Math.hypot(p.x-w.ring.x,p.y-w.ring.y), rAlt=Math.abs(p.alt-w.ring.alt);
  if(rd<300 && rAlt<260){
    if(w.cargo==='pickup'){ w.cargo='carried'; setRingToDestination(w); w.score+=150;
      say(w,`Picked up ${w.mission.cargo}! Deliver to ${ISLANDS[w.mission.to].name}`); }
    else if(w.cargo==='carried'){ w.cargo='delivered'; w.state='delivered';
      const fuelBonus=Math.round(p.fuel*3), timeBonus=Math.max(0,Math.round((w.mission.par-w.time)*2));
      w.score+=w.mission.reward+fuelBonus+timeBonus+Math.round(w.stats.thermalTime*8);
      say(w,`Delivered! +${w.mission.reward} coins`); }
  }
  // Race gate check (current gate only, in order).
  const gate=w.gates[w.gateIdx];
  if(gate && Math.hypot(p.x-gate.x,p.y-gate.y)<gate.r && Math.abs(p.alt-gate.alt)<300){
    gate.done=true; w.gateIdx++; w.stats.gates++;
    const bonus=120+w.gateIdx*40; w.score+=bonus; w.time=Math.max(0,w.time-4);
    say(w, w.gateIdx>=w.gates.length ? `ALL GATES CLEAR! +${bonus}` : `GATE ${w.gateIdx}/${w.gates.length} CLEAR! +${bonus} · -4s`);
  }
  stepTraffic(w, dt);
  stepLanding(w, dt);
  if(w.messageT>0) w.messageT-=dt;
  return w;
}
function say(w,msg){ if(w.message!==msg||w.messageT<=0){w.message=msg;w.messageT=3.2;} }
export function groundHeight(x,y){
  let g=0;
  for(const isl of ISLANDS){ const d=Math.hypot(x-isl.x,y-isl.y);
    if(d<isl.r) g=Math.max(g, isl.h*Math.pow(1-d/isl.r,1.4)); }
  return g;
}
export function distToRing(w){ return Math.hypot(w.plane.x-w.ring.x,w.plane.y-w.ring.y); }
export function bearingToRing(w){ return Math.atan2(w.ring.x-w.plane.x, w.ring.y-w.plane.y); }
// Autopilot used by autotest (and the in-game "A" assist): steer to ring, manage alt/speed,
// detour toward a thermal when low on fuel/altitude.
export function autopilotInput(w){
  const p=w.plane;
  let tx=w.ring.x, ty=w.ring.y, tAlt=w.ring.alt;
  if((p.fuel<p.fuelMax*0.20 && p.alt<1000) || p.alt<400){
    let best=null,bd=1e9;
    for(const t of w.thermals){ const d=Math.hypot(p.x-t.x,p.y-t.y); if(d<bd){bd=d;best=t;} }
    if(best && bd>260 && p.alt<1250){ tx=best.x; ty=best.y; tAlt=1350; }
    else if(best && bd<=340){ // circle inside thermal
      const a=Math.atan2(p.x-best.x,p.y-best.y)+0.9;
      tx=best.x+Math.sin(a)*190; ty=best.y+Math.cos(a)*190; tAlt=1350;
    }
  }
  // Storm avoidance: push target away from storm centres ahead.
  for(const s of w.storms){ const d=Math.hypot(p.x-s.x,p.y-s.y);
    if(d<s.r+260 && Math.hypot(p.x-w.ring.x,p.y-w.ring.y)>800){ tx+=(p.x-s.x)/(d||1)*650; ty+=(p.y-s.y)/(d||1)*650; } }
  const want=Math.atan2(tx-p.x,ty-p.y);
  const diff=angleDiff(want,p.heading);
  const bank=clamp(diff*1.9,-1,1);
  const altErr=tAlt-p.alt;
  let pitch=clamp(altErr/420,-0.75,0.85) + (p.speed<58?-0.35:0);
  const aheadGround=groundHeight(p.x+Math.sin(p.heading)*650,p.y+Math.cos(p.heading)*650);
  if(aheadGround>p.alt-300) pitch=Math.max(pitch,0.75);
  const ringDist=Math.hypot(p.x-w.ring.x,p.y-w.ring.y);
  const wantSpeed=ringDist<1000?64:92;
  const throttle = p.speed<wantSpeed-6?1:p.speed>wantSpeed+8?-1:0.1;
  return {bank,pitch:clamp(pitch,-1,1),throttle};
}
export function autotest(missionIdx=0, maxSeconds=420){
  const w=makeWorld(missionIdx,{engine:1,tank:1,hull:1,wing:1},11);
  // Start airborne offset from pickup island, like real play after takeoff.
  w.plane.x-=Math.sin(w.plane.heading)*1500; w.plane.y-=Math.cos(w.plane.heading)*1500;
  w.plane.alt=w.ring.alt;
  let t=0; const dt=1/30;
  while(w.state==='flying' && t<maxSeconds){ stepWorld(w,autopilotInput(w),dt); t+=dt; }
  return {mission:w.mission.id,state:w.state,time:Math.round(t),score:Math.round(w.score),
          fuelLeft:Math.round(w.plane.fuel),hull:Math.round(w.plane.hull),
          thermalTime:Math.round(w.stats.thermalTime),cargo:w.cargo,gates:w.stats.gates};
}
