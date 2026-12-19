[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/nusacreativenetwork/angin-nusa-thermal-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/nusacreativenetwork/angin-nusa-thermal-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# ANGIN NUSA — Thermal Courier

**Antar paket antar-pulau Nusantara: naik GRATIS lewat spiral thermal emas,
hindari dinding badai, sampai sebelum bahan bakar habis.**

A complete archipelago flight game in a chase camera over recognisable
island terrain — volcanoes, palm atolls, harbours, lighthouses and courier
runways — with the aircraft in frame, instruments lit, a gold target ring
with a light pillar over the destination island, and altitude / speed /
heading on the HUD:

**24 islands · 5 regions · 60 courier missions · 6 weathers (clear, windy,
storm wall, golden dawn, red dusk, sea fog) · 4 upgrade tracks × 4 levels
(engine, thermal wing, extra tank, teak hull) · bonus rings · minimap with
route + thermals · generative engine/wind audio · fully offline, zero
image/audio files.**

## The twist

Fuel is tight on purpose. Spiral **thermal columns** (gold helixes over the
sea) lift the plane for free — throttle back inside one and you climb while
barely burning fuel. **Storm walls** are dark cloud bands with rain and
lightning that shake and damage the hull; skirt them, or ride a thermal
above them. Every mission: fly through the gold parcel ring at the origin
island, then deliver through the ring over the destination before the tank
runs dry. Stars, coins and unlocks persist; spend coins in the hangar.

## Play

Keyboard + mouse, desktop browser, offline.

- `←` `→` / `A` `D` bank & turn · `↑` `↓` pitch · `W`/`S` throttle
- Hold mouse and move to steer · `R` restart mission · `0` mute
- Title: `ENTER` fly · `H` hangar/upgrades · `M` mission map (60 missions)

HUD: ALT ft, SPEED kt, FUEL seconds, heading compass tape (U/T/S/B),
artificial horizon, mission card, target bearing arrow, archipelago minimap.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Self-test (autopilot flies the first 12 missions):
open `http://localhost:8080/?autotest=1`.
Screenshot staging: `?shot=cover|thermal|storm|title|win|hangar|map`.

## Layout

- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes the dossier)
- `vendor/makefun-game.ts` — kit library, unchanged
- `game/src/data.js` — 24 islands, 5 regions, 60 missions, 6 weathers, upgrades
- `game/src/world.js` — flight model (energy, stall, thermal lift, storm damage), autopilot
- `game/src/render.js` — pseudo-3D chase camera, procedural islands/thermals/storms, HUD
- `game/src/audio.js` — generative engine, wind and chimes (WebAudio)
- `game/src/main.js` — screens, input, save, autotest
- `game/src/shots.js` — deterministic screenshot staging

MIT licensed. Original art, names and code; no network requests at runtime.
