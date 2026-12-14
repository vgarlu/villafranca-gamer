# Breakwater: Villafranca — MVP & programming handoff

**Target:** one local desktop browser game with two complete, short play loops. **Status:** source implementation and automated tests supplied; real-browser sign-off is still required. This is not a production release or a photorealistic digital twin.

> **Sign-off update (14 December 2026):** the P0–P2 real-browser pass is recorded in [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md). The automated suite now has 57 checks (all passing), the tour quiz blocker and favicon 404 are fixed, and browser sign-off is no longer blocked. The section below is kept as the original handoff baseline.

> **AAA-style visual pass (14 December 2026):** a later art/rendering pass replaced the first-person emitters with local CC BY 4.0 first-person rigs, added a cinematic HDR/bloom/grade pipeline and quality setting, and rebuilt much of the tour's visible art (photoreal Renderpeople avatar, Scenario backpack, photographic PBR town materials, photographic sky and leaf-card canopies). It is recorded in [AAA_PASS_REPORT.md](AAA_PASS_REPORT.md). This is a substantial quality step, not a claim of commercial AAA/Steam parity; the original acceptance gates remain the baseline.

## Give this to the next programming agent

**Change tracking:** keep [CHANGELOG.md](CHANGELOG.md) current. Add every user-visible, data,
asset, test, documentation, performance or packaging change under `Unreleased`, then close the
entry as a dated milestone when a package is delivered.

> Work from the folder containing this file. Continue the existing code; don't scaffold a replacement. Read this document, then [GEOGRAPHY.md](GEOGRAPHY.md), [CULTURE.md](CULTURE.md), [ARENA.md](ARENA.md) and [ACTORS.md](ACTORS.md). Run the baseline below, then do **P0 → P1 → P2** in order. Start with the first failing acceptance check. For a defect, add a failing regression test first, make the smallest fix, rerun the relevant tests and then the whole suite. Do not run a build. Do not add a second arena, network play or production features. Preserve all four languages and attributions. Only mark a browser check passed if you performed it. Return changed files, tests and results, measured performance, remaining blockers and the next uncompleted task.

## 1. Run the exact snapshot

From the extracted project root, use **Node 22** for tests and **Python 3** for the local static server. No npm installation, bundler, online account or API key. Keep the assets alongside the scripts.

```sh
node --test tests/*.test.cjs tests/*.test.js
python3 -m http.server 8137 --bind 127.0.0.1
```

