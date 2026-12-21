import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type WebGLRenderTarget,
} from 'three';
import type { FaceFilterId } from '../types/booth';
import {
  BEAUTY_MESH_INDICES,
  BEAUTY_MESH_VERTICES,
  createFaceDynamicRigState,
  updateFaceDynamicRig,
  type FaceDynamicRigState,
} from './arPhysics';
import {
  NEUTRAL_EXPRESSIONS,
  extractTrackedFacePose3D,
  projectNormalizedLandmark3D,
  type FaceExpressions,
  type NormalizedPoint,
  type TrackedFacePose3D,
} from './faceTracker';

const MAX_FACES = 4;
const MAX_PARTICLES = 28;

/* ============================================================================
 * PROCEDURAL STUDIO SOFTBOX ENVIRONMENT (Zero external HDRI fetches, CSP-safe)
 * ============================================================================ */

function buildStudioEnvironment(renderer: WebGLRenderer): WebGLRenderTarget {
  const pmrem = new PMREMGenerator(renderer);
  const envScene = new Scene();
  envScene.background = new Color('#2A2521');

  // Overhead warm Seoul studio softbox
  const topGeo = new PlaneGeometry(14, 10);
  const topMat = new MeshBasicMaterial({
    color: new Color('#FFF8EE').multiplyScalar(2.6),
    side: DoubleSide,
  });
  const topBox = new Mesh(topGeo, topMat);
  topBox.position.set(0, 7, 3);
  topBox.rotation.x = Math.PI / 2.4;
  envScene.add(topBox);

  // Left cool daylight gallery window reflection strip
  const leftGeo = new PlaneGeometry(8, 12);
  const leftMat = new MeshBasicMaterial({
    color: new Color('#E8F1FF').multiplyScalar(1.9),
    side: DoubleSide,
  });
  const leftWin = new Mesh(leftGeo, leftMat);
  leftWin.position.set(-9, 1.5, 4);
  leftWin.rotation.y = Math.PI / 2.6;
  envScene.add(leftWin);

  // Right warm paper bounce fill
  const rightGeo = new PlaneGeometry(8, 10);
  const rightMat = new MeshBasicMaterial({
    color: new Color('#F7E8D8').multiplyScalar(1.4),
    side: DoubleSide,
  });
  const rightCard = new Mesh(rightGeo, rightMat);
  rightCard.position.set(9, 0.5, 4);
  rightCard.rotation.y = -Math.PI / 2.6;
  envScene.add(rightCard);

  // Subtle frontal catchlight dot (gives glossy lenses & pearls a natural studio specular)
  const frontGeo = new PlaneGeometry(4.5, 2.2);
  const frontMat = new MeshBasicMaterial({
    color: new Color('#FFFDF8').multiplyScalar(2.2),
    side: DoubleSide,
  });
  const frontStrip = new Mesh(frontGeo, frontMat);
  frontStrip.position.set(1.2, 2.6, 10);
  frontStrip.lookAt(0, 0, 0);
  envScene.add(frontStrip);

  const rt = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  topGeo.dispose();
  topMat.dispose();
  leftGeo.dispose();
  leftMat.dispose();
  rightGeo.dispose();
  rightMat.dispose();
  frontGeo.dispose();
  frontMat.dispose();
  return rt;
}

/* ============================================================================
 * PROCEDURAL SKIN-CONFORMING BEAUTY TEXTURES (Blush, Freckles, Highlighter)
 * ============================================================================ */

type BeautySkinPreset = 'bunny' | 'coquette' | 'angel';

