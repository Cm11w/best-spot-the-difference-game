# Museum of Almost — Spot the Difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Cm11w/best-spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/Cm11w/best-spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

An original spot the difference game for the [Make the best spot the difference game bounty](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400) on make.fun.

A forger copied eight museum galleries and tampered with eight exhibits in each. You are the curator. Compare **THE ORIGINAL** with **THE FORGERY**, mark every difference, and fill the evidence board.

Each gallery is a fully illustrated museum hall in its own era, not a bare shelf of icons: a large arched mural window painted for the period (a sun disc over pyramids and palms, a temple on a hill over the sea, a fjord with a longship under the moon, castle towers and a rose window, a domed Renaissance skyline, Fuji with a torii gate and cherry blossom, a Victorian clock tower with chimneys and gears, a ringed planet over the Earth horizon), three terraced shelves with period clutter, stone pedestals under spotlights, glass vitrine domes, rope barriers, brass name plaques, and a warm vignette. Both pictures share the same hall dressing, so the eight tampered exhibits are the only things that differ.

## The eight galleries

1. Hall of the Sun King (Ancient Egypt)
2. Marble Court of Athena (Classical Greece)
3. Viking Hoard Vault (Norse Seas)
4. The Knight's Armoury (Medieval Europe)
5. Renaissance Cabinet (Florence)
6. Edo Tea House Wing (Edo Japan)
7. Inventor's Workshop (Victorian London)
8. Gallery of Tomorrow (Space Age)

## Sixty-four labelled differences

Every gallery hides one difference of each kind, and the evidence board tracks them by name:

- **VANISHED** — an exhibit is gone, dust outline and all
- **REPAINTED** — a colour was changed
- **SHIFTED** — an exhibit moved along its shelf
- **SWAPPED** — a different exhibit stands there
- **RESIZED** — an exhibit grew or shrank
- **MIRRORED** — an exhibit faces the other way (check the curator's ribbon tag)
- **RELABELLED** — a plaque says something else
- **SHADOWED** — a shadow falls the wrong way

## How to play

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. Any static file server works: serve the `game/` folder. The game runs fully offline with no network requests.

| Control | Action |
|---|---|
| Click either picture | Mark a difference |
| Mouse move | Twin loupe magnifies the same spot on both pictures |
| Arrow keys | Steer the keyboard reticle |
| Tab | Switch the reticle between pictures |
| Enter or Space | Mark at the reticle |
| H | Hint beacon over one hiding place |
| M | Sound on or off |

Two modes: **Relaxed** counts up and grants six hint beacons. **Challenge** gives 150 seconds per gallery, three beacons, and wrong clicks cost points and five seconds. Streaks multiply your score, clearing a gallery pays a bonus, and finding all 64 differences earns the Curator trophy.

## Build notes

Everything is original: the museum, galleries, exhibit art, names and sounds. No library and no build step: plain HTML and ES modules under `game/`, all art drawn on canvas at run time, all sound synthesised with WebAudio. `main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library in `vendor/makefun-game.ts`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT. See [LICENSE](LICENSE).
