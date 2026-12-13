# Very Angry Birds

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Bun](https://img.shields.io/badge/Bun-1.4-000000?logo=bun&logoColor=white)](https://bun.sh/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![planck.js](https://img.shields.io/badge/planck.js-1.5-4B8BBE)](https://piqnt.com/planck.js/)
[![Canvas 2D](https://img.shields.io/badge/Canvas-2D-E34F26)](https://developer.mozilla.org/docs/Web/API/Canvas_API)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Deploy](https://github.com/GoddoNebianU/very-angry-birds/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/GoddoNebianU/very-angry-birds/actions/workflows/deploy-pages.yml)

[简体中文](README.zh-CN.md)

An Angry Birds-style slingshot game built with Canvas 2D, planck.js (a JavaScript port of Box2D 2.x), and Bun. Pull the bird back, let go, and watch wooden beams, ice pillars, and stone columns crack and collapse under real rigid-body collisions — crushing the green pigs hiding inside. Three levels, three bird abilities, a hand-drawn look rendered entirely in code, and no external image or audio assets.

Play in the browser: <https://goddonebianu.github.io/very-angry-birds/>

![Main menu](screenshots/menu.png)

![Aiming at the slingshot](screenshots/aiming.png)

![The structure collapsing](screenshots/impact.png)

## Features

- **English by default, 中文 switch** — the main menu and result screen carry an EN / 中文 toggle. It updates every visible string instantly, persists in `localStorage`, and keeps `document.documentElement.lang` in sync (`en` / `zh-CN`).
- **Honest slingshot feel** — pull distance maps directly to launch speed (`MAX_PULL` 2.05, `SLING_POWER` 10.5); the aim preview and the flight use the same gravity constant.
- **Rigid-body destruction** — fixed 60 Hz stepping; every step reads `post-solve` contact impulses and accumulates damage per material threshold and strength for wood, ice, and stone.
- **Debris keeps colliding** — broken structures spawn spinning debris bodies that can still kill pigs; at most 80 pieces exist at once and each is recycled after 9 seconds.
- **Three birds** — red has no ability; yellow dashes mid-air; black explodes (radius 4.3, falloff by distance). Each bird can trigger once.
- **Crushing counts** — a falling beam or rolling block kills a pig without a direct hit.
- **Score and stars** — 5000 points per pig, plus a 10 000-point bonus for each unused bird; every level has its own three-star thresholds.
- **Persistent progress** — best score, stars, unlocks, mute state, and language live in `localStorage`.
- **Procedural art and audio** — scenery, birds, pigs, HUD, and menus are drawn with Canvas and CSS; sound effects are synthesized live with Web Audio.
- **Complete input paths** — mouse and touch dragging, keyboard aiming, restart, mute, level select, and result dialogs, all with ARIA labels.

## Levels

| # | Name | Structure | Pigs | Birds | 3-star score |
| - | ---- | --------- | ---: | ----- | -----------: |
| 1 | Wooden Outpost | Wooden posts and a beam, ice crate on the right | 2 | Red × 3 | 30 000 |
| 2 | Ice Tower | Ice pillars holding wooden beams, two tiers | 3 | Red, yellow, red, yellow | 36 000 |
| 3 | Stone Fort | Stone columns carry the load, ice and wood on top | 4 | Red, yellow, black, red | 38 000 |

Levels unlock in order; clearing one opens the next.

## Controls

| Input | Action |
| ----- | ------ |
| Drag the bird on the slingshot | Aim and stretch; release to launch |
| Drag empty space | Pan the camera |
| `↑` `↓` | Adjust launch angle |
| `←` `→` | Adjust power |
| `Space` | Launch while aiming; trigger the ability in flight |
| Click the scene | Trigger the ability in flight |
| `R` | Restart the level |
| `M` | Toggle sound |
| `Esc` | Open / close the level menu |

Mouse and touch share the same pointer handlers; the touch grab radius is larger than the mouse radius (2.1 vs 1.25 world units).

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
| Deployment | GitHub Actions → GitHub Pages (`configure-pages`, `upload-pages-artifact`, `deploy-pages`) |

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

The Pages workflow in `.github/workflows/deploy-pages.yml` builds with `bun run build:pages` and deploys `dist/` on every push to `main`, or manually via `workflow_dispatch`.

## Verification

Measured on 2026-12-13 against the current commit:

| Command | Result |
| ------- | ------ |
| `bun run typecheck` | Passes with no diagnostics (tsc 7.0.2) |
| `bun run build` | Passes; 11 modules, entry JS 0.27 MB, CSS 10.29 KB |
| `bun run build:pages` | Passes; Vite 8.4.2, 13 modules, JS 267.76 kB, CSS 10.17 kB |
| Browser smoke test | Headless Chromium at 1280×800: English default, 中文 switch updates menu/HUD/result live and survives reload, level 1 shot scores 6000 and collapses the structure |

Screenshots were captured from the same build in headless Chromium at 1280×800, without compositing or retouching.

## License

[MIT](LICENSE) © 2026 GoddoNebianU
