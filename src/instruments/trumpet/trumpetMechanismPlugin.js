import * as THREE from 'three';

/**
 * Trumpet-specific mechanism & airflow plugin for the reusable Instrument Anatomy Viewer.
 * Keeps all brass valve/airflow/internal-mechanism geometry and interaction strictly out of
 * the shared viewer shell:
 *  - Original internal valve anatomy for valves 1, 2, 3: pistons with 6 ports & 3 internal
 *    passages, spring barrels, compressing helical steel springs, valve guides, dark felts,
 *    rubber bumpers, top/bottom caps, valve stems, pearl inlays, and casing ports.
 *  - Original fine exterior fittings missing from the Grab3D external shell: 2nd valve slide
 *    & outer tubes, 1st-slide thumb saddle, water key & cork, and polished brass bell interior.
 *  - Interactive valve pressing (individual & all 7 combinations), animated piston travel,
 *    spring compression, and dynamic 3D airflow rerouting (mouthpiece -> leadpipe -> main
 *    tuning slide -> valve 3 -> valve 2 -> valve 1 -> bell).
 *  - Physically accurate guided-tour overlays (bidirectional lip vibration, vertical
 *    double-headed piston motion, directional labelled airflow, bell radiation waves).
 */

const VALVE_CONFIGS = [
  { index: 1, x: -2.61, z: -0.42, addedCm: 16, semitones: 2, label: '1st Valve', slideLabel: 'Whole step (−2)' },
  { index: 2, x: -0.21, z: -0.35, addedCm: 7, semitones: 1, label: '2nd Valve', slideLabel: 'Half step (−1)' },
  { index: 3, x: 2.19, z: -0.28, addedCm: 27, semitones: 3, label: '3rd Valve', slideLabel: 'Minor 3rd (−3)' },
];

const BASE_TUBE_CM = 138; // Approximate Bb trumpet open tube length (~138–140 cm)
const PISTON_TRAVEL_CM = 1.32; // Realistic vertical piston stroke (~13.2 mm, stays cleanly above bottom cap)

const COMBINATION_PRESETS = [
  { id: 'open', label: 'Open', valves: [false, false, false], semitones: 0, addedCm: 0, note: 'Shortest air column (open harmonics)' },
  { id: '1', label: '1', valves: [true, false, false], semitones: 2, addedCm: 16, note: '1st valve adds ~16 cm (−2 semitones)' },
  { id: '2', label: '2', valves: [false, true, false], semitones: 1, addedCm: 7, note: '2nd valve adds ~7 cm (−1 semitone)' },
  { id: '3', label: '3', valves: [false, false, true], semitones: 3, addedCm: 27, note: '3rd valve adds ~27 cm (−3 semitones)' },
  { id: '12', label: '1+2', valves: [true, true, false], semitones: 3, addedCm: 23, note: '1st + 2nd adds ~23 cm (−3 semitones)' },
  { id: '13', label: '1+3', valves: [true, false, true], semitones: 5, addedCm: 43, note: '1st + 3rd adds ~43 cm (−5 semitones; extend 3rd slide)' },
  { id: '23', label: '2+3', valves: [false, true, true], semitones: 4, addedCm: 34, note: '2nd + 3rd adds ~34 cm (−4 semitones)' },
  { id: '123', label: '1+2+3', valves: [true, true, true], semitones: 6, addedCm: 50, note: 'All 3 valves add ~50 cm (−6 semitones; extend 1st & 3rd slides)' },
];

