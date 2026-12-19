// ANGIN NUSA — Thermal Courier · data: 24 pulau, 5 wilayah, 60 misi, 6 cuaca, upgrade.
export const REGIONS = [
  { id:'barat', name:'Selat Barat', color:'#2ec4b6' },
  { id:'tengah', name:'Laut Tengah', color:'#ffd166' },
  { id:'timur', name:'Gugus Timur', color:'#ef476f' },
  { id:'utara', name:'Tanjung Utara', color:'#7bd3f7' },
  { id:'selatan', name:'Pesisir Selatan', color:'#95d5b2' },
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
  { id:'cerah', name:'Cerah Emas', wind:4, storm:0, rain:0, fog:0, thermal:1.0, desc:'Langit bersih, thermal kuat.' },
  { id:'berangin', name:'Angin Pasat', wind:14, storm:0, rain:0, fog:0, thermal:0.85, desc:'Angin samping mendorong pesawat.' },
  { id:'berawan', name:'Awan Rendah', wind:7, storm:0, rain:0, fog:0.35, thermal:0.75, desc:'Awan menutup pandangan ring.' },
  { id:'gerimis', name:'Gerimis Tropis', wind:9, storm:0.15, rain:0.5, fog:0.2, thermal:0.6, desc:'Hujan ringan, landasan licin.' },
  { id:'badai', name:'Dinding Badai', wind:22, storm:1, rain:1, fog:0.25, thermal:0.45, desc:'Sel badai merusak hull. Hindari!' },
  { id:'kabut', name:'Kabut Pagi', wind:3, storm:0, rain:0, fog:0.8, thermal:0.7, desc:'Jarak pandang pendek, andalkan kompas.' },
];
export const UPGRADES = [
  { id:'engine', name:'Mesin', icon:'⚙', levels:['Standar','Karburator Sport','Turbo Pasat','Mesin Bara','Mesin Kencana'], desc:'+kecepatan & tanjakan tiap level' },
  { id:'tank', name:'Tangki', icon:'⛽', levels:['40 L','60 L','85 L','115 L','150 L'], desc:'+kapasitas bahan bakar' },
  { id:'hull', name:'Lambung', icon:'🛡', levels:['Kayu','Kayu Lapis','Aluminium','Komposit','Titan Nusa'], desc:'+ketahanan badai & benturan' },
  { id:'wing', name:'Sayap', icon:'🪽', levels:['Standar','Sayap Panjang','Sayap Thermal','Sayap Elang','Sayap Garuda'], desc:'+lift thermal, stall lebih lambat' },
];
const CARGO = ['kopi arabika','surat pos','obat desa','rempah pala','ikan segar','kain tenun','bibit padi','suku cadang','mad u hutan','buku sekolah','garam laut','cengkeh','kelapa muda','peta laut','lampu minyak'];
const CLIENTS = ['Kepala Desa','Bu Sari','Pak Nelayan','Klinik Pulau','Warung Kopi','Sekolah Pesisir','Koperasi','Penjaga Mercusuar','Bidan Desa','Pengrajin Tenun'];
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
    cargo: CARGO[i % CARGO.length].replace('mad u','madu'),
    client: CLIENTS[i % CLIENTS.length],
    weather, tier,
    reward: 60 + tier*55 + Math.round(dist*4),
    par: Math.round(90 + dist*14),
    title: `Misi ${i+1}: ${a.name.replace('Pulau ','')} → ${b.name.replace('Pulau ','')}`,
  };
});
export const CONTENT_LINE = '24 pulau · 60 misi · 6 cuaca · upgrade';
export const TWIST_LINE = 'antar paket antar-pulau · naik spiral thermal · hindari dinding badai';
