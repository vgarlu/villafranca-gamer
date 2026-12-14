# Breakwater: Villafranca — implementation report

**Date:** 14 December 2026
**Scope:** ordered plan P0 → P1 → P2, followed by a bounded second-pass art/sound/feel upgrade.
**Outcome:** both game loops complete in a real Chrome/WebGL browser; all automated checks pass; the tour quiz blocker is fixed; a fresh handoff package is built. The in-engine look is still stylised, **not photorealistic** and not presented as such.

---

## 1. Environment / device / resolution

| Item | Value |
|---|---|
| Host | macOS 15.7.7, arm64, Apple M4 (10 logical cores, 32 GB reported device memory) |
| Browser | Google Chrome **158.0.8127.108**, Playwright isolated profile, headless `new` mode, `channel="chrome"` |
| WebGL | WebGL 2.0, `ANGLE (Apple, ANGLE Metal Renderer: Apple M4)` — hardware GPU, not SwiftShader |
| Functional viewports | 1366×768 and 1920×1080 desktop; 390×844 CSS px, DPR 2, touch/mobile emulation for the tour |
| Performance viewport | 1920×1080, DPR 1 |
| Node | v22.24.0 via `npx node@22` for the final test passes; installed v24.21.0 also passes |
| Python / Playwright | Python 3.9.6 with `playwright`; the automation browser is the installed Chrome |
| Server | `python3 -m http.server 8137 --bind 127.0.0.1` from the project root; reused for every check |
| Network | All checks run against localhost only. `p0_boot.py` aborts every request outside `http://127.0.0.1:8137/`; zero external requests occurred |
| Audio | All sound is synthesised at runtime in WebAudio; no recorded or third-party audio assets were added |

The browser harness uses a test-only initialisation script to read the app's private
handles (`__match`, `__arena`, `__world`, …) and to inject a fixed simulation seed
for `p0_match` / `p0_fx` / `p0_difficulty`. The shipped game code is unchanged by it.

---

## 2. Automated checks

```sh
cd "/Users/vgarde/Documents/GTA Villafranca"
node --test tests/*.test.cjs tests/*.test.js
```

**Result: 57 tests passed, 0 failed, 0 skipped** under both Node v22.24.0 and the
installed v24.21.0. (Original handoff snapshot: 51 tests; see section 10 for the
independent Node 22 re-run from the packaged archive.)

New regression/enhancement coverage added:

| Test | Guards |
|---|---|
| `tests/game.test.cjs` — *every literal overlay the tour can open has its own four-language label* | the quiz overlay crash (missing `quiz` copy key) |
| `tests/handoff.test.cjs` — *both games declare a local favicon…* | the `/favicon.ico` 404 console error |
| `tests/tour.test.cjs` — *tour footsteps stay silent until sound is on…* | new tour footstep engine state and buffer reuse |
| `tests/match-sound.test.cjs` — *Three emitter profiles layer cues…* | new weapon/footstep/heartbeat layering and mute |
| `tests/match-sound.test.cjs` — *Non-local cues use HRTF panning, a distance low-pass and a procedural room tail* | new spatial audio path |
| `tests/match.test.cjs` — *Bot difficulty is wired to the simulation while deterministic seeds stay reproducible* | difficulty actually reaches `BW_SIM` and seeds stay deterministic |

The extracted original package (`Villafranca-handoff.zip`, 74 files) was also
unzipped to a temp directory and its own `node --test` run passed **51/51**. That
extracted copy was served on port 8138 and both modes loaded and started in
Chrome with WebGL (one expected `/favicon.ico` 404 in that pre-fix snapshot); the
temporary server was then stopped.

---

## 3. P0 — boot and one complete match (real browser)

Evidence: [artifacts/logs/p0_boot.json](artifacts/logs/p0_boot.json),
[p0_match.json](artifacts/logs/p0_match.json),
[p0_difficulty.json](artifacts/logs/p0_difficulty.json); screenshots
`p0_*.png` in [artifacts/screenshots](artifacts/screenshots).

