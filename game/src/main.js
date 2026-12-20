// ANGIN NUSA — Thermal Courier · main loop, screens, input, save.
import { MISSIONS, UPGRADES } from './data.js';
import { makeWorld, stepWorld, autopilotInput, clamp } from './world.js';
import { drawScene, drawTitle, drawEnd, titleButtons } from './render.js';
import { stageShot } from './shots.js';
import { GameAudio } from './audio.js';

const canvas=document.getElementById('game');
const ctx=canvas.getContext('2d');
const statusEl=document.getElementById('status');
const params=new URLSearchParams(location.search);
const shot=params.get('shot');
const audio=new GameAudio();

let save={coins:0,done:[],upgrades:{engine:0,tank:0,hull:0,wing:0},mission:0};
try{ const raw=localStorage.getItem('angin-nusa-v3'); if(raw) save={...save,...JSON.parse(raw)}; }catch(e){}
function persist(){ try{localStorage.setItem('angin-nusa-v3',JSON.stringify(save));}catch(e){} }

let mode='title'; // title | flight | end
let missionIdx=clamp(save.mission||0,0,59);
let world=makeWorld(missionIdx,save.upgrades,7);
let paused=false, autopilot=false, banner='', bannerWarn=false;
const keys={}; let mouse={x:0,y:0,down:false};
let prevCargo=world.cargo, prevThermal=false, rewarded=false;

if(shot){
  const staged=stageShot(shot);
  world=staged.world; mode=staged.mode; banner=staged.banner||''; bannerWarn=!!staged.bannerWarn;
  if(staged.save) save={...save,...staged.save};
}
function resize(){
  const dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.floor(innerWidth*dpr); canvas.height=Math.floor(innerHeight*dpr);
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
addEventListener('resize',resize); resize();

function startFlight(){
  world=makeWorld(missionIdx,save.upgrades,7+missionIdx);
  // Takeoff: start airborne south of pickup island, heading to ring.
  const a=world.ring;
  world.plane.x=a.x-Math.sin(world.plane.heading)*1500;
  world.plane.y=a.y-Math.cos(world.plane.heading)*1500;
  world.plane.alt=520;
  mode='flight'; paused=false; autopilot=false; rewarded=false;
  prevCargo=world.cargo; prevThermal=false;
  audio.ensure(); audio.click();
  statusEl.textContent=`Mission ${world.mission.id}: pick up the ${world.mission.cargo}, deliver it island to island. Thread the race gates for bonus.`;
}
function finishFlight(){
  mode='end';
  if(world.state==='delivered'&&!rewarded){
    rewarded=true; save.coins+=world.mission.reward;
    if(!save.done.includes(world.mission.id)) save.done.push(world.mission.id);
    save.mission=Math.min(59,missionIdx+1); persist(); audio.deliver();
  } else if(world.state==='crashed') audio.crash();
}
function upgradeAt(mx,my,W,H){
  const px=W*0.585,py=40,pw=W*0.375,ph=H*0.645; let ly=py+ph*0.36+80;
  UPGRADES.forEach((u,i)=>{
    const uy=ly+84+i*36;
    if(mx>px+18&&mx<px+pw-18&&my>uy-17&&my<uy+21){
      const lvl=save.upgrades[u.id]||0, cost=80+lvl*70;
      if(lvl<4&&save.coins>=cost){save.coins-=cost;save.upgrades[u.id]=lvl+1;persist();audio.ensure();audio.pickup();
        world=makeWorld(missionIdx,save.upgrades,7);}
      else {audio.ensure();audio.click();}
    }
  });
}
canvas.addEventListener('pointerdown',e=>{
  audio.ensure();
  const W=innerWidth,H=innerHeight,mx=e.clientX,my=e.clientY;
  mouse.down=true;mouse.x=mx;mouse.y=my;
  if(mode==='title'){
    for(const b of titleButtons(W,H)){
      if(mx>=b.x&&mx<=b.x+b.w&&my>=b.y&&my<=b.y+b.h){
        if(b.id==='fly') startFlight();
        else {missionIdx=(missionIdx+(b.id==='next'?1:59))%60;save.mission=missionIdx;persist();
          world=makeWorld(missionIdx,save.upgrades,7);audio.click();}
        return;
      }
    }
    upgradeAt(mx,my,W,H);
  } else if(mode==='end'){ mode='title'; missionIdx=clamp(save.mission||0,0,59);
    world=makeWorld(missionIdx,save.upgrades,7); }
});
canvas.addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;});
addEventListener('pointerup',()=>mouse.down=false);
addEventListener('keydown',e=>{
  keys[e.key.toLowerCase()]=true;
  if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase())) e.preventDefault();
  audio.ensure();
  if(mode==='title'){
    if(e.key==='Enter'||e.key===' ') startFlight();
    if(e.key==='ArrowRight'||e.key.toLowerCase()==='d'){missionIdx=(missionIdx+1)%60;world=makeWorld(missionIdx,save.upgrades,7);}
    if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a'){missionIdx=(missionIdx+59)%60;world=makeWorld(missionIdx,save.upgrades,7);}
  } else if(mode==='flight'){
    if(e.key.toLowerCase()==='p') paused=!paused;
    if(e.key.toLowerCase()==='a') autopilot=!autopilot;
    if(e.key.toLowerCase()==='c'){world.cockpit=!world.cockpit;audio.click();}
    if(e.key.toLowerCase()==='g'&&world.landing){world.landing.gearDown=!world.landing.gearDown;audio.click();}
    if(e.key.toLowerCase()==='m') audio.muted=!audio.muted;
    if(e.key==='Escape'){mode='title';world=makeWorld(missionIdx,save.upgrades,7);}
  } else if(mode==='end'&&(e.key==='Enter'||e.key===' ')){
    mode='title';missionIdx=clamp(save.mission||0,0,59);world=makeWorld(missionIdx,save.upgrades,7);
  }
});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);

