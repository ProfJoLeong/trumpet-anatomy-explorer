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

The instrument depicted closely follows the anatomy of a real trumpet and is intended for educational purposes. Proportions and details may not meet manufacturing standards.

## Credits

- **3D model:** Trumpet by Grab3D, CC0 — modified (body split into components, clean materials replacing photographic textures, internal piston passages/springs/guides/felts authored, 2nd valve slide/saddle/water key and hollow mouthpiece authored)
- **Initial research leads:** Microsoft Copilot — independently checked before use
- **Research verification, model inspection and prompt engineering:** Muse
- **App development:** Antigravity
- **Human Architect and final verification:** Prof Jo Leong

## Local Development & Build

```bash
npm install
npm run dev
npm run build
```

The standalone single-file HTML bundle is built to `dist/index.html`.

## Copyright

© 2026 Jo L. All rights reserved.

No license is granted for the original code and content in this repository. This repository is public so the site can be hosted on GitHub Pages; except as noted below, the code and content may not be reproduced, re-uploaded, or distributed in any form without written permission. The trumpet shell model is from Grab3D under CC0; that model remains available under CC0.