| Check | Result |
|---|---|
| Clean-profile load of `/` and `/yincana.html`, all outbound blocked | PASS — 13 local resources each, 0 failed requests, 0 external requests, 0 console errors, 0 page errors. Only the Three.js r160 deprecation warning remains |
| Lobby language EN→ES→FR→DE | PASS — all `data-t` labels, document `lang`, start-button copy and difficulty label switch |
| Difficulty Easy/Normal/Hard | PASS — label + persisted preference; each started a live 3v3 match (`p0_difficulty.py`) |
| Controls + Settings dialogs, Esc | PASS — focus enters the dialog, Esc closes, focus returns to opener |
| All three loadout previews | PASS — three distinct WebGL preview canvases (VOLT/ECHO/NOVA), 578×230 |
| Equip NOVA and start | PASS — `breakwater.prefs.v1` has `weapon:2`; match starts with NOVA and 45 rounds |
| First frame | PASS — player is on cyan team with two bot teammates against three orange bots; spawn (0,22) is outside every collision block; cyan `rgb(101,232,243)` / orange `rgb(255,135,81)` team colours; reticle visible; camera not inside a wall |
| Movement / jump / crouch / sprint | PASS — W moved 4.30 m; Shift+W reached sprint factor ~1.0; Space rose 0.74 m and landed; C lowered eye height from 1.63 to 1.05 m |
| Aim / fire / reload | PASS — right-click ADS ~1.0; left-click reduced ammo; R started a 1.77 s reload and refilled 45/45 |
| Switch weapons | PASS — keys 1–3 and mouse wheel both switched after the 0.36 s swap |
| HUD | PASS — clock, team scores, round line, health, ammo/bank, kill feed, notice, tips all updated |
| Scoreboard | PASS — Tab shows both teams with kills/deaths |
| Turn controls | PASS — held ArrowRight turned the view; with pointer lock denied in this profile, dragging turned yaw by ~0.44 rad |
| Pause freeze | PASS — `remaining` and position unchanged across a 5 s pause; Resume continued the clock |
| Elimination / respawn | PASS — player HP 0 recorded, then respawned with HP restored |
| Round result / match result | PASS — round screen observed; match finished 9:12, wins 0:2, result dialog shown |
| Rematch / exit | PASS — rematch reset to round 1 with 0:0; exit returned to lobby with preferences preserved; three start(pause/exit) cycles left no duplicate input/timer symptoms |
| Console during whole match | PASS — 0 console errors, 0 page errors, 0 failed requests |

Screenshots: `p0_boot_arena.png`, `p0_boot_tour.png`, `p0_lobby_{en,es,fr,de}.png`,
`p0_loadout_{0,1,2}.png`, `p0_controls.png`, `p0_settings.png`,
`p0_match_start.png`, `p0_match_running.png`, `p0_eliminated.png`,
`p0_round_result.png`, `p0_match_result.png`, `p0_rematch.png`,
`p0_paused.png`, `p0_back_to_lobby.png`, `p0_difficulty_{easy,hard,normal}.png`.

Not separately automated in-browser: occlusion raycasts and low-cover behaviour.
Those are covered by the deterministic simulation test *Walls stop movement and
rays, low cover varies with camera height* (`tests/match.test.cjs`), which passes;
the rendered depth buffer was inspected visually. Stated plainly: the browser run
confirmed kills/respawns and visual occlusion, not a pixel-exact line-of-sight oracle.

---

## 4. P1 — complete and save the cultural route (real browser)

Evidence: [artifacts/logs/p1_tour.json](artifacts/logs/p1_tour.json),
[p1_continuity.json](artifacts/logs/p1_continuity.json); screenshots
`p1_*.png`.

