# GRAND LUXURY — Interactive Christmas Tree

**An opulent emerald-and-gold Christmas experience, built with React 19, TypeScript, React Three Fiber 9, Drei 10, postprocessing, and Tailwind CSS 4.**

![Technology](https://img.shields.io/badge/React-19-149883) ![Technology](https://img.shields.io/badge/Three.js-R3F_9-c6a461) ![Technology](https://img.shields.io/badge/TypeScript-strict-337b89)

## Quick start

Requires **Node.js 20.19+** (or Node.js 22+) and npm.

```bash
npm install
npm run dev
```

Open the URL printed by Vite (normally **http://localhost:5173**).

Build a production bundle:

```bash
npm run typecheck
npm run build
npm run preview
```

## Controls

| Gesture / control | Action |
|---|---|
| Drag horizontally with mouse or finger | Turn the Christmas tree |
| Flick and release | Spin with angular inertia and exponential friction |
| Move mouse / finger near the scene | Attract swirling golden snow/dust |
| **聚合成树** | Return ornaments and needles to their Christmas-tree positions |
| **散落星河** | Transform the tree into a free-floating chaos sphere |
| **Space** | Toggle CHAOS ↔ FORMED |
| Circular-arrow button | Reset tree rotation |

## Visual system

- Deep emerald-black environment, gilded borders, restrained cream accents, maximalist holiday typography.
- Camera is set to **[0, 4, 20]** with a 42° perspective field of view.
- Drei **Lobby HDRI** environment + gold/warm and emerald accent lights.
- `@react-three/postprocessing` **Bloom**, `luminanceThreshold={0.8}`, `intensity={1.2}` (with Vignette).
- 22,500 foliage needle particles on desktop, implemented with GPU `THREE.Points` and custom GLSL shaders. GPU interpolates per-needle `aChaos` and `position` (target).
- Three ornament families use `THREE.InstancedMesh` instead of one draw call per object: 58 wrapped gift boxes (heavy), 235 colored metallic baubles (medium), and 760 illuminated bulbs (light). Two instanced golden-ribbon meshes decorate the gifts.
- Each ornament has `ChaosPosition`, `TargetPosition`, and spring/velocity/offset animation state. Forming progress uses exponential frame-rate-independent lerp with different response constants for each family.
- 1,150 interactive gold-dust particles are animated by pointer-attraction physics, swirl forces, elastic anchors, and drag.
- Star topper, two gold helical garlands, and a premium pedestal fade in / out according to formation progress.
- Mobile and reduced-motion devices use a lower object count and capped DPR.

## Source structure

```text
src/
  App.tsx                   # Editorial UI, mode machine, swipe inertia, cursor mapping
  styles.css                # Tailwind entry + responsive luxury design system
  lib/
    types.ts                # CHAOS/FORMED state, transition and gesture types
    treeMath.ts             # Seeded dual-position sampling + damping
  components/
    Scene.tsx               # Lights, HDRI, camera, scene graph, post effects
    Foliage.tsx             # Points / GLSL dual-position vertex interpolation
    Ornaments.tsx           # Colorful instanced gifts, baubles, lights, physics weights
    GoldDust.tsx            # Cursor gravity and swirled gold-snow particles
    LuxuryAccents.tsx       # Star, gold garlands, royal pedestal
```

## Tuning

- Want **more sparkle**? Increase GoldDust `count` in `Scene.tsx` (mobile / desktop counts differ).
- Want the tree to **assemble faster**? Increase `1.12` in `Scene.tsx` (global transition speed), then adjust family `lerpSpeed` in `Ornaments.tsx`.
- Want the flick to **coast longer**? Decrease `2.12` (rotation friction) in `Scene.tsx`.
- Want **stronger gold-dust gravity**? Increase `2.2` in `GoldDust.tsx`.
- Want **brighter Bloom**? Change `intensity={1.2}` but consider HDR tone-mapping on different displays.

## Runtime note

The **Lobby HDRI** is loaded by Drei's environment preset from the online asset host. If this request fails, a render error boundary removes the HDRI while the scene's direct lighting continues to operate. The page otherwise uses only procedurally created 3D elements. An internet connection is needed for the initial HDRI and Google Fonts downloads; all object geometry and gesture logic remain local. If fonts are unavailable, the layout falls back to installed serif/sans-serif families.

## Quality and privacy

No data collection, analytics, account, API key, or personal-data access. Interactions are performed entirely in the browser; the app requests only GPU/WebGL rendering and publicly hosted HDRI/font assets.
