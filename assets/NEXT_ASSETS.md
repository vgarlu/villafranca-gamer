# Next-pass assets (CC BY 4.0, local — no runtime network)

These files were added for the AAA-style visual pass. They are local and must not be
fetched from a CDN at runtime. Per-asset licence/credit text is next to each asset.

| Use | File | Source / author | Licence | Technical notes |
|---|---|---|---|---|
| Tour avatar | `assets/tour/nathan.glb` | *Nathan Animated 003 - Walking 3D Man* by Renderpeople (Sketchfab) | CC BY 4.0 | 19,458 tris, 89 bones, 1024 maps, clip `Take 001` 2.23 s walking loop. Dequantized. |
| Tour backpack | `assets/tour/hiking_pack.glb` | *Grey hiking backpack* by Scenario (Hugging Face scenario-labs 3d-collection) | CC BY 4.0 | 30,782 tris, 2048 maps, static prop, AI-generated (meshy-7-img23d). |
| Arena bot candidate (evaluated, not adopted) | `assets/actors/next/operator_ex4.glb` | *Ex4* by Nelson03 (Sketchfab) | CC BY 4.0 | 29,899 tris, 66 bones, T-pose rest pose, 1 clip (`mixamo.com` 3.47 s). Includes built-in rifle parts; team-accent/IK re-authoring was out of scope for this pass. |
| Arena bot candidate (evaluated, not adopted) | `assets/actors/next/soldier_face.glb` | *Soldier fully rigged character* by Bad boy for life (Sketchfab) | CC BY 4.0 | 23,863 tris, 66 bones, T-pose rest pose, visible face, 1 clip (`mixamo.com` 11.47 s). |
| FPS device 0 (VOLT) | `assets/fps/carbine.glb` | *fps animated carbine* by DJMaesen (Sketchfab) | CC BY 4.0 | 25,103 tris, 50 bones, skinned first-person arms + gun, 2K maps converted to WebP, clip `allanims` 7.4 s. |
| FPS device 1 (ECHO) | `assets/fps/sniper.glb` | *sniper animated* by DJMaesen (Sketchfab) | CC BY 4.0 | 20,747 tris, 49 bones, skinned first-person arms + scoped rifle, 2K maps, WebP, clip `allanims` 6.5 s. |
| FPS device 2 (NOVA) | `assets/fps/smg.glb` | *fps smg9 animated* by DJMaesen (Sketchfab) | CC BY 4.0 | 22,168 tris, 47 bones, skinned first-person arms + SMG, 2K maps, WebP, clip `allanims` 7.37 s. |

## Integration hints

- These are plain uncompressed GLB files (no meshopt/Draco). Load with the existing
  three r160 `THREE.GLTFLoader` wrapper (`vendor/actor-gltf.js`). WebP texture support
  is present in the current Chrome target, but Node stubs must not assume image data.
- The FPS assets are authored X=side, Y=length, Z=up. Rotate about X to bring the
  barrel into camera space (camera looks down −Z) and test framing; do not assume the
  yellow viewer text or a raw origin is already game-ready.
- Each FPS file includes both first-person arms and the weapon. Freeze the single
  baked animation at a clean aim frame (frame 0 was used by the PULSE reference
  project) for a static hold, then layer the game's existing procedural bob, recoil,
  ADS, sprint, swap and reload transforms. The full clip is a showcase reel, not one
  gameplay state.
- For menu loadout previews, hide the arms and frame the gun meshes only; otherwise a
  crop of first-person arms appears inside the card.
- Keep all original credit strings visible in the credits and docs. No new runtime
  network requests are allowed; these files are in `assets/` and served locally.
- The current `assets/actors/model.js` soldier remains as the fallback until any new
  bot asset is proven to load, animate and look better in the actual arena.

## Prepared but not wired

- `assets/audio/shots/` — CC0 recorded single-shot gunshot crops from *The Free
  Firearm Sound Library* (OpenGameArt), with a README mapping them to VOLT/ECHO/NOVA.
  These are intentionally not loaded by the shipped game yet; the existing
  synthesised WebAudio shot layer is unchanged. A future audio pass should load,
  level-balance and audition them before replacing or layering the synth.
