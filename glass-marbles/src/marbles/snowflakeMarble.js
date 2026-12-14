import * as THREE from 'three';

/**
 * Builds an authentic 6-fold symmetrical 3D dendritic ice crystal snowflake.
 */
function buildDendriteSnowflake(radius = 0.62, thickness = 0.015, mat, detailed = true) {
  const flake = new THREE.Group();

  const addCrystalRod = (parent, x0, y0, x1, y1, r) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    if (len < 0.002) return;
    const geo = new THREE.CylinderGeometry(r * 0.78, r, len, 6);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, 0);
    mesh.rotation.z = Math.atan2(dy, dx) - Math.PI / 2;
    mesh.renderOrder = 5;
    parent.add(mesh);
  };

  // Hexagonal central crystal plate
  const hexCenter = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.11, radius * 0.11, thickness * 1.1, 6),
    mat
  );
  hexCenter.rotation.x = Math.PI / 2;
  hexCenter.renderOrder = 5;
  flake.add(hexCenter);

  // 6 primary dendritic arms spaced by 60 deg
  for (let armIdx = 0; armIdx < 6; armIdx++) {
    const arm = new THREE.Group();
    arm.rotation.z = (armIdx * Math.PI) / 3 + 0.16;

    // Main central shaft
    addCrystalRod(arm, 0, 0, 0, radius, thickness);

    // Side branch tiers along each arm at exact 60-degree hexagonal crystal angles!
    const tiers = detailed
      ? [
          { y: 0.24, len: 0.24, r: 0.78, sub: true },
          { y: 0.44, len: 0.34, r: 0.76, sub: true },
          { y: 0.65, len: 0.28, r: 0.72, sub: true },
          { y: 0.82, len: 0.17, r: 0.65, sub: false },
          { y: 0.93, len: 0.08, r: 0.55, sub: false },
        ]
      : [
          { y: 0.36, len: 0.32, r: 0.78, sub: false },
          { y: 0.68, len: 0.24, r: 0.72, sub: false },
          { y: 0.88, len: 0.12, r: 0.62, sub: false },
        ];

    const ang = Math.PI / 3; // 60 degrees
    const sx = Math.sin(ang);
    const cy = Math.cos(ang);

    for (const tier of tiers) {
      const yBase = radius * tier.y;
      const bLen = radius * tier.len;
      const br = thickness * tier.r;

      for (const side of [-1, 1]) {
        const bx = side * sx * bLen;
        const by = yBase + cy * bLen;
        addCrystalRod(arm, 0, yBase, bx, by, br);

        // Secondary micro-needles branching off the major arms
        if (tier.sub) {
          const mx = bx * 0.55;
          const my = yBase + cy * bLen * 0.55;
          const subLen = bLen * 0.42;
          // Parallel to main stem & outward crystal fork
          addCrystalRod(arm, mx, my, mx, my + subLen, br * 0.68);
          addCrystalRod(
            arm,
            mx,
            my,
            mx + side * sx * subLen * 0.85,
            my + cy * subLen * 0.3,
            br * 0.64
          );
        }
      }
    }

    // Tiny faceted ice-diamond tip at arm end
    if (detailed) {
      const tip = new THREE.Mesh(new THREE.OctahedronGeometry(thickness * 1.45, 0), mat);
      tip.position.set(0, radius, 0);
      tip.scale.set(0.7, 1.3, 0.5);
      tip.renderOrder = 5;
      arm.add(tip);
    }

    flake.add(arm);
  }

  return flake;
}

export function createSnowflakeInterior() {
  const group = new THREE.Group();

  const heroMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#cceeff',
    emissiveIntensity: 0.42,
    roughness: 0.22,
    metalness: 0.12,
    transparent: true,
    opacity: 0.94,
  });

  const miniMat = new THREE.MeshStandardMaterial({
    color: '#eefaff',
    emissive: '#a8e2f5',
    emissiveIntensity: 0.3,
    roughness: 0.3,
    transparent: true,
    opacity: 0.68,
  });

  // 1. Hero central intricate 3D crystal snowflake
  const heroFlake = buildDendriteSnowflake(0.64, 0.0155, heroMat, true);
  heroFlake.position.set(0.0, 0.0, 0.06);
  heroFlake.rotation.set(0.14, -0.1, 0.08);
  group.add(heroFlake);

  // 2. Five smaller depth snowflakes floating inside the glacier-blue sphere (matching adastra.png!)
  const minisSpec = [
    { pos: [0.46, -0.26, -0.18], r: 0.18, rot: [0.22, -0.3, 0.4] },
    { pos: [-0.14, -0.52, -0.12], r: 0.15, rot: [-0.2, 0.25, 0.9] },
    { pos: [0.24, 0.48, -0.22], r: 0.16, rot: [0.35, 0.18, 0.2] },
    { pos: [0.52, 0.34, 0.18], r: 0.15, rot: [-0.28, -0.2, 1.1] },
    { pos: [-0.46, 0.24, -0.28], r: 0.12, rot: [0.18, 0.4, 0.5] },
  ];
  const miniFlakes = [];
  for (const spec of minisSpec) {
    const mf = buildDendriteSnowflake(spec.r, 0.0085, miniMat, false);
    mf.position.set(...spec.pos);
    mf.rotation.set(...spec.rot);
    group.add(mf);
    miniFlakes.push({
      mesh: mf,
      baseY: spec.pos[1],
      baseRotZ: spec.rot[2],
      speed: 0.35 + Math.random() * 0.4,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // 3. Sparkling tiny frost dust motes
  const dustGeo = new THREE.SphereGeometry(0.011, 6, 6);
  const dustMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 });
  const dusts = [];
  for (let i = 0; i < 16; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = 0.22 + Math.random() * 0.56;
    const z = (Math.random() - 0.5) * 0.65;
    const d = new THREE.Mesh(dustGeo, dustMat);
    d.position.set(Math.cos(a) * rad, Math.sin(a) * rad, z);
    d.scale.setScalar(0.5 + Math.random() * 0.9);
    d.renderOrder = 6;
    group.add(d);
    dusts.push({ mesh: d, phase: Math.random() * 6 });
  }

  let pairSparkle = 0;

  return {
    group,
    setPairActive(v) {
      pairSparkle = v;
    },
    update(t) {
      heroFlake.rotation.z = 0.08 + Math.sin(t * 0.55) * 0.08 + pairSparkle * 0.15;
      heroMat.emissiveIntensity = 0.42 + pairSparkle * 0.32 + Math.sin(t * 2.4) * 0.05;
      for (const m of miniFlakes) {
        m.mesh.rotation.z = m.baseRotZ + t * 0.14 * m.speed;
        m.mesh.position.y = m.baseY + Math.sin(t * m.speed + m.phase) * 0.016;
      }
      for (const d of dusts) {
        d.mesh.scale.setScalar(0.55 + 0.45 * Math.sin(t * 2.5 + d.phase));
      }
    },
  };
}
