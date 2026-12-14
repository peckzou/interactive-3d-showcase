import * as THREE from 'three';
import { createSakuraPetalTexture, createSakuraLeafTexture } from '../textures/proceduralArt.js';

/**
 * Builds a single cupped 3D curved petal mesh.
 */
function createCuppedPetalGeometry(w = 0.17, h = 0.22) {
  const geo = new THREE.PlaneGeometry(w, h, 5, 6);
  // Shift pivot to bottom stem base of petal
  geo.translate(0, h * 0.48, 0);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = y / h;
    // Gentle botanical spoon cupping + slight outward flare at tip
    const z = Math.sin(ny * Math.PI) * 0.028 - (x * x) * 0.65;
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a complete 5-petal 3D sakura flower with golden-tipped stamens.
 */
function buildSakuraFlower(petalGeo, petalMat, scale = 1.0) {
  const flower = new THREE.Group();

  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.2;
    const pivot = new THREE.Group();
    pivot.rotation.z = angle;

    const petal = new THREE.Mesh(petalGeo, petalMat);
    // Slight forward bloom tilt so each flower has lush 3D cup depth
    petal.rotation.x = 0.28 + (i % 2) * 0.06;
    petal.renderOrder = 5;
    pivot.add(petal);
    flower.add(pivot);
  }

  // Rose-crimson flower center core
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.032, 12, 10),
    new THREE.MeshStandardMaterial({ color: '#c4465e', roughness: 0.55 })
  );
  core.position.z = 0.015;
  core.renderOrder = 6;
  flower.add(core);

  // 10 delicate radiating stamens with golden pollen tips
  const stemMat = new THREE.MeshBasicMaterial({ color: '#f9d8cf' });
  const tipMat = new THREE.MeshStandardMaterial({
    color: '#f2c155',
    emissive: '#d69722',
    emissiveIntensity: 0.28,
    roughness: 0.3,
  });
  const tipGeo = new THREE.SphereGeometry(0.011, 8, 8);
  const filGeo = new THREE.CylinderGeometry(0.0025, 0.003, 0.075, 5);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const len = 0.055 + (i % 3) * 0.012;
    const st = new THREE.Group();
    st.rotation.z = a;
    st.rotation.x = 0.58 + (i % 2) * 0.16;

    const fil = new THREE.Mesh(filGeo, stemMat);
    fil.position.y = len * 0.5;
    fil.scale.y = len / 0.075;
    fil.renderOrder = 6;
    st.add(fil);

    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.y = len;
    tip.renderOrder = 6;
    st.add(tip);

    flower.add(st);
  }

  flower.scale.setScalar(scale);
  return flower;
}

/**
 * Builds a slender curved pedicel stem ending in a glossy pink cherry bud.
 */
function buildBudOnStem(start, end, budRadius = 0.048, woodMat, budMat) {
  const grp = new THREE.Group();
  const mid = start.clone().lerp(end, 0.5);
  mid.z += 0.025;
  const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
  const stemGeo = new THREE.TubeGeometry(curve, 12, 0.008, 6, false);
  const stem = new THREE.Mesh(stemGeo, woodMat);
  stem.renderOrder = 4;
  grp.add(stem);

  // Tiny green-brown calyx base under bud
  const calyx = new THREE.Mesh(
    new THREE.ConeGeometry(budRadius * 0.65, budRadius * 0.9, 8),
    new THREE.MeshStandardMaterial({ color: '#7e6a50', roughness: 0.6 })
  );
  const dir = end.clone().sub(mid).normalize();
  calyx.position.copy(end).addScaledVector(dir, -budRadius * 0.45);
  calyx.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);
  calyx.renderOrder = 5;
  grp.add(calyx);

  // Glossy translucent rose-pink round cherry bud
  const bud = new THREE.Mesh(new THREE.SphereGeometry(budRadius, 16, 14), budMat);
  bud.position.copy(end);
  bud.scale.set(0.95, 1.06, 0.95);
  bud.renderOrder = 5;
  grp.add(bud);

  return grp;
}

