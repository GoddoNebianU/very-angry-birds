# DESIGN-PLAYABILITY — Very Angry Birds

Design target: a real Angry Birds-style game, not a reskin. Eight birds whose
abilities all change the simulation, sixteen levels with authored structures and
pig pockets, a four-chapter curve, and a meta layer that survives a reload.

Primary paths below are machine-verified by `tests/playability.test.ts`
(headless planck.js, no rendering). Secondary paths are design targets that use
the same geometry and abilities; they are not part of the pass gate, but they
share the same physics rules.

---

## 1. Bird roster

Every bird is a rigid body with its own radius and density (`src/types.ts`).
Every ability is a one-shot, physically implemented state change in
`src/world.ts::useAbility`. Nothing is a colour swap.

| Bird | Ability & physics implementation | Trigger window | Cost | Best against | Countered by | Good with |
| --- | --- | --- | --- | --- | --- | --- |
| **Red** (red) | No ability. `r 0.42`, density `2.6`, highest reliable momentum per hit. | — | — | Exposed wood/ice posts, rolling clean-up | Stone faces, high roofs | Yellow/Black opening a hole first |
| **Chuck** (yellow) | Dash: current velocity direction is re-normalised and set to `max(24, 1.55×speed)` with a small lift; angular velocity zeroed. Faster body, `r 0.34`, density `2.05`. | After the arc peaks, before the wall | One dash | Long gaps, thin wood posts, low roofs | Stone columns, steep drops | Blue clearing ice, Red following the fall |
| **Bomb** (black) | Detonate: 4.3-unit radial impulse plus damage — ice 125, wood 100, stone 44 at centre, linear falloff. Bird body is removed. `r 0.46`, density `3.2`. | Just before contact, inside the frame | One bomb | Stone frames, clustered pigs, bridge piers | Long spans, pigs beyond 4.3 units | Orange opening a gap, Blue shattering roofs |
| **The Blues** (blue) | Split: two extra bodies spawn at ±0.23 rad with the lead's speed; all three keep flying. `r 0.30`, density `1.8`. | Early over a wide structure | One split (three bodies) | Ice roofs, exposed wide plates, two towers | Stone walls, single narrow pocket | White egg on a covered pig, Black finishing stone |
| **Matilda** (white) | Egg drop: a fused egg body is launched downward/forward, explodes (radius 3.0) on impact or after 3.2 s; the bird rebounds upward. `r 0.44`, density `2.4`. | Above a roof, not at ground level | One egg | Covered pigs, roof pockets, vertical stacks | Wide open ground, pigs beyond blast | Blue splitting the crown, Black on the base |
| **Hal** (green) | Boomerang: horizontal velocity is reversed (×1.28) with a lift impulse; the bird returns through the frame from behind. `r 0.36`, density `1.9`. | After passing the target, above the wall | One reversal | Back-side pigs, open right walls, corridors | Pigs in front of a solid wall, low ceilings | Yellow over the wall, Orange wedging the door |
| **Bubbles** (orange) | Inflate: the circular fixture is destroyed and rebuilt at radius `0.78` with lower density; a 1.65-unit radial shove pushes nearby bodies apart. `r 0.36 → 0.78`. | Inside a gap or under a beam | One inflation | Narrow gates, wooden ribs, stacked crates | Wide halls, stone slabs it cannot reach | Blue/White using the new gap |
| **Stella** (pink) | Bubble: gravity scale `0`, damping `0.5`, velocity damped to 30 % horizontal and at least `4.2` upward for 1.4 s; gravity and damping restore on pop. `r 0.34`, density `1.7`. | Under/over a tall wall, before the roof line | One lift | Tall towers, stone shoulders, over-the-top drops | Low structures, wide gaps where lift is wasted | Yellow/White striking the exposed crown |

**Counter relationships that matter**

- Ice is fragile but light: one blue shard or a yellow dash is enough; stone
  ignores small impacts and needs a bomb, a fall, or a long lever.
- A bomb that detonates in open air is mostly impulse; a bomb inside a frame
  converts its mass into a collapse.
- Hal's return pass is the only reliable way to reach a pig whose front is a
  solid stone wall.
- Stella buys height but keeps little horizontal speed; she is a delivery
  platform for the next bird, not a demolition tool by herself.
- Orange is the only bird that pushes without damaging; it changes geometry for
  the next shot.

---

## 2. Level framework

Each level has a one-sentence **fun hypothesis**, an intended solution, at least
two viable lines, a named failure mode, and three star thresholds. "Shots" is the
intended number of launches; the roster may contain spare birds for recovery.
Scores/★ are the automated result of the intended line (including the unused-bird
bonus).

