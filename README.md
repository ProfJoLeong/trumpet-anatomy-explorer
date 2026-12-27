# Trumpet Anatomy Explorer

Standalone interactive 3D B♭ piston trumpet anatomy explorer built on the reusable Instrument Anatomy Viewer architecture (`src/viewer/` + per-instrument manifest and mechanism plugin in `src/instruments/trumpet/`).

## Features

- **Real-world scale 3D model** (~51.1 cm overall length, 12.7 cm bell diameter, ~138 cm open air column expanding up to ~188 cm with valves 1+2+3).
- **Camera views & controls:** Whole, Side, Top, Bell, Mouthpiece, Valve Section, Auto-Rotate, and About.
- **Bottom display dock:** Taken Apart (with separation slider), Inside / Airflow, Valves (interactive piston & combination panel), All Labels, Dimensions, and Reset.
- **34 selectable anatomical parts** across Mouthpiece & Leadpipe, Valve Section & Internals, Valve Slides & Intonation, and Bell & Structural Hardware.
- **Original internal valve mechanism:** Three pistons with six ports and three internal passages each, compressing helical steel springs, spring barrels, valve guides, dark felts, rubber bumpers, threaded top/bottom caps, casing ports, and dynamic 3D airflow rerouting (`mouthpiece → leadpipe → main tuning slide → valve 3 → valve 2 → valve 1 → bell`).
- **8-step Guided Tour:** Lips & mouthpiece vibration, expanding leadpipe, main tuning slide & water key, inside the piston & passages, valve combinations & tube length (all 7 lengths), slides & intonation correction, bell flare & radiation, and a short history of trumpet valves (Haydn's 1796 keyed trumpet concerto, Stölzel's 1814 letter, and Périnet's late-1830s piston design).
- **Mobile-first responsive layout:** Frosted translucent guided bottom sheet (~35% height) with minimise control, safe-area camera framing, and collapsible parts sheet.

## Architecture

- `src/viewer/` — Reusable, instrument-agnostic 3D viewer shell (`createInstrumentViewer.js`, `glbModelLoader.js`, `dimensionsOverlay.js`, `styles.css`). Contains zero hard-coded trumpet logic.
- `src/instruments/trumpet/trumpetManifest.js` — Declarative trumpet data (parts, mesh splits, clean PBR material overrides, camera presets, Taken Apart offsets, Inside/Airflow rules, guided tour, dimensions, terminology, and About/Credits).
- `src/instruments/trumpet/trumpetMechanismPlugin.js` — Brass valve/airflow mechanism plugin (authored internal valve geometry, spring compression, valve controls popover, dynamic airflow tubes/arrows, and physically accurate guided overlays).
- `docs/instrument-explorer-rules.md` — Instrument Explorers Lane rules.

## Attribution, Licence & Changes

- **External 3D shell:** Grab3D Trumpet (`grab3d-trumpet.glb`, 5 nodes, 4 meshes, 8,724 triangles), licensed under **CC0 1.0 Universal (Public Domain Dedication)**. Attribution is not legally required, and Grab3D is credited here and in the app's About modal in appreciation.
- **Material & texture changes:** All 12 photographic JPEG texture images embedded in the original Grab3D GLB were stripped to create `src/instruments/trumpet/assets/grab3d-trumpet-clean.glb` (288,132 bytes, 0 images/textures), preserving all 5 nodes, 4 meshes, and 8,724 triangles. Clean physically based materials are used throughout: lacquered brass, polished brass bell interior, silver/nickel-silver mouthpiece and trim, pearl finger-button inlays, dark felt, rubber bumper, and steel spring.
- **Original authored geometry:** All internal valve anatomy (pistons with 6 ports & 3 passages, springs, spring barrels, valve guides, felts, rubber bumpers, top/bottom caps, valve stems, pearl inlays, casing ports), missing exterior fittings (2nd valve slide & outer tubes, 1st-slide thumb saddle, water key & cork, polished bell interior lining), and airflow/physics overlays are authored originally in `trumpetMechanismPlugin.js`.
- **Reference notice:** Anatomical dimensions and valve history were cross-checked against public brass references (including Kuon trumpet anatomy data). No proprietary third-party CAD files (such as Pailler SolidWorks assemblies) are included in this repository or final bundle.

## Local Development & Build

```bash
npm install
npm run dev
npm run build
```

The standalone single-file HTML bundle is built to `dist/index.html`.
