[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/nusacreativenetwork/angin-nusa-thermal-courier/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/nusacreativenetwork/angin-nusa-thermal-courier/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

# ANGIN NUSA — Thermal Courier

**deliver packages island to island · ride thermal spirals · dodge storm walls**

**24 islands · 60 missions · cockpit view · landings · race gates**

A pseudo-3D chase-view flight game from Nusa Creative Network (Indonesia).
You are the archipelago's air courier: pick up the package at the gold ring
over the origin island, then deliver it to the gold ring over the destination.
Fuel is limited — climb the **golden thermal spirals** for free altitude and
fuel savings, thread the **cyan race gates** for score and time bonus, and
never punch through a **storm wall**, which tears up your hull.

## What's in the game

- **24 named islands** in **5 regions** (West Strait, Central Sea, Eastern
  Cluster, North Cape, South Coast) — smoking volcanoes, lighthouses, ports,
  villages, palm groves, perspective runways with edge lights, foam surf.
- **60 delivery missions** (arabica coffee, village medicine, mail, nutmeg…)
  with coin rewards, par times, and fuel + thermal-time bonuses.
- **5 race gates per mission**: slalom gates along the route — thread them in
  order for escalating score and −4 s each; clear all five for a bonus banner.
- **6 weathers**: Golden Clear, Trade Winds, Low Clouds, Tropical Drizzle,
  Storm Wall, Morning Fog — wind, rain, fog and thermal strength all change.
- **4 upgrade tracks × 4 levels** in the hangar: Engine, Tank, Hull, Wings.
- **Cockpit view (key `C`)**: lit steam gauges (speed, attitude, altimeter,
  heading, vertical speed, fuel), a yoke that turns with your bank, throttle
  quadrant and gear lever — swap chase camera for the pilot's seat any time.
- **Real landings**: gear (`G`), PAPI glidepath lights (2 white / 2 red =
  on path), approach scoring, flare and touchdown grading from
  "GREASED IT!" to a belly landing if you forget the gear.
- **Archipelago traffic**: rival couriers, mail seaplanes and clinic flights
  share the sky on island routes; a close pass pays a near-miss bonus.
- Full instruments: big ALT / SPEED / HDG readouts, clipped compass tape with
  ring bearing bug, archipelago minimap (route, thermals, storms, gates),
  artificial horizon, FUEL / HULL / THR gauges.
- Flight model: throttle, pitch, bank, stall, thermal lift, storm damage and
  turbulence, crosswind, autopilot assist (key `A`), generative WebAudio.
- Progress saved in `localStorage`. Plays offline, no external assets.

## How to play

| Input | Action |
| --- | --- |
| `W` / `S` | throttle up / down |
| `↑` `↓` (or `I`/`K`) | pitch |
| `←` `→` (or `J`/`L`) | bank / turn |
| Hold mouse | bank + pitch follow the mouse |
| `C` | cockpit / chase camera |
| `G` | landing gear up/down |
| `A` | autopilot on/off |
| `P` | pause |
| `M` | mute |
| `Esc` | back to hangar |

In the hangar: pick a mission with `‹ MISSION` / `MISSION ›`, click an upgrade
row to buy, then **FLY**. Fly through the gold ring to pick up and deliver the
package; thread the cyan race gates on the way. Deterministic screenshots:
`?shot=cover|thermal|storm|cockpit|title`.

## Layout

```
game/index.html        game page (fullscreen canvas)
game/src/data.js       24 islands, 5 regions, 60 missions, 6 weathers, upgrades
game/src/world.js      flight model + simulation + race gates + autopilot/autotest (pure, no DOM)
game/src/render.js     pseudo-3D chase-view renderer + HUD + title/hangar
game/src/audio.js      generative WebAudio (engine, wind, stingers)
game/src/main.js       loop, screens, keyboard+mouse input, save
game/src/cockpit.js    cockpit view: steam gauges, yoke, throttle, gear lever, PAPI
game/src/landing.js    gear, glidepath, PAPI lights, touchdown grading
game/src/traffic.js    rival couriers + seaplane traffic, near-miss bonus
game/src/shots.js      deterministic screenshot staging
screenshots/           1-cover, 2-thermal, 3-storm, 4-cockpit (1200×750)
main.ts / vendor/      make.fun kit (dossier)
serve.ts               local server: node serve.ts → http://localhost:8080
shots.json             screenshot list for the kit
```

Run locally: `node serve.ts`, open http://localhost:8080.