### Chapter 1 — First Flight (teach one verb per level)

| # | Level | Fun hypothesis | Intended solution | Second path | Typical failure | Stars (1/2/3) | Auto result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Wooden Outpost | One low red shot should make the roof do the killing. | Red, pull `(-1.4,-0.55)`, hit the near post. | High red onto the roof: crush the top pig, then a second red rolls the base. | Aiming at the roof instead of the post; the roof absorbs it. | 12k / 20k / 29k | 1 shot, 30 500, ★★★ |
| 2 | Twin Beams | Dash makes a small bird behave like a wrecking ball. | Yellow dash `(-1.7,-0.55)` at 1.1 s into the near tower; Red `(-1.2,-0.7)` finishes. | Red opens the near tower, yellow dash carries the fall into the far tower. | Dashing too early (arc too high) or too late (already bounced). | 15k / 26k / 37k | 2 shots, 39 500, ★★★ |
| 3 | Glasshouse | One split can cover two roofs, but only over ice. | Blue split `(-1.85,-0.7)` at 0.7 s over the ice span. | Red cracks the front ice post, then blues split the interior. | Splitting at ground level; the shards hit the base, not the pigs. | 18k / 32k / 48k | 1 shot, 50 000, ★★★ |
| 4 | Black Powder | A bomb inside a stone frame turns the frame into the weapon. | Black `(-1.7,-0.7)`, detonate at 1.5 s inside the frame. | Red/ice side first, then bomb the exposed crown. | Detonating on contact outside the frame; stone eats the blast. | 20k / 38k / 60k | 1 shot, 63 000, ★★★ |

### Chapter 2 — Frozen Ridge (introduce the four utility birds)

| # | Level | Fun hypothesis | Intended solution | Second path | Typical failure | Stars (1/2/3) | Auto result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 5 | Iceberg Pass | An egg is a depth charge: it kills what the roof protects. | White `(-2,0.1)`, drop at 1.5 s into the left pocket; the chain reaches the right tower. | Blue splits both roofs, then white eggs the surviving pocket. | Dropping at ground level; the egg explodes against dirt. | 18k / 31k / 45k | 1 shot, 46 500, ★★★ |
| 6 | Over the Wall | Hal's return pass is the only attack the wall cannot block. | Green high arc `(-1.78,-1.0)`, reverse at 3.05 s beyond the wall. | Yellow clears the wall posts, then Hal loops through the exposed pigs. | Reversing too early (still over the wall) or too late (past the pigs). | 19k / 32k / 47k | 1 shot, 49 500, ★★★ |
| 7 | Tight Squeeze | Inflating inside a gate converts both doorposts into falling debris. | Orange `(-1.4,-0.9)` inflate at 0.5 s in the gate; Blue `(-2,-0.4)` split at 0.9 s on the crown. | Blue clears the ice crown, then orange wedges the empty gate. | Inflating outside the gate; only one wall moves. | 16k / 27k / 38k | 2 shots, 39 500, ★★★ |
| 8 | Skyhook | A bubble is a delivery elevator for the next impact. | Pink `(-1.55,-0.9)`, pop at 1.8 s over the crown and drop on it. | Black opens the base, white drops an egg on the high pocket. | Popping too low; the bird drifts past the tower. | 18k / 30k / 45k | 1 shot, 47 500, ★★★ |

### Chapter 3 — The Quarry (reverse the usual angle, then combine)

| # | Level | Fun hypothesis | Intended solution | Second path | Typical failure | Stars (1/2/3) | Auto result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 9 | Stone Bridge | The span is strong; its piers are not. | Black `(-1.7,-0.7)`, detonate at 1.5 s at the near pier. | Yellow clears the ice approach, blue splits the exposed deck pigs. | Bombing the middle of the span; it flexes instead of folding. | 22k / 40k / 60k | 1 shot, 62 500, ★★★ |
| 10 | The Back Door | The front is a lie; the right side is the entrance. | Green `(-1.7,-0.9)` loop at 2.5 s through the open side; Orange `(-1.7,-0.7)` wedges the roof at 1.1 s. | Orange pushes the roof up from below, then a red shot collects the exposed pigs. | Spending shots on the stone front. | 17k / 29k / 42k | 2 shots, 43 500, ★★★ |
| 11 | Split Decision | One split can threaten two towers, but you still need a finisher. | Blue `(-1.55,-0.9)` split at 1.1 s; White `(-2,-0.25)` egg at 0.9 s into the left pocket. | White eggs both roofs, Hal loops the right tower. | Splitting between the towers too low; the shards hit the gap. | 19k / 33k / 46k | 2 shots, 48 500, ★★★ |
| 12 | Fault Line | Every material layer asks for a different bird. | Orange `(-1.85,-0.7)` inflate at 2.1 s on the stone–wood seam; Black `(-1.85,0.1)` detonate at 2.5 s. | Black bombs the stone feet, pink floats onto the ice crown, yellow finishes. | Using the bomb first on stone; the wood above survives. | 21k / 38k / 54k | 2 shots, 57 500, ★★★ |