function createBeautySkinTexture(preset: BeautySkinPreset): CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const drawRadialGlow = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    innerRgba: string,
    midRgba: string,
    outerRgba: string,
  ) => {
    ctx.save();
    ctx.translate(cx * size, cy * size);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * size);
    g.addColorStop(0, innerRgba);
    g.addColorStop(0.55, midRgba);
    g.addColorStop(1, outerRgba);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx * size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  if (preset === 'bunny') {
    // Soft rosy-peach cheek blush + subtle nose-tip blush
    drawRadialGlow(
      0.26,
      0.54,
      0.16,
      0.13,
      'rgba(242, 134, 156, 0.46)',
      'rgba(242, 134, 156, 0.22)',
      'rgba(242, 134, 156, 0)',
    );
    drawRadialGlow(
      0.74,
      0.54,
      0.16,
      0.13,
      'rgba(242, 134, 156, 0.46)',
      'rgba(242, 134, 156, 0.22)',
      'rgba(242, 134, 156, 0)',
    );
    drawRadialGlow(
      0.5,
      0.56,
      0.08,
      0.06,
      'rgba(244, 148, 166, 0.26)',
      'rgba(244, 148, 166, 0.09)',
      'rgba(244, 148, 166, 0)',
    );
  } else if (preset === 'coquette') {
    // Airbrushed Seoul sun-kissed blush sweeping across cheeks & nose bridge
    drawRadialGlow(
      0.27,
      0.52,
      0.17,
      0.12,
      'rgba(232, 114, 138, 0.48)',
      'rgba(232, 114, 138, 0.22)',
      'rgba(232, 114, 138, 0)',
    );
    drawRadialGlow(
      0.73,
      0.52,
      0.17,
      0.12,
      'rgba(232, 114, 138, 0.48)',
      'rgba(232, 114, 138, 0.22)',
      'rgba(232, 114, 138, 0)',
    );
    drawRadialGlow(
      0.5,
      0.47,
      0.13,
      0.065,
      'rgba(234, 124, 142, 0.28)',
      'rgba(234, 124, 142, 0.11)',
      'rgba(234, 124, 142, 0)',
    );

    // Champagne-gold cheekbone & nose-tip highlighter shimmer
    drawRadialGlow(
      0.24,
      0.43,
      0.075,
      0.04,
      'rgba(255, 246, 228, 0.36)',
      'rgba(255, 240, 214, 0.12)',
      'rgba(255, 240, 214, 0)',
    );
    drawRadialGlow(
      0.76,
      0.43,
      0.075,
      0.04,
      'rgba(255, 246, 228, 0.36)',
      'rgba(255, 240, 214, 0.12)',
      'rgba(255, 240, 214, 0)',
    );
    drawRadialGlow(
      0.5,
      0.58,
      0.042,
      0.036,
      'rgba(255, 248, 234, 0.42)',
      'rgba(255, 244, 224, 0.12)',
      'rgba(255, 244, 224, 0)',
    );

    // Delicate organic warm-espresso freckles across upper cheeks & nose bridge
    const freckles: [number, number, number, number][] = [
      [0.24, 0.51, 2.2, 0.36],
      [0.29, 0.48, 1.8, 0.32],
      [0.32, 0.54, 2.5, 0.28],
      [0.21, 0.55, 1.9, 0.25],
      [0.36, 0.50, 1.7, 0.3],
      [0.45, 0.48, 2.0, 0.32],
      [0.49, 0.45, 1.7, 0.28],
      [0.53, 0.49, 2.1, 0.32],
      [0.57, 0.47, 1.6, 0.28],
      [0.64, 0.50, 1.8, 0.3],
      [0.68, 0.54, 2.4, 0.28],
      [0.71, 0.48, 1.9, 0.34],
      [0.76, 0.51, 2.2, 0.36],
      [0.79, 0.55, 1.8, 0.25],
    ];
    for (const [fx, fy, r, alpha] of freckles) {
      ctx.fillStyle = `rgba(118, 66, 46, ${alpha})`;
      ctx.beginPath();
      ctx.arc(fx * size, fy * size, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Angel: soft warm golden-champagne studio glow on upper cheekbones & nose bridge
    drawRadialGlow(
      0.26,
      0.46,
      0.14,
      0.09,
      'rgba(255, 232, 186, 0.36)',
      'rgba(255, 220, 168, 0.14)',
      'rgba(255, 220, 168, 0)',
    );
    drawRadialGlow(
      0.74,
      0.46,
      0.14,
      0.09,
      'rgba(255, 232, 186, 0.36)',
      'rgba(255, 220, 168, 0.14)',
      'rgba(255, 220, 168, 0)',
    );
    drawRadialGlow(
      0.5,
      0.56,
      0.048,
      0.04,
      'rgba(255, 245, 214, 0.42)',
      'rgba(255, 235, 190, 0.12)',
      'rgba(255, 235, 190, 0)',
    );
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

/* ============================================================================
 * SCULPTED 3D GEOMETRY BUILDERS (Normalized skull units: 1.0 = faceWidth3D)
 * ============================================================================ */

function createRoundedRectShape(
  x: number,
  y: number,
  w: number,
  h: number,
  rTop: number,
  rBottom: number,
): Shape {
  const s = new Shape();
  s.moveTo(x + rTop, y + h);
  s.lineTo(x + w - rTop, y + h);
  s.quadraticCurveTo(x + w, y + h, x + w, y + h - rTop);
  s.lineTo(x + w, y + rBottom);
  s.quadraticCurveTo(x + w, y, x + w - rBottom, y);
  s.lineTo(x + rBottom, y);
  s.quadraticCurveTo(x, y, x, y + rBottom);
  s.lineTo(x, y + h - rTop);
  s.quadraticCurveTo(x, y + h, x + rTop, y + h);
  return s;
}

/**
 * 1. EDITORIAL STUDIO SHADES 3D (`retro-shades`)
 * Sculpted beveled glossy acetate frames, gold bridge rivets, curved reflective
 * tinted lenses catching studio softbox light, and 3D temple arms that disappear
 * naturally behind the invisible 3D head occluder when turning sideways.
 */
interface ShadesRig {
  root: Group;
  glassesGroup: Group;
}

function buildShades3D(): ShadesRig {
  const root = new Group();
  const glassesGroup = new Group();
  root.add(glassesGroup);

  const frameMat = new MeshPhysicalMaterial({
    color: '#191614',
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.92,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.35,
  });

  const goldMat = new MeshPhysicalMaterial({
    color: '#E0BE74',
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.4,
    envMapIntensity: 1.6,
  });

  const lensMat = new MeshPhysicalMaterial({
    color: '#161210',
    roughness: 0.06,
    metalness: 0.16,
    transparent: true,
    opacity: 0.87,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    envMapIntensity: 2.4,
  });

  // Sleek editorial wayfarer proportions sitting cleanly in front of the nose bridge (z = +0.12)
  const lensW = 0.34;
  const lensH = 0.215;
  const rimPad = 0.03;
  const offsetX = 0.215;
  const frontZ = 0.12;
  const wrapAngle = 0.08;

  for (const side of [-1, 1]) {
    const outerW = lensW + rimPad * 2;
    const outerH = lensH + rimPad * 2;
    const outer = createRoundedRectShape(
      -outerW / 2,
      -outerH / 2,
      outerW,
      outerH,
      0.048,
      0.098,
    );
    const hole = createRoundedRectShape(
      -lensW / 2,
      -lensH / 2,
      lensW,
      lensH,
      0.036,
      0.078,
    );
    outer.holes.push(hole);

    const rimGeo = new ExtrudeGeometry(outer, {
      depth: 0.024,
      bevelEnabled: true,
      bevelThickness: 0.009,
      bevelSize: 0.008,
      bevelSegments: 4,
      curveSegments: 16,
    });
    rimGeo.center();

    const rimMesh = new Mesh(rimGeo, frameMat);
    rimMesh.position.set(side * offsetX, -0.012, frontZ);
    rimMesh.rotation.y = -side * wrapAngle;
    glassesGroup.add(rimMesh);

    // Subtle curved tinted lens seated cleanly inside the acetate bevel
    const lensShape = createRoundedRectShape(
      -lensW / 2 - 0.007,
      -lensH / 2 - 0.007,
      lensW + 0.014,
      lensH + 0.014,
      0.038,
      0.08,
    );
    const lensGeo = new ShapeGeometry(lensShape, 14);
    const pos = lensGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const lx = pos.getX(i);
      const ly = pos.getY(i);
      const r2 = lx * lx + ly * ly;
      pos.setZ(i, Math.max(0, 0.022 - r2 * 0.4));
    }
    lensGeo.computeVertexNormals();
    const lensMesh = new Mesh(lensGeo, lensMat);
    lensMesh.position.set(side * offsetX, -0.012, frontZ + 0.002);
    lensMesh.rotation.y = -side * wrapAngle;
    glassesGroup.add(lensMesh);

    // Editorial gold temple hinge pins tucked cleanly on upper outer corner
    for (let pin = 0; pin < 2; pin++) {
      const pinMesh = new Mesh(
        new SphereGeometry(0.0095, 10, 8),
        goldMat,
      );
      pinMesh.position.set(
        side * (offsetX + outerW / 2 - 0.024 - pin * 0.022),
        0.068,
        frontZ + 0.006,
      );
      glassesGroup.add(pinMesh);
    }

    // Flush straight-back 3D temple arm curving gently behind the ear (occluded behind head on yaw)
    const hingeX = side * (offsetX + outerW / 2 - 0.012);
    const armCurve = new CatmullRomCurve3([
      new Vector3(0, 0.048, frontZ - 0.018),
      new Vector3(side * 0.045, 0.048, -0.05),
      new Vector3(side * 0.065, 0.042, -0.32),
      new Vector3(side * 0.055, 0.012, -0.5),
      new Vector3(side * 0.035, -0.065, -0.58),
    ]);
    const armGeo = new TubeGeometry(armCurve, 22, 0.019, 8, false);
    armGeo.scale(0.5, 1.0, 1.0);
    const armMesh = new Mesh(armGeo, frameMat);
    armMesh.position.x = hingeX;
    glassesGroup.add(armMesh);
  }

  // Sculpted continuous brow bridge + thin gold under-bridge bar
  const bridgeCurve = new CatmullRomCurve3([
    new Vector3(-0.075, 0.042, frontZ + 0.01),
    new Vector3(0, 0.056, frontZ + 0.022),
    new Vector3(0.075, 0.042, frontZ + 0.01),
  ]);
  const bridgeMesh = new Mesh(
    new TubeGeometry(bridgeCurve, 14, 0.022, 10, false),
    frameMat,
  );
  glassesGroup.add(bridgeMesh);

  const goldBar = new Mesh(
    new CylinderGeometry(0.007, 0.007, 0.11, 10),
    goldMat,
  );
  goldBar.rotation.z = Math.PI / 2;
  goldBar.position.set(0, 0.018, frontZ + 0.014);
  glassesGroup.add(goldBar);

  return { root, glassesGroup };
}

/**
 * 2. PLUSH VELVET BUNNY 3D (`bunny`)
 * Sculpted soft-sheen 3D cream bunny ears with blush velvet interiors, spring-pendulum
 * bounce/flop pivots, glossy 3D button nose, and curved 3D whiskers.
 */
interface BunnyRig {
  root: Group;
  leftEarPivot: Group;
  rightEarPivot: Group;
  noseGroup: Group;
}

function buildSingleBunnyEar(
  outerMat: Material,
  innerMat: Material,
  bentTip: boolean,
): Group {
  const ear = new Group();

  // Organic tapered plush ear silhouette via LatheGeometry flattened gently in Z
  const profile: Vector2[] = [
    new Vector2(0.001, 0),
    new Vector2(0.072, 0.03),
    new Vector2(0.105, 0.16),
    new Vector2(0.112, 0.34),
    new Vector2(0.095, 0.50),
    new Vector2(0.058, 0.61),
    new Vector2(0.001, 0.65),
  ];
  const outerGeo = new LatheGeometry(profile, 22);
  outerGeo.scale(1.0, 1.0, 0.46);

  // Subtle organic curve forward (or cute bent tip on the right ear)
  const pos = outerGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, y / 0.65);
    if (bentTip && t > 0.52) {
      const bt = (t - 0.52) / 0.48;
      pos.setZ(i, z + bt * bt * 0.17);
      pos.setY(i, y - bt * bt * 0.095);
    } else {
      pos.setZ(i, z + t * t * 0.045);
    }
  }
  outerGeo.computeVertexNormals();
  const outerMesh = new Mesh(outerGeo, outerMat);
  ear.add(outerMesh);

  // Soft blush pink velvet inner ear cushion
  const innerProfile: Vector2[] = [
    new Vector2(0.001, 0.05),
    new Vector2(0.052, 0.11),
    new Vector2(0.068, 0.28),
    new Vector2(0.058, 0.45),
    new Vector2(0.028, 0.54),
    new Vector2(0.001, 0.57),
  ];
  const innerGeo = new LatheGeometry(innerProfile, 18);
  innerGeo.scale(1.0, 1.0, 0.26);
  const ipos = innerGeo.attributes.position;
  for (let i = 0; i < ipos.count; i++) {
    const y = ipos.getY(i);
    const z = ipos.getZ(i);
    const t = Math.max(0, y / 0.65);
    if (bentTip && t > 0.52) {
      const bt = (t - 0.52) / 0.48;
      ipos.setZ(i, z + 0.032 + bt * bt * 0.17);
      ipos.setY(i, y - bt * bt * 0.095);
    } else {
      ipos.setZ(i, z + 0.032 + t * t * 0.045);
    }
  }
  innerGeo.computeVertexNormals();
  const innerMesh = new Mesh(innerGeo, innerMat);
  ear.add(innerMesh);

  return ear;
}