| Check | Result |
|---|---|
| Start | PASS — 3D tour opens at Santa Eufemia, objective 0/10, player at spawn (1, 50) |
| Manual walk to Santa (no guide) | PASS — W alone reached the 6 m trigger (inspect prompt visible) |
| Wrong then correct answer | PASS — wrong choice disabled itself, showed "¡Casi! Vuelve a leer la pista.", kept 0 stamps; correct choice showed the fact/source and exactly one stamp (`done:["santa"]`) |
| Out-of-order via map, follow, interrupt | PASS — map listed ten stops; choosing Estación retargeted out of order; F engaged auto-follow; a movement key cancelled auto-follow |
| Farthest stop (Estación de Villafranca de Navarra) | PASS — reached by guided walking in ~50.6 s, quiz solved |
| All ten stops | PASS — santa, tren, portal, cava, plaza, fueros, carmen, castillo, bobadilla, atrio all reached and solved; ten unique IDs saved |
| Completion | PASS — "¡Ruta completa!" dialog with 10/10 |
| Review map | PASS — all ten map/index entries marked discovered; revisiting a solved stop re-showed its story without adding a stamp |
| Restart | PASS — confirm dialog; Cancel preserved all ten stamps; confirmed reset cleared progress to 0/10 and returned to the start |
| Reload with three stamps | PASS — after santa/atrio/bobadilla, reload restored the three IDs, target `carmen`, pose within 0.6 m, and the "Continuar" label |
| Language change | PASS — switching to English kept the three IDs/target/count; home labels verified separately in ES/EN/FR/DE |
| Resume | PASS — English "Continuar" run still showed Stops 3/10 at Convento del Carmen |
| Unavailable storage | PASS — with `localStorage` throwing, the tour started, walked, solved Santa and awarded 1/10 in memory; pause flagged "Partida temporal"; play continued |
| WebGL unavailable, tour | PASS — tour caught the failure and used the 2D canvas; walking reached Santa and the quiz was answerable |
| WebGL unavailable, arena | PASS — clear "Unable to load the arena" dialog with Retry and a close (×) exit; after exit the lobby was restored and Start re-enabled; not an endless spinner |
| Console | PASS — 0 console errors / page errors in P1 runs |

Screenshots: `p1_tour_home_es.png`, `p1_tour_start.png`, `p1_santa_near.png`,
`p1_quiz_wrong_santa.png`, `p1_santa_stamp.png`, `p1_far_route.png`,
`p1_farthest_near.png`, `p1_solved_*.png`, `p1_complete.png`,
`p1_review_map.png`, `p1_restart_confirm.png`, `p1_after_restart.png`,
`p1_continuity_en.png`, `p1_home_{es,en,fr,de}.png`,
`p1_storage_unavailable.png`, `p1_tour_2d_fallback.png`, `p1_arena_no_webgl.png`.

**Not done (human gate P1.6):** a Villafranca reviewer must still confirm names,
approach points and music references. No endorsement is implied.

---

## 5. P2 — quality, performance and release decision

### 5.1 Localisation (EN / ES / FR / DE)

Evidence: [p2_locales_arena.json](artifacts/logs/p2_locales_arena.json),
[p2_locales_tour.json](artifacts/logs/p2_locales_tour.json).

- **Arena:** lobby copy, loadout, controls, settings, HUD, pause title and result
  title (including the team score) all localised in all four languages; every
  accessible label non-empty; no horizontal overflow in loadout, pause or result
  dialogs. Results: `VICTORY 2 : 1` / `VICTORIA` / `VICTOIRE` / `SIEG`.
  - Note: the result-screen copy check for ES/FR/DE used a state-injection step
    (the real finished match was exercised end-to-end only in English during P0).
    The finished-dialog code path and translations are the same one.
- **Tour:** home, HUD objective/clue, quiz, wrong-answer feedback, reward, finish
  and restart-confirm copy verified in all four languages. The near-complete save
  used to reach the end state was seeded through the game's own persisted save
  shape; every quiz before it was solved through the UI.
- German (longest copy) was also checked at both desktop sizes and 390 px width.
- No horizontal overflow was measured in any tour panel at the checked widths.

### 5.2 Accessibility and keyboard

Evidence: [p2_accessibility.json](artifacts/logs/p2_accessibility.json).

- Every visible button/link/select has a non-empty accessible name in the arena
  lobby, tour home, quiz and map.
- Tab order moves through visible controls with a visible outline
  (`:focus-visible`); opening a dialog moves focus into it, Esc closes it and focus
  returns to the opener (arena). The lobby/battle behind a modal is inert, so Tab
  never lands on background controls.
- Tour overlays trap Tab inside the dialog; the quiz can be answered with the
  1/2/3 number keys; Esc closes the quiz without awarding a stamp; Esc on the map
  closes it.
- Mute toggles `aria-pressed`, the icon state and the saved preference; master
  volume and look sensitivity sliders update their % output and persisted values.
  The tour sound toggle updates its accessible label ("Turn sound on" ↔ "Mute").
- `prefers-reduced-motion` disables the lobby entrance/ember animations and the
  new hit-marker pop.
- Contrast sampling (computed colours composited over their backgrounds) found
  minimum ratios of **6.64:1** (arena dialogs/HUD, 30 elements) and **7.58:1**
  (tour quiz/map/HUD, 30 elements), above WCAG AA for their sizes. This is a
  programmatic spot check, not a full audit.
