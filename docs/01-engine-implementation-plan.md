# SEVEN SEEDS: engine implementation plan

Version 1, 2026-12-31. Companion document: [02-scenario.md](02-scenario.md) (story, chapters, script).

A third-person action-adventure for the browser. You are Nib, a pet mouse who has run five miles every
night and never gone anywhere. The whole game runs on the client: static files, WebGPU, no server.

## 1. What we take from the reference video, and what we change

The video (72 s, 9:16, *POV: you're a pet mouse*) was studied frame by frame.

| It does well | We keep it as | We push it further by |
|---|---|---|
| First-person snout, paws and whiskers in frame | **Snout-cam**, a hold-to-look mode with a gameplay use (scent trails) | Real strand fur on the snout, whiskers with physics, breathing |
| Comic timing with short lowercase captions | Caption system in the same dry voice | A voiced narrator (the hall clock) and reactive lines |
| Clock stamps (*1:15 AM: stakeout*) | Chapter structure: one night, 10 PM to 7 AM | The clock is a character |
| "Something is out there. It has EARS." → slippers | The stakeout gag, in chapter 1 | It pays off later: the slippers' owner has a real cat |
| Blue night / pink dusk palette | Moonlight against warm practicals | Bounce light, shafts, wet and frosted surfaces, per-room colour scripts |
| Flat cage set, repeated planes, plain walls | nothing | A whole house of scanned and modelled objects at true scale |
| Share with no one → shared | The emotional arc | Three lonely animals instead of two |

Weak points of the video we must beat: flat-shaded walls, uniform litter flakes, plastic ears, no surface
wear, one light mood per scene, hard-edged fur masks, almost no environmental storytelling.

## 2. Hard requirements

1. **WebGPU.** three.js `WebGPURenderer` with TSL node materials and compute. No WebGL fallback: without
   `navigator.gpu` the game shows a clear message.
2. **Client only.** Static hosting, no network calls after the assets load, saves in `localStorage`.
3. **Refined assets.** CC0 scanned/modelled props plus our own Blender work. Every licence is recorded.
4. **30 minutes or more** of authored play, not a loop.
5. **60 fps** at 1440p on a card of the RTX 3070 class, with quality presets and dynamic resolution below that.

## 3. Verified facts the plan rests on (checked 2026-12-31)

| Fact | Evidence |
|---|---|
| Blender 5.2.1 LTS runs headless | `blender --version` |
| Headless Chrome 159 exposes the real GPU | `game/tools/gpu-check.mjs`: not a fallback adapter; BC textures, timestamp queries, 16k textures |
| three.js 0.188.0 ships `LightProbeGrid` (GPU-baked L2 SH irradiance volume for WebGPU), `GTAONode`, `TRAANode`, `BloomNode`, `GodraysNode`, `DepthOfFieldNode`, `ClusteredLighting` | read in `node_modules/three/examples/jsm` |
| Poly Haven: 522 models, 879 textures, CC0, real-world dimensions | API catalogue |
| VSCO-2 CE: 3,187 files of orchestral samples, CC0 1.0 | repository `LICENSE` |
| Narrator voice: ZONOS3-Mini (MIT) built locally, stock voices included | its `LICENSE` file |
| Backup voice: Kokoro v1.0 ONNX | not needed in the end |

## 4. Technology choices

| Area | Choice | Why, and what was rejected |
|---|---|---|
| Renderer | three.js 0.188 `WebGPURenderer` + TSL | A renderer from raw WebGPU would spend the whole budget on plumbing. TSL still gives custom WGSL-level control for fur, particles and lighting. |
| Global illumination | `LightProbeGrid` baked on the GPU while a chapter loads, plus GTAO | Everything, moving or static, is lit by the same volume, so characters sit in the scene. Offline Cycles lightmaps look slightly better on walls but need a second UV set and per-level bakes. They stay as an upgrade path. |
| Physics | Rapier 0.21 (WASM) | Kinematic character controller, convex and trimesh colliders, and real dynamics: knocking over toys is half the fun of being fast. |
| Language/build | TypeScript, Vite | Static output, quick reload. |
| Character animation | **Procedural quadruped** in code | The local `motion-design` skill drives NVIDIA Kimodo, which only knows humanoid bipeds. A mouse and a cat need gait-phase legs with IK, spine springs and chain tails. This also gives perfect foot planting on uneven ground. |
| Fur | Instanced shell fur in TSL, strand cells hashed from the rest position | No UVs or fur cards needed, combable, works on any skinned mesh. |
| Audio | Web Audio: sampled orchestra (VSCO-2), synthesised effects, recorded narrator | Music follows the action bar by bar, which a rendered track cannot. |
| UI | HTML/CSS over the canvas | Sharp text, accessible, no texture cost. |

## 5. World scale

**1 unit = 5 cm.** Nib is about 1.8 units long; a chair seat is 9 units up; the bedroom is 90 × 100 units.
Rapier and the shadow maps behave best with objects between 0.1 and 100 units, and Poly Haven models only
need a uniform ×20.

| Quantity | Value |
|---|---|
| Scurry / sprint / zoomies speed | 9 / 14 / 21 u/s |
| Jump / double jump height | 2.4 / 4.2 u (12 cm / 21 cm) |
| Gravity | 42 u/s² (tuned for snap, not realism) |
| Comfortable step in level design | 2.0 u up, 6 u across |

## 6. Architecture

```
game/src
├─ main.ts                 boot, WebGPU gate, title screen
├─ core/                   Engine (fixed 60 Hz sim, interpolated render), Input (keys, mouse, pad), Assets,
│                          Events, math/springs, Save
├─ render/                 Renderer+Post, Lighting (moon, practicals, probe grid), Fur, Materials, Particles,
│                          Snow, Decals
├─ physics/                World wrapper, CharacterBody, colliders from assets, triggers
├─ creatures/              Rig (skeleton access), Quadruped (gait, IK, spine, tail), Mouse, Cat, Moth,
│                          Tinker, Hum
├─ game/                   Player (states, abilities), Camera (follow, snout-cam, rails), Chores, Pickups,
│                          Hazards, Companion (Dot), Director (cues, captions, objectives), HUD
├─ audio/                  Engine, Sampler, Score (adaptive), Sfx (synth), Voice
└─ levels/                 one file per chapter: placements, lights, triggers, encounters, beats
pipeline/                  fetch (Poly Haven), optimise (meshopt, texture compression), Blender builders,
                           audio builders, narrator recording
```

**Rules**
- The simulation runs at a fixed 60 Hz and never reads the renderer. Rendering interpolates.
- Every actor implements `fixedUpdate(dt)`, `update(dt, alpha)` and `dispose()`. A level owns its actors, so
  leaving a chapter frees everything.
- Levels are data plus a script. A placement line is `prop('ArmChair_01', x, z, yaw)`. The script reads like
  the scenario: `await say('...')`, `await arena(...)`, `await until(...)`.
- One seeded random generator for gameplay, so automated playtests repeat exactly.

## 7. Rendering

### Frame
1. Shadow maps: moon (one tight 2048² map that follows the player and snaps to texels) and up to two spots.
2. Scene pass with MRT: colour, view normal, velocity. Half-float.
3. GTAO at half resolution, multiplied into the ambient light only where possible.
4. Volumetric light: raymarched shafts for the moon through the window frames.
5. TRAA, then bloom (threshold on emissive), depth of field only in snout-cam and cinematics.
6. Grade per room (lift/gamma/gain in TSL), vignette, very light grain, AgX tone mapping.

### Lighting model
- One **key** (the moon, through real window geometry, so mullions fall across the floor).
- **Practicals** the player can read as places: embers, night-light, string lights, fridge, stove ring. Few
  have shadows; the rest are unshadowed point lights with tight ranges.
- **Bounce** from the probe grid, baked at load with two passes. Emissive meshes count as light in the bake.
- The hero carries a faint rim light so the silhouette always separates from dark floors.

### Fur
- 20 shells near, 12 mid, 6 far, drawn as one instanced skinned mesh.
- The strand cell is hashed from the *rest-pose root position*. Each strand tapers, bends along a baked comb
  direction and under velocity, and darkens to the root (self-shadow).
- Vertex colours painted in Blender hold length and coat colour. Bare skin (ears, nose, hands, tail) has length 0.
- Kajiya-Kay style highlight, plus backlight through the tips against the moon.

### Particles
Compute-updated storage buffers: dust motes in light shafts, falling snow outside, fluff burst, crumbs,
sparks, zoomies trail, steam.

### Budgets at High
| Item | Budget |
|---|---|
| Triangles after culling | 2.5 M including shells |
| Draw calls | 600 |
| Texture memory per chapter | 500 MB |
| GPU frame | 12 ms at 1440p |
| Download per chapter | 40 MB |

## 8. Physics and movement

- Capsule (radius 0.42) through Rapier's kinematic controller: autostep 0.45, snap 0.35, max slope 50°.
- Feel helpers, all in fixed ticks: coyote time 7, jump buffer 8, variable jump height, apex hang, landing
  squash, ledge pop (a small lift when the capsule clips an edge near the top).
- Colliders: boxes and cylinders written with the prop, convex hulls for clutter, trimesh for shells you walk
  inside (bookcase, cage, sofa undersides).
- Dynamic props (blocks, books, balls, cups) react to dashes and pounces. They sleep when idle.

## 9. Characters

| Character | Build | Animation |
|---|---|---|
| **Nib** | Blender: signed-distance body → volume mesh → quad remesh; separate eyes with cornea, whisker tubes, hands with fingers, ringed tail | Gait-phase quadruped with walk, trot and gallop; upright pose; ball pose; blink; ear, cheek and whisker springs |
| **Dot** | Same body, black-and-white coat, slimmer, notch in one ear | Same rig, different timing: she moves first and settles later |
| **Bishop** (cat) | Same pipeline, cat proportions, black coat, amber eyes | Same quadruped code at 1/3 cadence, plus stalk, swipe, pounce, loaf |
| **Fluffs** | Fur sphere with eyes | Squash-and-stretch hops, merge, burst |
| **Tinkers** | Clockwork tin beetles, hard surface | Key turns down as they lose energy |
| **The Hum** | Robot vacuum, hard surface | Physics drive, LED ring as its face |

## 10. What moves by itself

Nothing in this game can be hit, and Nib hits nothing (decided on 2026-12-31). What is big is avoided, what is small is startled.

- The cat, the vacuum cleaner, traps and beetles are small state machines: *notice → warn → act → rest*. Every
  danger has a visible and audible warning of at least 0.45 s, and a blow stops at the mouse it meets.
- The cat finds her way on a grid with room for her whole body; her hips follow her front feet.
- Bodies and things never pass through each other: colliders for what can be touched, a guard that keeps heads out
  of everything solid (`creatures/head.ts`, `physics/cover.ts`), and the tools `clip.js` and `headfuzz.js` that measure it.

## 11. Audio

- **Score:** a sequencer plays stems written in code (harp, pizzicato, celesta-like glockenspiel, clarinet,
  low strings, timpani) with intensity 0 to 3. Changes land on bar lines. Each room has a key and a motif;
  Nib's seven-note counting theme appears in all of them.
- **Effects:** synthesised (squeaks, steps per surface, pops, whooshes) plus short sampled percussion.
- **Voice:** recorded offline with ZONOS3-Mini; music ducks under it. Captions always show.
- 3D panning for enemies and practicals; a lowpass "under furniture" filter.

## 12. Asset pipeline

1. `fetch`: download the listed Poly Haven models (glTF 1k, hero props 2k) and tiling textures. Generic client
   name, no personal data in requests.
2. `blender/*`: headless builders for our own assets, each with a rendered contact sheet that gets looked at.
3. `optimise`: dedupe, weld, simplify by budget, meshopt compression, GPU texture compression (BC7 through
   KTX2 when it proves reliable, WebP otherwise).
4. `audio`: pick and trim samples, encode; record the narrator.
5. Output goes to `game/public/assets` with a manifest and `CREDITS.md`.

## 13. Which skills help, and where

| Skill | Used for |
|---|---|
| `blender-expert`, `bpy_skill`, `blender-core` | Headless rules, 5.2 API changes, review sheets |
| `blender-sculpting`, `blender-retopology` | Signed-distance bodies → clean quads for Nib, Dot, Bishop |
| `blender-hair`, `blender-hair-grooming` | Groom logic behind the shell-fur masks: length, comb, undercoat |
| `blender-rigging`, `blender-character-rigging` | Bone placement, weights, stress poses |
| `blender-hard-surface`, `blender-hardsurface-modeling` | Cage, wheel, the Hum, Tinkers, window frames |
| `blender-uv-baking`, `blender-texture-baking`, `blender-pbr-materials` | Ambient-occlusion and colour bakes for our props |
| `blender-environment-kits`, `blender-game-optimization`, `blender-export-pipelines`, `blender-asset-qa` | Room shells, budgets, glTF export, checks |
| `texture-mapping-3d` | Its principle, not its tool: recolour by region, never blend projections (coat patterns) |
| `motion-design` | Method: one shared gait phase, foot lock, contact sheets, tests through real input. Its Kimodo generator is for bipeds, so it is not used |
| `3d-animator` (`procedural.md`, `locomotion.md`) | Layer order for procedural pose: base → pose → additive → IK → look-at |
| `scenario-*` game-engine skills (Unity/Unreal/Godot gameplay, VFX, lighting) | Cross-check of game feel, encounter and VFX practice |

Skills that would be worth creating after this project: *webgpu-tsl-game* (post chain, shell fur, probe grids),
*procedural-quadruped* (gait and IK recipe) and *automated-playtest* (headless Chrome bot).

## 14. Testing

- `?test` exposes `window.__game`: teleport, step, read state, trigger beats. Tests use the real input path.
- A headless Chrome bot plays each chapter's critical path, saves screenshots, frame times and console errors.
- Every visual asset is judged on a rendered sheet *and* in the running game before it counts as done.
- Checks that matter: no console errors, no fall-through, every seed reachable, every beat completes, chapter
  memory returns to baseline after unloading.

## 15. Milestones

| # | Outcome | Done when |
|---|---|---|
| M1 | Engine skeleton: renderer, post, physics, input, camera, grey box | Running and jumping feels right with a capsule |
| M2 | Nib: model, fur, procedural animation | He looks alive in a close-up and at full sprint |
| M3 | Prop pipeline and the bedroom, lit | A screenshot looks like a film still |
| M4 | Chores, pickups, HUD, audio | One room is fun on repeat |
| M5 | Prologue and chapter 1 complete | Playable start to finish |
| M6 | Living room and the Hum | Three phases, each with its own answer |
| M7 | Kitchen | Vertical level complete |
| M8 | Bishop, the chase, the winter garden | Finale complete |
| M9 | Epilogue, options, balance, performance, credits | Whole game verified by bot and by eye |

## 16. Risks

| Risk | Answer |
|---|---|
| Shell fur cost at 1440p | Shell count by distance, fur excluded from the shadow pass, dynamic resolution |
| Shader compile hitches | `compileAsync` behind the chapter curtain |
| Probe grid leaks through thin walls | Rooms are separate chapters; keep probes off walls; GTAO hides the rest |
| Kinematic controller snagging on trimesh edges | Primitive colliders on the critical path, trimesh only for scenery |
| Too much scope | Chapters are independent files. Each one ships finished before the next starts |
