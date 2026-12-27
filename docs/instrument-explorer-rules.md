# Instrument Explorers Lane — 3D Anatomy App Rules

**Created:** 2026-12-26 at Josephine's request after the Violin Anatomy Explorer was published and judged better presented than the How Violins reference.
**Canonical home:** this file. Registry entries EXP-01 onward summarise it. Read with `lane-antigravity.md` before sourcing a model, drafting an Antigravity prompt, checking an explorer, or publishing one.

## 1. Purpose and scope

1. **Anatomy exploration before playable emulation.** The default product is a 3D explorer students can orbit, label, take apart and use with guided explanations. It complements hands-on library Instrument Zoos and musician demonstration videos; it does not need to emulate playing sound accurately.
2. **Stand-alone first, integration later.** Build and verify each instrument as a stand-alone app. Push to GitHub when Josephine is satisfied it works. Integrate into Meet Your Instrument only after the reusable pattern has survived more than one instrument family.
3. **Do not replace previous apps.** A new model, mechanism or presentation experiment is an additional app/repo unless Josephine explicitly says otherwise. Name the container precisely: Project, conversation, workspace folder, standalone bundle and GitHub repo are different things.

## 2. Model sourcing and licence

4. **Find a licence-clean model first.** Rank candidates by licence for public GLB serving, separate named parts, internal structure, dimensional accuracy, correct part counts, visual/mechanical detail, format, price and file weight—in that order, not appearance alone.
5. **Browser delivery distributes geometry.** A web viewer sends GLB geometry to the visitor's browser. CC0/CC BY are cleanest. Paid royalty-free/marketplace licences require explicit written clarification for serving extractable GLB from a public educational website; “commercial use” is not enough.
6. **Inspect before adopting.** Download only with Josephine's go-ahead. Record creator, source URL, licence, credit wording, file sizes/hashes, node/mesh/material/texture counts, named parts, merged parts, missing internal parts, dimensions and stated limitations. View geometry from front/side/back/inside before trusting a listing.
7. **Provide the model to Antigravity.** Do not rely on Antigravity to invent accurate instrument geometry. Use a complete licensed model when adoption is approved; otherwise supply a model/reference for measurement and require rebuild against measured criteria. Antigravity's strengths are interface, viewer behaviour, part mapping, guided views and integration.
8. **Optimise delivery without changing geometry.** If a complete GLB exceeds Antigravity's 8 MiB attachment limit, send one valid ZIP containing an optimized GLB: preserve geometry/nodes/meshes/materials/textures, JPEG-recompress and resize only largest textures, verify counts and non-image buffer views byte-identical, record sizes/hashes, and disclose optimisation in prompt, README and About/Credits change notes.

## 3. Reusable viewer architecture

9. **One viewer shell, per-instrument manifest.** Shared shell handles model loading, orbit/zoom/reset, labels, selection/highlighting, information panel, guided views, taken-apart/inside modes, responsive layout, About/Credits and accessibility. Per-instrument package holds GLB, node-to-part mapping, part names/functions/materials/facts, label anchors, camera presets, guided steps, exploded offsets, hidden nodes, licence/credit and enabled controls.
10. **Mechanism modules may differ by family.** Strings: bow/bridge/soundpost/bass bar. Winds: joints/reed/keywork/bore/airflow. Brass: valves/slides/rotary valves. Trombone: hand slide. Harp: pedals/discs/rods. Piano: action/pedals. Percussion: heads/tension/tuning/bars/resonators. Put mechanism behaviour in manifest/plugin, not hard-coded shared-shell hacks.
11. **Internal anatomy must be visible and selectable.** If a part is merged into another mesh, extract/split it at load or preprocessing without duplication, or author it separately. Labels must anchor to the part itself. Internal parts must be reachable through Inside/Taken Apart and framed when selected.
12. **Student text explains the instrument, not the software.** No GLB/node/mesh/primitive/runtime/manifest/build/verification notes in student-facing descriptions. Keep implementation notes in README/manifest/developer documentation. Attribution lives in About/Credits and README, not as a persistent footer under every panel.

## 4. Guided views and domain accuracy

13. **Guided view tells a mechanism story.** Each tour should explain how sound is produced and transmitted for that instrument, in plain language, with camera framing, labels and arrows that match the physics.
14. **Motion arrows must be physically correct.** Vibration, rocking and oscillation are bidirectional/double-headed. A single-headed arrow is only for a labelled one-way process or a specific stroke/action, such as down-bow or up-bow. Generic bow travel goes either way.
15. **Place indicators where the action happens.** Example: violin string-vibration arrow belongs in the bowing zone between fingerboard and bridge, not over the fingerboard. Check label leaders, arrow placement and selected-part framing against the real instrument.
16. **Domain review is a gate.** Josephine's anatomical/playing corrections override agent reports. Record corrections as reusable checks for sibling instruments where they apply.

## 5. Controls and responsive presentation

17. **Group controls by purpose; no duplicates.** Top row: camera views and app actions. Bottom dock: display modes, toggles and Reset. Do not repeat Whole/Taken Apart/Inside Body under different labels in two places.
18. **Violin-proven grouping.** Top: Whole, Side, Back, Pegbox & Scroll, Bridge & F-Holes, Auto-Rotate, About. Bottom: Taken Apart, Inside Body, Bow, All Labels, Dimensions, Reset. Adapt names/presets per instrument while preserving the grouping logic.
19. **About replaces Credits as the button.** About explains purpose, how to use the explorer, scale and hands-on complement; full model credit/licence/change notes sit at the bottom of About. Do not add both About and Credits buttons unless Josephine asks.
20. **Header must not clip at 100%.** Title/subtitle and controls must wrap, scroll or shrink cleanly at common desktop widths and browser zoom. Check the exact width Josephine uses, not only a large design viewport.
21. **Mobile is a primary surface.** Guided card is a bottom sheet about 35% of viewport, frosted translucent about 88–92% opacity with readable opaque text, minimise control, camera reframed so the part sits above the sheet, other docks collapsed during tour. Parts panel must not shrink the 3D view to a strip; selecting a part collapses/minimises panel and frames the part; closing info keeps selection and refocuses it.
22. **Preview failure is not app failure.** Antigravity mobile preview may blank on a large WebGL bundle while the file loads. Download/open in Chrome and check the bundle/live URL before rebuilding.

## 6. Verification and publication

23. **Never trust “Verified” alone.** Inspect screenshots/live site for geometry, textures, labels, arrows, internal parts, selected-part framing, guided steps, About/Credits, duplicate controls, header clipping, mobile bottom sheet/dock, console/network errors and untouched scope.
24. **Phone and desktop both required.** Emulated mobile viewport is useful but not a substitute for Josephine's phone review when she is testing. Desktop GitHub Pages review is separate from local preview.
25. **Publish only on Josephine's go-ahead.** Public/private repo and GitHub Pages are explicit choices. Verify live Pages URL loads, asset paths work under repo subpath, deployment succeeded, attribution is present, and previous repos/apps were not modified.
26. **Record the process as we go.** Preserve verbatim prompts, attachments, model/licence evidence, screenshots, failures, quota/attachment workarounds, Josephine verdicts, commits and live URLs in a process record for a future case study. Mark gaps; do not reconstruct prompts from memory.

## 7. Routing

27. **Instrument Zoo work belongs in the Instrument Zoo prototype chat.** If it appears in main chat—often after Library navigation throws Josephine there—seed the side chat with context/state, point her there, and continue there. Reminders still deliver in main chat.