Open [Breakwater](http://127.0.0.1:8137/) or [La Yincana](http://127.0.0.1:8137/yincana.html). Stop the server with Ctrl+C. Use HTTP, not a double-click on HTML: WebGL texture loading from file URLs can fail. If the port is already serving this folder, reuse it. A different port has a different browser storage origin.

### Baseline delivered · 14 December 2026

**51 automated checks passed; 0 failed or skipped.** This includes seeded matches on Mercado, win and loss, overtime, restart, [menu → HUD → pause → resume](tests/ui.test.cjs), navigation to all ten stops, localisation coverage, script references and audio scheduling. [The scene smoke test](tests/scene.test.cjs) loads the actual rig and arena and advances 13 frames with five independent bot skeletons. The renderer, image decoding and browser APIs are test doubles. This does **not** verify the rendered pixels, audible mix, input feel or frame rate. Browser preview was blocked on the final snapshot. The first uncompleted task is **P0.1: local browser smoke test**.

## 2. What the MVP must prove

**A player can finish a match, then learn something specific about the town without leaving the game.** These are two separate modes, not a single map. The visual connection is the red brick, stucco, arches, balconies, tiled roofs and bell tower of the Ribera. Only the cultural tour uses real street and building data. The arena is invented and is not a navigation model of the town.

| Entry | First minute | Completion | Replay |
|---|---|---|---|
| **Play → Start match** | Select bot difficulty and a starting loadout; enter Mercado as one of three players on the cyan team, against three orange bots. Two teammates are bots. | First team to 12 eliminations, or ahead after 90 seconds, wins the round. A tie enters sudden death. Two rounds win the match. | Results show both teams; rematch resets the scores. Returning to the lobby preserves preferences, not an unfinished battle. |
| **Explore Villafranca → Jugar** | Start facing Santa Eufemia. Move toward the marker or follow the route. Within 6 m, inspect, read a clue and choose one of three answers. | A wrong answer permits retry. A correct answer reveals an extra fact and earns one stamp. Collect ten unique stamps, in any order. | Review solved stops on the map, resume a saved tour or explicitly confirm restart. The Breakwater link returns to the lobby. |

**Controls:** both modes use WASD and Shift. In the arena use mouse look or drag/arrow fallback, primary click or F for the fictional emitter, secondary click for focus, Space to jump, C to crouch, R to recharge, 1–3 or wheel to switch, Tab for scores, Esc to pause. In the tour use left/right arrows or drag to turn, M for the map, F to follow or stop, E to inspect, Esc to pause. The active mode defines F; never bind both controllers to the same page.

**Scope boundary:** one arena, three fictional devices (VOLT, ECHO, NOVA), one tour, four locales (Spain Spanish, English, French, German), local saves. No matchmaking, accounts, real-world weapons, mission campaign, paid services, building interiors, unrestricted world streaming or native distribution. The illustrated menus are key art, not a claim about in-engine fidelity.

## 3. Programmer's map

| Files | Ownership and contracts | Invariant |
|---|---|---|
| [index.html](index.html), [ui.js](ui.js), [ui.css](ui.css) | Lobby, preferences, loadout, localised HUD, scoreboard and dialogs. | UI reads state; only the simulation awards points. Do not create a fresh render loop every time a modal opens. |
| [match.js](match.js), [sound.js](sound.js) | `BW_SIM(map, emit)` is separate from `createMatch(canvas,{hud,event})`. Simulation uses 1/120 s steps. The browser driver owns input, time and event dispatch. | Preserve deterministic seeds in tests. Pause freezes the clock and movement. Clear held input on pause, blur and exit. Audio may not prevent play. |
| [arena.js](arena.js), [actors.js](actors.js) | `BW_MAP` is the shared layout. `createArena` owns rendering and asset readiness; `createActors` draws characters, first-person models and effects. | One unit = 1 m. Y up, X/Z ground, yaw 0 points along −Z. Keep visible cover and collision bounds aligned; leave traversable paths between spawns. |
| [yincana.html](yincana.html), [game.js](game.js), [game.css](game.css), [audio.js](audio.js) | Tour state, quiz, map, help, progress and its own original audio. | Do not reset earned stamps on language change. Keep settings and saves separate: `breakwater.prefs.v1` vs `villafranca.rally.v1`. |
| [world.js](world.js), [navigation.js](navigation.js), [map-data.js](map-data.js) | Third-person town, obstacles, route search, map drawing and 2D fallback. | X east, Z south in local metres. Never regenerate the data just to change a clue. Routes are for gameplay, not pedestrian directions. |
| [culture.js](culture.js), [tools/geodata.py](tools/geodata.py) | `VF_STOPS` authored content; `VF_MAP.pois` maps each stable ID to an exterior arrival point. The Python tool is only for a deliberate future data refresh. | One unique ID, one reachable location, one cited source, four language records, three options per language, same zero-based correct index. Preserve IDs across saves. |

**Do not sort localisation columns globally.** Arena copy uses EN / ES / FR / DE; tour copy uses ES / EN / FR / DE. Tour stop stories use language keys. When introducing copy, test all four variants, including German text at narrow widths. Titles and real place names can retain the original spelling.

**Smallest useful debugging loop:** if the game fails before the first frame, inspect the failing asset URL and `createMatch().ready` before changing scene code. If a result is wrong, reproduce the seed in [match tests](tests/match.test.cjs), not by adjusting the HUD. If a tour marker cannot be reached, check its ID and clearance in [geography](tests/geo.test.js) and [navigation](tests/navigation.test.js) before editing the camera. Never fix an unreachable stop by increasing every arrival radius.

## 4. Tour content acceptance sheet

The default sequence below is optional for the player. A marker is the **outdoor approach**, not a claim that a group rehearses or performs at that exact point. Each row is a playable question with a story and an unlock, not an audio recording or a historical quotation.

| ID | Stop | What the player discovers |
|---|---|---|
| `santa` | Iglesia de Santa Eufemia | Read the tower from square stages to an octagonal finish, with a surviving Gothic trace. |
| `atrio` | El Atrio | Distinguish the dawn singing of Los Auroros from the later band music; connect the viewpoint to the river landscape. |
| `bobadilla` | Palacio de los Bobadilla | Look for the large brick façade, balcony supports and arcade. |
| `carmen` | Convento del Carmen | Distinguish the entrance arches from the bell openings and uncover the convent’s musical connection. |
| `fueros` | Plaza de los Fueros | Sort the voices and plucked instruments of the Coro y Rondalla de Villafranca. |
| `castillo` | Mirador del Castillo | Learn about Alesves and the historical fortification, not a present-day intact castle. |
| `plaza` | Plaza de España / Casa Consistorial | Follow La Villafranquesa and distinguish the music accompanying the giants. |
| `portal` | Virgen del Portal | Connect a former town entrance with the church and its Baroque decoration. |
| `cava` | Casa de Cultura | Recognise the singing of the Escuela de Jotas; do not conflate it with the municipal music school. |
| `tren` | Estación de Villafranca de Navarra | End with a local food and pilgrimage clue; the picnic is a game story. |

### Research decisions and traceability

- [Vive Villafranca — Ruta Barroca](https://www.vivevillafranca.es/ruta-barroca) is the primary itinerary for the palace, churches and civic architecture. Use the Ribera's brick cornices, small arches and wrought balconies, not a generic stone medieval town.
- [Tudela Hoy — five essential landmarks](https://www.tudelahoy.com/ribera/que-ver-villafranca-lugares-imprescindibles/20230501215914033947.html) gives a cross-check: Town Hall, Bobadilla, Santa Eufemia, Carmen and Portal. All five belong in the walkthrough. Town Hall is represented by the Plaza de España stop, not an eleventh marker.
- [Expedia — Villafranca](https://www.expedia.com/Villafranca.dx6182205) supports the visitor emphasis on the parish church, convent and railway arrival. It is secondary context, not the source of landmark coordinates.
- [Tripadvisor — Villafranca, Navarra](https://www.tripadvisor.com/Tourism-g1078800-Villafranca_Navarra-Vacations.html) was visible only through a search extract. Its area recommendations include neighbouring towns. Do not put Marcilla Castle or Alfaro attractions inside Villafranca.
- [Municipal monuments](https://www.villafranca.es/conoce-villafranca/monumentos/) and [cultural associations](https://www.villafranca.es/tu-ciudad/organizaciones-y-asociaciones/culturales/) anchor the facts. See [CULTURE.md](CULTURE.md) for per-stop evidence and fictional framing.
- The tour uses **176 OSM paths and 1,468 simplified cadastral footprints** with approximated heights and façades. Google Maps/Earth imagery was not verified or imported. See [GEOGRAPHY.md](GEOGRAPHY.md) for extraction, accuracy and licensing. Keep [OSM attribution](https://www.openstreetmap.org/copyright) and [Gobierno de Navarra / SITNA](https://geoportal.navarra.es/es/inspire) credits visible. Do not copy map tiles, recordings or travel-site photos.

## 5. Ordered work plan and pass criteria

Work top to bottom. The implementation exists; **verify before rewriting**. A failed gate blocks sign-off. Mark each item with evidence, not just a check mark.

### P0 — Boot and one complete match

1. **Clean checkout.** Run the baseline. Confirm every local URL in both HTML files resolves, then load the root over localhost with a fresh profile and WebGL enabled. With no outbound access, the menu, models and textures must still load. If loading fails, show the retry or return path rather than an infinite spinner. Check the console for uncaught errors and missing files.
2. **Lobby to first frame.** Test easy/normal/hard, change language, preview each loadout, equip one and start. Confirm starting selection, visible teammates, readable crosshair, correct team colours and a camera not inside a wall. With pointer lock denied, dragging or arrow keys must still work.
3. **Finish a match.** Exercise movement, jumping, crouch, switching and recharge; check HUD updates, occlusion, elimination, respawn, team score and result. Pause for five seconds; remaining time must not change. Return, replay and exit three times; no duplicate input, audio or timers. Use `tests/match.test.cjs` to reproduce victory, defeat and sudden death instead of waiting for a random tie.

### P1 — Complete and save the cultural route

4. **End-to-end walk.** Use Explore Villafranca. Reach Santa Eufemia manually. Try a wrong answer, then a right one; see exactly one stamp. Choose an out-of-order stop via M, follow it with F and interrupt with movement. Reach the other nine, including the farthest point. Check the completion screen, map review and confirmed restart.
5. **Continuity.** Reload after three stamps; confirm pose, current objective and count. Change language and check saved IDs remain valid. Check unavailable storage leaves the current run playable. With WebGL unavailable only the tour should switch to 2D; the arena must provide a clear error and exit.
6. **Local review.** Compare the five architectural anchors with the supplied sources. Ask a Villafranca reviewer to confirm names, approach points and music references before public use. No implied endorsement by the municipality or any ensemble.

### P2 — Quality, performance and release decision

7. **Accessibility and localisation.** Check EN, ES, FR and DE in menus, instructions, quiz, wrong answer, reward and end states. Check keyboard focus, Esc, visible labels, contrast, mute and master volume. Inspect desktop at 1366×768 and 1920×1080; inspect the tour and touch controls at 390×844. Do not promise mobile performance without device testing.
8. **Measure, don't infer.** Log OS, browser, GPU, resolution and sample length. At 1080p target median ≥55 fps and 95th-percentile frame time ≤33 ms during a 60 s match after warm-up. Check a dense tour view too. These are targets, not measured results. If slow, profile draw calls, pixel ratio, shadow resolution and transparent effects first. Never change the simulation step to hide render cost.
9. **Attribution and packaging.** Preserve [actor credits](ACTORS.md), [environment credits](ARENA.md), [Three.js licence](vendor/three.LICENSE), the three font licences in `assets/`, and both map credits. Run the baseline from the extracted package, not only from the original workspace.

**Definition of done:** P0–P2 have recorded outcomes, both loops can be finished without external services, no critical crashes or inaccessible controls remain, and any quality target not met has a documented owner and reproduction. Defer photogrammetry, bespoke facial animation, additional landmarks, licensed performances and multiplayer to separate funded milestones.

### Evidence to return

```text
Environment / device / resolution:
Automated checks (command, passed/failed):
P0 match: loadout, round score, result, pause, rematch:
P1 tour: visited IDs, reload count, language, finish, restart:
P2: locales, audio, keyboard/touch, median fps / p95 ms, credits:
Defects: severity | steps | expected | actual | file | regression test
Changes made / unfinished items / next smallest task:
```
