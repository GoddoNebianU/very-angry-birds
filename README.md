# Very Angry Birds

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![planck.js](https://img.shields.io/badge/planck.js-1.5-4B8BBE)](https://piqnt.com/planck.js/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26?logo=canvas&logoColor=white)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Deploy](https://github.com/GoddoNebianU/very-angry-birds/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/GoddoNebianU/very-angry-birds/actions/workflows/deploy-pages.yml)

[简体中文](README.zh-CN.md) · [Design and playability spec](DESIGN-PLAYABILITY.md) · [Measured playability report](PLAYABILITY-REPORT.md)

An Angry Birds-style slingshot game built with Canvas 2D, planck.js (a JavaScript
port of Box2D 2.x), and Bun. Pull the bird back, release, and trigger the right
ability at the right moment while wood beams, ice pillars, and stone columns
collapse under real rigid-body collisions.

**Eight birds, sixteen authored levels, four chapters.** Every ability changes
the simulation: dash, bomb, split, egg drop, boomerang, inflate, bubble, plus Red
as the honest baseline. All art is drawn with Canvas; all sound is synthesized
with Web Audio.

Play in the browser: <https://goddonebianu.github.io/very-angry-birds/>

![Menu](screenshots/menu-playability.png)

![Level select](screenshots/level-select.png)

![A shot landing on the Black Powder fort](screenshots/l4-action.png)

## Features

- **Eight distinct abilities, all physical** — Chuck's dash rewrites velocity,
  Bomb's blast applies impulses and material damage, the Blues spawn two extra
  bodies, Matilda drops a fused egg body that rebounds her upward, Hal reverses
  course with lift, Bubbles rebuilds her fixture at double radius and shoves the
  frame, and Stella floats with zero gravity for 1.4 s before dropping.
- **Sixteen hand-built levels in four chapters** — teach (1–4), combine (5–8),
  reverse (9–12), mastery under resource pressure (13–16). Every level has an
  authored pig layout, bird queue, star thresholds, hint, and failure tip.
- **Designed solutions are machine-verified** — a headless physics harness fires
  the intended shots at all 16 levels and asserts every pig is dead, using the
  same `GameWorld` as the page.
- **Combo scoring** — 5 000 per pig, extra 1 500 per chained pig within 1.4 s
  (capped), 500 per broken block, and 10 000 per unused bird.
- **Honest slingshot feel** — pull distance maps directly to launch speed
  (`MAX_PULL` 2.05, `SLING_POWER` 10.5); preview and flight use the same gravity.
- **Rigid-body destruction** — fixed 60 Hz stepping, per-material damage
  thresholds, spinning debris that still kills, 80-piece debris cap with 9 s
  recycling.
- **Feedback with a motion switch** — material-specific synthesized impacts,
  break bursts, score popups, combo rings, screen shake, win/loss stings, and a
  menu toggle that disables shake/drift/pulsing (also honours
  `prefers-reduced-motion`).
- **Meta layer** — chaptered level select, stars, best scores, sequential unlock,
  fixed formations with a full bird roster, one-shot badge, and progress in
  `localStorage`.
- **English default, 中文 switch** — every level name, ability description, HUD
  string, and dialog updates instantly and persists; `lang` stays in sync.
- **Complete input paths** — mouse and touch dragging, keyboard aiming, ability
  tap/click/`Space`, restart, mute, level select, and result dialogs, all with
  ARIA labels.

## Birds

| Bird | Ability | Best used |
| --- | --- | --- |
| Red | None — heavy baseline | Exposed posts, clean-up |
| Chuck (yellow) | Dash along the current flight line | After the arc peaks, before the wall |
| Bomb (black) | 4.3-unit blast, strongest versus stone | Inside a frame, just before contact |
| The Blues (blue) | Split into three bodies | Early over wide ice roofs |
| Matilda (white) | Fused egg drops and explodes; she rebounds | Above a covered pig |
| Hal (green) | Reverses course with lift | After passing a wall, to hit from behind |
| Bubbles (orange) | Inflates and shoves the frame apart | Inside a narrow gate |
| Stella (pink) | Zero-gravity bubble lift for 1.4 s | Under/over a tall tower |

## Chapters and levels

| Ch | Level | Pigs | Birds | 3-star |
| -: | ----- | ---: | ----- | -----: |
| 1 | 01 Wooden Outpost | 2 | Red ×3 | 29 000 |
| 1 | 02 Twin Beams | 3 | Yellow, Red ×3 | 37 000 |
| 1 | 03 Glasshouse | 4 | Blue, Red ×2 | 48 000 |
| 1 | 04 Black Powder | 4 | Black, Red ×3 | 60 000 |
| 2 | 05 Iceberg Pass | 4 | White, Blue, Red | 45 000 |
| 2 | 06 Over the Wall | 3 | Green, Yellow, Red ×2 | 47 000 |
| 2 | 07 Tight Squeeze | 3 | Orange, Blue, Red ×2 | 38 000 |
| 2 | 08 Skyhook | 3 | Pink, White, Black, Red | 45 000 |
| 3 | 09 Stone Bridge | 4 | Black, Yellow, Blue, Red | 60 000 |
| 3 | 10 The Back Door | 4 | Green, Orange, Red ×2 | 42 000 |
| 3 | 11 Split Decision | 4 | Blue, White, Green, Red | 46 000 |
| 3 | 12 Fault Line | 5 | Orange, Black, Pink, Red | 54 000 |
| 4 | 13 High Roost | 3 | Pink, Yellow, White | 28 000 |
| 4 | 14 Twin Forts | 5 | Blue, Black, Green, Red | 52 000 |
| 4 | 15 Iron Gate | 3 | Black, Orange, Yellow | 29 000 |
| 4 | 16 The Nest | 5 | Yellow, Blue, White, Green, Black | 65 000 |

Levels unlock in order. Per-level fun hypothesis, intended shots, second paths,
failure modes, and star reasoning are in
[DESIGN-PLAYABILITY.md](DESIGN-PLAYABILITY.md).

## Controls

| Input | Action |
| ----- | ------ |
| Drag the bird on the slingshot | Aim and stretch; release to launch |
| Drag empty space | Pan the camera |
| `↑` `↓` | Adjust launch angle |
| `←` `→` | Adjust power |
| `Space` | Launch while aiming; trigger the ability in flight |
| Click / tap the scene | Trigger the ability in flight |
| `R` | Restart the level (also on the result screen) |
| `M` | Toggle sound |
| `Esc` | Open / close the level select |

Mouse and touch share the same pointer handlers; the touch grab radius is larger
than the mouse radius (2.1 vs 1.25 world units).

## Tech stack

| Layer | Choice |
| ----- | ------ |
| Runtime and dev server | [Bun](https://bun.sh) 1.4 (`Bun.serve`, HTML entry bundling) |
| Language | TypeScript 7 (`strict`) |
| Physics | [planck.js](https://piqnt.com/planck.js/) 1.5.1 (Box2D 2.x port) |
| Rendering | Canvas 2D, all graphics drawn procedurally |
| Audio | Web Audio API, synthesized at runtime |
| Styling | Plain CSS, no framework |
| Persistence | `localStorage` |
| Pages build | Vite 8.4.2 with `base: "./"` |
| Deployment | GitHub Actions → GitHub Pages |

## Quick start

Requires **Bun 1.4+**.

```bash
bun install
bun run dev
```

Open <http://localhost:5187>. Override the port with `PORT`:

```bash
PORT=5199 bun run dev
```

Build the static site:

```bash
bun run build        # Bun build; output in dist/, suitable for any static host
bun run build:pages  # Vite build with relative asset paths, used by GitHub Pages
bun run start        # Bun dev server (same as dev)
```

## Verification

Measured on 2026-12-13 against the current working tree:

| Command | Result |
| ------- | ------ |
| `bun run typecheck` | Passes with no diagnostics (src, tests, and scripts) |
| `bun run build` | Passes |
| `bun test` | 19 pass, 0 fail: 16 designed level solutions + 8-bird roster/ability tests |
| `bun run simulate` | 16/16 levels WIN, every designed line reaches ★★★ |
| Browser playthrough | Headless Chromium 1280×800: levels 1, 3, and 4 played with real drag + ability clicks, all won, zero console/page errors |
| Mobile | 390×844: menu fits and scrolls, touch-sized controls, Chinese switch verified |
| Keyboard | Arrows aim, `Space` launches, verified in the mobile viewport |

Automated per-level results (intended line, score includes unused-bird bonus):

| Level | Shots | Score | Stars |
| ----- | ----: | ----: | :---: |
| Wooden Outpost | 1 | 30 500 | ★★★ |
| Twin Beams | 2 | 39 500 | ★★★ |
| Glasshouse | 1 | 50 000 | ★★★ |
| Black Powder | 1 | 63 000 | ★★★ |
| Iceberg Pass | 1 | 46 500 | ★★★ |
| Over the Wall | 1 | 49 500 | ★★★ |
| Tight Squeeze | 2 | 39 500 | ★★★ |
| Skyhook | 1 | 47 500 | ★★★ |
| Stone Bridge | 1 | 62 500 | ★★★ |
| The Back Door | 2 | 43 500 | ★★★ |
| Split Decision | 2 | 48 500 | ★★★ |
| Fault Line | 2 | 57 500 | ★★★ |
| High Roost | 2 | 29 500 | ★★★ |
| Twin Forts | 2 | 54 500 | ★★★ |
| Iron Gate | 2 | 30 000 | ★★★ |
| The Nest | 2 | 68 500 | ★★★ |

Screenshots were captured from the same build in headless Chromium without
compositing or retouching. See `screenshots/`.

## Known limitations

- The scripted browser pass covers three robust one-shot lines; the multi-shot
  lines for levels 2 and 5–16 are verified by the headless physics test, which
  runs the exact same world and ability code.
- The background art is cached per level (`terrainLevel`), so two levels that
  shared an id would reuse scenery; ids are unique by test.
- Slow motion is deliberately omitted; the motion toggle only controls shake,
  drift, and pulsing. This keeps the trajectory readable.

## License

[MIT](LICENSE) © 2026 GoddoNebianU