export function createTrumpetMechanismPlugin({ scene }) {
  const reducedMotionQuery =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)')
      : null;
  let prefersReducedMotion = Boolean(reducedMotionQuery?.matches);
  if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
    reducedMotionQuery.addEventListener('change', (e) => {
      prefersReducedMotion = e.matches;
    });
  }

  // Shared clean PBR materials (zero photographic texture images)
  // Match Grab3D's lacquered_brass linear RGB [0.85, 0.67, 0.22] so authored slides/fittings blend seamlessly
  const grabBrassColor = new THREE.Color().setRGB(0.85, 0.67, 0.22, THREE.LinearSRGBColorSpace);
  const mats = {
    brass: new THREE.MeshStandardMaterial({
      name: 'lacquered_brass_authored',
      color: grabBrassColor,
      metalness: 0.88,
      roughness: 0.22,
      envMapIntensity: 1.05,
    }),
    polishedBellInterior: new THREE.MeshStandardMaterial({
      name: 'polished_brass_bell_interior',
      color: 0xebc65c,
      metalness: 0.94,
      roughness: 0.13,
      envMapIntensity: 1.2,
      side: THREE.DoubleSide,
    }),
    silver: new THREE.MeshStandardMaterial({
      name: 'silver_nickel_authored',
      color: 0xdbe0e6,
      metalness: 0.92,
      roughness: 0.15,
      envMapIntensity: 1.12,
    }),
    pistonAlloy: new THREE.MeshStandardMaterial({
      name: 'monel_piston_authored',
      color: 0xd0d6de,
      metalness: 0.9,
      roughness: 0.18,
      envMapIntensity: 1.08,
    }),
    passageInterior: new THREE.MeshStandardMaterial({
      name: 'piston_passage_brass',
      color: 0xb8862b,
      metalness: 0.78,
      roughness: 0.28,
    }),
    pearl: new THREE.MeshStandardMaterial({
      name: 'pearl_inlay_authored',
      color: 0xf6f1e6,
      metalness: 0.1,
      roughness: 0.16,
      envMapIntensity: 1.1,
    }),
    darkFelt: new THREE.MeshStandardMaterial({
      name: 'dark_felt_authored',
      color: 0x2a231e,
      metalness: 0.0,
      roughness: 0.94,
    }),
    rubberBumper: new THREE.MeshStandardMaterial({
      name: 'rubber_bumper_authored',
      color: 0x22252a,
      metalness: 0.0,
      roughness: 0.8,
    }),
    steelSpring: new THREE.MeshStandardMaterial({
      name: 'steel_spring_authored',
      color: 0xaab2bc,
      metalness: 0.88,
      roughness: 0.26,
    }),
    valveGuide: new THREE.MeshStandardMaterial({
      name: 'nylon_valve_guide_authored',
      color: 0xebe6dc,
      metalness: 0.02,
      roughness: 0.55,
    }),
    cork: new THREE.MeshStandardMaterial({
      name: 'water_key_cork_authored',
      color: 0xb38252,
      metalness: 0.0,
      roughness: 0.88,
    }),
    casingPort: new THREE.MeshStandardMaterial({
      name: 'casing_port_ring',
      color: 0x7c5820,
      metalness: 0.75,
      roughness: 0.35,
    }),
  };

  // Overlay materials for airflow & physics arrows
  const airflowBaseMat = new THREE.MeshBasicMaterial({
    color: 0x1a7c9c,
    transparent: true,
    opacity: 0.86,
  });
  const airflowDetourMat = new THREE.MeshBasicMaterial({
    color: 0xd96b16,
    transparent: true,
    opacity: 0.94,
  });
  const airflowBeadBaseMat = new THREE.MeshBasicMaterial({ color: 0x56d4f5 });
  const airflowBeadDetourMat = new THREE.MeshBasicMaterial({ color: 0xffb14a });
  const goldArrowMat = new THREE.MeshBasicMaterial({ color: 0xd96b16, transparent: true, opacity: 0.92 });
  const tealArrowMat = new THREE.MeshBasicMaterial({ color: 0x1a7c9c, transparent: true, opacity: 0.92 });

  const pluginRoot = new THREE.Group();
  pluginRoot.name = 'trumpet_mechanism_authored';
  scene.add(pluginRoot);

  const airflowGroup = new THREE.Group();
  airflowGroup.name = 'trumpet_airflow_overlay';
  airflowGroup.visible = false;
  scene.add(airflowGroup);

  const tourOverlayRoot = new THREE.Group();
  tourOverlayRoot.name = 'trumpet_tour_overlays';
  tourOverlayRoot.visible = false;
  scene.add(tourOverlayRoot);

  // Runtime state
  let viewerCtx = null;
  let viewMode = 'normal';
  let explodeAmount = 0;
  let popoverOpen = false;
  let popoverMinimized = false;
  let activeTourStage = null;
  const pressedValves = [false, false, false];
  const currentPress = [0, 0, 0]; // smooth 0..1 animation per valve

  const extraRaycastTargets = [];
  const explodeRecords = []; // { obj, basePos, offset, partIds }
  const partOffsetLookup = new Map();
  const valveAssemblies = []; // per-valve references for animation
  const glbPistonNodes = [null, null, null];
  const glbPistonBasePos = [null, null, null];
  let mouthpieceBoreGroup = null;
  const insideTranslucentMaterials = [];

  // Airflow animation state
  let airflowCurves = []; // [{ curve, isDetour, length }]
  const airflowBeads = [];
  let totalAirflowLength = 1;

  // Tour overlay animation state
  const tourStages = new Map();
  const tourOscillators = [];
  const tourRings = [];

  // UI elements for valve dock control
  let valveDockBtn = null;
  let valvePopoverEl = null;

  function tagMesh(mesh, partId, { raycast = true } = {}) {
    mesh.userData.pluginPartId = partId;
    if (raycast) extraRaycastTargets.push(mesh);
    if (viewerCtx?.model) {
      viewerCtx.model.registerExtraPartMesh(partId, mesh);
    }
    return mesh;
  }

  function registerExplode(obj, offsetVec, partIds = []) {
    const rec = {
      obj,
      basePos: obj.position.clone(),
      offset: offsetVec.clone(),
      partIds,
    };
    explodeRecords.push(rec);
    for (const pid of partIds) {
      partOffsetLookup.set(pid, rec);
    }
  }

  function buildHelicalSpringGeometry(radius, height, turns, tubeRadius) {
    const pts = [];
    const steps = turns * 18;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const angle = t * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, steps, tubeRadius, 8, false);
  }

  function buildAuthoredTrumpetParts() {
    // 1. Polished brass bell interior lining (conical/flared inner surface inside Grab3D bell)
    // Bell axis sits near Y = +1.41, Z = +2.17, flaring from X = +12.5 (r=1.35) to X = +25.4 (r=6.18)
    const bellPts = [];
    for (let i = 0; i <= 18; i++) {
      const t = i / 18;
      const x = 12.8 + t * 12.55;
      const r = 1.25 + 4.92 * Math.pow(t, 2.35);
      bellPts.push(new THREE.Vector2(r, x - 12.8));
    }
    const bellInnerGeo = new THREE.LatheGeometry(bellPts, 36);
    bellInnerGeo.rotateZ(-Math.PI / 2);
    const bellInnerMesh = new THREE.Mesh(bellInnerGeo, mats.polishedBellInterior.clone());
    bellInnerMesh.position.set(12.8, 1.41, 2.17);
    tagMesh(bellInnerMesh, 'bell-flare', { raycast: false });
    pluginRoot.add(bellInnerMesh);

    // 1b. Authored hollow mouthpiece internal bore profile (cup 16.5 mm -> throat 3.7 mm -> flaring backbore 8.5 mm)
    // Positioned to match the seated mouthpiece (shank inserted ~4.0 cm inside receiver/leadpipe; rim at X = -23.14)
    mouthpieceBoreGroup = new THREE.Group();
    mouthpieceBoreGroup.position.set(-23.05, -1.01, -2.86);
    mouthpieceBoreGroup.visible = false;
    const mpProfile = [
      new THREE.Vector2(0.83, 0.0),   // 16.6 mm inner rim diameter at X = -23.05
      new THREE.Vector2(0.80, 0.45),  // cup wall
      new THREE.Vector2(0.62, 1.15),  // mid cup
      new THREE.Vector2(0.32, 1.85),  // cup shoulder
      new THREE.Vector2(0.185, 2.35), // 3.7 mm throat constriction (X ≈ -20.7)
      new THREE.Vector2(0.19, 2.95),  // throat exit
      new THREE.Vector2(0.28, 4.6),   // backbore taper
      new THREE.Vector2(0.36, 6.6),   // mid backbore
      new THREE.Vector2(0.425, 8.5),  // 8.5 mm shank end inside leadpipe
    ];
    const mpBoreGeo = new THREE.LatheGeometry(mpProfile, 28);
    mpBoreGeo.rotateZ(-Math.PI / 2);
    const mpBoreMat = new THREE.MeshStandardMaterial({
      name: 'mouthpiece_internal_bore',
      color: 0xc29242,
      metalness: 0.72,
      roughness: 0.28,
      side: THREE.DoubleSide,
    });
    const mpBoreMesh = new THREE.Mesh(mpBoreGeo, mpBoreMat);
    tagMesh(mpBoreMesh, 'mouthpiece-throat', { raycast: false });
    mouthpieceBoreGroup.add(mpBoreMesh);
    pluginRoot.add(mouthpieceBoreGroup);
    registerExplode(mouthpieceBoreGroup, new THREE.Vector3(-9.5, 0, 0), ['mouthpiece-throat']);

    // Helper: realistic water key (spit valve) assembly with saddle, hinge, coiled steel spring, lever, thumb paddle, cup & cork pad
    function buildWaterKeyAssembly(partId) {
      const g = new THREE.Group();
      const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.46), mats.brass.clone());
      saddle.position.set(-0.55, 0.14, 0);
      const hingePin = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.56, 10), mats.silver.clone());
      hingePin.rotation.x = Math.PI / 2;
      hingePin.position.set(-0.55, -0.02, 0);
      const springCoil = new THREE.Mesh(buildHelicalSpringGeometry(0.16, 0.42, 4, 0.035), mats.steelSpring.clone());
      springCoil.rotation.x = Math.PI / 2;
      springCoil.position.set(-0.55, -0.02, -0.21);
      const lever = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 10), mats.brass.clone());
      lever.rotation.z = Math.PI / 2 - 0.07;
      lever.position.set(-0.15, -0.14, 0);
      const thumb = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.16, 14), mats.brass.clone());
      thumb.position.set(-1.72, -0.28, 0);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 16), mats.brass.clone());
      cup.position.set(1.05, 0.04, 0);
      const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 16), mats.cork.clone());
      cork.position.set(1.05, 0.22, 0);
      const nipple = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.2, 14), mats.brass.clone());
      nipple.position.set(1.05, 0.38, 0);
      for (const m of [saddle, hingePin, springCoil, lever, thumb, cup, cork, nipple]) {
        tagMesh(m, partId);
        g.add(m);
      }
      return g;
    }

    // 2a. Main Tuning Slide Water Key & Cork (flush on underside of main tuning slide lower bow at Y = -5.98)
    const mainWaterKeyGroup = buildWaterKeyAssembly('water-key');
    mainWaterKeyGroup.position.set(9.85, -6.48, -0.12);
    pluginRoot.add(mainWaterKeyGroup);
    registerExplode(mainWaterKeyGroup, new THREE.Vector3(6.5, -1.8, 0), ['water-key']);

    // 2b. Realistic 3rd Valve Slide with curved-out knuckles (Z = -0.58 -> -2.95) keeping full clearance from
    // Main Tuning Slide (Z >= -1.42) and Leadpipe (Z = -1.92) in all views (Side, Top, End-on, Taken Apart).
    // At rest, the slide is FULLY INSERTED: outer lacquered brass tubes extend all the way to the U-bow ferrules,
    // hiding the silver unplated inner slide legs inside until Taken Apart pulls the slide out!
    const slide3OuterMat = mats.brass.clone();
    const slide3InnerMat = mats.silver.clone();
    const slide3BowMat = mats.brass.clone();
    insideTranslucentMaterials.push(slide3OuterMat, slide3InnerMat, slide3BowMat);

    // Outer stationary brass tubes with curved-out knuckles from Valve Casing 3 (X=+2.45, Z=-0.58) out to Z=-2.95,
    // then running straight and parallel along X out to X=+9.95 (flush with the seated U-bow ferrules)
    const slide3OuterGroup = new THREE.Group();
    const s3OuterUpperCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.45, -4.58, -0.58),
      new THREE.Vector3(3.05, -4.58, -1.55),
      new THREE.Vector3(3.75, -4.58, -2.52),
      new THREE.Vector3(4.55, -4.58, -2.95),
      new THREE.Vector3(7.2, -4.58, -2.95),
      new THREE.Vector3(9.95, -4.58, -2.95),
    ]);
    const s3OuterLowerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.45, -7.18, -0.58),
      new THREE.Vector3(3.05, -7.18, -1.55),
      new THREE.Vector3(3.75, -7.18, -2.52),
      new THREE.Vector3(4.55, -7.18, -2.95),
      new THREE.Vector3(7.2, -7.18, -2.95),
      new THREE.Vector3(9.95, -7.18, -2.95),
    ]);
    const s3OuterUpper = new THREE.Mesh(new THREE.TubeGeometry(s3OuterUpperCurve, 28, 0.56, 16, false), slide3OuterMat);
    const s3OuterLower = new THREE.Mesh(new THREE.TubeGeometry(s3OuterLowerCurve, 28, 0.56, 16, false), slide3OuterMat);
    // Brass ferrule rings at the ends of the outer tubes
    const s3OuterFerruleTop = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.36, 16), mats.brass.clone());
    s3OuterFerruleTop.rotation.z = Math.PI / 2;
    s3OuterFerruleTop.position.set(9.85, -4.58, -2.95);
    const s3OuterFerruleBot = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.36, 16), mats.brass.clone());
    s3OuterFerruleBot.rotation.z = Math.PI / 2;
    s3OuterFerruleBot.position.set(9.85, -7.18, -2.95);
    // Slide brace connecting outer 3rd slide legs
    const s3OuterBrace = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.45, 10), mats.brass.clone());
    s3OuterBrace.position.set(6.4, -5.88, -2.95);
    for (const m of [s3OuterUpper, s3OuterLower, s3OuterFerruleTop, s3OuterFerruleBot, s3OuterBrace]) {
      tagMesh(m, 'valve-slide-3');
      slide3OuterGroup.add(m);
    }
    pluginRoot.add(slide3OuterGroup);

    // Removable 3rd-slide crook: silver unplated inner legs (radius 0.48, completely hidden inside the 0.56 outer
    // brass tubes at rest, X=+5.0..+9.95) + lacquered brass U-bow (X=+9.95 -> bow apex X=+11.45, Z=-2.95)
    const slide3InnerGroup = new THREE.Group();
    const s3InnerUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 4.95, 16), slide3InnerMat);
    s3InnerUpper.rotation.z = Math.PI / 2;
    s3InnerUpper.position.set(7.48, -4.58, -2.95);
    const s3InnerLower = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 4.95, 16), slide3InnerMat);
    s3InnerLower.rotation.z = Math.PI / 2;
    s3InnerLower.position.set(7.48, -7.18, -2.95);
    const s3BowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(9.9, -4.58, -2.95),
      new THREE.Vector3(10.75, -4.78, -2.95),
      new THREE.Vector3(11.3, -5.34, -2.95),
      new THREE.Vector3(11.45, -5.88, -2.95),
      new THREE.Vector3(11.3, -6.42, -2.95),
      new THREE.Vector3(10.75, -6.98, -2.95),
      new THREE.Vector3(9.9, -7.18, -2.95),
    ]);
    const s3Bow = new THREE.Mesh(new THREE.TubeGeometry(s3BowCurve, 28, 0.56, 16, false), slide3BowMat);
    for (const m of [s3InnerUpper, s3InnerLower, s3Bow]) {
      tagMesh(m, 'valve-slide-3');
      slide3InnerGroup.add(m);
    }
    pluginRoot.add(slide3InnerGroup);
    registerExplode(slide3InnerGroup, new THREE.Vector3(5.6, 0, 0), ['valve-slide-3']);

    // 2c. Third-Slide Finger Ring mounted ON TOP of the 3rd valve slide (Z = -2.95, realistic scale, zero clipping in Whole or Taken Apart)
    const thirdRingGroup = new THREE.Group();
    thirdRingGroup.position.set(9.85, -4.58, -2.95);
    const trMount = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.42, 12), mats.brass.clone());
    trMount.position.set(0, 0.68, 0);
    const trRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.13, 14, 32), mats.brass.clone());
    trRing.position.set(0, 1.48, 0);
    for (const m of [trMount, trRing]) {
      tagMesh(m, 'third-slide-ring');
      thirdRingGroup.add(m);
    }
    pluginRoot.add(thirdRingGroup);
    registerExplode(thirdRingGroup, new THREE.Vector3(5.6, 0, 0), ['third-slide-ring']);

    // 2d. Third-Slide Water Key & Cork (flush on underside of the 3rd valve slide bow at Y = -7.18, Z = -2.95)
    const thirdWaterKeyGroup = buildWaterKeyAssembly('third-slide-water-key');
    thirdWaterKeyGroup.position.set(9.45, -7.66, -2.95);
    pluginRoot.add(thirdWaterKeyGroup);
    registerExplode(thirdWaterKeyGroup, new THREE.Vector3(5.6, -1.4, 0), ['third-slide-water-key']);

    // 3. First-slide thumb saddle centered cleanly ON TOP of 1st valve slide upper tube (Y = -3.99, Z = -1.52)
    const saddleGroup = new THREE.Group();
    saddleGroup.position.set(-6.45, -3.38, -1.52);
    const saddleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.75, 0.85, 0),
      new THREE.Vector3(-0.68, 0.05, 0),
      new THREE.Vector3(0, -0.18, 0),
      new THREE.Vector3(0.68, 0.05, 0),
      new THREE.Vector3(0.75, 0.85, 0),
    ]);
    const saddleU = new THREE.Mesh(new THREE.TubeGeometry(saddleCurve, 20, 0.17, 10, false), mats.brass.clone());
    const saddlePost = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 10), mats.brass.clone());
    saddlePost.position.set(0, -0.45, 0);
    tagMesh(saddleU, 'first-slide-saddle');
    tagMesh(saddlePost, 'first-slide-saddle');
    saddleGroup.add(saddleU, saddlePost);
    pluginRoot.add(saddleGroup);
    registerExplode(saddleGroup, new THREE.Vector3(-5.8, 0.8, 0), ['first-slide-saddle']);

    // 4. Second Valve Slide & outer tubes (short side crook extending -Z from Valve Casing 2 at X = -0.21)
    const slide2OuterGroup = new THREE.Group();
    slide2OuterGroup.position.set(-0.21, -4.65, -0.35);
    const s2OuterTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.35, 16), mats.brass.clone());
    s2OuterTop.rotation.x = Math.PI / 2;
    s2OuterTop.position.set(0, 0.68, -1.32);
    const s2OuterBot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.35, 16), mats.brass.clone());
    s2OuterBot.rotation.x = Math.PI / 2;
    s2OuterBot.position.set(0, -0.68, -1.32);
    tagMesh(s2OuterTop, 'valve-slide-2');
    tagMesh(s2OuterBot, 'valve-slide-2');
    slide2OuterGroup.add(s2OuterTop, s2OuterBot);
    pluginRoot.add(slide2OuterGroup);

    const slide2InnerGroup = new THREE.Group();
    slide2InnerGroup.position.set(-0.21, -4.65, -0.35);
    const s2Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.68, -1.75),
      new THREE.Vector3(0, 0.68, -2.75),
      new THREE.Vector3(0, 0.45, -3.28),
      new THREE.Vector3(0, 0.0, -3.45),
      new THREE.Vector3(0, -0.45, -3.28),
      new THREE.Vector3(0, -0.68, -2.75),
      new THREE.Vector3(0, -0.68, -1.75),
    ]);
    const s2Crook = new THREE.Mesh(new THREE.TubeGeometry(s2Curve, 26, 0.49, 14, false), mats.silver.clone());
    const s2Nib = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.52, 10), mats.brass.clone());
    s2Nib.rotation.x = Math.PI / 2;
    s2Nib.position.set(0, 0, -3.72);
    tagMesh(s2Crook, 'valve-slide-2');
    tagMesh(s2Nib, 'valve-slide-2');
    slide2InnerGroup.add(s2Crook, s2Nib);
    pluginRoot.add(slide2InnerGroup);
    registerExplode(slide2InnerGroup, new THREE.Vector3(0, 0, -4.2), ['valve-slide-2']);

    // 5. Complete internal valve assemblies for Valves 1, 2, 3
    for (let i = 0; i < VALVE_CONFIGS.length; i++) {
      const cfg = VALVE_CONFIGS[i];
      const pistonPartId = `piston-${cfg.index}`;
      const vx = cfg.x;
      const vz = cfg.z;

      // Casing ports (6 circular port rings visible in Inside/Airflow & Taken Apart modes)
      const casingPortsGroup = new THREE.Group();
      casingPortsGroup.position.set(vx, -4.65, vz);
      casingPortsGroup.visible = false;
      const portCoords = [
        [-0.92, 0.68, 0, 0, Math.PI / 2],
        [0.92, 0.68, 0, 0, Math.PI / 2],
        [-0.92, -0.68, 0, 0, Math.PI / 2],
        [0.92, -0.68, 0, 0, Math.PI / 2],
        [0, 0.68, -0.92, 0, 0],
        [0, -0.68, -0.92, 0, 0],
      ];
      for (const [px, py, pz, rx, ry] of portCoords) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.07, 10, 20), mats.casingPort.clone());
        ring.position.set(px, py, pz);
        ring.rotation.set(rx, ry, 0);
        tagMesh(ring, 'casing-ports');
        casingPortsGroup.add(ring);
      }
      pluginRoot.add(casingPortsGroup);

      // Top Valve Cap (unscrews upward in Taken Apart)
      const topCapGroup = new THREE.Group();
      topCapGroup.position.set(vx, 0.72, vz);
      const topCapRing = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.06, 0.56, 24), mats.silver.clone());
      const topCapBevel = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 1.04, 0.24, 24), mats.silver.clone());
      topCapBevel.position.y = 0.36;
      tagMesh(topCapRing, 'valve-caps');
      tagMesh(topCapBevel, 'valve-caps');
      topCapGroup.add(topCapRing, topCapBevel);
      pluginRoot.add(topCapGroup);
      registerExplode(topCapGroup, new THREE.Vector3(0, 3.6, 0), ['valve-caps']);

      // Bottom Valve Cap (unscrews downward in Taken Apart)
      const bottomCapGroup = new THREE.Group();
      bottomCapGroup.position.set(vx, -7.85, vz);
      const botCapCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 0.98, 0.68, 24), mats.silver.clone());
      const botCapLip = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.18, 24), mats.brass.clone());
      botCapLip.position.y = 0.26;
      tagMesh(botCapCyl, 'valve-caps');
      tagMesh(botCapLip, 'valve-caps');
      bottomCapGroup.add(botCapCyl, botCapLip);
      pluginRoot.add(bottomCapGroup);
      registerExplode(bottomCapGroup, new THREE.Vector3(0, -3.8, 0), ['valve-caps']);

      // Rubber Bumper at base of bottom cap
      const bumperGroup = new THREE.Group();
      bumperGroup.position.set(vx, -7.32, vz);
      const bumperMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.24, 18), mats.rubberBumper.clone());
      tagMesh(bumperMesh, 'rubber-bumper');
      bumperGroup.add(bumperMesh);
      pluginRoot.add(bumperGroup);
      registerExplode(bumperGroup, new THREE.Vector3(0, -2.5, 0), ['rubber-bumper']);

      // Helical Steel Spring (sits inside spring barrel; scales vertically when valve is pressed!)
      const springGroup = new THREE.Group();
      springGroup.position.set(vx, -7.15, vz);
      const springMesh = new THREE.Mesh(buildHelicalSpringGeometry(0.46, 2.35, 7, 0.065), mats.steelSpring.clone());
      tagMesh(springMesh, 'valve-springs');
      springGroup.add(springMesh);
      pluginRoot.add(springGroup);
      registerExplode(springGroup, new THREE.Vector3(0, 5.2, 0), ['valve-springs']);

      // Moving Piston Assembly (piston body + 6 ports + 3 internal passages + spring barrel + valve guide + felts + stem + pearl inlay)
      const movingGroup = new THREE.Group();
      movingGroup.position.set(vx, -4.35, vz);

      // Hollow-look piston sleeve (slightly translucent in Inside/Airflow so internal 3 passages shine through!)
      const pistonSleeveMat = mats.pistonAlloy.clone();
      const pistonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 4.9, 24), pistonSleeveMat);
      tagMesh(pistonBody, pistonPartId);
      movingGroup.add(pistonBody);

      // Spring barrel (lower internal housing inside piston, stays cleanly inside casing when pressed)
      const springBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.64, 0.64, 1.15, 20), mats.brass.clone());
      springBarrel.position.y = -1.6;
      tagMesh(springBarrel, 'spring-barrels');
      movingGroup.add(springBarrel);

      // 3 Internal Curved Passages + 6 Ports per Piston (hidden in opaque Normal mode so zero wall grazing)
      const passageGroup = new THREE.Group();
      passageGroup.visible = false;
      // Passage A: Straight-through open passage (aligned with main bore when piston is UP)
      const passOpenCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.77, 0.45, 0),
        new THREE.Vector3(0, 0.48, 0.14),
        new THREE.Vector3(0.77, 0.45, 0),
      ]);
      const passOpen = new THREE.Mesh(new THREE.TubeGeometry(passOpenCurve, 16, 0.31, 12, false), mats.passageInterior.clone());

      // Passage B: Upper diagonal bypass passage (routes main bore into valve slide when piston is DOWN)
      const passBypassInCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.77, 1.42, 0),
        new THREE.Vector3(-0.2, 1.05, -0.32),
        new THREE.Vector3(0.0, 0.65, -0.77),
      ]);
      const passBypassIn = new THREE.Mesh(new THREE.TubeGeometry(passBypassInCurve, 16, 0.29, 12, false), mats.passageInterior.clone());

      // Passage C: Lower diagonal bypass passage (returns air from valve slide back to main bore when piston is DOWN)
      const passBypassOutCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.0, -0.58, -0.77),
        new THREE.Vector3(0.22, -0.22, -0.32),
        new THREE.Vector3(0.77, 0.08, 0),
      ]);
      const passBypassOut = new THREE.Mesh(new THREE.TubeGeometry(passBypassOutCurve, 16, 0.29, 12, false), mats.passageInterior.clone());

      for (const m of [passOpen, passBypassIn, passBypassOut]) {
        tagMesh(m, 'piston-ports');
        passageGroup.add(m);
      }

      // 6 Port Openings (recessed cleanly at 0.76 inside the 0.95 casing inner wall)
      const portDefs = [
        [-0.76, 0.45, 0, 0, Math.PI / 2],
        [0.76, 0.45, 0, 0, Math.PI / 2],
        [-0.76, 1.42, 0, 0, Math.PI / 2],
        [0.0, 0.65, -0.76, 0, 0],
        [0.0, -0.58, -0.76, 0, 0],
        [0.76, 0.08, 0, 0, Math.PI / 2],
      ];
      for (const [px, py, pz, rx, ry] of portDefs) {
        const portRim = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.052, 8, 18), mats.darkFelt.clone());
        portRim.position.set(px, py, pz);
        portRim.rotation.set(rx, ry, 0);
        tagMesh(portRim, 'piston-ports');
        passageGroup.add(portRim);
      }
      movingGroup.add(passageGroup);

      // Valve Guide (alignment tab at top of piston)
      const guideGroup = new THREE.Group();
      guideGroup.position.set(0, 2.72, 0);
      const guideRing = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.24, 18), mats.valveGuide.clone());
      const guideTab = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.44), mats.valveGuide.clone());
      guideTab.position.set(0, 0, 0.82);
      tagMesh(guideRing, 'valve-guides');
      tagMesh(guideTab, 'valve-guides');
      guideGroup.add(guideRing, guideTab);
      movingGroup.add(guideGroup);

      // Dark Felts (top stem felt & inner cap bumper felt)
      const topFelt = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.24, 18), mats.darkFelt.clone());
      topFelt.position.set(0, 3.04, 0);
      const buttonFelt = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.22, 18), mats.darkFelt.clone());
      buttonFelt.position.set(0, 5.42, 0);
      tagMesh(topFelt, 'valve-felts');
      tagMesh(buttonFelt, 'valve-felts');
      movingGroup.add(topFelt, buttonFelt);

      // Valve Stem (connects top of piston through top cap to finger button)
      const stemMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 2.7, 14), mats.silver.clone());
      stemMesh.position.set(0, 4.35, 0);
      tagMesh(stemMesh, 'valve-stems');
      movingGroup.add(stemMesh);

      // Pearl Finger-Button Inlay (sits cleanly in the top recess of the finger button)
      const pearlInlay = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.14, 20), mats.pearl.clone());
      pearlInlay.position.set(0, 7.77, 0);
      tagMesh(pearlInlay, 'finger-buttons');
      movingGroup.add(pearlInlay);

      pluginRoot.add(movingGroup);

      const pistonExplodeOffset = new THREE.Vector3(0, 8.8 + (cfg.index - 2) * 0.4, 0);
      registerExplode(movingGroup, pistonExplodeOffset, [
        pistonPartId,
        'piston-ports',
        'spring-barrels',
        'valve-guides',
        'valve-felts',
        'valve-stems',
        'finger-buttons',
      ]);

      valveAssemblies.push({
        cfg,
        movingGroup,
        movingBaseY: movingGroup.position.y,
        pistonSleeveMat,
        passageGroup,
        casingPortsGroup,
        springGroup,
        springMesh,
      });
    }
  }

  // ── Dynamic 3D Airflow Path Builder ───────────────────────────────────
  // Real Bb trumpet path: Mouthpiece -> Leadpipe -> Main Tuning Slide -> Valve 3 -> Valve 2 -> Valve 1 -> Bell Tail -> Bell Flare
  function buildAirflowPath() {
    while (airflowGroup.children.length > 0) {
      const child = airflowGroup.children.pop();
      child.geometry?.dispose?.();
    }
    airflowCurves = [];
    airflowBeads.length = 0;

    const segments = [];

    // Segment 1: Seated Mouthpiece -> Receiver -> Leadpipe -> Main Tuning Slide bow -> Valve 3 entry
    segments.push({
      isDetour: false,
      points: [
        new THREE.Vector3(-23.05, -1.01, -2.86),
        new THREE.Vector3(-19.0, -1.16, -2.68),
        new THREE.Vector3(-12.0, -1.48, -2.35),
        new THREE.Vector3(-2.0, -1.68, -2.14),
        new THREE.Vector3(6.5, -1.88, -1.92),
        new THREE.Vector3(9.5, -1.98, -1.81),
        new THREE.Vector3(10.9, -2.18, -1.58),
        new THREE.Vector3(12.0, -2.8, -1.2),
        new THREE.Vector3(12.48, -3.98, -0.86),
        new THREE.Vector3(12.0, -5.05, -0.55),
        new THREE.Vector3(10.8, -5.78, -0.2),
        new THREE.Vector3(9.35, -5.99, -0.06),
        new THREE.Vector3(6.2, -5.98, -0.16),
        new THREE.Vector3(3.15, -5.6, -0.26),
      ],
    });

    // Valve 3: open straight-through OR detour along exact curved-out 3rd valve slide centreline (Z=-0.58 -> -2.95, bow X=+11.45)
    if (pressedValves[2]) {
      segments.push({
        isDetour: true,
        points: [
          new THREE.Vector3(3.15, -5.6, -0.26),
          new THREE.Vector3(2.19, -4.65, -0.42),
          new THREE.Vector3(2.65, -4.58, -0.82),
          new THREE.Vector3(3.05, -4.58, -1.55),
          new THREE.Vector3(3.75, -4.58, -2.52),
          new THREE.Vector3(4.55, -4.58, -2.95),
          new THREE.Vector3(7.4, -4.58, -2.95),
          new THREE.Vector3(9.9, -4.58, -2.95),
          new THREE.Vector3(10.75, -4.78, -2.95),
          new THREE.Vector3(11.3, -5.34, -2.95),
          new THREE.Vector3(11.45, -5.88, -2.95),
          new THREE.Vector3(11.3, -6.42, -2.95),
          new THREE.Vector3(10.75, -6.98, -2.95),
          new THREE.Vector3(9.9, -7.18, -2.95),
          new THREE.Vector3(7.4, -7.18, -2.95),
          new THREE.Vector3(4.55, -7.18, -2.95),
          new THREE.Vector3(3.75, -7.18, -2.52),
          new THREE.Vector3(3.05, -7.18, -1.55),
          new THREE.Vector3(2.65, -7.18, -0.82),
          new THREE.Vector3(2.19, -6.1, -0.35),
          new THREE.Vector3(1.1, -4.9, -0.32),
        ],
      });
    } else {
      segments.push({
        isDetour: false,
        points: [
          new THREE.Vector3(3.15, -5.6, -0.26),
          new THREE.Vector3(2.19, -4.85, -0.28),
          new THREE.Vector3(1.1, -4.9, -0.32),
        ],
      });
    }

    // Valve 2: open straight-through OR detour along exact 2nd valve slide centreline (Z=-0.35 -> -3.45)
    if (pressedValves[1]) {
      segments.push({
        isDetour: true,
        points: [
          new THREE.Vector3(1.1, -4.9, -0.32),
          new THREE.Vector3(-0.21, -4.05, -0.7),
          new THREE.Vector3(-0.21, -3.97, -1.75),
          new THREE.Vector3(-0.21, -3.97, -2.75),
          new THREE.Vector3(-0.21, -4.2, -3.28),
          new THREE.Vector3(-0.21, -4.65, -3.45),
          new THREE.Vector3(-0.21, -5.1, -3.28),
          new THREE.Vector3(-0.21, -5.33, -2.75),
          new THREE.Vector3(-0.21, -5.33, -1.75),
          new THREE.Vector3(-0.21, -5.2, -0.65),
          new THREE.Vector3(-1.4, -4.9, -0.38),
        ],
      });
    } else {
      segments.push({
        isDetour: false,
        points: [
          new THREE.Vector3(1.1, -4.9, -0.32),
          new THREE.Vector3(-0.21, -4.7, -0.35),
          new THREE.Vector3(-1.4, -4.9, -0.38),
        ],
      });
    }

    // Valve 1: open straight-through OR detour along exact 1st valve slide centreline (X=-2.98 -> -7.88)
    if (pressedValves[0]) {
      segments.push({
        isDetour: true,
        points: [
          new THREE.Vector3(-1.4, -4.9, -0.38),
          new THREE.Vector3(-2.61, -4.15, -0.62),
          new THREE.Vector3(-3.05, -3.99, -0.82),
          new THREE.Vector3(-5.01, -3.99, -1.24),
          new THREE.Vector3(-6.61, -4.05, -1.57),
          new THREE.Vector3(-7.55, -4.38, -1.58),
          new THREE.Vector3(-7.88, -5.28, -1.57),
          new THREE.Vector3(-7.55, -6.15, -1.55),
          new THREE.Vector3(-6.6, -6.52, -1.55),
          new THREE.Vector3(-4.98, -6.59, -1.23),
          new THREE.Vector3(-3.05, -6.58, -0.82),
          new THREE.Vector3(-2.61, -5.8, -0.42),
          new THREE.Vector3(-3.45, -5.23, -0.02),
        ],
      });
    } else {
      segments.push({
        isDetour: false,
        points: [
          new THREE.Vector3(-1.4, -4.9, -0.38),
          new THREE.Vector3(-2.61, -4.95, -0.36),
          new THREE.Vector3(-3.45, -5.23, -0.02),
        ],
      });
    }

    // Final Segment: Valve 1 exit -> Bell Tail lower tube -> Bell Bow semicircular bend -> Upper Bell Pipe -> Bell Rim (measured GLB centreline)
    segments.push({
      isDetour: false,
      points: [
        new THREE.Vector3(-3.45, -5.23, -0.02),
        new THREE.Vector3(-5.35, -5.43, 0.74),
        new THREE.Vector3(-7.2, -5.59, 1.2),
        new THREE.Vector3(-9.6, -5.56, 1.13),
        new THREE.Vector3(-11.2, -5.36, 1.06),
        new THREE.Vector3(-12.45, -4.85, 1.02),
        new THREE.Vector3(-13.45, -3.75, 1.01),
        new THREE.Vector3(-13.88, -2.05, 1.01),
        new THREE.Vector3(-13.45, -0.42, 1.01),
        new THREE.Vector3(-12.35, 0.78, 1.03),
        new THREE.Vector3(-10.8, 1.32, 1.06),
        new THREE.Vector3(-7.6, 1.42, 1.18),
        new THREE.Vector3(-3.6, 1.41, 1.29),
        new THREE.Vector3(4.0, 1.41, 1.53),
        new THREE.Vector3(15.0, 1.41, 2.05),
        new THREE.Vector3(26.2, 1.41, 2.17),
      ],
    });

    totalAirflowLength = 0;
    const up = new THREE.Vector3(0, 1, 0);

    for (const seg of segments) {
      const curve = new THREE.CatmullRomCurve3(seg.points);
      const len = curve.getLength();
      totalAirflowLength += len;
      airflowCurves.push({ curve, isDetour: seg.isDetour, length: len });

      const mat = seg.isDetour ? airflowDetourMat : airflowBaseMat;
      const tubeGeo = new THREE.TubeGeometry(curve, Math.max(16, Math.round(len * 2.4)), seg.isDetour ? 0.31 : 0.21, 10, false);
      const tube = new THREE.Mesh(tubeGeo, mat);
      airflowGroup.add(tube);

      // Directional arrowheads along the path so airflow direction and detours are unmistakable
      const arrowCount = seg.isDetour ? Math.max(2, Math.floor(len / 8)) : Math.max(1, Math.floor(len / 11));
      for (let a = 1; a <= arrowCount; a++) {
        const u = a / (arrowCount + 1);
        const pt = curve.getPointAt(u);
        const tan = curve.getTangentAt(u).normalize();
        const cone = new THREE.Mesh(new THREE.ConeGeometry(seg.isDetour ? 0.64 : 0.46, seg.isDetour ? 1.25 : 1.05, 12), mat);
        cone.position.copy(pt);
        cone.quaternion.setFromUnitVectors(up, tan);
        airflowGroup.add(cone);
      }
    }

    // High-contrast travelling airflow pulses: bright core + dark outline shell + 2 trailing tail dots
    const beadCount = 14;
    const coreGeo = new THREE.SphereGeometry(0.42, 14, 12);
    const outlineGeo = new THREE.SphereGeometry(0.52, 14, 12);
    const tailGeo1 = new THREE.SphereGeometry(0.3, 10, 8);
    const tailGeo2 = new THREE.SphereGeometry(0.2, 10, 8);
    const coreBaseMat = new THREE.MeshBasicMaterial({ color: 0xf4fcff });
    const coreDetourMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const outlineMat = new THREE.MeshBasicMaterial({ color: 0x0b2236, side: THREE.BackSide });
    const tailBaseMat = new THREE.MeshBasicMaterial({ color: 0x8be9ff, transparent: true, opacity: 0.78 });
    const tailDetourMat = new THREE.MeshBasicMaterial({ color: 0xffc66d, transparent: true, opacity: 0.82 });

    for (let b = 0; b < beadCount; b++) {
      const pulseGroup = new THREE.Group();
      const core = new THREE.Mesh(coreGeo, coreBaseMat);
      const outline = new THREE.Mesh(outlineGeo, outlineMat);
      pulseGroup.add(core, outline);
      airflowGroup.add(pulseGroup);

      const tail1 = new THREE.Mesh(tailGeo1, tailBaseMat);
      const tail2 = new THREE.Mesh(tailGeo2, tailBaseMat);
      airflowGroup.add(tail1, tail2);

      airflowBeads.push({
        group: pulseGroup,
        core,
        tail1,
        tail2,
        coreBaseMat,
        coreDetourMat,
        tailBaseMat,
        tailDetourMat,
        phase: b / beadCount,
      });
    }
    updateAirflowBeads(0);
  }

  function sampleAirflowAt(globalU) {
    const wrapped = ((globalU % 1) + 1) % 1;
    let targetDist = wrapped * totalAirflowLength;
    for (const seg of airflowCurves) {
      if (targetDist <= seg.length || seg === airflowCurves[airflowCurves.length - 1]) {
        const localU = Math.max(0, Math.min(1, targetDist / Math.max(0.001, seg.length)));
        return { pos: seg.curve.getPointAt(localU), isDetour: seg.isDetour };
      }
      targetDist -= seg.length;
    }
    return null;
  }

  function updateAirflowBeads(timeSec) {
    if (airflowCurves.length === 0) return;
    // Slow, easy-to-follow speed so students can visually track particles through each valve slide loop
    const speed = prefersReducedMotion ? 0 : 0.085;
    for (const item of airflowBeads) {
      const u0 = (item.phase + timeSec * speed) % 1;
      const s0 = sampleAirflowAt(u0);
      const s1 = sampleAirflowAt(u0 - 0.011);
      const s2 = sampleAirflowAt(u0 - 0.021);
      if (s0) {
        item.group.position.copy(s0.pos);
        item.core.material = s0.isDetour ? item.coreDetourMat : item.coreBaseMat;
      }
      if (s1) {
        item.tail1.position.copy(s1.pos);
        item.tail1.material = s1.isDetour ? item.tailDetourMat : item.tailBaseMat;
      }
      if (s2) {
        item.tail2.position.copy(s2.pos);
        item.tail2.material = s2.isDetour ? item.tailDetourMat : item.tailBaseMat;
      }
    }
  }

  // ── Guided Tour Physically Correct 3D Arrows ──────────────────────────
  function makeSingleArrow(from, to, mat, { shaftRadius = 0.12, headRadius = 0.36, headLen = 0.85 } = {}) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const g = new THREE.Group();
    const shaftLen = Math.max(0.25, len - headLen);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10), mat);
    shaft.position.y = shaftLen * 0.5;
    const head = new THREE.Mesh(new THREE.ConeGeometry(headRadius, headLen, 12), mat);
    head.position.y = shaftLen + headLen * 0.45;
    g.add(shaft, head);
    g.position.copy(from);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return g;
  }

  function makeDoubleArrow(from, to, mat, { shaftRadius = 0.12, headRadius = 0.36, headLen = 0.82 } = {}) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    const g = new THREE.Group();
    const shaftLen = Math.max(0.25, len - headLen * 2);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(shaftRadius, shaftRadius, shaftLen, 10), mat);
    const headPos = new THREE.Mesh(new THREE.ConeGeometry(headRadius, headLen, 12), mat);
    headPos.position.y = shaftLen * 0.5 + headLen * 0.45;
    const headNeg = new THREE.Mesh(new THREE.ConeGeometry(headRadius, headLen, 12), mat);
    headNeg.position.y = -(shaftLen * 0.5 + headLen * 0.45);
    headNeg.rotation.z = Math.PI;
    g.add(shaft, headPos, headNeg);
    g.position.copy(mid);
    g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return g;
  }

  function buildTourOverlays() {
    const makeStage = (key) => {
      const g = new THREE.Group();
      g.visible = false;
      tourOverlayRoot.add(g);
      tourStages.set(key, g);
      return g;
    };

    // Stage: lips & mouthpiece vibration (bidirectional vertical lip buzz + directional airflow into throat)
    const sLips = makeStage('lips');
    const lipBuzz = makeDoubleArrow(
      new THREE.Vector3(-24.7, -2.55, -2.86),
      new THREE.Vector3(-24.7, 0.55, -2.86),
      goldArrowMat
    );
    sLips.add(lipBuzz);
    tourOscillators.push({ obj: lipBuzz, basePos: lipBuzz.position.clone(), axis: 'y', amp: 0.32, speed: 5.2 });
    sLips.add(
      makeSingleArrow(
        new THREE.Vector3(-24.0, -1.0, -2.86),
        new THREE.Vector3(-17.4, -1.08, -2.75),
        tealArrowMat
      )
    );

    // Stage: leadpipe taper (directional airflow arrow along leadpipe)
    const sLeadpipe = makeStage('leadpipe');
    sLeadpipe.add(
      makeSingleArrow(
        new THREE.Vector3(-16.2, 0.55, -2.4),
        new THREE.Vector3(6.0, 0.25, -2.1),
        tealArrowMat
      )
    );

    // Stage: tuning slide (bidirectional tuning slide adjustment arrow)
    const sTuning = makeStage('tuning');
    const tuneSlide = makeDoubleArrow(
      new THREE.Vector3(13.8, -3.9, -0.92),
      new THREE.Vector3(18.2, -3.9, -0.92),
      goldArrowMat
    );
    sTuning.add(tuneSlide);
    tourOscillators.push({ obj: tuneSlide, basePos: tuneSlide.position.clone(), axis: 'x', amp: 0.4, speed: 2.8 });

    // Stage: piston passages (vertical double-headed press/release motion arrow above Valve 2)
    const sPiston = makeStage('piston-passages');
    const pistonMotion = makeDoubleArrow(
      new THREE.Vector3(-0.21, 4.15, -0.35),
      new THREE.Vector3(-0.21, 7.65, -0.35),
      goldArrowMat
    );
    sPiston.add(pistonMotion);
    tourOscillators.push({ obj: pistonMotion, basePos: pistonMotion.position.clone(), axis: 'y', amp: 0.45, speed: 3.2 });

    // Stage: intonation correction (bidirectional arrows on 1st-slide saddle & lengthened 3rd-slide bow)
    const sIntonation = makeStage('intonation');
    const slide1Arrow = makeDoubleArrow(
      new THREE.Vector3(-11.4, -4.6, -1.5),
      new THREE.Vector3(-7.8, -4.6, -1.5),
      goldArrowMat
    );
    const slide3Arrow = makeDoubleArrow(
      new THREE.Vector3(11.9, -5.88, -2.95),
      new THREE.Vector3(15.4, -5.88, -2.95),
      tealArrowMat
    );
    sIntonation.add(slide1Arrow, slide3Arrow);
    tourOscillators.push({ obj: slide1Arrow, basePos: slide1Arrow.position.clone(), axis: 'x', amp: 0.35, speed: 2.6 });
    tourOscillators.push({ obj: slide3Arrow, basePos: slide3Arrow.position.clone(), axis: 'x', amp: 0.38, speed: 2.6 });

    // Stage: bell radiation (expanding sound waves radiating forward from the bell rim)
    const sBell = makeStage('bell-radiation');
    for (let i = 0; i < 4; i++) {
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(4.2 + i * 2.1, 0.11, 10, 36),
        tealArrowMat.clone()
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(26.6 + i * 2.2, 1.41, 2.17);
      sBell.add(ring);
      tourRings.push({ mesh: ring, baseX: ring.position.x, phase: i * 0.7 });
    }
    sBell.add(
      makeSingleArrow(
        new THREE.Vector3(24.0, 1.41, 2.17),
        new THREE.Vector3(33.5, 1.41, 2.17),
        goldArrowMat
      )
    );
  }

  // ── Valve State & UI Sync ─────────────────────────────────────────────
  function getCombinationStats() {
    let semitones = 0;
    let addedCm = 0;
    const activeLabels = [];
    for (let i = 0; i < 3; i++) {
      if (pressedValves[i]) {
        semitones += VALVE_CONFIGS[i].semitones;
        addedCm += VALVE_CONFIGS[i].addedCm;
        activeLabels.push(String(i + 1));
      }
    }
    return {
      comboLabel: activeLabels.length ? activeLabels.join(' + ') : 'Open',
      semitones,
      addedCm,
      totalCm: BASE_TUBE_CM + addedCm,
    };
  }

  function setValves(v1, v2, v3, { immediate = false } = {}) {
    pressedValves[0] = Boolean(v1);
    pressedValves[1] = Boolean(v2);
    pressedValves[2] = Boolean(v3);
    if (immediate) {
      for (let i = 0; i < 3; i++) currentPress[i] = pressedValves[i] ? 1 : 0;
      applyValveTransforms();
    }
    buildAirflowPath();
    syncValvePopoverUI();
    viewerCtx?.requestRender?.(35);
  }

  function applyValveTransforms() {
    for (let i = 0; i < valveAssemblies.length; i++) {
      const asm = valveAssemblies[i];
      const p = currentPress[i];
      const travel = p * PISTON_TRAVEL_CM;

      // Explode offset for authored piston assembly
      const rec = explodeRecords.find((r) => r.obj === asm.movingGroup);
      const exY = rec ? rec.offset.y * explodeAmount : 0;
      asm.movingGroup.position.y = asm.movingBaseY + exY - travel * (1 - explodeAmount);

      // Spring compression (scales down from 1.0 to 0.34 when pressed)
      const springScaleY = 1 - p * 0.64 * (1 - explodeAmount);
      asm.springMesh.scale.y = Math.max(0.32, springScaleY);

      // Also move the Grab3D GLB finger-button / stem node (`trumpet_piston_1/2/3`) in sync!
      // In Grab3D local coordinates, +Z is world +Y (up), and scale is 100 (cm per meter).
      const glbNode = glbPistonNodes[i];
      const basePos = glbPistonBasePos[i];
      if (glbNode && basePos) {
        const glbTravelMeters = (travel * (1 - explodeAmount)) / 100;
        const glbExplodeZ = (0.088 + (i - 1) * 0.004) * explodeAmount;
        glbNode.position.set(basePos.x, basePos.y, basePos.z + glbExplodeZ - glbTravelMeters);
      }
    }
  }

  function syncValvePopoverUI() {
    if (!valvePopoverEl) return;
    const btns = valvePopoverEl.querySelectorAll('[data-valve-idx]');
    for (const btn of btns) {
      const idx = Number(btn.dataset.valveIdx);
      const isDown = pressedValves[idx];
      btn.classList.toggle('is-pressed', isDown);
      btn.setAttribute('aria-pressed', String(isDown));
    }

    const chips = valvePopoverEl.querySelectorAll('[data-combo-id]');
    for (const chip of chips) {
      const preset = COMBINATION_PRESETS.find((c) => c.id === chip.dataset.comboId);
      const matches = preset && preset.valves.every((v, idx) => v === pressedValves[idx]);
      chip.classList.toggle('is-active', Boolean(matches));
    }

    const stats = getCombinationStats();
    const miniStatus = valvePopoverEl.querySelector('#valve-mini-status');
    if (miniStatus) {
      miniStatus.textContent = `${stats.comboLabel} · ${stats.semitones === 0 ? '0' : `−${stats.semitones}`} st · ~${stats.totalCm} cm`;
    }

    const v3Node = pressedValves[2] ? '<span class="route-detour">V3 slide</span>' : 'V3';
    const v2Node = pressedValves[1] ? '<span class="route-detour">V2 slide</span>' : 'V2';
    const v1Node = pressedValves[0] ? '<span class="route-detour">V1 slide</span>' : 'V1';

    const readout = valvePopoverEl.querySelector('#valve-readout');
    if (readout) {
      readout.innerHTML = `
        <div class="plugin-readout-row">
          <span>Valves: <strong>${stats.comboLabel}</strong></span>
          <span>Pitch: <strong>${stats.semitones === 0 ? '0 (Open)' : `−${stats.semitones} st`}</strong></span>
          <span>Air: <strong>~${stats.totalCm} cm</strong></span>
        </div>
        <div class="plugin-readout-route">Path: MP → LP → MTS → ${v3Node} → ${v2Node} → ${v1Node} → Bell</div>
      `;
    }
  }

  function setPopoverMinimized(minimized) {
    popoverMinimized = Boolean(minimized);
    if (valvePopoverEl) {
      valvePopoverEl.classList.toggle('is-minimized', popoverMinimized);
      const minBtn = valvePopoverEl.querySelector('#valve-popover-min');
      if (minBtn) {
        minBtn.innerHTML = popoverMinimized ? '+' : '&minus;';
        minBtn.setAttribute('aria-expanded', String(!popoverMinimized));
        minBtn.setAttribute('aria-label', popoverMinimized ? 'Expand valve controls' : 'Minimise valve controls');
        minBtn.title = popoverMinimized ? 'Expand valve controls' : 'Minimise valve controls';
      }
    }
    viewerCtx?.notifySafeAreaChange?.();
  }

  function setPopoverOpen(open, { frameCamera = false } = {}) {
    popoverOpen = Boolean(open);
    if (valvePopoverEl) valvePopoverEl.hidden = !popoverOpen;
    if (valveDockBtn) {
      valveDockBtn.classList.toggle('is-active', popoverOpen);
      valveDockBtn.setAttribute('aria-pressed', String(popoverOpen));
    }
    if (popoverOpen && viewMode === 'normal') {
      viewerCtx?.setViewMode?.('xray');
    }
    viewerCtx?.notifySafeAreaChange?.();
    if (popoverOpen && frameCamera) {
      viewerCtx?.animateCameraTo?.([-14, 11, -66], [0, -3.5, -0.8], 480);
    }
    viewerCtx?.requestRender?.(8);
  }

  function getSafeAreaInset({ width, height, mode }) {
    if (!popoverOpen) return null;
    if (mode === 'portrait-sheet') {
      return { bottomPx: popoverMinimized ? 66 : Math.round(height * 0.36) };
    }
    return { leftPx: popoverMinimized ? 110 : Math.min(286, Math.round(width * 0.34)) };
  }

  function mountDockControl({ dockSlotEl, stageEl, requestRender, setViewMode }) {
    valveDockBtn = document.createElement('button');
    valveDockBtn.type = 'button';
    valveDockBtn.id = 'btn-valves';
    valveDockBtn.className = 'toggle-btn';
    valveDockBtn.setAttribute('aria-pressed', 'false');
    valveDockBtn.textContent = 'Valves';
    valveDockBtn.title = 'Press and combine valves to see piston travel, spring compression, and airflow rerouting';
    valveDockBtn.addEventListener('click', () => {
      setPopoverOpen(!popoverOpen, { frameCamera: true });
    });
    dockSlotEl.appendChild(valveDockBtn);

    valvePopoverEl = document.createElement('div');
    valvePopoverEl.className = 'plugin-popover';
    valvePopoverEl.id = 'valve-popover';
    valvePopoverEl.hidden = true;
    valvePopoverEl.setAttribute('role', 'region');
    valvePopoverEl.setAttribute('aria-label', 'Interactive piston valve controls');
    valvePopoverEl.innerHTML = `
      <div class="plugin-sheet-handle" id="valve-sheet-handle" role="button" tabindex="0" aria-label="Minimise or expand valve controls">
        <span class="plugin-sheet-pill" aria-hidden="true"></span>
      </div>
      <div class="plugin-popover-header">
        <div>
          <h3 class="plugin-popover-title">Valves &amp; Tube Length</h3>
          <div class="plugin-popover-mini-status" id="valve-mini-status">Open · 0 st · ~138 cm</div>
        </div>
        <div class="plugin-popover-actions">
          <button type="button" class="tour-icon-btn" id="valve-popover-min" aria-expanded="true" aria-label="Minimise valve controls" title="Minimise valve controls">&minus;</button>
          <button type="button" class="tour-icon-btn tour-close-btn" id="valve-popover-close" aria-label="Close valve controls" title="Close valve controls">&times;</button>
        </div>
      </div>
      <div class="plugin-popover-body">
        <div class="plugin-controls-row">
          ${VALVE_CONFIGS.map(
            (v, idx) => `
              <button type="button" class="plugin-valve-btn" data-valve-idx="${idx}" aria-pressed="false">
                <strong>${v.index}${v.index === 1 ? 'st' : v.index === 2 ? 'nd' : 'rd'} Valve</strong>
                <span>−${v.semitones} st · +${v.addedCm}cm</span>
              </button>
            `
          ).join('')}
        </div>
        <div class="plugin-preset-chips" aria-label="Seven standard valve combinations">
          ${COMBINATION_PRESETS.map(
            (c) => `<button type="button" class="plugin-chip" data-combo-id="${c.id}" title="${c.note}">${c.label}</button>`
          ).join('')}
        </div>
        <div class="plugin-readout" id="valve-readout" aria-live="polite"></div>
      </div>
    `;
    stageEl.appendChild(valvePopoverEl);

    valvePopoverEl.querySelector('#valve-popover-close')?.addEventListener('click', () => setPopoverOpen(false));
    valvePopoverEl.querySelector('#valve-popover-min')?.addEventListener('click', () => setPopoverMinimized(!popoverMinimized));
    valvePopoverEl.querySelector('#valve-sheet-handle')?.addEventListener('click', () => setPopoverMinimized(!popoverMinimized));

    for (const btn of valvePopoverEl.querySelectorAll('[data-valve-idx]')) {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.valveIdx);
        const next = [...pressedValves];
        next[idx] = !next[idx];
        setValves(next[0], next[1], next[2]);
        if (viewMode === 'normal') {
          setViewMode('xray');
        }
        requestRender(35);
      });
    }
    for (const chip of valvePopoverEl.querySelectorAll('[data-combo-id]')) {
      chip.addEventListener('click', () => {
        const preset = COMBINATION_PRESETS.find((c) => c.id === chip.dataset.comboId);
        if (!preset) return;
        setValves(preset.valves[0], preset.valves[1], preset.valves[2]);
        if (viewMode === 'normal') {
          setViewMode('xray');
        }
        requestRender(35);
      });
    }

    syncValvePopoverUI();
  }

  function syncInsideVisuals() {
    const showInside = viewMode === 'xray' || activeTourStage === 'valve-combos' || activeTourStage === 'piston-passages';
    const showInternals = showInside || viewMode === 'explode';
    airflowGroup.visible = viewMode === 'xray' || activeTourStage === 'valve-combos';
    if (mouthpieceBoreGroup) mouthpieceBoreGroup.visible = showInternals;

    // Make authored lengthened 3rd slide translucent in Inside/Airflow so the orange detour loop shines through
    for (const mat of insideTranslucentMaterials) {
      if (showInside) {
        mat.transparent = true;
        mat.opacity = 0.34;
        mat.depthWrite = false;
      } else {
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.depthWrite = true;
      }
      mat.needsUpdate = true;
    }

    // Show casing ports & internal piston ports/passages ONLY in Inside/Airflow or Taken Apart (zero wall grazing in Normal mode)
    for (const asm of valveAssemblies) {
      if (asm.casingPortsGroup) asm.casingPortsGroup.visible = showInternals;
      if (asm.passageGroup) asm.passageGroup.visible = showInternals;
      const mat = asm.pistonSleeveMat;
      if (showInside) {
        mat.transparent = true;
        mat.opacity = 0.28;
        mat.depthWrite = false;
      } else {
        mat.transparent = false;
        mat.opacity = 1.0;
        mat.depthWrite = true;
      }
      mat.needsUpdate = true;
    }
  }

  function onModelLoaded(ctx) {
    viewerCtx = ctx;
    for (let i = 0; i < 3; i++) {
      const node = ctx.model.nodesByName.get(`trumpet_piston_${i + 1}`);
      if (node) {
        glbPistonNodes[i] = node;
        glbPistonBasePos[i] = node.position.clone();
      }
    }
    buildAuthoredTrumpetParts();
    buildAirflowPath();
    buildTourOverlays();
    syncInsideVisuals();
  }

  function onModeChange(mode) {
    viewMode = mode;
    syncInsideVisuals();
  }

  function onExplodeChange(amount) {
    explodeAmount = Math.max(0, Math.min(1, amount));
    for (const rec of explodeRecords) {
      rec.obj.position.copy(rec.basePos).addScaledVector(rec.offset, explodeAmount);
    }
    applyValveTransforms();
  }

  function onTourStep(step) {
    const ps = step?.pluginState || {};
    activeTourStage = ps.stage || null;
    tourOverlayRoot.visible = Boolean(activeTourStage && tourStages.has(activeTourStage));
    for (const [k, g] of tourStages.entries()) {
      g.visible = k === activeTourStage;
    }
    if (Array.isArray(ps.valves) && ps.valves.length === 3) {
      setValves(ps.valves[0], ps.valves[1], ps.valves[2], { immediate: true });
    } else {
      setValves(false, false, false, { immediate: true });
    }
    syncInsideVisuals();
  }

  function onTourExit() {
    activeTourStage = null;
    tourOverlayRoot.visible = false;
    for (const g of tourStages.values()) g.visible = false;
    setValves(false, false, false, { immediate: true });
    syncInsideVisuals();
  }

  function onReset() {
    setPopoverOpen(false);
    setValves(false, false, false, { immediate: true });
    onTourExit();
  }

  function resolveCombinedHit(hit, { nodeName }) {
    const x = hit.point.x;
    if (nodeName === 'Mouthpiece') {
      if (x <= -21.6) return 'mouthpiece-rim-cup';
      if (x <= -19.4) return 'mouthpiece-throat';
      return 'mouthpiece-backbore';
    }
    if (nodeName === 'trumpet_body') {
      if (x >= 24.4) return 'bell-rim';
      return 'bell-flare';
    }
    return null;
  }

  function resolveExtraHit(hit) {
    return hit?.object?.userData?.pluginPartId || null;
  }

  function getPartWorldOffset(partId) {
    const rec = partOffsetLookup.get(partId);
    if (!rec) return null;
    return rec.offset.clone().multiplyScalar(explodeAmount);
  }

  function onUpdate(timeSec) {
    // Smoothly animate piston travel & spring compression
    let anyMoving = false;
    for (let i = 0; i < 3; i++) {
      const target = pressedValves[i] ? 1 : 0;
      const diff = target - currentPress[i];
      if (Math.abs(diff) > 0.004) {
        currentPress[i] += diff * 0.22;
        anyMoving = true;
      } else if (currentPress[i] !== target) {
        currentPress[i] = target;
        anyMoving = true;
      }
    }
    if (anyMoving) {
      applyValveTransforms();
    }

    if (airflowGroup.visible) {
      updateAirflowBeads(timeSec);
    }

    if (tourOverlayRoot.visible && !prefersReducedMotion) {
      for (const o of tourOscillators) {
        if (!o.obj.parent?.visible) continue;
        o.obj.position.copy(o.basePos);
        o.obj.position[o.axis] += Math.sin(timeSec * o.speed) * o.amp;
      }
      for (const r of tourRings) {
        if (!r.mesh.parent?.visible) continue;
        const w = (timeSec * 0.8 + r.phase) % 1;
        r.mesh.scale.setScalar(0.85 + w * 0.45);
        r.mesh.position.x = r.baseX + w * 1.4;
        r.mesh.material.opacity = 0.85 * (1 - w * 0.72);
      }
    }
  }

  function isAnimating() {
    const pistonsMoving = currentPress.some((p, i) => Math.abs(p - (pressedValves[i] ? 1 : 0)) > 0.004);
    return pistonsMoving || (airflowGroup.visible && !prefersReducedMotion) || (tourOverlayRoot.visible && !prefersReducedMotion);
  }

  return {
    onModelLoaded,
    mountDockControl,
    getSafeAreaInset,
    onModeChange,
    onExplodeChange,
    onTourStep,
    onTourExit,
    onReset,
    resolveCombinedHit,
    resolveExtraHit,
    getExtraRaycastTargets: () => extraRaycastTargets.filter((m) => m.visible),
    getPartWorldOffset,
    onUpdate,
    isAnimating,
    getDebugApi: () => ({
      setValves: (v1, v2, v3) => setValves(v1, v2, v3, { immediate: true }),
      setPopoverOpen: (open, opts) => setPopoverOpen(open, opts),
      setPopoverMinimized,
      getStats: getCombinationStats,
      getValves: () => [...pressedValves],
      getAirflowSegmentCount: () => airflowCurves.length,
      getAirflowDetourCount: () => airflowCurves.filter((s) => s.isDetour).length,
    }),
  };
}
