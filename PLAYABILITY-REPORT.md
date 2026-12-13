# PLAYABILITY REPORT — measured

All numbers below come from `bun test` on 2026-12-13. The test fires the
designed shots in `src/solutions.ts` through `tests/sim.ts`, which uses the same
`GameWorld`, constants, and ability code as the browser build. "Shots" counts
launches; the roster may hold more birds. Scores include the 10 000-per-unused-bird
bonus. Every designed line reaches ★★★ and every pig is dead.

Run it yourself:

```bash
bun test                 # 19 pass / 0 fail
bun run simulate         # same numbers, one line per level
```

Per-level layout screenshots are in `screenshots/levels/` (1280×800, aiming
camera). Levels 1, 3, and 4 also have a browser-played action/result set.

| # | Level | Mechanism / what it teaches | Intended solution (verified) | Shots | Score | ★ | Layout screenshot |
| -: | ----- | --------------------------- | ---------------------------- | ----: | ----: | :-: | ----------------- |
| 1 | Wooden Outpost | Wood A-frame; baseline red mass and support targeting | Red `(-1.4,-0.55)` into the near post | 1/3 | 30 500 | ★★★ | `screenshots/levels/level-01-aiming.png` |
| 2 | Twin Beams | Two towers; dash conversion from speed to roof damage | Yellow `(-1.7,-0.55)` dash at 1.1 s; Red `(-1.2,-0.7)` | 2/4 | 39 500 | ★★★ | `screenshots/levels/level-02-aiming.png` |
| 3 | Glasshouse | Ice span + split; one bird covers two roofs | Blue `(-1.85,-0.7)` split at 0.7 s | 1/3 | 50 000 | ★★★ | `screenshots/levels/level-03-aiming.png` |
| 4 | Black Powder | Stone frame; detonation converts a frame into a collapse | Black `(-1.7,-0.7)` detonate at 1.5 s | 1/4 | 63 000 | ★★★ | `screenshots/levels/level-04-aiming.png` |
| 5 | Iceberg Pass | Roof pocket; egg explodes downward behind cover | White `(-2,0.1)` drop at 1.5 s | 1/3 | 46 500 | ★★★ | `screenshots/levels/level-05-aiming.png` |
| 6 | Over the Wall | Solid stone front; boomerang attacks the back | Green `(-1.78,-1.0)` reverse at 3.05 s | 1/4 | 49 500 | ★★★ | `screenshots/levels/level-06-aiming.png` |
| 7 | Tight Squeeze | Narrow gate; inflation pushes both doorposts apart | Orange `(-1.4,-0.9)` inflate at 0.5 s; Blue `(-2,-0.4)` split at 0.9 s | 2/4 | 39 500 | ★★★ | `screenshots/levels/level-07-aiming.png` |
| 8 | Skyhook | Tall tower; bubble lift changes the delivery altitude | Pink `(-1.55,-0.9)` bubble at 1.8 s | 1/4 | 47 500 | ★★★ | `screenshots/levels/level-08-aiming.png` |
| 9 | Stone Bridge | Span and piers; bomb the support, not the deck | Black `(-1.7,-0.7)` detonate at 1.5 s | 1/4 | 62 500 | ★★★ | `screenshots/levels/level-09-aiming.png` |
| 10 | The Back Door | Front stone, open right side; loop enters behind | Green `(-1.7,-0.9)` reverse at 2.5 s; Orange `(-1.7,-0.7)` at 1.1 s | 2/4 | 43 500 | ★★★ | `screenshots/levels/level-10-aiming.png` |
| 11 | Split Decision | Two separate towers; split spans both, egg finishes | Blue `(-1.55,-0.9)` split at 1.1 s; White `(-2,-0.25)` at 0.9 s | 2/4 | 48 500 | ★★★ | `screenshots/levels/level-11-aiming.png` |
| 12 | Fault Line | Stone/wood/ice layers; wedge the seam, then bomb | Orange `(-1.85,-0.7)` at 2.1 s; Black `(-1.85,0.1)` at 2.5 s | 2/4 | 57 500 | ★★★ | `screenshots/levels/level-12-aiming.png` |
| 13 | High Roost | Three-bird resource pressure; lift then penetrate | Pink `(-1.85,-0.7)` at 2.1 s; Yellow `(-1.85,0.1)` at 1.5 s | 2/3 | 29 500 | ★★★ | `screenshots/levels/level-13-aiming.png` |
| 14 | Twin Forts | Two forts, two different materials; split and bomb | Blue `(-1.4,-0.7)` at 1.1 s; Black `(-2,-0.4)` at 2.1 s | 2/4 | 54 500 | ★★★ | `screenshots/levels/level-14-aiming.png` |
| 15 | Iron Gate | Detached far pig; gate and runner are separate jobs | Black `(-1,-1.3)` at 2.5 s; Orange `(-1.85,-0.7)` at 1.8 s | 2/3 | 30 000 | ★★★ | `screenshots/levels/level-15-aiming.png` |
| 16 | The Nest | Final layered fort; order: crown, shoulders, core | Yellow `(-1.7,-0.4)` at 0.5 s; Blue `(-1.7,-0.4)` at 0.3 s | 2/5 | 68 500 | ★★★ | `screenshots/levels/level-16-aiming.png` |

## Browser verification

Headless Chromium, 1280×800, real pointer drags and real ability clicks:

| Level | Result | Evidence |
| ----- | ------ | -------- |
| 1 Wooden Outpost | Won, 30 500, ★★★, one-shot | `screenshots/l1-aiming.png`, `screenshots/l1-impact.png`, `screenshots/l1-result.png` |
| 3 Glasshouse | Won, 50 000, ★★★, chain ×4 | `screenshots/l3-aiming.png`, `screenshots/l3-action.png`, `screenshots/l3-result.png` |
| 4 Black Powder | Won, 63 000, ★★★, chain ×4 | `screenshots/l4-aiming.png`, `screenshots/l4-action.png`, `screenshots/l4-result.png` |

Console errors and page errors during the pass: **0**.

## Ability browser smoke tests

The four utility birds were also fired in the real page (same build) and checked
for console errors; screenshots are in `screenshots/abilities/`.

| Bird | Browser state after trigger | Screenshot |
| ---- | --------------------------- | ---------- |
| White | Egg drop, 13 000 score, 2 pigs remaining after 0.35 s | `screenshots/abilities/white-egg.png` |
| Green | Boomerang reversed after passing x≈52 | `screenshots/abilities/green-boomerang.png` |
| Orange | Inflated mid-air near x≈20 | `screenshots/abilities/orange-inflate.png` |
| Pink | Bubble lift active at x≈34 | `screenshots/abilities/pink-bubble.png` |

## Mobile / keyboard

| Check | Result |
| ----- | ------ |
| 390×844 menu | Fits, scrolls, cards tappable, EN + 中文; `screenshots/mobile-menu-en.png`, `mobile-menu-zh.png` |
| Mobile gameplay | HUD fits; touch-sized buttons; `screenshots/mobile-gameplay.png` |
| Keyboard | Arrows adjust aim, `Space` launched the bird; state reached `phase: flying` after key press |

## Known limitations

- Browser scripts verify 3 played levels and 4 utility-ability triggers; all 16
  full solutions are verified headlessly, not in a browser session.
- "Second path" descriptions in `DESIGN-PLAYABILITY.md` are design alternatives;
  only the primary path is asserted by the automated test.
- Slow motion is not implemented; the motion toggle covers shake, cloud drift,
  and pulsing, and `prefers-reduced-motion` also disables them.