function buildBunny3D(): BunnyRig {
  const root = new Group();

  const creamVelvet = new MeshPhysicalMaterial({
    color: '#FAF6EE',
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.95,
    sheenColor: new Color('#FFFBF4'),
    sheenRoughness: 0.42,
  });

  const blushVelvet = new MeshPhysicalMaterial({
    color: '#F2A6BA',
    roughness: 0.68,
    metalness: 0.0,
    sheen: 0.7,
    sheenColor: new Color('#FFD8E2'),
    sheenRoughness: 0.5,
  });

  const leftEarPivot = new Group();
  leftEarPivot.position.set(-0.22, 0.52, -0.14);
  const leftEar = buildSingleBunnyEar(creamVelvet, blushVelvet, false);
  leftEar.rotation.set(0.06, 0.12, 0.16);
  leftEarPivot.add(leftEar);
  root.add(leftEarPivot);

  const rightEarPivot = new Group();
  rightEarPivot.position.set(0.22, 0.52, -0.14);
  const rightEar = buildSingleBunnyEar(creamVelvet, blushVelvet, true);
  rightEar.rotation.set(0.08, -0.12, -0.19);
  rightEarPivot.add(rightEar);
  root.add(rightEarPivot);

  // Cute glossy 3D button nose + soft delicate whiskers (positioned live on noseTip)
  const noseGroup = new Group();
  const noseMat = new MeshPhysicalMaterial({
    color: '#E87E98',
    roughness: 0.24,
    clearcoat: 0.78,
    clearcoatRoughness: 0.18,
  });
  const noseMesh = new Mesh(new SphereGeometry(0.062, 20, 16), noseMat);
  noseMesh.scale.set(1.22, 0.84, 0.82);
  noseGroup.add(noseMesh);

  const whiskerMat = new MeshStandardMaterial({
    color: '#FAF7F0',
    roughness: 0.45,
    transparent: true,
    opacity: 0.82,
  });
  for (const side of [-1, 1]) {
    for (let w = 0; w < 2; w++) {
      const yOff = (w - 0.5) * 0.042;
      const curve = new CatmullRomCurve3([
        new Vector3(side * 0.08, yOff, -0.01),
        new Vector3(side * 0.22, yOff - 0.012 + w * 0.018, -0.03),
        new Vector3(side * 0.34, yOff - 0.032 + w * 0.034, -0.07),
      ]);
      const whisker = new Mesh(
        new TubeGeometry(curve, 10, 0.0055, 6, false),
        whiskerMat,
      );
      noseGroup.add(whisker);
    }
  }
  root.add(noseGroup);

  return { root, leftEarPivot, rightEarPivot, noseGroup };
}

