// ANGIN NUSA — Thermal Courier · data: 24 islands, 5 regions, 60 missions, 6 weathers, upgrades, race gates.
export const REGIONS = [
  { id:'barat', name:'West Strait', color:'#2ec4b6' },
  { id:'tengah', name:'Central Sea', color:'#ffd166' },
  { id:'timur', name:'Eastern Cluster', color:'#ef476f' },
  { id:'utara', name:'North Cape', color:'#7bd3f7' },
  { id:'selatan', name:'South Coast', color:'#95d5b2' },
];
// x,y in world units (~metres/10). r = radius, h = peak elevation (m), kind for dressing.
const I = (name,region,x,y,r,h,kind)=>({name,region,x,y,r,h,kind});
export const ISLANDS = [
  I('Pulau Kencana','barat',-5200,2600,900,420,'volcano'),
  I('Pulau Layar','barat',-4300,900,640,180,'palm'),
  I('Pulau Mercu','barat',-3600,3400,520,260,'lighthouse'),
  I('Pulau Karang','barat',-3000,-600,700,150,'rock'),
  I('Pulau Rempah','barat',-2400,1700,780,300,'village'),
  I('Pulau Angin','tengah',-1400,300,860,520,'volcano'),
  I('Pulau Pasar','tengah',-500,1900,720,170,'port'),
  I('Pulau Tiga','tengah',300,-900,660,220,'palm'),
  I('Pulau Emas','tengah',900,900,980,610,'volcano'),
  I('Pulau Surat','tengah',1500,2600,560,140,'lighthouse'),
  I('Pulau Kopi','tengah',1900,-300,740,340,'village'),
  I('Pulau Bara','timur',2900,1400,880,680,'volcano'),
  I('Pulau Jala','timur',3600,-1100,620,160,'port'),
  I('Pulau Sagu','timur',4200,2600,700,240,'palm'),
  I('Pulau Guntur','timur',4900,500,760,460,'storm'),
  I('Pulau Fajar','timur',5600,1900,600,200,'lighthouse'),
  I('Pulau Ombak','utara',-1800,4300,680,210,'rock'),
  I('Pulau Kabut','utara',200,4700,820,380,'mist'),
  I('Pulau Bintang','utara',2300,4300,640,260,'village'),
  I('Pulau Utara','utara',4300,4500,900,540,'volcano'),
  I('Pulau Pasir','selatan',-2600,-2600,720,120,'palm'),
  I('Pulau Nelayan','selatan',-300,-3000,780,180,'port'),
  I('Pulau Senja','selatan',2000,-2600,860,330,'village'),
  I('Pulau Terakhir','selatan',4400,-2400,680,290,'lighthouse'),
];
export const WEATHERS = [
  { id:'cerah', name:'Golden Clear', wind:4, storm:0, rain:0, fog:0, thermal:1.0, desc:'Clear sky, strong thermals.' },
  { id:'berangin', name:'Trade Winds', wind:14, storm:0, rain:0, fog:0, thermal:0.85, desc:'Crosswind pushes the plane.' },
  { id:'berawan', name:'Low Clouds', wind:7, storm:0, rain:0, fog:0.35, thermal:0.75, desc:'Clouds hide the ring.' },
  { id:'gerimis', name:'Tropical Drizzle', wind:9, storm:0.15, rain:0.5, fog:0.2, thermal:0.6, desc:'Light rain, slick runway.' },
  { id:'badai', name:'Storm Wall', wind:22, storm:1, rain:1, fog:0.25, thermal:0.45, desc:'Storm cells damage the hull. Avoid!' },
  { id:'kabut', name:'Morning Fog', wind:3, storm:0, rain:0, fog:0.8, thermal:0.7, desc:'Short visibility — trust the compass.' },
];
export const UPGRADES = [
  { id:'engine', name:'Engine', icon:'⚙', levels:['Standard','Sport Carb','Trade Turbo','Ember Engine','Kencana Engine'], desc:'+speed & climb per level' },
  { id:'tank', name:'Tank', icon:'⛽', levels:['40 L','60 L','85 L','115 L','150 L'], desc:'+fuel capacity' },
  { id:'hull', name:'Hull', icon:'🛡', levels:['Wood','Plywood','Aluminium','Composite','Nusa Titan'], desc:'+storm & impact resistance' },
  { id:'wing', name:'Wings', icon:'🪽', levels:['Standard','Long Wing','Thermal Wing','Eagle Wing','Garuda Wing'], desc:'+thermal lift, slower stall' },
];
const CARGO = ['arabica coffee','mail','village medicine','nutmeg spice','fresh fish','woven cloth','rice seedlings','spare parts','wild honey','school books','sea salt','cloves','young coconuts','sea charts','lamp oil'];
const CLIENTS = ['Village Chief','Mrs. Sari','Old Fisher','Island Clinic','Coffee Stall','Coastal School','Co-op','Lighthouse Keeper','Village Midwife','Weaver'];
// 60 deterministic missions chaining islands across regions.
export const MISSIONS = Array.from({length:60},(_,i)=>{
  const from = i % 24;
  const step = 1 + ((i*7) % 11);
  const to = (from + step) % 24;
  const a=ISLANDS[from], b=ISLANDS[to];
  const dist = Math.round(Math.hypot(b.x-a.x,b.y-a.y)/10)/10; // km-ish
  const weather = WEATHERS[i % 6].id;
  const tier = Math.floor(i/12); // 0..4
  return {
    id:i+1, from, to, dist,
    cargo: CARGO[i % CARGO.length],
    client: CLIENTS[i % CLIENTS.length],
    weather, tier,
    reward: 60 + tier*55 + Math.round(dist*4),
    par: Math.round(90 + dist*14),
    title: `Mission ${i+1}: ${a.name.replace('Pulau ','')} → ${b.name.replace('Pulau ','')}`,
  };
});
export const CONTENT_LINE = '24 islands · 60 missions · cockpit view · landings';
export const TWIST_LINE = 'deliver packages island to island · ride thermal spirals · dodge storm walls';
