# Emberfall Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/heruruben-hub/emberfall-duel-20261218/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/heruruben-hub/emberfall-duel-20261218/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A turn-based card duel against **Vexalia, the Ash Oracle**, built for
[make.fun](https://make.fun)'s best-card-game bounty.

Both duelists start at 30 HP with a 24-card deck across four suits —
▲ Ember (damage & burn), ● Tide (shield & heal), ◆ Gale (draw & energy),
✿ Grove (thorns & venom). Energy grows 3 → 6, you draw 2 each turn, and
Vexalia always telegraphs her intent so every hand is a decision: shield,
weaken, or race her. Chain a second card of a suit for **Resonance**, or
play three suits in a turn for a **Prism** draw.

## Play

Serve `game/` with any static file server and open `index.html` in desktop
Chrome — no build step, no network. Mouse or keys `1`–`7` play a card,
`Enter` ends the turn, `H` help, `M` mute.

## Layout

- `game/index.html` — the table
- `game/css/table.css`, `game/css/cards.css` — table and card styling
- `game/js/cards.js` — suits, the 20 named cards, the deck recipe
- `game/js/engine.js` — pure rules engine (also playtested in Node)
- `game/js/render.js` — DOM rendering, overlays, floaters
- `game/js/audio.js` — WebAudio synth sounds, no audio files
- `game/js/main.js` — game flow and Vexalia's animated turn
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via `vendor/makefun-game.ts`

MIT licensed. Original names, art (CSS/Unicode), and sounds.