/**
 * 3. COQUETTE SATIN RIBBON & GLOW 3D (`coquette-bow`)
 * Twin sculpted 3D satin blush ribbon bows with pearl centers & swaying spring tails,
 * paired with the live 3D skin-conforming blush/freckles/highlighter beauty mesh.
 */
interface CoquetteRig {
  root: Group;
  leftTailPivot: Group;
  rightTailPivot: Group;
}

function buildSatinBow3D(
  satinMat: Material,
  pearlMat: Material,
): { bowGroup: Group; tailPivot: Group } {
  const bowGroup = new Group();

  // Left & right contoured satin ribbon loops
  for (const side of [-1, 1]) {
    const loopShape = new Shape();
    loopShape.moveTo(0, 0);
    loopShape.bezierCurveTo(
      side * 0.04,
      0.115,
      side * 0.165,
      0.12,
      side * 0.175,
      0.018,
    );
    loopShape.bezierCurveTo(
      side * 0.18,
      -0.068,
      side * 0.065,
      -0.072,
      0,
      -0.012,
    );
    loopShape.closePath();

    const loopGeo = new ExtrudeGeometry(loopShape, {
      depth: 0.026,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.012,
      bevelSegments: 5,
      curveSegments: 18,
    });
    loopGeo.translate(0, 0, -0.013);
    const loopMesh = new Mesh(loopGeo, satinMat);
    loopMesh.rotation.y = -side * 0.22;
    bowGroup.add(loopMesh);
  }

  // Glossy nacreous cream pearl center bead
  const pearl = new Mesh(new SphereGeometry(0.036, 20, 16), pearlMat);
  pearl.position.set(0, 0.005, 0.028);
  bowGroup.add(pearl);

  // Flowing 3D satin ribbon tails attached to spring-pendulum pivot
  const tailPivot = new Group();
  tailPivot.position.set(0, -0.015, 0);

  for (const side of [-1, 1]) {
    const tailCurve = new CatmullRomCurve3([
      new Vector3(side * 0.012, 0, 0.005),
      new Vector3(side * 0.065, -0.09, 0.012),
      new Vector3(side * 0.105, -0.195, -0.006),
      new Vector3(side * 0.125, -0.265, -0.018),
    ]);
    const tailGeo = new TubeGeometry(tailCurve, 16, 0.022, 8, false);
    tailGeo.scale(1.0, 1.0, 0.34);
    const tailMesh = new Mesh(tailGeo, satinMat);
    tailPivot.add(tailMesh);
  }

  bowGroup.add(tailPivot);
  return { bowGroup, tailPivot };
}

function buildCoquette3D(): CoquetteRig {
  const root = new Group();

  const satinMat = new MeshPhysicalMaterial({
    color: '#DC6B86',
    roughness: 0.32,
    metalness: 0.06,
    sheen: 1.0,
    sheenColor: new Color('#FFDCE6'),
    sheenRoughness: 0.35,
    clearcoat: 0.35,
    clearcoatRoughness: 0.28,
    envMapIntensity: 1.15,
  });

  const pearlMat = new MeshPhysicalMaterial({
    color: '#FCF8F0',
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.85,
  });

  const left = buildSatinBow3D(satinMat, pearlMat);
  left.bowGroup.position.set(-0.37, 0.49, -0.09);
  left.bowGroup.rotation.set(0.06, 0.28, 0.22);
  root.add(left.bowGroup);

  const right = buildSatinBow3D(satinMat, pearlMat);
  right.bowGroup.position.set(0.37, 0.49, -0.09);
  right.bowGroup.rotation.set(0.06, -0.28, -0.22);
  root.add(right.bowGroup);

  return {
    root,
    leftTailPivot: left.tailPivot,
    rightTailPivot: right.tailPivot,
  };
}

/**
 * 4. CELESTIAL GOLDEN HALO 3D (`angel`)
 * Brushed metallic gold 3D torus floating above the crown (back arc occludes behind head),
 * orbiting faceted 3D gold mini-stars, and expression-triggered halo lift + glow.
 */
interface AngelRig {
  root: Group;
  haloGroup: Group;
  orbitGroup: Group;
  auraMat: MeshBasicMaterial;
}