- Credits in the tour show OSM, Gobierno de Navarra/SITNA with CC BY 4.0, and the
  Three.js + three font licence links.

### 5.3 Responsive and touch

Evidence: [p2_responsive.json](artifacts/logs/p2_responsive.json).

- Arena at 1366×768 and 1920×1080: lobby, loadout/controls/settings dialogs, pause
  and HUD elements all inside the viewport; no horizontal overflow.
- Tour at 1366×768 and 1920×1080 (German): home, HUD and full map inside the
  viewport; no horizontal overflow.
- Tour at 390×844 with touch: `#gvStick` shown, keyboard hints hidden, HUD fits.
  Real CDP touch drag on the joystick moved the player ~11 m; a touch swipe turned
  the camera; Follow route reached Santa; the quiz opened, fit the screen and was
  answered by tapping; the full map showed all ten markers on-screen; pause fit
  and the pause buttons were ≥38 px tall.
- **No mobile performance claim is made.** This was a functional touch emulation
  test, not a device test.

### 5.4 Performance (measured, not inferred)

Evidence: [p2_perf.json](artifacts/logs/p2_perf.json); method: requestAnimationFrame
interval sampling in-page for 60 s after a 6 s warm-up at 1920×1080, DPR 1, Chrome
headless on the Apple M4/ANGLE Metal GPU. It measures presented-frame timing, not
GPU timer-query time, and is vsync-capped at ~60 Hz.

| Sample (post-second-pass) | Frames | Median frame | p95 frame | Median fps | Avg fps | Max | Frames >33 ms |
|---|---|---|---|---|---|---|---|
| Live match, 60 s, moving/sprinting/turning/firing | 3598 | 16.7 ms | 16.7 ms | **59.9** | 60.0 | 50.0 ms | 2 |
| Dense tour view at Plaza de España, 60 s, turning | 3601 | 16.7 ms | 16.8 ms | **59.9** | 60.0 | 16.8 ms | 0 |

Both are inside the MVP targets (median ≥55 fps, p95 ≤33 ms). For reference, the
pre-second-pass run measured the same 59.9 fps median / 16.8 ms p95 for the match
and 59.9 fps / 16.8 ms p95 for the tour (15 tour frames over 33 ms, max 166.7 ms);
the post-pass tour sample was cleaner in this run. Renderer statistics recorded at
sample end: tour 125 draw calls / 692,858 triangles; at sample end the recorded pass was the arena at 99 draw calls / 223,225 triangles
(when the player is alive the view-model is an additional pass). These are one host's numbers; integrated GPUs and
phones are untested.

### 5.5 Attribution, packaging, extraction

- Credits preserved : `ACTORS.md` (Sketchfab CC BY 4.0, Three.js loader),
  `ARENA.md` (Poly Haven CC0 links), `vendor/three.LICENSE`,
  `assets/OFL-anton.txt`, `assets/OFL-barlow.txt`, `assets/OFL-dafoe.txt`,
  OSM/SITNA credits in `GEOGRAPHY.md` and in the live tour credits dialog.
- **No new third-party assets were introduced** in the second pass. All new sound
  is synthesised; all new effects are procedural.
- Original `Villafranca-handoff.zip` extracted and its 51-test baseline re-run:
  pass; both pages loaded and both modes started when served from the extracted
  copy. The original archive is left untouched for traceability.
- **Fresh package:** `Villafranca-handoff-updated.zip` (25 MiB / 26.2 MB, 120 files, top-level
  `Villafranca/`) contains the current source, docs, tests, attribution/licence
  files, browser harness, JSON logs and this report. The 130 MB / 138-PNG screenshot set is
  kept in the workspace `artifacts/screenshots` and is not in the zip. The archive
  was extracted to a clean temp directory: its `node --test` run passed **57/57**,
  and a browser smoke test on port 8139 loaded both pages with a fresh profile,
  started both modes with WebGL and recorded 0 page errors, 0 console errors and
  0 HTTP errors (screenshots `p2_package_updated_{arena_started,tour_started}.png`,
  log `p2_package_updated.json`). That temporary server was stopped afterwards.
  The original `Villafranca-handoff.zip` is retained for traceability.

---

## 6. Defects found and fixed

