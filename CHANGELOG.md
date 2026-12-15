# Changelog

All notable changes to **Breakwater: Villafranca** are recorded here. The project does not yet
use semantic version numbers, so entries are identified by date and milestone, newest first.
Dates are the project's working date (America/Los_Angeles). Test counts are for the Node suite
(`node --test tests/*.test.cjs tests/*.test.js`); browser evidence lives in the reports and
`artifacts/logs/`.

See [MVP.md](MVP.md) for the handoff rules and [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md)
and [AAA_PASS_REPORT.md](AAA_PASS_REPORT.md) for the detailed verification records.

## Unreleased

### Added

- Deployed at https://villafranca-gamer.garlu.dev (OVH VPS: nginx on 127.0.0.1:8083 behind
  the Caddy L4 SNI route; GitHub backup at vgarlu/villafranca-gamer). Chrome verified over
  live HTTPS: both game modes boot with zero console errors.
- Recorded CC0 single-shot samples (`assets/audio/shots/`, already shipped) are now the
  primary arena shot layer: decoded once on match start via `root.fetch` + `decodeAudioData`,
  pitch-jittered per shot, routed through the existing positional tail (HRTF panner, distance
  low-pass, echo, procedural room). The six-oscillator synth profiles remain the fallback when
  fetch/decode is unavailable (e.g. `file://`). Regression test in `tests/match-sound.test.cjs`.
- Arena teardown: `createArena().dispose()` now releases geometries, materials and their maps,
  the sky/environment texture, the post pipeline and the GL context (`match.js:597` already
  called it; the hook existed without an implementation).
- `createActors().dispose()` no longer destroys the cached suit template's geometry/materials
  (tagged `bwShared` at parse) and frees per-match canvas textures (tagged `bwDisposable`).
- `createWorld().dispose()` now also releases the procedural runner, quest markers, horizon
  and sky meshes the previous teardown left behind.

### Changed

- Navigation grid: the building-proximity penalty only penalises default open ground (16→22)
  instead of clobbering street cells (10→22), so routes favour the mapped streets as the module
  header promises. A* no longer cuts corners between two blocked cells. `VF_NAV.grid` exposes
  the built grid for tests. Regression tests in `tests/navigation.test.js`.
- Tour: a finished run no longer turns Play/Resume into an unconfirmed progress wipe — Play
  routes to the confirm panel and the label reads "New game". After solving a stop the next
  target continues from the player's chosen order (wrapping around) instead of snapping back
  to the canonical first unvisited stop. Arrow and auto-runner share one `nextWaypoint` helper.
- Tour audio: muting now stops the looping wind bed and re-enabling reuses one bus, so repeated
  toggles stop accumulating live nodes. Regression test in `tests/tour.test.cjs`.
- Arena audio: the listener pose is written with `setTargetAtTime` (no HRTF zipper noise),
  footsteps stay dry (echo/room taps are shot-only), pausing suspends the AudioContext, and an
  audio-layer error logs a warning and can re-arm instead of silently muting for the session.
- Semi-auto input: a queued click survives cooldown/reload/swap and fires on the first
  available tick; held automatic fire keeps the old drop-on-cooldown behaviour (seeded match
  tests unchanged). Tab no longer moves focus into the inert battle DOM during a round break.
- Lobby prefs are coerced and clamped after load, so a corrupted `breakwater.prefs.v1`
  degrades to defaults instead of crashing init or handing NaN to WebAudio. Regression test
  in `tests/ui.test.cjs`.
- Tour renderer: horizon/cloud prisms share one material (6→1), the hidden procedural runner
  skips ~50 per-frame limb updates, telemetry stores raw floats (no two per-frame string
  allocations), `arena.js` gives failed textures a 1×1 placeholder instead of an imageless
  (black, warning-spamming) texture, the viewmodel environment refreshes per frame (IBL
  actually arrives), and `BW_WEAPON_MODEL` rejects out-of-range indices.
- Accessibility: focus ring on the tour dialogs and the language picker restored (`outline:none`
  removed, `:focus-within` outline added), lettering SVG hidden from assistive tech, `vh`
  fallback before `dvh`, focus moves to the HUD on entering the tour, quiz hotkeys tolerate
  fewer than three choices, and a failed fullscreen request no longer permanently hides the
  button.

### Fixed

- `tests/ui.test.cjs`, `tests/match.test.cjs` extended (regressions above); suite is
  **75/75** on Node 22 (was 68/68 at the last milestone).