export function createSakuraInterior() {
  const group = new THREE.Group();

  const petalTex = createSakuraPetalTexture();
  const leafTex = createSakuraLeafTexture();

  const woodMat = new THREE.MeshStandardMaterial({
    color: '#764f3b',
    roughness: 0.76,
    metalness: 0.02,
  });

  const petalMat = new THREE.MeshStandardMaterial({
    map: petalTex,
    roughness: 0.42,
    metalness: 0.0,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    alphaTest: 0.04,
  });

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafTex,
    roughness: 0.45,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
    alphaTest: 0.05,
  });

  const budMat = new THREE.MeshStandardMaterial({
    color: '#d8708a',
    emissive: '#a03452',
    emissiveIntensity: 0.14,
    roughness: 0.34,
    metalness: 0.04,
  });

  // 1. Main woody cherry branch sweeping from bottom-left across center to upper-right
  const mainBranchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.78, -0.34, -0.06),
    new THREE.Vector3(-0.42, -0.18, -0.02),
    new THREE.Vector3(-0.04, -0.04, 0.02),
    new THREE.Vector3(0.32, 0.14, 0.03),
    new THREE.Vector3(0.60, 0.30, -0.02),
  ]);
  const mainBranchGeo = new THREE.TubeGeometry(mainBranchCurve, 32, 0.024, 10, false);
  // Taper branch gracefully from thick base (-0.78) to delicate tip (+0.60)
  const bPos = mainBranchGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const x = bPos.getX(i);
    const t = THREE.MathUtils.clamp((x + 0.78) / 1.38, 0, 1);
    const center = mainBranchCurve.getPoint(t);
    const scale = THREE.MathUtils.lerp(1.25, 0.32, t);
    bPos.setXYZ(
      i,
      center.x + (bPos.getX(i) - center.x) * scale,
      center.y + (bPos.getY(i) - center.y) * scale,
      center.z + (bPos.getZ(i) - center.z) * scale
    );
  }
  mainBranchGeo.computeVertexNormals();
  const mainBranch = new THREE.Mesh(mainBranchGeo, woodMat);
  mainBranch.renderOrder = 3;
  group.add(mainBranch);

  // Subtle upward secondary twig supporting the tilted top blossom
  const subTwigCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, -0.08, 0.01),
    new THREE.Vector3(-0.14, 0.12, -0.02),
    new THREE.Vector3(-0.14, 0.28, -0.06),
  ]);
  const subTwig = new THREE.Mesh(new THREE.TubeGeometry(subTwigCurve, 14, 0.011, 7, false), woodMat);
  subTwig.renderOrder = 3;
  group.add(subTwig);

  // 2. Four lush 3D Sakura Blossoms (mirroring sakura_closeup2.png layout & angles!)
  const petalGeo = createCuppedPetalGeometry(0.22, 0.24);

  // Hero central blossom
  const fHero = buildSakuraFlower(petalGeo, petalMat, 1.16);
  fHero.position.set(0.12, -0.10, 0.16);
  fHero.rotation.set(-0.08, -0.14, 0.15);
  group.add(fHero);

  // Left blossom
  const fLeft = buildSakuraFlower(petalGeo, petalMat, 0.86);
  fLeft.position.set(-0.34, -0.16, 0.10);
  fLeft.rotation.set(0.12, 0.18, -0.35);
  group.add(fLeft);

  // Upper tilted profile blossom (creates extraordinary 3D depth when rolling!)
  const fTop = buildSakuraFlower(petalGeo, petalMat, 0.92);
  fTop.position.set(-0.14, 0.30, -0.04);
  fTop.rotation.set(-1.12, 0.15, 0.12);
  group.add(fTop);

  // Upper-right dainty blossom
  const fRight = buildSakuraFlower(petalGeo, petalMat, 0.72);
  fRight.position.set(0.36, 0.18, 0.11);
  fRight.rotation.set(0.16, -0.22, 0.45);
  group.add(fRight);

  // 3. Fresh spring-green leaves (upper-left curving leaf + lower-right leaf)
  const leafGeo = new THREE.PlaneGeometry(0.22, 0.44, 4, 6);
  leafGeo.translate(0, 0.21, 0);
  const lPos = leafGeo.attributes.position;
  for (let i = 0; i < lPos.count; i++) {
    const y = lPos.getY(i);
    const x = lPos.getX(i);
    lPos.setZ(i, Math.sin((y / 0.44) * Math.PI) * 0.045 - Math.abs(x) * 0.12);
  }
  leafGeo.computeVertexNormals();

  const leaf1 = new THREE.Mesh(leafGeo, leafMat);
  leaf1.position.set(-0.46, -0.12, -0.04);
  leaf1.rotation.set(0.22, 0.24, 0.22);
  leaf1.scale.set(0.95, 1.05, 1);
  leaf1.renderOrder = 4;
  group.add(leaf1);

  const leaf2 = new THREE.Mesh(leafGeo, leafMat);
  leaf2.position.set(0.38, 0.04, -0.06);
  leaf2.rotation.set(-0.2, -0.15, -2.55);
  leaf2.scale.set(0.74, 0.78, 1);
  leaf2.renderOrder = 4;
  group.add(leaf2);

  // 4. Glossy pink round buds on slender extended stems (signature look in sakura_closeup2.png!)
  group.add(
    buildBudOnStem(
      new THREE.Vector3(0.06, 0.14, 0.0),
      new THREE.Vector3(0.02, 0.56, 0.04),
      0.052,
      woodMat,
      budMat
    )
  );
  group.add(
    buildBudOnStem(
      new THREE.Vector3(0.34, 0.14, 0.02),
      new THREE.Vector3(0.30, -0.42, 0.05),
      0.048,
      woodMat,
      budMat
    )
  );
  group.add(
    buildBudOnStem(
      new THREE.Vector3(0.42, 0.22, 0.0),
      new THREE.Vector3(0.55, 0.36, 0.04),
      0.042,
      woodMat,
      budMat
    )
  );
  group.add(
    buildBudOnStem(
      new THREE.Vector3(-0.48, -0.16, 0.02),
      new THREE.Vector3(-0.56, -0.06, 0.06),
      0.042,
      woodMat,
      budMat
    )
  );

  // 5. Tiny floating golden pollen specks suspended in the blush glass
  const speckGeo = new THREE.SphereGeometry(0.016, 8, 8);
  const speckMat = new THREE.MeshStandardMaterial({
    color: '#d8b468',
    emissive: '#b58d38',
    emissiveIntensity: 0.2,
    roughness: 0.35,
  });
  const specks = [
    [0.34, -0.62, 0.10, 1.1],
    [0.24, 0.64, -0.05, 0.75],
    [-0.44, -0.36, 0.18, 0.5],
  ];
  const speckMeshes = [];
  for (const [x, y, z, s] of specks) {
    const m = new THREE.Mesh(speckGeo, speckMat);
    m.position.set(x, y, z);
    m.scale.set(s * 1.25, s * 0.85, s);
    m.renderOrder = 6;
    group.add(m);
    speckMeshes.push({ mesh: m, baseY: y, phase: Math.random() * 6 });
  }

  return {
    group,
    update(t) {
      // Subtle organic breeze tremble on blossoms & floating flecks
      fHero.rotation.z = 0.15 + Math.sin(t * 1.1) * 0.02;
      fTop.rotation.x = -1.12 + Math.cos(t * 0.95) * 0.03;
      for (const sp of speckMeshes) {
        sp.mesh.position.y = sp.baseY + Math.sin(t * 1.2 + sp.phase) * 0.012;
      }
    },
  };
}