| ID | Severity | Steps | Expected | Actual | File | Fix | Regression test |
|---|---|---|---|---|---|---|---|
| D1 | **Critical** | Start the tour, walk to Santa, press E to open the quiz (any language) | Quiz dialog with story and three answers | Empty overlay; uncaught `TypeError: Cannot read properties of undefined (reading '0')` at `t()` inside `show('quiz')`; the tour could never be completed | `game.js` | Added the missing `quiz` entry to the four-language `copy` table (the title is replaced by the stop name in `show`) | `tests/game.test.cjs`: every literal overlay opened by the tour has its own four-language label (failed before the fix) |
| D2 | Low | Load either page with a fresh profile | No missing-file console errors | `GET /favicon.ico` 404 logged as a console error on both pages | `index.html`, `yincana.html` | Declared a local icon using the existing key art PNG on each page | `tests/handoff.test.cjs`: both games declare a local favicon (failed before the fix) |

No other reproducible game defect was confirmed. Several initial browser-harness
failures were investigated and proven to be harness assumptions, not game bugs:
CSS-uppercased `innerText` vs mixed-case expectations, input actions sent while the
player was dead (the simulation correctly ignores them), waiting less than the
0.36 s weapon-swap window, and reading an overlay title instead of its kicker for
the stamp count. The harness was corrected (liveness waits, case-normalised
comparisons, longer swap waits, kicker/save assertions).

---

## 7. Second pass — bounded art / sound / feel upgrade

Everything below uses existing local assets or runtime synthesis, and the
post-pass browser checks and 60 s performance samples were repeated.

### Achieved in this pass

**Audio (arena, `sound.js`)**
- Three distinct emitter profiles for VOLT / ECHO / NOVA, each layered from a
  pitched sweep, body thump, broadband crack, low-mid air and a delayed tail,
  with small pitch variation.
- Separate mechanical cues for reload (mag-out / mag-in / charge), switch and
  "charged"; heavier landing/dirt/cloth layers on footsteps.
- Brighter hit-confirmation tick and a deeper kill stinger.
- Low-health double heartbeat, silent when muted.
- Non-local events now go through an HRTF `PannerNode` (inverse distance model)
  with a distance-dependent low-pass, fallback stereo panning, listener position
  and orientation tracking, and a short procedural convolution room tail (no
  impulse-response file). Own/local sounds stay centred and dry.
- Browser-verified: AudioContext reaches `running`; firing added oscillators and
  noise sources; the live audio graph was exercised, though the mix was **not**
  auditioned through speakers by a human.

**Audio (tour, `audio.js` + `game.js`)**
- Soft synthesised footsteps paced by distance travelled.
- Quiet filtered-wind bed plus sparse two-note bird calls, created only when the
  user enables sound; still silent by default and still a single music scheduler.

**Visual / feel (arena, `actors.js` + `ui.css`)**
- Subtle cinematic vignette layer over the 3D view, beneath the
  HUD (verified computed `radial-gradient` and pointer-events none).
- Hit-marker pop animation.
- 18 pooled spent energy cells with gravity, bounce and spin arcs; impact smoke
  sprites that expand and fade; muzzle wisp on the view-model; existing sparks and
  projectile lines kept.
- Weapon lowers slightly during round intermission in addition to the existing
  sprint/swap/reload/ADS/landing/recoil transitions.
- Browser-verified: 9 of 18 cells and both impact-smoke sprites visible during
  live fire; screenshots `fx_match_before_fire.png`, `fx_match_firing.png`,
  `fx_match_after_fire.png`.

**Tour look (`world.js`)**
- Lambert materials replaced with `MeshStandardMaterial` (roughness 0.86,
  metalness 0) using the existing hand-drawn atlases and vertex colours.
- Switched renderer to ACES Filmic tone mapping (exposure 1.02) and PCF soft
  shadows; hemisphere/sun lighting retuned to match.
- Before/after fixed-viewpoint frames: `tour_look_before_*.png` and
  `tour_look_after_*.png` (santa/plaza/street). On those crops the final tune
  raised RMS contrast (e.g. Santa 49.1→56.1) while keeping brightness close to the
  original (128.5→140.7 mean luma) — a measured, real change, but a modest one.

### What this is not — candid gaps

- The arena remains a stylised, hand-built game level with simple box geometry;
  PBR textures and lighting do not make it a photorealistic scene.
- The tour is still low-poly: faceted trees/props, the flat-shaded character and
  procedural animation, simple sky/cloud meshes, no photogrammetry, no normal
  maps on the tour buildings, no screen-space GI or bloom.
