# Breakwater: Villafranca — AAA-style visual pass

**Date:** 14 December 2026
**Request:** take Breakwater to the next level — a more photoreal, "AAA Steam"-grade presentation.
**Outcome:** a substantial, locally licensed and browser-verified visual upgrade of both modes.
**Change history:** [CHANGELOG.md](CHANGELOG.md) is the running, date-stamped record of all changes.
The MVP gates remain green and are now covered by **68 automated checks**. This is still a local
browser game with stylised architecture and legacy combatant rigs — **it is not a commercial AAA
release, not a Steam build, and not yet at the fidelity of a modern UE5 shooter.** The specific
gaps are listed in section 6.

![Arena before and after the visual pass](artifacts/screenshots/p3_lead_arena_before_after.jpg)

![Tour before and after the visual pass](artifacts/screenshots/p3_lead_tour_before_after.jpg)

---

## 1. What changed

### 1.1 First-person view: real rigged arms and weapons

The blocky procedural first-person guns and arms were the weakest part of the old look. They are
now replaced by three local, skinned CC BY 4.0 first-person rigs from DJMaesen, with their own
high-resolution textures, hands, gloves, sleeves and weapon geometry:

| Device | Asset | Triangle / bone count | Clip |
|---|---|---|---|
| VOLT | `assets/fps/carbine.glb` | 25,103 tris / 50 bones | `allanims` 7.4 s |
| ECHO | `assets/fps/sniper.glb` | 20,747 tris / 49 bones | `allanims` 6.5 s |
| NOVA | `assets/fps/smg.glb` | 22,168 tris / 47 bones | `allanims` 7.37 s |

- 2K source maps were converted to local WebP for size; the original sources are 2K. No CDN is
  used at runtime.
- Each rig is loaded once and shared as a template; instances are skinned clones. The baked
  showcase clip is frozen at its aim pose (frame 0), then the game's existing procedural bob,
  recoil, ADS, sprint, switch, reload, landing and intermission motions are layered on top.
- The placement uses a camera-anchored origin and an axis conversion so the arms enter from the
  bottom of the frame. The earlier probe that translated the rig forward exposed open sleeve ends;
  that is fixed. Hip, ADS and sprint captures for all three devices are in
  `artifacts/screenshots/p3_frame_*`.
- ADS optics are auto-centred from the rig's lens/reticle geometry. The HUD crosshair hides at
  ADS ≥ 0.5 so it no longer doubles the scope reticle.
- Loadout previews now show the new guns with the arms hidden; the old procedural emitters remain
  only as the runtime fallback when the new GLBs cannot load.
- Gameplay stats, device names, switching, firing, reload and all original control contracts are
  unchanged. The ECHO asset's pale left forearm is part of DJMaesen's authored arms texture, not a
  UV/material bug.

### 1.2 Cinematic post-processing (`vendor/bw-post.js`)

A small local post pipeline now runs on the arena and the tour:

- scene and first-person view model rendered into one linear half-float HDR target;
- half/quarter-resolution bright pass and separable blur for bloom;
- ACES filmic tone mapping, subtle warm/cool grade, contrast, saturation, vignette, fine animated
  grain and linear→sRGB output;
- 2× MSAA and quarter-resolution bloom by default; the arena/tour pass their own tuned values;
- graceful fallback to the original direct-render path if WebGL2 HDR support, the module or a pass
  is unavailable;
- a four-language **Visual quality** setting (High/Low); Low skips the post pass entirely.
- The module is test-safe: stubbed Node renderers report unsupported, so existing scene/arena
  tests still take the direct-render path.

Performance tuning was necessary. With MSAA 4 and half-resolution bloom the 60 s match sample
dropped to average 55.5–58.7 fps with dozens/hundreds of frames over 33 ms. Switching to MSAA 2 and
quarter-resolution bloom (`bloomScale: .25`) restored a clean 60.0 fps sample with no dropped frames.
The final settings are intentionally modest: the goal was a cinematic finish, not a heavy effect
stack that costs responsiveness.

### 1.3 Tour: photoreal protagonist and a more real town

- **Protagonist:** `assets/tour/nathan.glb` — Renderpeople's *Nathan Animated 003 - Walking 3D Man*
  (CC BY 4.0), 19,458 tris, 89 bones, 1,024 px maps, 2.23 s walking clip. Rendered skinned with a
  `THREE.AnimationMixer`, scaled to ≈1.78 m, with the old procedural explorer kept as the
  loading/failure fallback.
