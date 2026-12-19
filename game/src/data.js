// ANGIN NUSA — data: 24 islands, 5 regions, 60 courier missions, upgrades, weather.
// The archipelago is a stylised Nusantara: west to east, Sumatra-like greens to
// Papua-like ridges, laid out on a world plane measured in metres.

export const REGIONS = [
  { id: 'barat',   name: 'Barat · Selat Rempah',    sky: ['#7ec8e3', '#dff3f7'], sea: '#1b7f9e', sand: '#f2d492', green: '#2e8b57', dark: '#14532d' },
  { id: 'tengah',  name: 'Tengah · Laut Jawa',      sky: ['#8fd0f0', '#fef3c7'], sea: '#0e7490', sand: '#fde68a', green: '#16a34a', dark: '#14532d' },
  { id: 'timur',   name: 'Timur · Banda Api',       sky: ['#fda4af', '#ffedd5'], sea: '#155e75', sand: '#fcd34d', green: '#15803d', dark: '#052e16' },
  { id: 'utara',   name: 'Utara · Karang Biru',     sky: ['#67e8f9', '#ecfeff'], sea: '#0891b2', sand: '#fef9c3', green: '#059669', dark: '#064e3b' },
  { id: 'selatan', name: 'Selatan · Samudra Senja', sky: ['#fb923c', '#fef3c7'], sea: '#164e63', sand: '#fbbf24', green: '#166534', dark: '#052e16' },
];

// x east, z north (metres). r = island radius, peak = volcano height, kind drives art.
export const ISLANDS = [
  { name: 'Pulau Lada',    region: 0, x: -5200, z:  1400, r: 620, peak: 300, kind: 'volcano', cargo: 'lada hitam' },
  { name: 'Teluk Pinang',  region: 0, x: -4300, z:  2600, r: 520, peak: 180, kind: 'palm',    cargo: 'pinang' },
  { name: 'Bukit Kopi',    region: 0, x: -3900, z:   200, r: 700, peak: 420, kind: 'volcano', cargo: 'kopi gayo' },
  { name: 'Rawa Bakau',    region: 0, x: -3100, z:  1500, r: 560, peak: 90,  kind: 'mangrove',cargo: 'madu hutan' },
  { name: 'Karang Sagu',   region: 0, x: -2600, z: -600,  r: 480, peak: 140, kind: 'palm',    cargo: 'sagu' },
  { name: 'Gunung Api Biru', region: 1, x: -1700, z: 900, r: 760, peak: 560, kind: 'volcano', cargo: 'belerang' },
  { name: 'Sawah Langit',  region: 1, x: -900,  z: 2100, r: 640, peak: 220, kind: 'terraces',cargo: 'beras pandan' },
  { name: 'Pelabuhan Senja', region: 1, x: -500, z: -300, r: 580, peak: 160, kind: 'harbour', cargo: 'kain batik' },
  { name: 'Pulau Kelapa',  region: 1, x:  500,  z: 1300, r: 540, peak: 150, kind: 'palm',    cargo: 'kopra' },
  { name: 'Benteng Karang', region: 1, x: 1100, z: -900, r: 600, peak: 260, kind: 'fort',    cargo: 'cengkeh' },
  { name: 'Danau Cermin',  region: 1, x:  1700, z:  600, r: 680, peak: 340, kind: 'lake',    cargo: 'ikan asin' },
  { name: 'Tanjung Angin', region: 2, x:  2500, z: 1800, r: 560, peak: 300, kind: 'volcano', cargo: 'pala' },
  { name: 'Pulau Bara',    region: 2, x:  3200, z:  200, r: 720, peak: 640, kind: 'volcano', cargo: 'fuli pala' },
  { name: 'Teluk Mutiara', region: 2, x:  3900, z: 1400, r: 520, peak: 170, kind: 'harbour', cargo: 'mutiara' },
  { name: 'Ridge Cenderawasih', region: 2, x: 4700, z: 500, r: 800, peak: 700, kind: 'ridge', cargo: 'vanili' },
  { name: 'Pulau Awan',    region: 2, x:  5400, z: 1900, r: 500, peak: 480, kind: 'ridge',   cargo: 'kopi wamena' },
  { name: 'Karang Biru',   region: 3, x: -1400, z: 3400, r: 460, peak: 80,  kind: 'atoll',   cargo: 'rumput laut' },
  { name: 'Pulau Penyu',   region: 3, x:  200,  z: 3600, r: 500, peak: 110, kind: 'atoll',   cargo: 'garam' },
  { name: 'Mercusuar Utara', region: 3, x: 1900, z: 3300, r: 440, peak: 200, kind: 'lighthouse', cargo: 'surat pos' },
  { name: 'Atol Zamrud',   region: 3, x:  3600, z: 3100, r: 480, peak: 90,  kind: 'atoll',   cargo: 'teripang' },
  { name: 'Pantai Ombak',  region: 4, x: -2200, z: -2100, r: 620, peak: 240, kind: 'palm',   cargo: 'kakao' },
  { name: 'Kawah Senja',   region: 4, x: -400,  z: -2400, r: 700, peak: 520, kind: 'volcano',cargo: 'teh melati' },
  { name: 'Pulau Layar',   region: 4, x:  1400, z: -2200, r: 560, peak: 190, kind: 'harbour',cargo: 'gula aren' },
  { name: 'Ujung Samudra', region: 4, x:  3300, z: -1900, r: 640, peak: 380, kind: 'ridge',  cargo: 'kayu cendana' },
];

