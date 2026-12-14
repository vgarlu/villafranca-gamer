# Villafranca · tour art credits

This file records the visual assets added to the third-person cultural tour
(`yincana.html` / `world.js`). They are stored locally and loaded without a CDN
or any runtime network request. Map-data provenance is unchanged: see
[GEOGRAPHY.md](GEOGRAPHY.md) and the in-game credits for OpenStreetMap and
Gobierno de Navarra / SITNA. The existing font, Three.js and stop-source credits
remain in the credits panel and their licence files under `assets/`.

## Protagonist · Renderpeople (CC BY 4.0)

`assets/tour/nathan.glb` — *Nathan Animated 003 - Walking 3D Man*. It is
rendered skinned with an `AnimationMixer` (89 bones, 19,458 triangles, one
2.233 s walking clip) and scaled to about 1.78 m. The procedural runner stays
behind it as the immediate/loaded-failure fallback. Required attribution text
(copied from `assets/tour/LICENSE-nathan.txt`):

> This work is based on "Nathan Animated 003 - Walking 3D Man"
> (https://sketchfab.com/3d-models/nathan-animated-003-walking-3d-man-143a2b1ea5eb4385ae90a73657aca3bc)
> by Renderpeople (https://sketchfab.com/3d-models/nathan-animated-003-walking-3d-man-143a2b1ea5eb4385ae90a73657aca3bc)
> licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/).
>
> Converted to glTF and optimized for the web by paprika3D. The downloaded GLB was
> dequantized and stored locally as assets/tour/nathan.glb.

## Explorer backpack · Scenario (CC BY 4.0)

`assets/tour/hiking_pack.glb` — *Grey hiking backpack*. It is attached to the
avatar's spine bone, tinted toward the teal explorer-pack palette, and follows
the walk cycle. It is decorative only; if it fails to load or has no spine to
attach to (or is not cleanly seated in a future art pass) the tour continues
without it. Required attribution text (copied from
`assets/tour/LICENSE-hiking-pack.txt`):

> "Grey hiking backpack"
> (https://huggingface.co/datasets/scenario-labs/3d-collection/tree/main/assets/scenario_asset_3Hv78JNNRWdya69C4MnjG4Rs)
> by Scenario, licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
> AI-generated with meshy-7-img23d. Converted and optimized for the web by paprika3D.
> The downloaded GLB was dequantized and stored locally as assets/tour/hiking_pack.glb.

## Town materials and sky · Poly Haven (CC0), shared with the Mercado arena

The tour reuses the existing CC0 files in `assets/arena/`; no new copies were
added. Full author/provenance notes are in [ARENA.md](ARENA.md), including the
mapping of basenames to source pages. The five surface sets used by the tour are
`brick_wall_04` (diffuse, normal, ARM), `white_stucco` (diffuse, normal),
`rough_plaster_brick_04` (diffuse, normal), `clay_roof_tiles_02` (diffuse) and
`cobblestone_floor_08` (diffuse, normal, ARM). `sky.jpg` is the shared 4K
photographic pure sky, used as both the background and the PMREM environment
map. All are [Poly Haven assets under CC0](https://polyhaven.com/license).

- [Brick Wall 04](https://polyhaven.com/a/brick_wall_04) — Dario Barresi, Dimitrios Savva and Rico Cilliers.
- [White Stucco](https://polyhaven.com/a/white_stucco), [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02) — Amal Kumar.
- [Rough Plaster Brick 04](https://polyhaven.com/a/rough_plaster_brick_04), [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08), [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky) — Rob Tuytel.

The tour generates its window/door/façade atlas in memory and keeps using it for
openings and signs; wall bases, roofs and paving swap to the photographic maps
asynchronously. The generated maps remain the first-frame fallback if an image
fails. The arena and tour still share the same files under `assets/arena/`.

Foreground broadleaf tree canopies use alpha-cut leaf cards. Their pair
`assets/tour/leaf-sprig.jpg` and `leaf-sprig-alpha.jpg` is a square crop of the
shared CC0 leaf diffuse / opacity maps `assets/arena/leaf.jpg` and
`leaf-alpha.jpg` (Poly Haven Tree Small 02, provenance noted in
[ARENA.md](ARENA.md)). The crop keeps the sprig away from the atlas edge so
mipmaps do not bleed neighbouring opaque regions; no new external asset was
downloaded. If the pair is unavailable the tour falls back to a generated
leaf-sprig card pair.

## Runtime notes

- No CDN, remote font or network API is used. `vendor/actor-gltf.js` is the
  local Three.js r160 `GLTFLoader` (MIT, see `vendor/three.LICENSE`).
- The shared cinematic post-processing module is `vendor/bw-post.js` (global
  `BWPost`, already loaded by the arena). `yincana.html` loads it locally before
  `world.js`; the tour uses it only when `BWPost.supported(renderer)` is true.
  Current tour options: `exposure: 1.02`, `bloom: 0.25`, `threshold: 0.9`,
  `knee: 0.4`, `vignette: 0.24`, `grain: 0.014`, `saturation: 1.05`,
  `contrast: 1.02`, `msaa: 2`, `bloomScale: 0.25`. If the module is missing, the renderer is not
  WebGL2/HDR-capable, or a pass throws, the tour falls back to the direct
  ACES-tone-mapped `renderer.render` path. The vendor module itself is not
  modified by the tour.
- The GLB is requested once per world and the mixer/animation is stopped and the
  loaded geometry/materials are disposed by `world.dispose()`. The static
  environment's shared textures are owned by the material set and disposed too.
- Walk cadence is mapped from ground speed (5 m/s walking → about a 1.05 s loop;
  sprinting 10.5 m/s → about a 0.73 s loop, capped) so the animation reads as
  walking/sprinting rather than sliding.
- Credits added to the in-game credits panel: Renderpeople, Scenario and a
  Poly Haven CC0 link, in addition to the existing OSM, SITNA/CC BY, font and
  Three.js credits.