function readInput(){
  if(autopilot) return autopilotInput(world);
  let pitch=0,bank=0,throttle=0;
  if(keys['arrowup']||keys['i']) pitch+=1;
  if(keys['arrowdown']||keys['k']) pitch-=1;
  if(keys['arrowleft']||keys['j']) bank-=1;
  if(keys['arrowright']||keys['l']) bank+=1;
  if(keys['w']) throttle+=1;
  if(keys['s']) throttle-=1;
  if(mouse.down&&mode==='flight'){
    bank=clamp((mouse.x/innerWidth-0.5)*2.4,-1,1);
    pitch=clamp((0.5-mouse.y/innerHeight)*2.2,-1,1);
    throttle=0.4;
  }
  return {pitch,bank,throttle};
}
let last=performance.now();
function frame(now){
  const dt=Math.min(0.05,(now-last)/1000); last=now;
  const W=innerWidth,H=innerHeight;
  if(mode==='flight'&&!paused&&!shot){
    stepWorld(world,readInput(),dt);
    if(world.cargo!==prevCargo){prevCargo=world.cargo;if(world.cargo==='carried')audio.pickup();}
    if(world.inThermal&&!prevThermal) audio.thermal();
    prevThermal=world.inThermal;
    if(world.state!=='flying') finishFlight();
  } else if(mode==='title'&&!shot){
    world.time+=dt; world.plane.prop+=dt*14;
    world.plane.bank=Math.sin(world.time*0.4)*0.16;
  }
  if(mode==='title') drawTitle(ctx,world,W,H,save);
  else if(mode==='end') drawEnd(ctx,world,W,H);
  else drawScene(ctx,world,W,H,{banner:shot?banner:(paused?'PAUSED — press P to resume':autopilot?'AUTOPILOT ON — press A for manual':''),cockpit:world.cockpit,bannerWarn});
  audio.update(world,mode==='flight'&&!paused);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
