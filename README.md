# TILTYARD — steer and the whole circuit tips, sliding every kart and loose item downhill · 8 karts, 6 tilt-tracks, 12 items, 3 laps, 4 cups

[![make.fun competition](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/Rahullpc/best-kart-racer-game-20261222/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/Rahullpc/best-kart-racer-game-20261222/reward.svg)](https://make.fun)

A tilt-table kart racer in a racing gazette, built for
[make.fun](https://make.fun) — bounty page:
https://make.fun/bounty/best-kart-racer-game-20261222-1600

The circuit is a wooden table, and **your steering tips it**. Steer
right and the whole board tips right: board gravity slides all eight
karts — and every loose brass ball, crate, oil slick and soap bar
anyone has dropped — downhill. Climb against your own tilt and you
crawl; drop with it and you fly, but so does the trouble behind you.
A dropped item is never safely behind anyone: tip the table and it
rolls back into its owner. The board visibly shears, its shadow
slides, a TILT gauge and a downhill arrow always show which way
everything is about to slide.

## The scale, all of it real in the data and rules

- **8 karts** on a numbered two-column grid — you plus Mabel, Otto,
  Priya, Casimir, Juniper, Theo and Wren, each with colours, a number
  roundel and a name tag.
- **6 tilt-tracks**: Gazette Oval, Hairpin Hill, Figure-Eight,
  Chicane Row, Spiral Yard and the Grand Tiltyard.
- **4 cups** (Morning, Noon, Evening, Champions), two races each,
  cup points 10-8-6-5-4-3-2-1, progress kept in localStorage.
- **12 items** from brass item boxes: Brass Ball, Crate, Oil Slick,
  Soap Bar, Glue Pot, Spring Pad (all loose physics objects that roll
  downhill), Kite Boost, Magnet Marble, Anchor, Gust Fan, Dinner Bell
  and Mirror Marble (which reverses the tilt for everyone else).
  Leaders draw defence; tail-enders draw the loud toys.
- **3 laps** with lap counter, position, race clock, running order,
  chequered finish line and flags, countdown start lights, podium
  with points and cup totals.
- Physics: acceleration, brake/reverse, drift, kart-kart collision,
  off-track slowdown, spin-outs, board gravity on karts and items,
  AI that follows the racing line, dodges loose items and uses its own.
- Procedural WebAudio (engine, pickup, hits, lap, fanfare), zero
  assets, zero network, keyboard and mouse.

## Play

```sh
node serve.ts        # then open http://localhost:8080
```

W/↑ accelerate · S/↓ brake · A D/← → steer (and tip the circuit) ·
Shift drift · Space/E/click use item · P pause · R restart · M mute.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output and writes `dossier.json` with
`buildDossier` from `vendor/makefun-game.ts`, unchanged from the kit.
The game itself is static files under `game/` — open
`game/index.html` in a desktop browser and it plays offline.

Original idea, art, names and sounds; no commercial game's anything.
MIT licensed (see LICENSE).