- **Backpack:** `assets/tour/hiking_pack.glb` — Scenario's *Grey hiking backpack* (CC BY 4.0,
  AI-generated with meshy-7-img23d), 30,782 tris / 2K maps, attached to the spine and tinted toward
  the teal explorer-pack palette. The old key-art identity is preserved in a realistic form.
- **Materials:** the tour's generated brick, tile and ground maps were replaced by async-loaded
  photographic PBR sets reused from the existing local Poly Haven CC0 library:
  `brick_wall_04`, `white_stucco`, `rough_plaster_brick_04`, `clay_roof_tiles_02` and
  `cobblestone_floor_08` (diffuse/normal/ARM where available), with correct wall/roof UV tiling and
  normals/roughness. Generated canvas maps remain the immediate fallback if an image fails.
- **Sky:** the shared 4K photographic sky (`assets/arena/sky.jpg`) is used as background and as a
  PMREM environment instead of the flat procedural sky dome.
- **Foliage:** broadleaf canopies now use alpha-cut leaf-sprig cards cropped from the shared CC0
  Tree Small 02 leaf maps (`assets/tour/leaf-sprig*.jpg`) with a generated fallback. The example
  capture `p3_tour_1080_after_santa.png` shows the difference; the earlier blob-canopy trees are
  gone for the foreground broadleaf trees. Cypress trees remain simple cones.
- **UX fix:** finish/pause → Map → solved stop → Back → Back now returns to the originating finish
  or pause panel instead of dropping to an idle tour. Regression covered by `p3_tour_ux.py`.
- The tour now runs the same cinematic post pass, with a safe direct-render fallback if BWPost is
  missing or unsupported.

### 1.4 UI and small items

- New **Visual quality** preference (High/Low) in Settings, four languages, saved in
  `breakwater.prefs.v1`, existing saves default to High.
- HUD crosshair hides when ADS reaches 0.5.
- Tour credits panel includes Renderpeople, Scenario and Poly Haven CC0 links, in addition to the
  original OSM/SITNA and font/Three.js credits.
- The original `MVP.md` acceptance gates and saves remain intact.

---

## 2. New assets and licences

All assets are local and loaded from `assets/`; no runtime network request is required. The exact
per-file attribution lines are in the in-game credits, [ACTORS.md](ACTORS.md),
[TOUR_ART.md](TOUR_ART.md) and the `LICENSE-*`/`LICENSE.txt` files beside each asset.

