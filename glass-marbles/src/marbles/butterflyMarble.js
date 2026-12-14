import * as THREE from 'three';
import { createButterflyWingTexture } from '../textures/proceduralArt.js';

/**
 * Builds one curved, cambered 3D wing mesh attached along its inner hinge (x = 0).
 */
function buildWingMesh(wingTex, side = 1) {
  const geo = new THREE.PlaneGeometry(0.68, 0.76, 12, 12);
  // Move inner attachment edge to x = 0 so wing pivots cleanly from thorax
  geo.translate(0.32, 0.02, 0);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    // Natural graceful wing arch & gentle tip lift
    const nx = x / 0.66;
    const ny = y / 0.38;
    const camber = Math.sin(nx * Math.PI * 0.85) * 0.045 - ny * ny * 0.02;
    pos.setZ(i, camber);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: wingTex,
    roughness: 0.38,
    metalness: 0.08,
    emissive: '#6e4718',
    emissiveIntensity: 0.14,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    alphaTest: 0.04,
  });

  const wing = new THREE.Mesh(geo, mat);
  wing.renderOrder = 5;

  const pivot = new THREE.Group();
  if (side < 0) {
    pivot.scale.x = -1;
  }
  pivot.add(wing);
  return { pivot, wing, mat };
}

export function createButterflyInterior() {
  const group = new THREE.Group();
  const wingTex = createButterflyWingTexture();

  const butterfly = new THREE.Group();
  // Slight charming tilt & generous wingspan matching butterfly_golden.png!
  butterfly.rotation.set(0.14, 0.04, 0.22);
  butterfly.position.set(0.0, -0.02, 0.04);
  butterfly.scale.setScalar(1.14);

  // Left & Right 3D dihedral wings
  const rightWing = buildWingMesh(wingTex, 1);
  const leftWing = buildWingMesh(wingTex, -1);

  rightWing.pivot.rotation.y = -0.28; // Dihedral V-angle toward viewer
  leftWing.pivot.rotation.y = 0.28;
  butterfly.add(rightWing.pivot, leftWing.pivot);

  // Sculpted dark espresso thorax, head, and slender tapered abdomen
  const bodyMat = new THREE.MeshStandardMaterial({
    color: '#25170e',
    roughness: 0.55,
    metalness: 0.06,
  });

  const thorax = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.12, 8, 12), bodyMat);
  thorax.position.set(0, 0.03, 0.01);
  thorax.renderOrder = 6;
  butterfly.add(thorax);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), bodyMat);
  head.position.set(0, 0.135, 0.018);
  head.renderOrder = 6;
  butterfly.add(head);

  const abdomen = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.22, 8, 12), bodyMat);
  abdomen.position.set(0, -0.14, 0.0);
  abdomen.scale.set(0.95, 1.0, 0.82);
  abdomen.renderOrder = 6;
  butterfly.add(abdomen);

  // Pair of delicate curved antennae with tiny tips
  for (const s of [-1, 1]) {
    const antCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(s * 0.012, 0.15, 0.02),
      new THREE.Vector3(s * 0.045, 0.25, 0.04),
      new THREE.Vector3(s * 0.11, 0.34, 0.03),
    ]);
    const ant = new THREE.Mesh(new THREE.TubeGeometry(antCurve, 12, 0.0055, 6, false), bodyMat);
    ant.renderOrder = 6;
    butterfly.add(ant);
  }

  group.add(butterfly);

  // Tiny botanical amber-gold slivers suspended in the warm champagne glass below the butterfly
  const sliverGeo = new THREE.CapsuleGeometry(0.006, 0.038, 4, 6);
  const sliverMat = new THREE.MeshStandardMaterial({
    color: '#8f6b36',
    roughness: 0.5,
  });
  const slivers = [
    [-0.46, -0.44, 0.12, 0.4],
    [0.06, -0.52, 0.14, 1.2],
    [0.14, -0.42, 0.10, 0.8],
    [-0.12, 0.52, -0.06, 0.5],
  ];
  for (const [x, y, z, rz] of slivers) {
    const sl = new THREE.Mesh(sliverGeo, sliverMat);
    sl.position.set(x, y, z);
    sl.rotation.set(0.3, 0.2, rz);
    sl.renderOrder = 4;
    group.add(sl);
  }

  let goldenBoost = 0;

  return {
    group,
    setGoldenFocus(f) {
      goldenBoost = f;
    },
    update(t) {
      // Ultra-gentle breathing flutter, slightly warmer luminous glow during Golden Hour!
      const flutter = Math.sin(t * 1.9) * (0.045 + goldenBoost * 0.04);
      rightWing.pivot.rotation.y = -0.28 - flutter;
      leftWing.pivot.rotation.y = 0.28 + flutter;

      const glow = 0.14 + goldenBoost * 0.34;
      rightWing.mat.emissiveIntensity = glow;
      leftWing.mat.emissiveIntensity = glow;
    },
  };
}