### Deferred (reviewed, not adopted)

- `masonry()` startup cost (~24k fillRect) and synchronous quarter builds: visual-identity
  decisions, need an art-comparison pass before touching.
- Landmark geometry hardcoded against `pois` coordinates: requires a data-refresh assertion,
  tied to the geodata procedure.
- Stalemate reserve refill grants a magazine indefinitely (documented sim guard): behaviour
  change would move seeded match outcomes; needs a deliberate design pass.

## 2026-12-14 — Map identity metadata

### Added

- Offline place identity block `window.VF_MAP.place` in [map-data.js](map-data.js), generated from
  `PLACE` in [tools/geodata.py](tools/geodata.py):
  - village point `42.2774311, −1.7471458`, `place=village` — OpenStreetMap node
    [5293442742](https://www.openstreetmap.org/node/5293442742);
  - Plus Code [8CJW77G3+X4](https://plus.codes/8CJW77G3+X4), verified by decoding to
    `42.2774375, −1.7471875` and re-encoding the OSM node;
  - GeoNames [6359801](https://www.geonames.org/6359801) and Wikidata
    [Q1912688](https://www.wikidata.org/wiki/Q1912688), recorded as municipality-level keys.
- `tests/geo.test.js` assertions for the place metadata.
- [GEOGRAPHY.md](GEOGRAPHY.md) section **Place identity (API and lookup keys)** with identifiers,
  endpoints and the village/municipality distinction.
- `CHANGELOG.md` (this file) and its maintenance rule in the handoff instructions.

### Changed

- `map-data.js` regenerated from the existing OSM/SITNA extracts; the only data difference is
  the new `place` field. Roads (176) and buildings (1,468) are unchanged.
- Documented the source-data distinction: the OSM node and Plus Code locate the **village
  centre**; GeoNames `6359801` (`ADM3`) and Wikidata `Q1912688` are **municipality** records whose
  representative points differ and fall outside the village-scale extract.
- [AAA_PASS_REPORT.md](AAA_PASS_REPORT.md) extended with a map-identity addendum.

### Verification

- Node v22.24.0 and v24.21.0: **68/68** tests pass.
- `p0_boot` clean: 0 external requests, 0 errors on both pages.
- Live Chrome load of `yincana.html`: `VF_MAP.place` present, 0 console/page errors.

## 2026-12-14 — AAA-style visual pass

### Added

- Local CC BY 4.0 first-person rigs with skinned arms and weapons, 2K WebP maps, replacing the
  procedural emitters: `assets/fps/carbine.glb` → VOLT, `sniper.glb` → ECHO,
  `smg.glb` → NOVA (`tests/actors.test.cjs` covers loading, mapping, fallback and credits).
- New gun-only loadout previews; procedural emitters retained as the runtime fallback.
- Shared cinematic pipeline [vendor/bw-post.js](vendor/bw-post.js): linear HDR target, MSAA,
  bloom, ACES tone mapping, grade, vignette, grain and sRGB encoding; arena and tour share it.
- **Visual quality** setting (High/Low) in all four languages, persisted in existing prefs;
  Low bypasses the post pipeline. Missing WebGL2/HDR or a failed post pass falls back to direct
  rendering.
- Tour art upgrade: Renderpeople skinned protagonist (`assets/tour/nathan.glb`, 19,458 tris,
  89 bones, walking clip), Scenario backpack (`hiking_pack.glb`), async photographic PBR sets
  for walls/roof/paving, photographic sky and PMREM environment, and alpha-cut leaf-sprig
  canopies (`assets/tour/leaf-sprig*.jpg`). Procedural runner and generated maps remain fallbacks.
- New browser checks `p3_arena_verify`, `p3_view_check`, `p3_fallback`, `p3_perf_match`,
  `p3_tour_visual`, `p3_tour_fallback`, `p3_tour_ux`, `p3_tour_perf` and `run_p3.sh`.
- New asset/credit documents [TOUR_ART.md](TOUR_ART.md), [ACTORS.md](ACTORS.md) and
  [assets/NEXT_ASSETS.md](assets/NEXT_ASSETS.md) entries for all new assets.

### Changed

- First-person ADS optics are centred from the rig geometry; HUD crosshair hides at ADS ≥ 0.5.
- The tour now renders with the shared post pipeline and photo-based materials/sky.
- Arena post settings tuned to **MSAA 2** and **quarter-resolution bloom**; the previous MSAA 4
  configuration caused hitches.
- [ARENA.md](ARENA.md), [ACTORS.md](ACTORS.md), [MVP.md](MVP.md) and the browser harness README
  updated for the new render/view-model contracts.
- ECHO's pale left forearm recorded in the credits as authored arms-texture artwork, not a
  missing material or UV map.

### Fixed

- First-person view-model framing no longer shows open sleeve/shoulder ends in hip, ADS or sprint.
- Tour **finish → Map → solved stop → Back → Back** now keeps its return origin
  (`game.js` + `p3_tour_ux`).
- Performance regression from the first post-processing configuration (60 s match sample returned
  to **59.9 fps median / 16.7 ms p95 / 0 frames over 33 ms**; tour **59.9 fps / 16.7 ms p95 / 0**).

### Deferred / not integrated

- Photoreal combatant-bot candidates (`Ex4`, `soldier_face`) were evaluated but not adopted; the
  legacy bot rig remains.
- Recorded CC0 gunshot samples are ready under `assets/audio/shots/` but are not wired into
  `sound.js`.
- No full AAA character, facial-animation, GI/ray-tracing, multi-GPU or Steam distribution work.

**Tests:** 68/68. **Package:** `Villafranca-AAA-pass.zip` (later refreshed by the map-identity
entry above).

## 2026-12-14 — Bounded art / sound / feel pass

### Added

- Arena audio: three layered emitter profiles (VOLT/ECHO/NOVA), reload/switch/charge mechanical
  cues, non-local HRTF panning with distance low-pass and a procedural room tail, low-health
  heartbeat, and a kill stinger.
- Tour audio: distance-paced footsteps, a quiet filtered wind bed and sparse bird calls; sound
  stays off by default.
- Arena effects: hit-marker pop, 18 pooled spent energy cells, impact smoke, muzzle wisp and
  intermission weapon lowering.

### Changed

- Tour materials moved from Lambert to `MeshStandardMaterial`; renderer uses ACES tone mapping,
  soft shadows and retuned hemisphere/sun lighting.
- Browser harness hardened for liveness, reload/death races, case-normalised assertions and
  context checks.

### Verification

- 57 tests pass; new P1/P2 browser evidence, 60 s 1080p performance samples, screenshots and
  package `Villafranca-handoff-updated.zip` recorded in [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md).

## 2026-12-14 — P0–P2 real-browser sign-off

### Added

- Complete Playwright/Chrome P0–P2 harness under [artifacts/browser](artifacts/browser), JSON logs
  and screenshots for boot, match, tour, accessibility, localization, responsive/touch,
  audio and performance.
- [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md) and sign-off notes in [MVP.md](MVP.md).

### Fixed

- Tour quiz overlay crash caused by a missing `quiz` copy key in all four languages
  (`tests/game.test.cjs` regression).
- `/favicon.ico` 404 console error on both pages; both now declare a local favicon
  (`tests/handoff.test.cjs` regression).

### Verification

- Real Chrome/WebGL P0/P1/P2 runs completed; Node suite **57/57**; performance
  **59.9 fps median** in arena and tour; package `Villafranca-handoff-updated.zip`.
- Human gates remain: Villafranca content/name review and subjective audio/art sign-off.

## Baseline — initial MVP snapshot

Recorded before this changelog was introduced; reconstructed from [MVP.md](MVP.md) and the
original handoff notes. The snapshot is the original
`Villafranca-handoff.zip` with a **51-test** Node suite.

- Two local browser loops: a 3v3 Mercado arena and a ten-stop Villafranca cultural tour.
- Local vector data: 176 OSM paths and 1,468 simplified SITNA cadastral building footprints.
- Four locales (Spanish, English, French, German), local saves, authored audio, map/route UI,
  tour quiz/stamps, arena HUD/pause/results/rematch, and local attribution files.
- Known blockers at that point: tour quiz overlay crash, favicon 404, no verified browser
  sign-off beyond the Node/unit baseline.

---

## How this changelog is maintained

- Add every user-visible, data, asset, test, documentation, performance or packaging change
  under **Unreleased**, using Added / Changed / Fixed / Removed (and Performance / Verification
  where useful).
- Record the test evidence and the affected package when a milestone is delivered, then rename
  the section to `YYYY-MM-DD — milestone` and open a fresh Unreleased section.
- Keep this file inside any source package that ships `MVP.md`; update [MVP.md](MVP.md) when the
  handoff contract changes.