### Chapter 4 — The Aviary (resource pressure: fewer birds, taller forts)

| # | Level | Fun hypothesis | Intended solution | Second path | Typical failure | Stars (1/2/3) | Auto result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 13 | High Roost | Height is a resource; Stella buys it and the next bird spends it. | Pink `(-1.85,-0.7)` lift at 2.1 s; Yellow `(-1.85,0.1)` dash at 1.5 s through the exposed middle. | White eggs the crown, yellow dashes the base, pink only if the tower survives. | Wasting the first launch on the base. | 11k / 19k / 28k | 2 shots, 29 500, ★★★ |
| 14 | Twin Forts | Two forts, one roster; every launch must threaten a whole fort. | Blue `(-1.4,-0.7)` split at 1.1 s across both roofs; Black `(-2,-0.4)` at 2.1 s folds the stone foot. | Black opens the left stone, Hal loops the right side, red cleans up. | Alternating forts without finishing either. | 21k / 37k / 52k | 2 shots, 54 500, ★★★ |
| 15 | Iron Gate | The gate is a door; the far pig is a separate job. | Black `(-1,-1.3)` arc at 2.5 s onto the lintel; Orange `(-1.85,-0.7)` at 1.8 s inflates the doorway and reaches the far pig. | Orange wedges the doorway first, yellow dashes the exposed far pig, black finishes the lintel. | Assuming the gate collapse can reach the detached right pocket. | 12k / 21k / 29k | 2 shots, 30 000, ★★★ |
| 16 | The Nest | The final fort has no spare bird; order matters more than force. | Yellow `(-1.7,-0.4)` dash at 0.5 s peels the crown; Blue `(-1.7,-0.4)` split at 0.3 s collapses the shoulders into the core. | White eggs the centre, Hal loops the back, Black bombs whatever stands. | Using the bomb before the crown is open. | 25k / 44k / 65k | 2 shots, 68 500, ★★★ |

---

## 3. Difficulty curve

**Chapter 1 (levels 1–4).** One new verb per level, generous rosters (3–4
birds), three pigs or fewer per pocket, wood and ice before stone. A player who
understands "pull back, release, tap in flight" can clear every level; three
stars demand the intended post/roof/inside-frame hit rather than a random body
shot.

**Chapter 2 (5–8).** Each level introduces one utility bird (egg, loop, inflate,
bubble) and combines it with an existing verb. Structures get vertical and
thin-walled; pigs move behind roofs and under spans. The roster stays at 3–4
birds, so a missed ability still leaves recovery shots.

**Chapter 3 (9–12).** Reversals: the obvious front is stone, the support is
under the span, the door is on the right, and the weak point is a seam. Every
level has at least two independent pig pockets, so one lucky blast cannot clear
the board. Rosters stay at 4 birds; the pressure is geometry, not HP.

**Chapter 4 (13–16).** Resource pressure. High Roost has 3 birds for 3 pigs;
Iron Gate has a detached far pig; The Nest has five birds for five pigs and
requires a specific order. Nothing gets extra HP; later forts simply have more
distance, more stone, and fewer spare launches.

The automated primary paths use 1–2 birds per level even though rosters are
larger. That is the intended skill ceiling: 3 stars means finding the efficient
line, 1–2 stars means clearing with spare birds and a messy collapse.

---

## 4. Meta systems

- **Level select** — 16 cards grouped by chapter, numbered, named, with best
  score, star row, and formation dots. Locked cards are disabled and labelled.
- **Stars and unlock** — stars are per-level best (never downgraded); progress
  is stored in `localStorage` under `vab:progress`. Clearing level *n* unlocks
  *n+1*. Clearing a level shows the best score and adds "New best!" when
  applicable.
- **Formation** — each level has a fixed, authored bird queue shown in the HUD
  and on the card. There is no pre-level picker; the puzzle is the formation.
  The menu carries a full eight-bird roster with ability and timing, so the
  player can learn the tool set without a separate tutorial screen.
- **Retry** — `R` restarts at any time, including during the result screen; the
  result dialog also has "Try again". Failure resolves in under a second of
  input opportunity before the dialog.