function createFacetedStarGeometry(outerR: number, innerR: number, depth: number): BufferGeometry {
  const shape = new Shape();
  const points = 4;
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: depth * 0.5,
    bevelSize: outerR * 0.12,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function createGlossyHeartGeometry(scale: number): BufferGeometry {
  const s = new Shape();
  s.moveTo(0, -0.65 * scale);
  s.bezierCurveTo(
    0.85 * scale,
    -0.05 * scale,
    0.92 * scale,
    0.72 * scale,
    0.42 * scale,
    0.78 * scale,
  );
  s.bezierCurveTo(
    0.16 * scale,
    0.81 * scale,
    0,
    0.58 * scale,
    0,
    0.44 * scale,
  );
  s.bezierCurveTo(
    0,
    0.58 * scale,
    -0.16 * scale,
    0.81 * scale,
    -0.42 * scale,
    0.78 * scale,
  );
  s.bezierCurveTo(
    -0.92 * scale,
    0.72 * scale,
    -0.85 * scale,
    -0.05 * scale,
    0,
    -0.65 * scale,
  );
  const geo = new ExtrudeGeometry(s, {
    depth: 0.22 * scale,
    bevelEnabled: true,
    bevelThickness: 0.16 * scale,
    bevelSize: 0.12 * scale,
    bevelSegments: 4,
    curveSegments: 16,
  });
  geo.center();
  return geo;
}

function buildAngel3D(): AngelRig {
  const root = new Group();
  const haloGroup = new Group();
  haloGroup.position.set(0, 0.66, -0.17);
  root.add(haloGroup);

  const goldMat = new MeshPhysicalMaterial({
    color: '#ECC45E',
    metalness: 0.92,
    roughness: 0.17,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    emissive: new Color('#8C6318'),
    emissiveIntensity: 0.25,
    envMapIntensity: 2.0,
  });

  // Main horizontal 3D brushed-gold torus ring
  const ring = new Mesh(
    new TorusGeometry(0.36, 0.026, 20, 64),
    goldMat,
  );
  ring.rotation.x = Math.PI / 2 - 0.14;
  haloGroup.add(ring);

  // Subtle warm inner halo glow (additive, restrained — never neon slop!)
  const auraMat = new MeshBasicMaterial({
    color: '#FFE9A8',
    transparent: true,
    opacity: 0.26,
    blending: AdditiveBlending,
    depthWrite: false,
  });
  const auraRing = new Mesh(
    new TorusGeometry(0.36, 0.052, 14, 48),
    auraMat,
  );
  auraRing.rotation.x = Math.PI / 2 - 0.14;
  haloGroup.add(auraRing);

  // 3 orbiting 3D faceted gold stars
  const orbitGroup = new Group();
  const starGeo = createFacetedStarGeometry(0.052, 0.017, 0.014);
  for (let i = 0; i < 3; i++) {
    const theta = (i * Math.PI * 2) / 3;
    const star = new Mesh(starGeo, goldMat);
    const orbitR = 0.45;
    star.position.set(
      Math.cos(theta) * orbitR,
      Math.sin(theta * 2) * 0.055,
      Math.sin(theta) * orbitR,
    );
    star.scale.setScalar(i === 0 ? 1.15 : 0.85);
    orbitGroup.add(star);
  }
  haloGroup.add(orbitGroup);

  return { root, haloGroup, orbitGroup, auraMat };
}

/* ============================================================================
 * PER-FACE RIG + SKIN-CONFORMING 3D MESH + INVISIBLE HEAD OCCLUDER
 * ============================================================================ */

interface FaceArSlot {
  headGroup: Group;
  occluderMesh: Mesh;
  beautyMesh: Mesh;
  beautyPositions: Float32Array;
  beautyMat: MeshBasicMaterial;
  shades: ShadesRig;
  bunny: BunnyRig;
  coquette: CoquetteRig;
  angel: AngelRig;
  dynamics: FaceDynamicRigState;
}

interface ArParticle {
  mesh: Mesh;
  active: boolean;
  kind: 'heart' | 'star' | 'pearl';
  ageSec: number;
  maxAgeSec: number;
  vx: number;
  vy: number;
  vz: number;
  spinY: number;
  spinZ: number;
  baseScale: number;
}

class Koma3DArEngine {
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private readonly camera: OrthographicCamera;
  private readonly envRt: WebGLRenderTarget;
  private readonly slots: FaceArSlot[] = [];
  private readonly particles: ArParticle[] = [];
  private readonly beautyTextures: Record<BeautySkinPreset, CanvasTexture>;
  private readonly heartGeo: BufferGeometry;
  private readonly starGeo: BufferGeometry;
  private readonly pearlGeo: BufferGeometry;
  private readonly particleHeartMat: MeshPhysicalMaterial;
  private readonly particleStarMat: MeshPhysicalMaterial;
  private readonly particlePearlMat: MeshPhysicalMaterial;
  private readonly basisMatrix = new Matrix4();
  private readonly rightVec = new Vector3();
  private readonly upVec = new Vector3();
  private readonly forwardVec = new Vector3();
  private readonly posVec = new Vector3();
  private readonly quat = new Quaternion();
  private readonly scaleVec = new Vector3();
  private lastLiveStepMs = 0;
  private lastCamW = 640;
  private lastCamH = 480;

  constructor() {
    this.renderer = new WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = SRGBColorSpace;

    this.scene = new Scene();
    this.camera = new OrthographicCamera(0, 640, 0, -480, -2400, 2400);
    this.camera.position.set(0, 0, 1200);
    this.camera.lookAt(0, 0, 0);

    // Real studio softbox reflections (PMREM) + soft key/rim lighting
    this.envRt = buildStudioEnvironment(this.renderer);
    this.scene.environment = this.envRt.texture;

    const hemi = new HemisphereLight('#FFF8F0', '#38322C', 1.15);
    this.scene.add(hemi);

    const keyLight = new DirectionalLight('#FFF6EA', 1.65);
    keyLight.position.set(220, 420, 700);
    this.scene.add(keyLight);

    const rimLight = new DirectionalLight('#E8F2FF', 0.85);
    rimLight.position.set(-360, 180, -340);
    this.scene.add(rimLight);

    this.beautyTextures = {
      bunny: createBeautySkinTexture('bunny'),
      coquette: createBeautySkinTexture('coquette'),
      angel: createBeautySkinTexture('angel'),
    };

    // Shared invisible 3D head occluder positioned strictly behind the face plane (front z = -0.045)
    // so front glasses/bridge/beauty-mesh NEVER clip while far temples & halo back-arc occlude cleanly
    const occluderGeo = new SphereGeometry(0.45, 24, 18);
    occluderGeo.scale(0.86, 1.08, 0.9);
    const occluderMat = new MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
    });

    for (let i = 0; i < MAX_FACES; i++) {
      const headGroup = new Group();
      headGroup.visible = false;
      this.scene.add(headGroup);

      // Invisible 3D head occluder renders FIRST (renderOrder 0) to write real head Z-depth
      const occluderMesh = new Mesh(occluderGeo, occluderMat);
      occluderMesh.position.set(0, -0.02, -0.45);
      occluderMesh.renderOrder = 0;
      headGroup.add(occluderMesh);

      // Live 478-landmark skin-conforming beauty mesh (in world pixel space, renderOrder 1)
      const beautyGeo = new BufferGeometry();
      const beautyPositions = new Float32Array(BEAUTY_MESH_VERTICES.length * 3);
      const beautyUvs = new Float32Array(BEAUTY_MESH_VERTICES.length * 2);
      for (let v = 0; v < BEAUTY_MESH_VERTICES.length; v++) {
        beautyUvs[v * 2] = BEAUTY_MESH_VERTICES[v].u;
        beautyUvs[v * 2 + 1] = BEAUTY_MESH_VERTICES[v].v;
      }
      beautyGeo.setAttribute(
        'position',
        new BufferAttribute(beautyPositions, 3),
      );
      beautyGeo.setAttribute('uv', new BufferAttribute(beautyUvs, 2));
      beautyGeo.setIndex(Array.from(BEAUTY_MESH_INDICES));

      const beautyMat = new MeshBasicMaterial({
        map: this.beautyTextures.coquette,
        transparent: true,
        opacity: 0.94,
        depthTest: true,
        depthWrite: false,
        side: DoubleSide,
      });
      const beautyMesh = new Mesh(beautyGeo, beautyMat);
      beautyMesh.visible = false;
      beautyMesh.renderOrder = 1;
      this.scene.add(beautyMesh);

      const shades = buildShades3D();
      const bunny = buildBunny3D();
      const coquette = buildCoquette3D();
      const angel = buildAngel3D();

      for (const propRoot of [shades.root, bunny.root, coquette.root, angel.root]) {
        propRoot.visible = false;
        propRoot.renderOrder = 2;
        headGroup.add(propRoot);
      }

      this.slots.push({
        headGroup,
        occluderMesh,
        beautyMesh,
        beautyPositions,
        beautyMat,
        shades,
        bunny,
        coquette,
        angel,
        dynamics: createFaceDynamicRigState(),
      });
    }

    // Pooled 3D expression particle meshes (hearts, stars, pearls)
    this.heartGeo = createGlossyHeartGeometry(1);
    this.starGeo = createFacetedStarGeometry(1, 0.34, 0.28);
    this.pearlGeo = new SphereGeometry(0.55, 14, 12);

    this.particleHeartMat = new MeshPhysicalMaterial({
      color: '#F27C98',
      roughness: 0.16,
      clearcoat: 1.0,
      envMapIntensity: 1.6,
      transparent: true,
    });
    this.particleStarMat = new MeshPhysicalMaterial({
      color: '#F2CA66',
      metalness: 0.85,
      roughness: 0.18,
      emissive: new Color('#7D5A14'),
      emissiveIntensity: 0.3,
      transparent: true,
    });
    this.particlePearlMat = new MeshPhysicalMaterial({
      color: '#FCF7EE',
      roughness: 0.12,
      clearcoat: 1.0,
      envMapIntensity: 1.8,
      transparent: true,
    });

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const kind: ArParticle['kind'] =
        i % 3 === 0 ? 'heart' : i % 3 === 1 ? 'star' : 'pearl';
      const geo =
        kind === 'heart'
          ? this.heartGeo
          : kind === 'star'
            ? this.starGeo
            : this.pearlGeo;
      const mat =
        kind === 'heart'
          ? this.particleHeartMat.clone()
          : kind === 'star'
            ? this.particleStarMat.clone()
            : this.particlePearlMat.clone();
      const mesh = new Mesh(geo, mat);
      mesh.visible = false;
      mesh.renderOrder = 3;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        active: false,
        kind,
        ageSec: 0,
        maxAgeSec: 1.1,
        vx: 0,
        vy: 0,
        vz: 0,
        spinY: 0,
        spinZ: 0,
        baseScale: 10,
      });
    }
  }

  private spawnBurst(
    originX: number,
    originY: number,
    originZ: number,
    faceScale: number,
    kinds: readonly ArParticle['kind'][],
    count: number,
  ): void {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.active || !kinds.includes(p.kind)) continue;
      p.active = true;
      p.ageSec = 0;
      p.maxAgeSec = 0.85 + Math.random() * 0.45;
      const spreadAngle = (Math.random() - 0.5) * 1.45;
      const speed = faceScale * (0.48 + Math.random() * 0.42);
      p.vx = Math.sin(spreadAngle) * speed;
      p.vy = (0.62 + Math.random() * 0.55) * speed;
      p.vz = (Math.random() - 0.25) * faceScale * 0.25;
      p.spinY = (Math.random() - 0.5) * 5.2;
      p.spinZ = (Math.random() - 0.5) * 3.0;
      p.baseScale = faceScale * (0.048 + Math.random() * 0.032);
      p.mesh.position.set(
        originX + (Math.random() - 0.5) * faceScale * 0.18,
        originY + (Math.random() - 0.5) * faceScale * 0.1,
        originZ + faceScale * 0.16,
      );
      p.mesh.rotation.set(0, Math.random() * Math.PI, (Math.random() - 0.5) * 0.4);
      p.mesh.scale.setScalar(p.baseScale * 0.35);
      p.mesh.visible = true;
      spawned += 1;
    }
  }

  private stepParticles(dtSec: number): void {
    const dt = Math.min(0.05, Math.max(0.001, dtSec));
    for (const p of this.particles) {
      if (!p.active) continue;
      p.ageSec += dt;
      if (p.ageSec >= p.maxAgeSec) {
        p.active = false;
        p.mesh.visible = false;
        continue;
      }
      const t = p.ageSec / p.maxAgeSec;
      p.mesh.position.x += p.vx * dt + Math.sin(p.ageSec * 6.5) * 14 * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.vy *= Math.pow(0.55, dt); // gentle air drag
      p.vx *= Math.pow(0.45, dt);
      p.mesh.rotation.y += p.spinY * dt;
      p.mesh.rotation.z += p.spinZ * dt;

      // Smooth pop-in -> gentle hold -> soft fade-out
      const scaleCurve =
        t < 0.18 ? 0.35 + (t / 0.18) * 0.72 : t > 0.72 ? Math.max(0.01, (1 - t) / 0.28) : 1.07 - (t - 0.18) * 0.15;
      p.mesh.scale.setScalar(p.baseScale * scaleCurve);
      const mat = p.mesh.material as MeshPhysicalMaterial;
      mat.opacity = t > 0.65 ? Math.max(0, (1 - t) / 0.35) : 0.96;
    }
  }

  private applyPoseToGroup(group: Group, pose: TrackedFacePose3D): void {
    this.rightVec.set(pose.right.x, pose.right.y, pose.right.z);
    this.upVec.set(pose.up.x, pose.up.y, pose.up.z);
    this.forwardVec.set(pose.forward.x, pose.forward.y, pose.forward.z);
    this.basisMatrix.makeBasis(this.rightVec, this.upVec, this.forwardVec);
    this.quat.setFromRotationMatrix(this.basisMatrix);
    this.posVec.set(pose.origin.x, pose.origin.y, pose.origin.z);
    this.scaleVec.set(pose.scale, pose.scale, pose.scale);
    group.position.copy(this.posVec);
    group.quaternion.copy(this.quat);
    group.scale.copy(this.scaleVec);
  }

  private updateBeautyMeshVertices(
    slot: FaceArSlot,
    landmarks: NormalizedPoint[],
    srcW: number,
    srcH: number,
    targetW: number,
    targetH: number,
    mirror: boolean,
  ): void {
    const pos = slot.beautyPositions;
    for (let v = 0; v < BEAUTY_MESH_VERTICES.length; v++) {
      const lm = landmarks[BEAUTY_MESH_VERTICES[v].landmark];
      const pt = projectNormalizedLandmark3D(
        lm,
        srcW,
        srcH,
        targetW,
        targetH,
        mirror,
      );
      pos[v * 3] = pt.x;
      pos[v * 3 + 1] = pt.y;
      // Nudge +2px forward along +Z so skin beauty mesh never z-fights the occluder
      pos[v * 3 + 2] = pt.z + 2.5;
    }
    const attr = slot.beautyMesh.geometry.getAttribute(
      'position',
    ) as BufferAttribute;
    attr.needsUpdate = true;
    slot.beautyMesh.geometry.computeBoundingSphere();
  }

  renderToCanvas(
    ctx: CanvasRenderingContext2D,
    facesLandmarks: NormalizedPoint[][],
    facesExpressions: FaceExpressions[],
    filterId: FaceFilterId,
    srcW: number,
    srcH: number,
    targetW: number,
    targetH: number,
    mirror: boolean,
    nowMs: number,
    stepSimulation: boolean,
    pixelRatio = 1,
  ): boolean {
    if (facesLandmarks.length === 0 || targetW <= 0 || targetH <= 0) {
      return false;
    }

    const clampedDpr = Math.min(2, Math.max(1, pixelRatio));
    const pixelW = Math.max(1, Math.round(targetW * clampedDpr));
    const pixelH = Math.max(1, Math.round(targetH * clampedDpr));
    if (
      this.renderer.domElement.width !== pixelW ||
      this.renderer.domElement.height !== pixelH
    ) {
      this.renderer.setSize(pixelW, pixelH, false);
    }

    if (this.lastCamW !== targetW || this.lastCamH !== targetH) {
      this.lastCamW = targetW;
      this.lastCamH = targetH;
      this.camera.left = 0;
      this.camera.right = targetW;
      this.camera.top = 0;
      this.camera.bottom = -targetH;
      this.camera.updateProjectionMatrix();
    }

    const dtSec =
      this.lastLiveStepMs > 0
        ? Math.min(0.05, Math.max(0.004, (nowMs - this.lastLiveStepMs) / 1000))
        : 1 / 60;
    if (stepSimulation) {
      this.lastLiveStepMs = nowMs;
    }

    const activeCount = Math.min(MAX_FACES, facesLandmarks.length);

    for (let i = 0; i < MAX_FACES; i++) {
      const slot = this.slots[i];
      if (i >= activeCount) {
        slot.headGroup.visible = false;
        slot.beautyMesh.visible = false;
        slot.dynamics.initialized = false;
        continue;
      }

      const landmarks = facesLandmarks[i];
      const expr = facesExpressions[i] ?? NEUTRAL_EXPRESSIONS;
      const pose = extractTrackedFacePose3D(
        landmarks,
        srcW,
        srcH,
        targetW,
        targetH,
        mirror,
        expr,
      );

      if (!pose) {
        slot.headGroup.visible = false;
        slot.beautyMesh.visible = false;
        continue;
      }

      slot.headGroup.visible = true;
      this.applyPoseToGroup(slot.headGroup, pose);

      // Filter-specific expression target for secondary spring
      let exprTarget = 0;
      if (filterId === 'retro-shades') {
        exprTarget = expr.browUp > 0.28 ? Math.min(1, (expr.browUp - 0.22) * 1.9) : 0;
      } else if (filterId === 'angel') {
        const trigger = Math.max(expr.jawOpen, expr.browUp);
        exprTarget = trigger > 0.26 ? Math.min(1, (trigger - 0.22) * 1.8) : 0;
      } else {
        exprTarget = expr.smile;
      }

      if (stepSimulation) {
        updateFaceDynamicRig(
          slot.dynamics,
          pose.origin.x,
          pose.origin.y,
          pose.scale,
          pose.roll,
          pose.yaw,
          exprTarget,
          dtSec,
        );
      }

      // Toggle only the active 3D filter prop
      slot.shades.root.visible = filterId === 'retro-shades';
      slot.bunny.root.visible = filterId === 'bunny';
      slot.coquette.root.visible = filterId === 'coquette-bow';
      slot.angel.root.visible = filterId === 'angel';

      // Skin-conforming 3D beauty mesh update for Bunny, Coquette, and Angel
      if (
        filterId === 'bunny' ||
        filterId === 'coquette-bow' ||
        filterId === 'angel'
      ) {
        const skinKey: BeautySkinPreset =
          filterId === 'bunny'
            ? 'bunny'
            : filterId === 'coquette-bow'
              ? 'coquette'
              : 'angel';
        if (slot.beautyMat.map !== this.beautyTextures[skinKey]) {
          slot.beautyMat.map = this.beautyTextures[skinKey];
          slot.beautyMat.needsUpdate = true;
        }
        slot.beautyMesh.visible = true;
        this.updateBeautyMeshVertices(
          slot,
          landmarks,
          srcW,
          srcH,
          targetW,
          targetH,
          mirror,
        );
      } else {
        slot.beautyMesh.visible = false;
      }

      // Apply per-filter live physics & expression triggers
      const tSec = nowMs * 0.001;
      const sway = slot.dynamics.swayZ.value;
      const bounce = slot.dynamics.bounceY.value;
      const exprVal = slot.dynamics.exprSpring.value;

      if (filterId === 'retro-shades') {
        // Eyebrow-raise playful editorial peek-over dip
        slot.shades.glassesGroup.position.set(0, -exprVal * 0.09, exprVal * 0.03);
        slot.shades.glassesGroup.rotation.set(exprVal * 0.22, 0, 0);
      } else if (filterId === 'bunny') {
        // Organic spring-pendulum plush ear bounce & sway
        const idleBreath = Math.sin(tSec * 2.4 + i) * 0.03;
        slot.bunny.leftEarPivot.rotation.set(
          bounce * 0.65,
          0,
          sway * 0.85 + idleBreath,
        );
        slot.bunny.rightEarPivot.rotation.set(
          bounce * 0.72,
          0,
          sway * 0.92 - idleBreath,
        );

        // Lock 3D button nose cleanly onto exact noseTip in local head coordinates
        const dx = pose.noseTip.x - pose.origin.x;
        const dy = pose.noseTip.y - pose.origin.y;
        const dz = pose.noseTip.z - pose.origin.z;
        const invS = 1 / pose.scale;
        const localX = (dx * pose.right.x + dy * pose.right.y + dz * pose.right.z) * invS;
        const localY = (dx * pose.up.x + dy * pose.up.y + dz * pose.up.z) * invS;
        const localZ =
          (dx * pose.forward.x + dy * pose.forward.y + dz * pose.forward.z) * invS;
        slot.bunny.noseGroup.position.set(localX, localY, localZ + 0.025);

        if (stepSimulation) {
          if (expr.jawOpen > 0.34 && nowMs - slot.dynamics.lastMouthBurstMs > 620) {
            slot.dynamics.lastMouthBurstMs = nowMs;
            this.spawnBurst(
              pose.mouthCenter.x,
              pose.mouthCenter.y,
              pose.mouthCenter.z,
              pose.scale,
              ['heart', 'pearl'],
              5,
            );
          }
          if (expr.winkLeft > 0.35 && nowMs - slot.dynamics.lastWinkLeftMs > 700) {
            slot.dynamics.lastWinkLeftMs = nowMs;
            this.spawnBurst(
              pose.leftCheek.x,
              pose.leftCheek.y,
              pose.leftCheek.z,
              pose.scale,
              ['heart', 'pearl'],
              3,
            );
          }
          if (expr.winkRight > 0.35 && nowMs - slot.dynamics.lastWinkRightMs > 700) {
            slot.dynamics.lastWinkRightMs = nowMs;
            this.spawnBurst(
              pose.rightCheek.x,
              pose.rightCheek.y,
              pose.rightCheek.z,
              pose.scale,
              ['heart', 'pearl'],
              3,
            );
          }
        }
      } else if (filterId === 'coquette-bow') {
        const gentleSway = Math.sin(tSec * 2.1 + i) * 0.04;
        slot.coquette.leftTailPivot.rotation.set(
          bounce * 0.55,
          0,
          sway * 0.9 + gentleSway,
        );
        slot.coquette.rightTailPivot.rotation.set(
          bounce * 0.55,
          0,
          sway * 0.9 - gentleSway,
        );

        if (stepSimulation) {
          if (expr.smile > 0.52 && nowMs - slot.dynamics.lastSmileBurstMs > 950) {
            slot.dynamics.lastSmileBurstMs = nowMs;
            this.spawnBurst(
              pose.leftCheek.x,
              pose.leftCheek.y + pose.scale * 0.14,
              pose.leftCheek.z,
              pose.scale,
              ['star', 'pearl'],
              2,
            );
            this.spawnBurst(
              pose.rightCheek.x,
              pose.rightCheek.y + pose.scale * 0.14,
              pose.rightCheek.z,
              pose.scale,
              ['star', 'pearl'],
              2,
            );
          }
          if (expr.winkLeft > 0.35 && nowMs - slot.dynamics.lastWinkLeftMs > 680) {
            slot.dynamics.lastWinkLeftMs = nowMs;
            this.spawnBurst(
              pose.leftEye.x,
              pose.leftEye.y,
              pose.leftEye.z,
              pose.scale,
              ['star', 'heart'],
              3,
            );
          }
          if (expr.winkRight > 0.35 && nowMs - slot.dynamics.lastWinkRightMs > 680) {
            slot.dynamics.lastWinkRightMs = nowMs;
            this.spawnBurst(
              pose.rightEye.x,
              pose.rightEye.y,
              pose.rightEye.z,
              pose.scale,
              ['star', 'heart'],
              3,
            );
          }
        }
      } else if (filterId === 'angel') {
        const hover = Math.sin(tSec * 2.6 + i) * 0.028;
        slot.angel.haloGroup.position.set(
          0,
          0.66 + hover + bounce * 0.16 + exprVal * 0.085,
          -0.17,
        );
        slot.angel.orbitGroup.rotation.y = tSec * 1.15;
        slot.angel.auraMat.opacity = 0.24 + exprVal * 0.22;

        if (
          stepSimulation &&
          (expr.jawOpen > 0.32 || expr.browUp > 0.38) &&
          nowMs - slot.dynamics.lastMouthBurstMs > 780
        ) {
          slot.dynamics.lastMouthBurstMs = nowMs;
          this.spawnBurst(
            pose.forehead.x,
            pose.forehead.y + pose.scale * 0.24,
            pose.forehead.z,
            pose.scale,
            ['star', 'pearl'],
            5,
          );
        }
      }
    }

    if (stepSimulation) {
      this.stepParticles(dtSec);
    }

    this.renderer.render(this.scene, this.camera);
    ctx.drawImage(this.renderer.domElement, 0, 0, targetW, targetH);
    return true;
  }

  clearParticles(): void {
    for (const p of this.particles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const slot of this.slots) {
      slot.dynamics.initialized = false;
    }
    this.lastLiveStepMs = 0;
  }

  dispose(): void {
    const disposedGeos = new Set<BufferGeometry>();
    const disposedMats = new Set<Material>();

    this.scene.traverse((obj) => {
      if (obj instanceof Mesh) {
        if (obj.geometry && !disposedGeos.has(obj.geometry)) {
          disposedGeos.add(obj.geometry);
          obj.geometry.dispose();
        }
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const mat of mats) {
          if (mat && !disposedMats.has(mat)) {
            disposedMats.add(mat);
            mat.dispose();
          }
        }
      }
    });

    this.beautyTextures.bunny.dispose();
    this.beautyTextures.coquette.dispose();
    this.beautyTextures.angel.dispose();
    this.particleHeartMat.dispose();
    this.particleStarMat.dispose();
    this.particlePearlMat.dispose();
    this.envRt.dispose();
    this.renderer.dispose();
  }
}

