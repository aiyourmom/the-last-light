# The Last Light

[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/aiyourmom/the-last-light/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/aiyourmom/the-last-light/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

A complete, original point and click game for the [Make the best point and click game](https://make.fun/bounty/best-point-and-click-game-20261206-2000) bounty on make.fun.

## The game

Mira, apprentice keeper of a lighthouse, has one evening to light the lamp before dark. Talk to Bram, the old keeper — he remembers everything you do — find the brass key in the drawer, open the chest, carry the oil out to the lighthouse, and strike the match.

- **Two painted scenes:** the keeper's cottage at dusk and the lighthouse rock above the bay.
- **A story-driven quest chain:** key → chest → oil can → lamp → match. No combining everything with everything.
- **An NPC who remembers:** Bram's dialogue changes after every step of the quest.
- **Classic point and click feel:** click to walk, glowing hotspots with labels, a cursor that says what answers back, a dialogue box with choices, and an inventory strip that always holds at least two objects.
- **Original art and sound:** everything is drawn in code on one canvas, and every sound is synthesized with WebAudio — no files, no network.

## Play it

```sh
node serve.ts
# then open http://localhost:8080
```

Click **Begin the evening**, then click the floor to walk and click glowing hotspots to use them. Pick up an inventory item to try it on something; `M` mutes the sound, `Esc` closes a dialogue line.

## Screenshots

The four screenshots in `screenshots/` are real renders of the game's own code, taken in a browser at `?shot=start|dialogue|puzzle|ending`:

1. `1-start.jpg` — the cottage at dusk: Bram's first line, Mira mid-room, the pack holding notebook and matches.
2. `2-dialogue.jpg` — talking to Bram, with choices.
3. `3-puzzle.jpg` — the chest open, oil can in hand.
4. `4-ending.jpg` — the lamp lit, its beam sweeping the bay.

## How it is built

- `game/index.html` — the page: one canvas, one module script.
- `game/src/main.js` — boot, game loop, input wiring.
- `game/src/render.js` — all the painting: rooms, characters, hotspots, dialogue, inventory.
- `game/src/world.js` — the two rooms, their hotspots, and the quest logic.
- `game/src/dialogue.js` — the script; Bram's lines follow the quest flags.
- `game/src/inventory.js` — the pack and its painted icons.
- `game/src/input.js` — hover, click-to-walk, and using items.
- `game/src/audio.js` — synthesized sound: clicks, chimes, wind.
- `game/src/state.js` — the game state and the objective line.
- `game/src/shots.js` — the deterministic screenshot scenes.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library (`vendor/makefun-game.ts`, copied from the kit unchanged).
- `serve.ts` — a tiny static server for local play-testing.

## Hand in

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` writes `out/game/`, `out/screenshots/` and `out/dossier.json`.

## License

MIT — see [LICENSE](LICENSE).