export const WEATHERS = [
  { id: 'cerah',  name: 'Cerah',        wind: 0,    storm: 0,   thermal: 1.0,  tint: null },
  { id: 'berangin', name: 'Berangin',   wind: 14,   storm: 0.3, thermal: 1.15, tint: null },
  { id: 'badai',  name: 'Dinding Badai', wind: 26,  storm: 1,   thermal: 0.8,  tint: 'rgba(30,41,59,0.28)' },
  { id: 'fajar',  name: 'Fajar Emas',   wind: 6,    storm: 0,   thermal: 1.3,  tint: 'rgba(251,191,36,0.10)' },
  { id: 'senja',  name: 'Senja Merah',  wind: 9,    storm: 0.2, thermal: 1.1,  tint: 'rgba(249,115,22,0.14)' },
  { id: 'kabut',  name: 'Kabut Laut',   wind: 4,    storm: 0.1, thermal: 0.9,  tint: 'rgba(226,232,240,0.30)' },
];

const CARGO_NOTES = [
  'jangan sampai basah', 'rapuh, terbang halus', 'untuk pasar pagi', 'obat untuk klinik pulau',
  'surat untuk nakhoda', 'benih musim tanam', 'kopi untuk warung dermaga', 'peta karang baru',
  'radio untuk mercusuar', 'kain untuk perayaan', 'madu untuk tabib', 'rempah kapal terakhir',
];

// 60 missions: deterministic routes that walk the archipelago west→east and back,
// each with weather, a fuel budget tight enough that thermals matter, and a reward.
export const MISSIONS = (() => {
  const list = [];
  const order = [0, 2, 1, 3, 5, 6, 4, 7, 8, 10, 9, 11, 12, 13, 14, 15, 19, 18, 17, 16, 20, 21, 22, 23];
  for (let i = 0; i < 60; i++) {
    const from = order[i % order.length];
    const hop = 1 + (i % 4);                       // 1–4 islands away
    const to = order[(i + hop) % order.length];
    const a = ISLANDS[from], b = ISLANDS[to];
    const dist = Math.round(Math.hypot(b.x - a.x, b.z - a.z));
    const weather = i % 6;
    list.push({
      id: i + 1, from, to, dist, weather,
      cargo: a.cargo, note: CARGO_NOTES[i % CARGO_NOTES.length],
      // fuel seconds at cruise; thermals (free climb) make the tight ones possible
      fuel: Math.round(dist / 62 + 26 - Math.min(10, i * 0.15)),
      reward: 40 + Math.round(dist / 28) + (weather === 2 ? 60 : 0),
      par: Math.round(dist / 78 + 18),
      title: `${a.name} → ${b.name}`,
    });
  }
  return list;
})();

export const UPGRADES = [
  { id: 'engine', name: 'Mesin Rotax Nusa', desc: '+top speed, faster climb', max: 4, cost: [0, 120, 260, 480, 800] },
  { id: 'wing',   name: 'Sayap Thermal',    desc: 'wider, stronger thermal lift', max: 4, cost: [0, 100, 220, 420, 720] },
  { id: 'tank',   name: 'Tangki Ekstra',    desc: '+fuel on every mission', max: 4, cost: [0, 90, 200, 380, 660] },
  { id: 'hull',   name: 'Rangka Kayu Jati', desc: 'storm walls hurt less', max: 4, cost: [0, 80, 180, 340, 600] },
];

export const COUNTS = {
  islands: ISLANDS.length, regions: REGIONS.length, missions: MISSIONS.length,
  weathers: WEATHERS.length, upgrades: UPGRADES.length,
};
