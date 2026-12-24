# best-open-world-game-20261224-0000-entry1

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/Rapisterr/best-open-world-game-20261224-0000-entry1/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/Rapisterr/best-open-world-game-20261224-0000-entry1/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Embermere Vale — The Nine Lanterns**: an original open-world adventure in one continuous lantern-lit coastal vale (3600×2600) with eight named landmarks — Embermere Village, Tidewatch Lighthouse, Pinehollow Shrine, Saffron Windmill, Stonebridge, Frostpeak Observatory, Marshlight Ferry and the Sunken Bell Ruins. Cross it on foot, on Bramble the horse, or by rowboat; follow the golden route ribbon along real roads to each of seven linked tasks; talk to eight neighbours, gather ember shards and moonpetals, banish dusk wisps with your lantern staff, ring the Sunken Bell, and light the nine lanterns. Day/night cycle, rain and mist, fireflies, a minimap and full world map, synthesized WebAudio sound, and an ending — all static files, no network, no libraries.

Entered in the make.fun bounty [Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Hand-in check (copies `game/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Controls

WASD/arrows move · Shift sprint/gallop · E talk/interact · F ride horse or rowboat · Space/click swing staff · M world map · H help · N sound.

## Layout

- `game/` — the playable game (`index.html` + ES modules in `game/src/`: world map and road routing, landmark lore, quest chain, renderer, minimap/HUD, day-night weather, synthesized sound)
- `screenshots/` — four real renders of the game (cover first)
- `main.ts` — Node 22 entrypoint that hands in `game/`, `screenshots/` and `dossier.json` via `vendor/makefun-game.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
