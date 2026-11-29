[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Mumet69/ember-clash-fighting/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Mumet69/ember-clash-fighting/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

An original two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): **Kestrel the Ember Falcon** vs **Boulder the Stone Badger** on a torch-lit arena at dusk. Best of 3 rounds, 60 seconds each. Two fighters on one screen, health bars, a meter that charges into the unblockable Ember Burst, and a round that ends with a winner.

## How to play

Serve the game and open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static server — the game loads no network resources.

**Player 1** — `A`/`D` move · `W` jump · `S` block · `F` jab · `G` slam · `H` sweep · `R` Ember Burst
**Player 2** — `←`/`→` move · `↑` jump · `↓` block · `,` jab · `.` slam · `/` sweep · `Shift` Ember Burst

Double-tap a direction to dash. Blocking stops everything except Ember Burst, which costs 50 meter. Press `D` on the title screen for a CPU demo fight.

## What is in the game

- Four moves per fighter with distinct reach, startup and recovery: a fast jab, a heavy slam, a low sweep and a meter-cost special.
- Hitstop on clean hits, screen shake, hit sparks, floating damage numbers, block stun and chip damage.
- A 60-second round timer, round pips, a K.O. / time-up finish and a match winner banner.
- Synthesized sound effects (WebAudio, no audio files) and a CPU opponent with a seeded, deterministic demo.

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to the output directory and writes `dossier.json`.
- `game/` — the playable game as static files: `index.html` plus `src/` (config, input, fighter, combat, AI, world, render, audio, screenshot scenes).
- `screenshots/` — four real renders of the game's own code: title, mid-fight, special move, knockout.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