| Asset | Author / source | Licence | Status |
|---|---|---|---|
| `assets/fps/carbine.glb` — *fps animated carbine* | DJMaesen (https://sketchfab.com/bumstrum) | CC BY 4.0 | Used for VOLT |
| `assets/fps/sniper.glb` — *sniper animated* | DJMaesen | CC BY 4.0 | Used for ECHO |
| `assets/fps/smg.glb` — *fps smg9 animated* | DJMaesen | CC BY 4.0 | Used for NOVA |
| `assets/tour/nathan.glb` — *Nathan Animated 003 - Walking 3D Man* | Renderpeople | CC BY 4.0 | Used as the tour avatar |
| `assets/tour/hiking_pack.glb` — *Grey hiking backpack* | Scenario (Hugging Face scenario-labs 3d-collection); AI-generated | CC BY 4.0 | Used on the avatar |
| `assets/actors/next/operator_ex4.glb` — *Ex4* | Nelson03 | CC BY 4.0 | Evaluated; not adopted |
| `assets/actors/next/soldier_face.glb` — *Soldier fully rigged character* | Bad boy for life | CC BY 4.0 | Evaluated; not adopted |
| `assets/tour/leaf-sprig.jpg`, `leaf-sprig-alpha.jpg` | Derived from Poly Haven Tree Small 02 maps | CC0 | Used; generated fallback exists |
| `assets/arena/*` textures/sky | Poly Haven contributors (see ARENA.md) | CC0 | Reused by the tour as well |
| `assets/audio/shots/*.wav` | *The Free Firearm Sound Library* (OpenGameArt), CC0 | CC0 | Prepared, **not wired into the game yet** |

The original CC BY 4.0 stock soldier in `assets/actors/model.js` (DanlyVostok) remains as the
combatant/fallback outfit. The new first-person rigs and the tour avatar are **not** claimed to be
photogrammetry-grade; they are licensed game-ready assets with 1K–2K maps.

---

## 3. Automated and real-browser verification

**Automated:** `npx --yes node@22 --test tests/*.test.cjs tests/*.test.js` —
**68 passed / 0 failed / 0 skipped** (Node v22.24.0). The installed Node v24.21.0 also passes
68/68. The original 57 tests are still included; new checks cover the FPS rig loading/mapping and
fallback, `BWPost` support/fallback/order and quality, the tour avatar/cadence/fallback, tour asset
licences and the return-origin regression.

**Environment:** macOS 15.7.7 (arm64), Apple M4 (10 logical cores, 32 GB), Google Chrome
158.0.8127.108 with ANGLE Metal WebGL2, 1920×1080 performance samples, DPR 1, plus 1366×768 and
390×844 touch functional runs.

**Browser results on the final build (Playwright, isolated profiles, real Chrome):**

| Script | Checks | Result |
|---|---:|---|
| `p0_boot.py` | offline boot of both pages | clean; 0 external requests, 0 errors |
| `p0_difficulty.py` | Easy/Normal/Hard match starts | 1/1 |
| `p0_match.py` | full match loop | 31/31, 0 console/page errors |
| `p1_tour.py` | ten stops, quizzes, stamps, reload, finish | 17/17 |
| `p1_continuity.py` | save, language, storage, 2D/WebGL fallbacks | 19/19 |
| `p2_locales_arena.py` | four languages in the arena | 12/12 |
| `p2_locales_tour.py` | four languages in the tour | 16/16 |
| `p2_accessibility.py` | names, focus, contrast, mute, reduced motion | 19/19 |
| `p2_responsive.py` | 1366/1920 and 390×844 touch | 12/12 |
| `p2_audio.py` | live AudioContext node activity | 2/2 |
| `p2_fx.py` | pooled casings/smoke during live fire | 1/1 |
| `p3_arena_verify.py` | rigs, previews, switching, ADS, fire/reload, pause, post, quality | 13/13 |
| `p3_view_check.py` | hip/ADS/sprint view captures, standard vs post path | 3/3 |
| `p3_fallback.py` | blocked FPS GLBs and missing BWPost | 5/5 |
| `p3_tour_visual.py` | avatar/backpack/PBR/sky/leaf/post/animation | 14/14 |
| `p3_tour_fallback.py` | blocked avatar/maps/sky and missing post | 12/12 |
| `p3_tour_ux.py` | return-origin regression | 6/6 |

The **P0 match** result was rerun after the visual pass and cleanly passed **31/31**, including the
reload test that had initially failed when the test player was killed mid-reload. Fire, reload,
muzzle flash, smoke, casings, ADS and the scope reticle are exercised in `p3_arena_verify.py`.
The reload failure was a harness/liveness race, not a gameplay defect; the test now waits through
death/respawn/round transitions.

**Performance — isolated 60 s, 1920×1080, post enabled:**

| Mode | Frames | Median | p95 | Average | Max | Frames > 33 ms |
|---|---:|---:|---:|---:|---:|---:|
| Arena, new rigs + BWPost | 3,601 | 59.9 fps / 16.7 ms | 16.7 ms | 60.0 fps | 16.8 ms | 0 |
| Tour, photo town + post | 3,602 | 59.9 fps / 16.7 ms | 16.7 ms | 60.0 fps | 16.8 ms | 0 |

The arena sample uses MSAA 2 and 25% bloom; the tour uses MSAA 2 and 25% bloom. The earlier
MSAA 4/half-resolution-bloom path failed smoothness and was replaced. These numbers are from one
Apple M4 host in headless Chrome; they are not a claim about other GPUs, mobile devices or a
commercial release. The tour sample aggregates **5.04 render calls / 99.2 draw calls / ~483k
triangles per frame** including post passes (post-output `renderer.info` alone would under-report
because it only sees the composite).

Reproduce with:

```sh
node --test tests/*.test.cjs tests/*.test.js     # or Node 22
python3 -m http.server 8137 --bind 127.0.0.1
./artifacts/browser/run_all.sh                   # original P0–P2 suite
./artifacts/browser/run_p3.sh                    # AAA-pass rigs/post/tour + isolated perf
```

---

## 4. Evidence

- Before/after, real Chrome, 1920×1080:
  - `artifacts/screenshots/p3_lead_arena_before_after.jpg`
  - `artifacts/screenshots/p3_lead_tour_before_after.jpg`
- Arena: `p3_before_*`, `p3_after_*`, `p3_frame_*`, `p3_post_compare_1080.png`,
  `p3_post_on_final.png`, `p3_post_off_final.png`, `p3_fallback_*`.
- Tour: `tour_look_before_*` vs `p3_tour_1080_after_*`, `p3_tour_1080_walk.png`,
  `p3_tour_1366_after_santa.png`, `p3_tour_fallback_*`, `p3_tour_post_unavailable.png`,
  `p3_tour_ux_finish_return.png`.
- Logs: `artifacts/logs/p3_*.json`, `p0_match_p3pass.txt`, `p3_perf_match.json`,
  `p3_tour_perf.json`, plus the original P0–P2 logs.
- The exact credits are in-game and in `ACTORS.md`, `TOUR_ART.md`, and the `assets/**/LICENSE*`
  files.
- The archive ships the two comparison sheets above, the browser harness and logs, but not the
  full 398 MB `artifacts/screenshots/` working directory; the rest of the captures remain in the
  project workspace.

---

## 5. What was evaluated but not adopted

- **Photoreal combatant bots.** Two CC BY 4.0 candidates were downloaded and evaluated:
  `Ex4` (Nelson03, 29,899 tris, masked tactical operator, built-in rifle geometry) and
  `Soldier fully rigged character` (Bad boy for life, 23,863 tris, visible face, no gun). Both are
  T-pose rigs with separate skin/material sets and different team-accent semantics. A clean swap
  would require re-authoring the procedural IK/grip, prop placement, team readability and
  hit/death visuals — not a drop-in replacement. They are left in `assets/actors/next/` with their
  licences for the next character milestone; the game keeps the existing rig.
- **Recorded gunshots.** CC0 single-shot crops from *The Free Firearm Sound Library* are ready in
  `assets/audio/shots/` with provenance, but were not wired into `sound.js`. The existing
  synthesised/spatialised audio layer is unchanged. A useful next step is loading them as a
  round-robin primary layer and auditioning the mix by ear.
- **A second composer implementation for the tour** was not built; both modes use the single
  vendored `BWPost` module.

---

## 6. What still separates this from AAA / Steam parity

This is the honest gap, not a marketing claim:

1. **Combatant characters remain the old low-poly tactical outfit.** The player's first-person
   arms/guns are new, and the tour protagonist is a photoreal scan, but the AI bots visible in the
   arena are not yet photoreal humans. This is the single largest visual gap.
2. **Architecture is still simplified game geometry.** The arena and tour use detailed PBR
   surfaces, but the buildings, windows, doors, benches and streetscape are not scan-based or
   AAA-dense meshes. The tour foreground broadleaf trees improved; cypresses and much of the
   background town are still simple.
3. **No facial animation, motion-capture pipeline, full body IK for the hero, or full AAA
   animation set.** Animations are a mix of one baked walk clip (tour) and procedural IK (combat).
4. **Lighting is a strong real-time approximation, not UE5 parity.** There is an HDR target,
   bloom, ACES, a photographic sky/PMREM and soft shadows, but no global illumination, ray-traced
   reflections or production lightmap pipeline.
5. **Audio is still the prior synthesised/spatialised WebAudio design.** Recorded CC0 shot samples
   are prepared but not integrated or auditioned.
6. **No Steam distribution, packaging, store metadata, controller certification, anti-cheat,
   matchmaking, dedicated servers or production QA.** This remains a local browser game served by
   Python's static server.
7. **Hardware coverage is one Apple M4 host** in headless Chrome. Touch and 1366/1920 layouts are
   tested functionally; other GPUs, browsers, phones and thermal limits are not.

A full commercial AAA production would require a funded asset and animation pipeline (licensed
photoreal character library with facial rigs/mocap, or a large in-house character team; scan/photogrammetry
or high-fidelity modular environment set; recorded/designed sound and music with mix review; LOD,
streaming and platform QA). This pass deliberately did not fake that scale.

---

## 7. Main changed files

Game code: `actors.js`, `arena.js`, `match.js`, `world.js`, `game.js`, `ui.js`, `ui.css`,
`index.html`, `yincana.html`, new `vendor/bw-post.js`.
New local assets: `assets/fps/*`, `assets/tour/*` (Nathan, backpack, leaf-sprig pair and licences),
`assets/actors/next/*`, `assets/audio/shots/*` (prepared, not wired), plus the existing
`assets/arena/*` textures reused by the tour.
Tests/harness: `tests/actors.test.cjs`, `tests/arena.test.cjs`, `tests/world.test.cjs`,
`tests/tour.test.cjs`, `tests/game.test.cjs`, new `artifacts/browser/p3_*` scripts, updated
`p0_match.py`, `artifacts/browser/README.md` and `run_p3.sh`.
Docs: `ACTORS.md`, `ARENA.md`, `TOUR_ART.md`, `MVP.md` (new sign-off note), this report and
`assets/NEXT_ASSETS.md`.

---

## 8. Next smallest tasks

1. **Combatant character milestone (highest visual ROI):** re-author the bot rig/IK/grip and team
   accent for a clean CC BY or commissioned photoreal combatant with a face, or fall back to a
   masked AAA-quality operator; keep the old rig as fallback until it is proven.
2. **Audio pass:** wire the prepared CC0 shot bank into `sound.js` as a round-robin layer, verify
   levels/no clipping, and audition the mix on real speakers/headphones before making it primary.
3. **Environment density:** a higher-detail facade/roof/window kit for the tour and arena, more
   hero props, and possibly HDR sky/IBL plus screen-space AO.
4. **Performance and QA matrix:** measure on multiple GPUs (including integrated), Firefox/Safari,
   real phones and desktop browser windows; decide whether mobile should default to Low quality.
5. **Only after those:** Steam wrapper/distribution, packaging and store-readiness work. That is
   not part of this build.

---

## 9. Lead verification

- Full suite rerun under Node **v22.24.0** and installed **v24.21.0**: 68/68 pass each.
- Lead real-browser reruns on the frozen build:
  - `p0_boot` clean: 0 external requests, 0 errors on both pages.
  - `p0_difficulty` 1/1, `p0_match` 31/31, `p1_continuity` 19/19.
  - `p2_locales_arena` 12/12, `p2_locales_tour` 16/16, `p2_accessibility` 19/19,
    `p2_responsive` 12/12, `p2_audio` 2/2, `p2_fx` 1/1.
  - Tour-artist's final post-change reruns: `p1_tour` 17/17, `p3_tour_visual` 14/14,
    `p3_tour_fallback` 12/12, `p3_tour_ux` 6/6; arena `p3_arena_verify` 13/13,
    `p3_view_check` 3/3, `p3_fallback` 5/5.
  - Summary file: `artifacts/logs/lead_final_summary.txt`; P0 record:
    `artifacts/logs/p0_match_p3pass.txt` (31/31).
- Packaging check: the extracted `Villafranca-AAA-pass.zip` contains the same game source and
  assets, and the extracted tree passes the Node suite (68/68).
- The previous milestone report remains at [IMPLEMENTATION_REPORT.md](IMPLEMENTATION_REPORT.md)
  for the P0–P2 browser sign-off and its 57-check baseline.

## 10. Map identity metadata (follow-up)

The supplied Villafranca identifiers were cross-checked and integrated as **offline map
metadata**, not as runtime API calls:

- **OSM node [5293442742](https://www.openstreetmap.org/node/5293442742)** (`place=village`) is
  42.2774311, −1.7471458. The rounded 42.2774, −1.7471 reference is the same village point. It
  lies inside the existing extract and at approximately (296.5, 182.1) m in the game frame.
- **Plus Code [8CJW77G3+X4](https://plus.codes/8CJW77G3+X4)** decodes to 42.2774375, −1.7471875
  and re-encodes the OSM node, so the supplied code and coordinate agree.
- **GeoNames [6359801](https://www.geonames.org/6359801)** and **Wikidata
  [Q1912688](https://www.wikidata.org/wiki/Q1912688)** are **municipality-level** records. Their
  representative points (42.27799, −1.73127 and 42.27386491, −1.725587482 respectively) differ
  from the village centre and fall outside the village-scale extract. They are kept as
  municipality identifiers and are not substituted for the village point.
- The keys now live at `window.VF_MAP.place` in `map-data.js`, generated by
  `tools/geodata.py`, documented in [GEOGRAPHY.md](GEOGRAPHY.md), and asserted by
  `tests/geo.test.js`. **No visual or gameplay code changed**; the game remains offline.

Verification after this addition: Node 22 and 24 suites still **68/68**; `p0_boot` remains clean
(0 external requests, 0 errors); a live load of `yincana.html` exposes `VF_MAP.place` with no
console/page errors.