let engineSingleton: Koma3DArEngine | null = null;
let webglFailed = false;

export function getOrCreate3DArEngine(): Koma3DArEngine | null {
  if (webglFailed) return null;
  if (engineSingleton) return engineSingleton;
  try {
    engineSingleton = new Koma3DArEngine();
    return engineSingleton;
  } catch {
    webglFailed = true;
    return null;
  }
}

export function reset3DArSession(): void {
  engineSingleton?.clearParticles();
}

export function dispose3DArEngine(): void {
  if (!engineSingleton) return;
  try {
    engineSingleton.dispose();
  } catch {
    // Ignore context already lost
  }
  engineSingleton = null;
}

export function render3DArFilterToCanvas(
  ctx: CanvasRenderingContext2D,
  facesLandmarks: NormalizedPoint[][],
  facesExpressions: FaceExpressions[],
  filterId: FaceFilterId,
  srcW: number,
  srcH: number,
  targetW: number,
  targetH: number,
  mirror: boolean,
  nowMs: number,
  stepSimulation: boolean,
  pixelRatio = 1,
): boolean {
  const engine = getOrCreate3DArEngine();
  if (!engine) return false;
  return engine.renderToCanvas(
    ctx,
    facesLandmarks,
    facesExpressions,
    filterId,
    srcW,
    srcH,
    targetW,
    targetH,
    mirror,
    nowMs,
    stepSimulation,
    pixelRatio,
  );
}
