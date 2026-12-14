# Breakwater · Mercado

This is an **invented** 56 × 50 m arena. It borrows architectural motifs from Villafranca, Navarra, not the town's street plan. The brick galleries, projecting balconies and terracotta palette take cues from the [local Baroque itinerary](https://www.vivevillafranca.es/ruta-barroca). The three square stages and octagonal upper stage of the skyline tower are inspired by [the municipal description of Santa Eufemia](https://www.villafranca.es/conoce-villafranca/monumentos/). Storefronts, signs and street names are fictional. No proprietary map imagery or extracted game assets are used. The separate [cultural mode](yincana.html) uses actual street and cadastral data; see [GEOGRAPHY.md](GEOGRAPHY.md).

## Programmer notes

Serve this directory over HTTP; opening it via `file://` can block WebGL image loading. Load `vendor/three.min.js`, `vendor/bw-post.js`, then `arena.js`. The latter exports:

- `BW_MAP`: map bounds, collision rectangles, two sets of starts, and a surface query. Each rectangle is centered at `(x,z)`; dimensions `w,d,h` run along X, Z, Y. Ground is Y=0, +Y is up; yaw=0 faces −Z, increasing yaw turns right. The same records drive rendering and game logic. Decorative details and foliage do not have their own collision shapes.
- `createArena(canvas)`: returns a Three.js scene, camera, renderer, `ready` promise, `resize()`, `render(dt,elapsedSeconds,overlay)`, `setQuality('high'|'low')` and `postState()`. Set the camera from the player pose and pass the view-model draw as the `overlay` callback. When WebGL2 HDR rendering is available, `render()` puts the world and view model into one linear half-float target and applies `vendor/bw-post.js` (bloom, ACES, filmic grade, vignette, grain, sRGB); without it the original direct render path is used. The promise settles after texture requests complete, including failures (reported in the console).

For the handoff, run `node --test tests/arena.test.cjs`. It checks walkable connectivity, geometry finiteness, local texture files, mesh/triangle budgets and the post-composer fallback using real Three.js geometry with renderer and DOM stubs. **This is not a GPU test.** Validate lighting, frame rate and WebGL compatibility on target hardware before shipping. The scene uses merged meshes, dynamic directional shadows, a procedural ground-contact mask, distance haze, a photographic environment, an adaptive pixel-ratio cap and an optional local cinematic post pipeline. It is not a photogrammetric reconstruction.

## Texture provenance

All files in `assets/arena/` are local [Poly Haven assets under CC0](https://polyhaven.com/license). Source links below correspond to the JPEG basenames; `.n.jpg` is the OpenGL normal map and `.arm.jpg` contains ambient occlusion, roughness and metalness. Surface maps are 1K. The atlas for fictional shop signs is drawn in memory.

- [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08), [Rough Plaster Brick 04](https://polyhaven.com/a/rough_plaster_brick_04), [Sandstone Blocks 04](https://polyhaven.com/a/sandstone_blocks_04), [Wood Planks Dirt](https://polyhaven.com/a/wood_planks_dirt) — Rob Tuytel.
- [Brick Wall 04](https://polyhaven.com/a/brick_wall_04) — Dario Barresi, Dimitrios Savva and Rico Cilliers.
- [White Stucco](https://polyhaven.com/a/white_stucco), [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02), [Wooden Gate](https://polyhaven.com/a/wooden_gate) — Amal Kumar.
- [White Rough Plaster](https://polyhaven.com/a/white_rough_plaster), [Wooden Garage Door](https://polyhaven.com/a/wooden_garage_door) — Dimitrios Savva.
- [Sandy Gravel](https://polyhaven.com/a/sandy_gravel) — Charlotte Baglioni.
- `leaf.jpg` / `leaf-alpha.jpg` and `fern.jpg` / `fern-alpha.jpg` are leaf diffuse / opacity maps only from [Tree Small 02](https://polyhaven.com/a/tree_small_02) and [Jacaranda Tree](https://polyhaven.com/a/jacaranda_tree), respectively.
- `sky.jpg` is a 4096 px downsample of [Kloofendal 48d Partly Cloudy (Pure Sky)](https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky), using the tone-mapped JPEG.