- Bots share one base rig with procedural gait/hit poses; there is no motion
  capture, bespoke animation, facial animation or lip-sync.
- Emitter handling/reload/recoil remain procedural view-model motion, not bespoke
  animated clips.
- Audio is original WebAudio synthesis with procedural room/HRTF, not recorded
  gunfire, foley, voices or location ambience; no voice-over or music assets.
- The third-person tour camera boom still checks buildings but not every tree/bench,
  so foreground props can briefly occlude the player.
- No new licensed asset was downloaded. A genuinely more photographic look would
  need a funded asset milestone (higher-fidelity models, scanned materials,
  recorded audio) — explicitly out of this pass.

---

## 8. Changed files

```
game.js                  quiz copy key; distance-paced footsteps
index.html               local favicon link
yincana.html             local favicon link
sound.js                 layered emitter cues, mechanical sounds, heartbeat,
                         HRTF/positional audio, distance low-pass, room tail
audio.js                 tour footsteps, wind/bird ambience
actors.js                impact smoke, pooled spent cells, muzzle wisp,
                         intermission lowering
world.js                 Standard materials, ACES tone mapping, soft shadows,
                         relit tour scene
ui.css                   vignette/hit-pop presentation
MVP.md                   sign-off pointer to this report
tests/game.test.cjs      +1 regression test (quiz overlay copy)
tests/handoff.test.cjs   +1 regression test (favicon)
tests/match-sound.test.cjs +2 tests (profiles/heartbeat, spatial audio)
tests/match.test.cjs     +1 test (difficulty wiring/determinism)
tests/tour.test.cjs      +1 test (footsteps/ambience guards)
IMPLEMENTATION_REPORT.md this report
artifacts/browser/*      Playwright harness + README + run_all.sh
artifacts/logs/*         JSON logs and final run output
artifacts/screenshots/*  real-browser screenshots
Villafranca-handoff-updated.zip  fresh handoff package
```

The old `tools/browser/` scripts were moved under `artifacts/browser/` as requested.

---

## 9. Remaining blockers and next uncompleted task

- **Human gate P1.6:** a Villafranca reviewer has not confirmed names, approach
  points, the music references and all attributions. This is the next uncompleted
  plan item and cannot be satisfied by automation.
- **Subjective audio/art sign-off:** a human has not listened through speakers or
  headphones, nor judged the new look/feel as an art director would. The mix was
  only verified for runtime/node creation and unit-test behaviour.
- **Hardware coverage:** performance was measured on one Apple M4 host in headless
  Chrome. No integrated-GPU, Windows, Firefox/Safari or real-phone performance
  claim is made; touch was tested functionally only.
- **Known minor UX nit (deferred):** tour flow finish → Map → open a solved stop →
  Back → Back loses the "finish" return origin and closes the overlay to the idle
  game instead of the completion panel (the player can reopen pause/finish flow).
  Not part of the MVP acceptance gates.
- The arena WebGL-error dialog offers Retry and a × close; it works and returns to
  the lobby, but lacks an explicitly labelled "Main menu" button.
- Further photoreal/AAA work (higher-fidelity art, recorded audio, character
  animation) is deferred to a separate funded milestone, as MVP.md specifies.

**Next smallest task:** hand this build to a Villafranca reviewer for P1.6 and
arrange a listening/visual review session on the target hardware; capture
acceptance notes before any public use.

---

## 10. Lead verification (independent)

- Re-extracted `Villafranca-handoff-updated.zip` into a clean temporary directory
  and ran `npx --yes node@22 --test tests/*.test.cjs tests/*.test.js` from it:
  **57 passed, 0 failed, 0 skipped** (Node v22.24.0, the major requested by the
  handoff). The same suite also passes under the installed Node v24.21.0.
- Served the extracted package on a fresh localhost port and loaded it in a new,
  isolated Chrome profile at 1920×1080. Both pages loaded with zero console
  errors, zero page errors and zero failed/4xx requests. The arena entered a live
  3v3 (HP 100, six players, 1920×1080 canvas), moved, fired, paused with the
  round clock frozen and resumed. The tour opened, auto-followed to Santa
  Eufemia, opened the three-choice quiz and accepted the correct answer for the
  first stamp.
- Test servers were stopped afterwards. No game-code file was changed after the
  sub-agent's final package build; this section and the Node-22 evidence only
  update the documentation and the packaged report.
