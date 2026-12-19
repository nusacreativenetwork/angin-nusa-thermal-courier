[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/nusacreativenetwork/angin-nusa-thermal-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/nusacreativenetwork/angin-nusa-thermal-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# ANGIN NUSA — Thermal Courier

**antar paket antar-pulau · naik spiral thermal · hindari dinding badai**

**24 pulau · 60 misi · 6 cuaca · upgrade**

Game terbang chase-view pseudo-3D dari Nusa Creative Network. Kamu kurir udara
kepulauan Nusa: ambil paket di ring emas pulau asal, antar ke ring emas pulau
tujuan. Bahan bakar terbatas — naiklah **spiral thermal emas** untuk mendaki
gratis dan menghemat fuel, dan jangan menembus **dinding badai** yang merusak
lambung pesawat.

## Isi game

- **24 pulau** bernama di **5 wilayah** (Selat Barat, Laut Tengah, Gugus Timur,
  Tanjung Utara, Pesisir Selatan) — gunung vulkanik berasap, mercusuar,
  pelabuhan, desa, pohon palem, runway perspektif bermarka lampu.
- **60 misi** pengantaran (kopi, obat desa, surat pos, rempah…) dengan hadiah
  koin, par waktu, dan bonus hemat bahan bakar + waktu di thermal.
- **6 cuaca**: Cerah Emas, Angin Pasat, Awan Rendah, Gerimis Tropis, Dinding
  Badai, Kabut Pagi — memengaruhi angin, hujan, kabut, dan kekuatan thermal.
- **4 track upgrade × 4 level** di hangar: Mesin, Tangki, Lambung, Sayap.
- Instrumen lengkap: ALT / SPEED / HDG besar, pita kompas ter-clip dengan bug
  arah ring, minimap kepulauan, artificial horizon, gauge FUEL/HULL/THR.
- Flight model: throttle, pitch, bank, stall, thermal lift, kerusakan badai,
  turbulensi, angin samping, autopilot (tombol A), audio generatif WebAudio.
- Progres tersimpan di `localStorage`. Main offline, tanpa aset eksternal.

## Cara main

| Input | Aksi |
| --- | --- |
| `W` / `S` | throttle naik / turun |
| `↑` `↓` (atau `I`/`K`) | pitch |
| `←` `→` (atau `J`/`L`) | bank / belok |
| Tahan mouse | kendali bank + pitch mengikuti posisi mouse |
| `A` | autopilot on/off |
| `P` | jeda |
| `M` | mute |
| `Esc` | kembali ke hangar |

Di hangar: pilih misi dengan tombol `‹ MISI` / `MISI ›`, klik baris upgrade
untuk membeli, lalu **TERBANG**. Terbang menembus ring emas untuk mengambil dan
mengantar paket. Screenshot deterministik: `?shot=cover|thermal|storm|title`.

## Layout

```
game/index.html        halaman game (canvas fullscreen)
game/src/data.js       24 pulau, 5 wilayah, 60 misi, 6 cuaca, upgrade
game/src/world.js      flight model + simulasi + autopilot/autotest (pure, tanpa DOM)
game/src/render.js     renderer pseudo-3D chase-view + HUD + title/hangar
game/src/audio.js      audio generatif WebAudio (mesin, angin, stinger)
game/src/main.js       loop, layar, input keyboard+mouse, save
game/src/shots.js      staging screenshot deterministik
screenshots/           1-cover, 2-thermal, 3-storm, 4-title (1200×750)
main.ts / vendor/      kit make.fun (dossier)
serve.ts               server lokal: node serve.ts → http://localhost:8080
shots.json             daftar screenshot untuk kit
```

Jalankan lokal: `node serve.ts`, buka http://localhost:8080.
