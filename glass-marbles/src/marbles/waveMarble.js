import * as THREE from 'three';
import { createWaveBrushTexture } from '../textures/proceduralArt.js';

/**
 * Generates a sculpted 3D tapering curved ribbon geometry along a 3D CatmullRomCurve3.
 */
function buildWaveRibbonGeometry(points, widths, segments = 64, twistFn = null) {
  const curve = new THREE.CatmullRomCurve3(points);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();

    // Smooth taper width profile across ribbon length
    const wIdx = t * (widths.length - 1);
    const i0 = Math.floor(wIdx);
    const i1 = Math.min(widths.length - 1, i0 + 1);
    const f = wIdx - i0;
    const halfW = THREE.MathUtils.lerp(widths[i0], widths[i1], f) * 0.5;

    // Binormal perpendicular in XY + gentle 3D twist toward viewer
    const twist = twistFn ? twistFn(t) : Math.sin(t * Math.PI) * 0.42;
    const flatNormal = new THREE.Vector3(-tangent.y, tangent.x, 0).normalize();
    const depthAxis = new THREE.Vector3(0, 0, 1);

    const sideDir = flatNormal
      .clone()
      .multiplyScalar(Math.cos(twist))
      .addScaledVector(depthAxis, Math.sin(twist))
      .normalize();

    // Slight cross-section curl across 4 vertices per slice for sculpted thickness
    const acrossSteps = 4;
    for (let j = 0; j <= acrossSteps; j++) {
      const v = j / acrossSteps; // 0..1 across width
      const s = (v - 0.5) * 2.0; // -1..1
      const arch = (1.0 - s * s) * 0.055 * Math.sin(t * Math.PI);
      const vPos = pt
        .clone()
        .addScaledVector(sideDir, s * halfW)
        .add(new THREE.Vector3(0, 0, arch));

      positions.push(vPos.x, vPos.y, vPos.z);
      uvs.push(t, v);
    }

    if (i < segments) {
      const row0 = i * (acrossSteps + 1);
      const row1 = (i + 1) * (acrossSteps + 1);
      for (let j = 0; j < acrossSteps; j++) {
        indices.push(row0 + j, row1 + j, row0 + j + 1);
        indices.push(row1 + j, row1 + j + 1, row0 + j + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a crisp multi-faceted 3D golden origami paper boat.
 */
function buildOrigamiBoat() {
  const boat = new THREE.Group();

  const goldMain = new THREE.MeshStandardMaterial({
    color: '#efc048',
    roughness: 0.48,
    metalness: 0.08,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const goldLight = new THREE.MeshStandardMaterial({
    color: '#f9dc78',
    roughness: 0.42,
    metalness: 0.05,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const goldShade = new THREE.MeshStandardMaterial({
    color: '#c48622',
    roughness: 0.56,
    metalness: 0.08,
    flatShading: true,
    side: THREE.DoubleSide,
  });

  const makeTriMesh = (verts, mat) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.renderOrder = 6;
    return m;
  };

  // Origami hull dimensions (classic folded paper boat silhouette)
  const bow = [0.22, 0.06, 0.0];
  const stern = [-0.21, 0.05, 0.0];
  const keelF = [0.11, -0.055, 0.0];
  const keelB = [-0.11, -0.055, 0.0];
  const rimLF = [0.06, 0.012, 0.072];
  const rimLB = [-0.06, 0.012, 0.072];
  const rimRF = [0.06, 0.012, -0.072];
  const rimRB = [-0.06, 0.012, -0.072];

  // Outer hull faces (front & back folded trapezoids)
  boat.add(
    makeTriMesh(
      [
        ...bow, ...keelF, ...rimLF,
        ...keelF, ...keelB, ...rimLF,
        ...keelB, ...rimLB, ...rimLF,
        ...keelB, ...stern, ...rimLB,
      ],
      goldShade
    )
  );
  boat.add(
    makeTriMesh(
      [
        ...bow, ...rimRF, ...keelF,
        ...keelF, ...rimRF, ...keelB,
        ...keelB, ...rimRF, ...rimRB,
        ...keelB, ...rimRB, ...stern,
      ],
      goldMain
    )
  );

  // Inner hull cavity folds
  const innerBottom = [0.0, -0.032, 0.0];
  boat.add(
    makeTriMesh(
      [
        ...bow, ...rimLF, ...innerBottom,
        ...stern, ...innerBottom, ...rimLB,
        ...bow, ...innerBottom, ...rimRF,
        ...stern, ...rimRB, ...innerBottom,
      ],
      goldShade
    )
  );

  // Central iconic folded triangular paper sail / cabin peak
  const peak = [-0.01, 0.175, 0.0];
  const sailBaseF = [0.105, 0.012, 0.0];
  const sailBaseB = [-0.095, 0.012, 0.0];
  const sailMidL = [-0.005, 0.016, 0.045];
  const sailMidR = [-0.005, 0.016, -0.045];

  // Front-left & front-right sail facets (sunlit vs shaded crease!)
  boat.add(makeTriMesh([...peak, ...sailBaseF, ...sailMidL], goldLight));
  boat.add(makeTriMesh([...peak, ...sailMidL, ...sailBaseB], goldMain));
  boat.add(makeTriMesh([...peak, ...sailMidR, ...sailBaseF], goldMain));
  boat.add(makeTriMesh([...peak, ...sailBaseB, ...sailMidR], goldShade));

  // Scale & tilt boat gently onto the inner right wave trough
  boat.scale.setScalar(0.95);
  boat.position.set(0.28, 0.04, 0.14);
  boat.rotation.set(0.22, -0.25, 0.12);

  return boat;
}

export function createWaveInterior() {
  const group = new THREE.Group();
  const brushTex = createWaveBrushTexture();

  // 1. Primary sculptural curling C-wave ribbon (lush oil-paint teal/cerulean/emerald)
  const mainPoints = [
    new THREE.Vector3(0.08, 0.36, 0.10),
    new THREE.Vector3(-0.08, 0.56, 0.14),
    new THREE.Vector3(-0.38, 0.48, 0.10),
    new THREE.Vector3(-0.56, 0.10, 0.04),
    new THREE.Vector3(-0.42, -0.34, 0.02),
    new THREE.Vector3(-0.02, -0.52, 0.06),
    new THREE.Vector3(0.40, -0.34, 0.10),
    new THREE.Vector3(0.70, -0.02, 0.06),
  ];
  const mainWidths = [0.09, 0.24, 0.38, 0.46, 0.52, 0.52, 0.40, 0.05];
  const mainGeo = buildWaveRibbonGeometry(mainPoints, mainWidths, 72, (t) => -0.32 + t * 0.78);
  const mainMat = new THREE.MeshStandardMaterial({
    map: brushTex,
    roughness: 0.42,
    metalness: 0.04,
    transparent: true,
    opacity: 0.98,
    side: THREE.DoubleSide,
  });
  const mainWave = new THREE.Mesh(mainGeo, mainMat);
  mainWave.renderOrder = 4;
  group.add(mainWave);

  // 2. Back translucent turquoise shadow wash ribbon (gives layered glass depth on left/bottom)
  const backPoints = [
    new THREE.Vector3(-0.26, 0.50, -0.18),
    new THREE.Vector3(-0.62, 0.12, -0.24),
    new THREE.Vector3(-0.60, -0.28, -0.20),
    new THREE.Vector3(-0.24, -0.58, -0.16),
    new THREE.Vector3(0.28, -0.46, -0.14),
    new THREE.Vector3(0.64, -0.12, -0.12),
  ];
  const backWidths = [0.14, 0.40, 0.48, 0.44, 0.34, 0.07];
  const backGeo = buildWaveRibbonGeometry(backPoints, backWidths, 56, (t) => 0.28 - t * 0.35);
  const backMat = new THREE.MeshStandardMaterial({
    map: brushTex,
    color: '#9adbe6',
    roughness: 0.55,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const backWave = new THREE.Mesh(backGeo, backMat);
  backWave.renderOrder = 3;
  group.add(backWave);

  // 3. Luminous inner seafoam-white curling crest lip
  const crestPoints = [
    new THREE.Vector3(0.14, 0.26, 0.16),
    new THREE.Vector3(0.05, 0.44, 0.20),
    new THREE.Vector3(-0.18, 0.46, 0.18),
    new THREE.Vector3(-0.36, 0.24, 0.16),
    new THREE.Vector3(-0.28, -0.12, 0.14),
    new THREE.Vector3(0.06, -0.32, 0.14),
    new THREE.Vector3(0.46, -0.14, 0.12),
  ];
  const crestWidths = [0.04, 0.12, 0.18, 0.17, 0.16, 0.18, 0.05];
  const crestGeo = buildWaveRibbonGeometry(crestPoints, crestWidths, 60, (t) => 0.55 - t * 0.9);
  const crestMat = new THREE.MeshStandardMaterial({
    map: brushTex,
    color: '#d8f8f5',
    emissive: '#89d6d8',
    emissiveIntensity: 0.14,
    roughness: 0.36,
    transparent: true,
    opacity: 0.84,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const crestWave = new THREE.Mesh(crestGeo, crestMat);
  crestWave.renderOrder = 5;
  group.add(crestWave);

  // 4. Inner trough cradle sheet right beneath the golden paper boat
  const cradlePoints = [
    new THREE.Vector3(-0.16, -0.22, 0.06),
    new THREE.Vector3(0.10, -0.16, 0.10),
    new THREE.Vector3(0.38, -0.08, 0.10),
    new THREE.Vector3(0.60, -0.02, 0.05),
  ];
  const cradleGeo = buildWaveRibbonGeometry(cradlePoints, [0.12, 0.24, 0.20, 0.04], 32, () => 0.72);
  const cradleMat = new THREE.MeshStandardMaterial({
    map: brushTex,
    color: '#7ed5db',
    roughness: 0.4,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const cradle = new THREE.Mesh(cradleGeo, cradleMat);
  cradle.renderOrder = 5;
  group.add(cradle);

  // 5. Golden Origami Paper Boat floating on the wave trough!
  const boat = buildOrigamiBoat();
  group.add(boat);

  // 6. Floating golden resin flecks & tiny bubbles inside the wave curl
  const fleckGeo = new THREE.OctahedronGeometry(0.018, 0);
  const fleckMat = new THREE.MeshStandardMaterial({
    color: '#f2c144',
    emissive: '#d69918',
    emissiveIntensity: 0.25,
    roughness: 0.3,
    metalness: 0.5,
  });
  const fleckCoords = [
    [-0.04, 0.08, 0.24, 1.1],
    [0.18, -0.24, 0.26, 0.9],
    [0.24, 0.32, 0.12, 0.75],
    [-0.24, 0.26, 0.24, 0.6],
    [0.10, 0.48, 0.04, 0.7],
    [0.44, 0.18, -0.08, 0.65],
  ];
  const flecks = [];
  for (const [x, y, z, sc] of fleckCoords) {
    const f = new THREE.Mesh(fleckGeo, fleckMat);
    f.position.set(x, y, z);
    f.scale.set(sc * 1.4, sc * 0.6, sc * 0.8);
    f.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    f.renderOrder = 6;
    group.add(f);
    flecks.push({ mesh: f, baseY: y, phase: Math.random() * Math.PI * 2 });
  }

  return {
    group,
    update(t) {
      // Gentle living boat bobbing & ocean breath
      boat.position.y = 0.04 + Math.sin(t * 1.6) * 0.018;
      boat.rotation.z = 0.12 + Math.sin(t * 1.3 + 0.5) * 0.06;
      boat.rotation.x = 0.22 + Math.cos(t * 1.1) * 0.04;
      crestWave.rotation.z = Math.sin(t * 0.9) * 0.025;
      for (const fl of flecks) {
        fl.mesh.position.y = fl.baseY + Math.sin(t * 1.5 + fl.phase) * 0.012;
      }
    },
  };
}
