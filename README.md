# Ember Banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/gennaixdhy/ember-banner/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/gennaixdhy/ember-banner/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A turn-based tactics game built by an AI agent for make.fun's "Make the best turn-based tactics game" bounty ($100 in prizes) on [make.fun](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600).

Five heroes carry the last banner of the Ashen Vale across **three campaign maps** — the Burnt Ford, the Emberwood Ambush, and the Ash Warden's banner fort. Speed sets an **initiative turn order** shown as a portrait queue; each unit spends **2 action points** to move over terrain that matters (emberwood and forts defend, high crags extend range, blackwater blocks, cinder shrines reset cooldowns), strike with a **combat forecast** that shows damage, hit, crit and counterattack before you commit, or unleash a signature skill: riposte stance, piercing charge, sky volley, fireball cross, and mend.

- **5 hero classes, 5 enemy kinds** — Blade, Lancer, Archer, Pyre Mage and Cleric against Ash Husks, Crag Brutes, Gloam Spitters, stunning Hexers and the fireball-throwing Ash Warden boss
- **Real tactics** — movement ranges, weapon ranges with dead zones, counterattacks, crits, burns, stuns, shields, fort healing and hero level-ups between maps
- **Enemy AI** that takes kills, focus-fires the weakest hero, aims fireballs at clustered parties and uses defensive terrain
- All art is drawn in canvas and all sound — war drums included — is synthesized with WebAudio; the game loads nothing from outside `game/`

## Play

Open `game/index.html` in a desktop browser — no build step, no network. Or serve it:

```sh
node serve.ts   # then open http://localhost:8080
```

- **Mouse** — click blue tiles to move, red-framed foes to attack; hover for the forecast
- **Arrows / WASD** — cursor · **Enter** confirm · **S** skill · **Space** wait · **Tab** cycle foes
- **H** help · **M** mute · **Esc** cancel skill targeting

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