- **Persistence** — best score, stars, language (`vab:lang`), mute
  (`vab:muted`), and motion preference (`vab:motion`) survive reload.
- **Language** — English is the default; `中文` switches every string, level
  name, ability description, and `document.documentElement.lang` immediately and
  persists. All dialogs keep English fallbacks in the markup.

---

## 5. Feedback and feel

| Moment | Feedback |
| --- | --- |
| Impact | Material-specific WebAudio hit (ice high-pass, wood band-pass, stone low-pass), dust/debris particles, camera shake above an impulse threshold (shake disabled by the motion toggle / reduced-motion). |
| Block break | Material-coloured chunks, smoke, sound layer, floating `+500` score. |
| Pig death | Green burst + ring, pig-death sound, shake, floating `+5000` (plus chain bonus). |
| Combo | A second pig within 1.4 s adds `+1500` per chain step (capped `+6000`), a `COMBO ×N` popup, a ring, and a rising combo tone. |
| Ability | Unique particle burst colour and synthesized sound per bird; a pulsing ring marks a bird whose ability is still available. |
| Aim | Trajectory preview uses the same gravity as flight; a power bar fills with pull distance. |
| Ability prompt | HUD hint names the bird's action and shows `Space` / tap; hidden once used. |
| Win | Win jingle, star row, score/best, unused-bird bonus, best chain, one-shot badge, next-level button. |
| Lose | Low two-tone sting, tip from the level's own design note, straight back to retry. |
| Motion preference | Menu button toggles shake/cloud drift/pulsing; `prefers-reduced-motion` also disables them. Slow motion is intentionally not used — this game is about reading the arc and the frame, and a time warp would obscure the trajectory. |

Score rules: 5 000 per pig, 500 per block, 10 000 per unused bird, chain bonuses
on pigs. All floating numbers are capped (`texts` ≤ 14), particles are capped at
540 and debris at 80 with a 9 s recycle, so a long collapse cannot grow without
bound.

---

## 6. Playability acceptance criteria

1. **First 30 seconds.** Level 1 starts with the drag hint; the first launch is
   one drag and release. Level 2 introduces the dash prompt; level 3 introduces
   the split prompt. No menu is required to understand the slingshot.
2. **Three stars require technique.** Each threshold is at or below the verified
   intended line and above a sloppy "spend every bird" clear; the intended line
   uses 1–2 of 3–5 birds and a specific ability timing.
3. **No unsolvable level.** `tests/playability.test.ts` fires the designed shots
   at all 16 levels in a headless planck.js world and asserts every pig is dead
   and three stars are reached. Failing levels were retuned, never given weaker
   assertions.
4. **No stuck or silent state.** Levels are stable at rest (a 10-second no-input
   settlement kills no pigs on any level except by deliberate geometry, and that
   case was removed). Every shot ends by settling, leaving the world, or a 13 s
   timeout; the level then advances or resolves. The result dialog always offers
   retry, level select, and next when available.
5. **No console errors.** Browser playthrough of levels 1, 3, and 4 in headless
   Chromium produced zero console errors or page errors.
6. **Mobile.** 390×844 viewport: HUD fits, menu scrolls, cards remain tappable,
   drag/touch uses a larger grab radius, and the Chinese toggle is visible.
7. **Keyboard.** Arrows adjust aim/power, `Space` launches and triggers the
   ability, `R` restarts, `M` mutes, `Esc` opens level select. Verified in the
   mobile browser pass.

---

## 7. Verification map

| Check | Command / artifact |
| --- | --- |
| Types | `bun run typecheck` |
| Production bundle | `bun run build` |
| Headless solutions + ability smoke tests | `bun test` (`tests/playability.test.ts`) |
| Per-level printout | `bun run simulate` |
| Browser playthrough | Playwright Chromium, 1280×800 and 390×844, screenshots in `screenshots/` |
 | Screenshots | `menu-playability.png`, `level-select.png`, `l1-*`, `l3-*`, `l4-*`, `mobile-menu-en.png`, `mobile-menu-zh.png`, `mobile-gameplay.png` |
 | Per-level layout captures | `screenshots/levels/level-01-aiming.png` … `level-16-aiming.png` (1280×800) |
 | Ability captures | `screenshots/abilities/white-egg.png`, `green-boomerang.png`, `orange-inflate.png`, `pink-bubble.png` |
 | Measured per-level report | `PLAYABILITY-REPORT.md` |

Known limitation: the browser walkthrough intentionally plays the three robust
one-shot lines (1, 3, 4); the multi-shot lines for levels 2, 5–16 are covered by
the headless physics test rather than a scripted browser run. The headless test
uses the exact same `GameWorld` class, constants, and ability code as the page.
