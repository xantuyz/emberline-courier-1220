# Emberline Courier

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/xantuyz/emberline-courier-1220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/xantuyz/emberline-courier-1220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Last light. Four mail runs.

Fly a cream-and-orange bush plane over a terraced terracotta canyon at dusk,
with a teal river winding below, cottonwoods on the banks, festoon lights in
the adobe cliff villages and lanterns along the suspension bridge. Four
sorties share one map:

1. **Canyon Ring Run** — thread eight amber rings down the river bends
   against the clock; clean centres score more than clipped rims.
2. **Cliff Post Drop** — drop parachute parcels over three village beacons
   while a 13 kt crosswind pushes every parcel sideways. Aim upwind.
3. **Last-Light Landing** — a PAPI-guided final approach to the mesa strip,
   scored on touchdown sink, centreline and fuel to spare.
4. **Lantern Gust Run** — ten paper-lantern gates down the darkening canyon
   in a gusting crosswind, on a tight fuel load.

Barrel rolls (Q/E) trail smoke, pull G and build a combo multiplier that
multiplies clean-ring points; the HUD shows medal pace, combo and G-load
beside the altitude, speed and heading tapes. Best scores and medals persist
in a campaign logbook between visits. The flight model rewards discipline:
throttle and energy management, a stall that buffets and drops the nose,
flap drag, coordinated banked turns, evening thermals over the mesa, fuel
burn and hull damage. Chase and cockpit cameras (the cockpit has lit round
gauges and warning lamps), a crosswind readout and canyon minimap, and fully
synthesised engine audio — no libraries, no network, no external assets.

**Controls:** mouse steers like a yoke, hold click for the air brake, wheel
for throttle; W/S power, arrows or A/D pitch and roll, F flaps, Q/E barrel
roll, Space drops a parcel or brakes on the ground, C switches camera,
P pauses, R restarts, M mutes, 1/2/3/4 pick a sortie.

Open `game/index.html` in a desktop browser to play. `main.ts` (Node 22)
hands the game in: it copies `game/` and `screenshots/` to the output
directory and writes the dossier via `vendor/makefun-game.ts`.
