// Deterministic screenshot staging: ?shot=cover|thermal|storm|cockpit|title
import { makeWorld } from './world.js';
import { ISLANDS, MISSIONS, WEATHERS } from './data.js';

function base(missionIdx, weatherId){
  const w=makeWorld(missionIdx,{engine:2,tank:2,hull:1,wing:2},7);
  w.weather=WEATHERS.find(x=>x.id===weatherId)||WEATHERS[0];
  w.time=4.2; w.plane.prop=1.1;
  return w;
}
function clouds(w,list){ w.clouds=list.map(([x,y,alt,s],i)=>({x,y,alt,s,seed:i*13.7+3})); }

export function stageShot(name){
  const tag=w=>{w.shot=name;return w;};
  if(name==='thermal'){
    const w=base(8,'cerah');
    w.mission={...MISSIONS[8],id:9,from:7,to:8,cargo:'arabica coffee',title:'Mission 9: Tiga → Emas',client:'Coffee Stall',dist:18.5,reward:210};
    Object.assign(w.plane,{x:250,y:-2300,alt:1080,heading:0.16,speed:78,throttle:0.28,pitch:0.16,bank:0.44,vspeed:6.4,fuel:31,hull:96});
    w.cargo='carried'; w.ring={x:900,y:900,alt:560,kind:'deliver'};
    w.thermals=[{x:760,y:-920,r:430,power:4.6,phase:0.7},{x:-900,y:-200,r:340,power:3.4,phase:2.4},{x:2300,y:500,r:360,power:3.8,phase:4.1}];
    w.storms=[{x:4300,y:1800,r:800,phase:1.2}];
    w.inThermal=true; w.suppressThermalLabel=true; w.score=1240;
    w.gates=[{x:-300,y:-3400,alt:800,r:300,done:true},{x:1950,y:-1450,alt:950,r:300,done:false},{x:1250,y:-150,alt:760,r:300,done:false},{x:1100,y:600,alt:880,r:300,done:false},{x:900,y:900,alt:700,r:300,done:false}]; w.gateIdx=1; w.stats.gates=1;
    clouds(w,[[-900,-600,1350,1.1],[2400,-900,1250,1.3],[-1600,900,1500,1.5],[3000,1200,1450,1.2],[200,2400,1600,1.6]]);
    return {world:tag(w),mode:'flight',banner:'+THERMAL LIFT — free climb, save fuel'};
  }
  if(name==='storm'){
    const w=base(14,'badai');
    w.mission={...MISSIONS[14],id:15,from:10,to:14,cargo:'village medicine'};
    Object.assign(w.plane,{x:1650,y:-2700,alt:980,heading:0.30,speed:88,throttle:0.78,pitch:-0.04,bank:-0.30,vspeed:-1.2,fuel:19,hull:62});
    w.cargo='carried'; w.ring={x:3950,y:950,alt:720,kind:'deliver'};
    w.thermals=[{x:-300,y:600,r:330,power:2.2,phase:1.9}];
    w.storms=[{x:3400,y:-150,r:900,phase:0.4},{x:4700,y:2400,r:780,phase:2.8},{x:-600,y:2200,r:700,phase:4.4}];
    w.score=860; w.gateIdx=3; w.stats.gates=3; w.gates.forEach((g,i)=>g.done=i<3);
    clouds(w,[[-600,-400,1200,1.4],[3600,-1200,1150,1.5],[800,2200,1400,1.7]]);
    return {world:tag(w),mode:'flight',banner:'WARNING: STORM WALL — bank left!',bannerWarn:true};
  }

  if(name==='cockpit'){
    const w=base(8,'cerah');
    w.mission={...MISSIONS[8],id:9,from:7,to:10,cargo:'arabica coffee',title:'Mission 9: Tiga \u2192 Kopi',client:'Coffee Stall',dist:16.2,reward:210};
    // Final approach to Pulau Kopi strip: gear down, on glidepath, PAPI 2W/2R.
    const ra=10*0.77+0.4, rcx=1900+Math.cos(ra)*740*0.18, rcy=-300-Math.sin(ra)*740*0.18;
    Object.assign(w.plane,{x:rcx-Math.sin(ra)*2200,y:rcy-Math.cos(ra)*2200,alt:185,heading:ra,speed:67,throttle:0.34,pitch:0.10,bank:0.05,vspeed:-1.1,fuel:24,hull:100});
    w.cargo='carried'; w.ring={x:1900,y:-300,alt:430,kind:'deliver'};
    w.cockpit=true; w.landing.gearDown=true; w.landing.phase='approach'; w.landing.approachScore=42;
    w.thermals=[]; w.storms=[];
    w.score=1960; w.gateIdx=5; w.stats.gates=5; w.gates.forEach(g=>g.done=true);
    w.traffic=[];
    clouds(w,[[-1400,-900,1320,1.1],[2900,-700,1240,1.25],[3500,1600,1460,1.3]]);
    return {world:tag(w),mode:'flight',banner:'FINAL APPROACH \u00b7 gear down \u00b7 flare at the strip'};
  }
  // cover + title share the hero composition
  const w=base(8,'cerah');
  w.mission={...MISSIONS[8],id:9,from:7,to:8,cargo:'arabica coffee',title:'Mission 9: Tiga → Emas',client:'Coffee Stall',dist:18.5,reward:210};
  Object.assign(w.plane,{x:820,y:-3250,alt:900,heading:0.045,speed:96,throttle:0.72,pitch:0.05,bank:-0.30,vspeed:1.8,fuel:38,hull:100});
  w.gates=[{x:300,y:-4200,alt:700,r:300,done:true},{x:1300,y:-3900,alt:820,r:300,done:true},{x:1520,y:-850,alt:800,r:300,done:false},{x:1250,y:-80,alt:900,r:300,done:false},{x:1000,y:500,alt:700,r:300,done:false}]; w.gateIdx=2; w.stats.gates=2;
  w.cargo='carried'; w.ring={x:895,y:-1350,alt:600,kind:'deliver'};
  w.thermals=[{x:1900,y:-1450,r:390,power:4.2,phase:0.9},{x:-450,y:-1600,r:340,power:3.6,phase:2.9},{x:300,y:2300,r:400,power:4.4,phase:5.0}];
  w.storms=[{x:5200,y:1500,r:800,phase:1.5}];
  w.score=1480;
  clouds(w,[[-1400,-900,1320,1.1],[2900,-700,1240,1.25],[-2100,900,1520,1.5],[3500,1600,1460,1.3],[-400,3000,1680,1.65],[2300,3200,1600,1.45]]);
  w.traffic=[{from:21,to:7,t:0.32,speed:0.01,alt:960,color:'#2a9d8f',name:'Rival courier',warned:false}];
  if(name==='title') return {world:tag(w),mode:'title',save:{coins:1240,done:[1,2,3,4,5,6,7,8],upgrades:{engine:2,tank:2,hull:1,wing:2}}};
  return {world:tag(w),mode:'flight'};
}
export const SHOT_NAMES=['cover','thermal','storm','cockpit','title'];
