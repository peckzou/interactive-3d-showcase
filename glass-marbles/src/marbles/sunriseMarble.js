import * as THREE from 'three';
import {
  createSunriseCloudTexture,
  createStarFlareTexture,
  createSunrisePoemTexture,
} from '../textures/proceduralArt.js';
import { createPoemDissolveMaterial } from '../shaders/poemDissolveShader.js';

/**
 * Builds a softly undulating 3D curved translucent sky cloud sheet.
 */
function buildCloudSheet(width, height, archZ, waveAmp, waveFreq, tex, opacity) {
  const geo = new THREE.PlaneGeometry(width, height, 20, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const curveY = Math.sin(nx * Math.PI * waveFreq) * waveAmp;
    const z = archZ + Math.cos(nx * Math.PI * 0.8) * 0.12 - (y * y) * 0.15;
    pos.setY(i, y + curveY);
    pos.setZ(i, z);
  }
  geo.computeVertexNormals();

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 4;
  return { mesh, mat };
}

export function createSunriseInterior() {
  const group = new THREE.Group();

  const blueCloudTex = createSunriseCloudTexture({ golden: false });
  const goldCloudTex = createSunriseCloudTexture({ golden: true });
  const starTex = createStarFlareTexture();
  const poemTex = createSunrisePoemTexture();

  // 1. Volumetric layered silky twilight blue clouds sweeping across the cobalt marble
  const cloudGroup = new THREE.Group();

  const blue1 = buildCloudSheet(1.42, 0.56, 0.08, 0.13, 0.85, blueCloudTex, 0.78);
  blue1.mesh.position.set(-0.02, 0.05, 0.04);
  blue1.mesh.rotation.set(0.14, 0.1, 0.12);
  cloudGroup.add(blue1.mesh);

  const blue2 = buildCloudSheet(1.36, 0.48, -0.14, 0.11, 1.05, blueCloudTex, 0.56);
  blue2.mesh.position.set(0.06, -0.02, -0.10);
  blue2.mesh.rotation.set(-0.18, -0.14, 0.22);
  cloudGroup.add(blue2.mesh);

  const blue3 = buildCloudSheet(1.18, 0.42, 0.20, 0.09, 0.75, blueCloudTex, 0.44);
  blue3.mesh.position.set(-0.14, 0.12, 0.16);
  blue3.mesh.rotation.set(0.24, 0.08, -0.08);
  cloudGroup.add(blue3.mesh);

  // 2. Warm golden-amber sunrise horizon ribbon glowing gently underneath the twilight clouds!
  const gold1 = buildCloudSheet(1.16, 0.44, 0.02, 0.10, 0.92, goldCloudTex, 0.76);
  gold1.mesh.position.set(-0.14, -0.15, 0.06);
  gold1.mesh.rotation.set(0.08, 0.06, 0.08);
  cloudGroup.add(gold1.mesh);

  const gold2 = buildCloudSheet(0.95, 0.36, -0.12, 0.08, 1.1, goldCloudTex, 0.54);
  gold2.mesh.position.set(-0.04, -0.22, -0.08);
  gold2.mesh.rotation.set(-0.12, -0.12, 0.18);
  cloudGroup.add(gold2.mesh);

  group.add(cloudGroup);

  // 3. Prominent bright 4-pointed Morning Star gleaming at upper-right (matching sunrise_text.png!)
  const morningStar = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: starTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.98,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  morningStar.position.set(0.34, 0.38, 0.18);
  morningStar.scale.setScalar(0.23);
  morningStar.renderOrder = 8;
  group.add(morningStar);

  // 4. Scattered tiny twilight stars + delicate refractive glass air micro-bubbles
  const starGeo = new THREE.SphereGeometry(0.009, 6, 6);
  const starMat = new THREE.MeshBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0.82 });
  const stars = [];
  for (let i = 0; i < 22; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 0.25 + Math.random() * 0.52;
    const s = new THREE.Mesh(starGeo, starMat);
    s.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      r * Math.sin(phi) * Math.sin(theta),
      r * Math.cos(phi) * 0.7
    );
    const sc = 0.45 + Math.random() * 0.9;
    s.scale.setScalar(sc);
    s.renderOrder = 6;
    group.add(s);
    stars.push({ mesh: s, baseScale: sc, phase: Math.random() * 6 });
  }

  // Tiny suspended glass micro-bubbles (visible below the poem in sunrise_text.png!)
  const bubbleGeo = new THREE.SphereGeometry(0.022, 12, 10);
  const bubbleMat = new THREE.MeshBasicMaterial({
    color: '#d8e8ff',
    transparent: true,
    opacity: 0.34,
    wireframe: false,
  });
  const bubbleRimGeo = new THREE.RingGeometry(0.017, 0.023, 18);
  const bubbleRimMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const bubbleCoords = [
    [0.16, -0.22, 0.32, 0.95],
    [-0.26, -0.18, 0.28, 0.72],
    [0.02, -0.34, 0.22, 0.6],
    [0.34, -0.08, 0.24, 0.55],
  ];
  for (const [x, y, z, sc] of bubbleCoords) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    b.position.set(x, y, z);
    b.scale.setScalar(sc);
    b.renderOrder = 7;
    group.add(b);

    const rim = new THREE.Mesh(bubbleRimGeo, bubbleRimMat);
    rim.position.set(x, y, z + 0.005);
    rim.scale.setScalar(sc);
    rim.renderOrder = 7;
    group.add(rim);
  }

  // 5. Camera-facing inside-sphere poem mesh (mounted on marble root, NOT tumbling with nebula,
  // so text stays cleanly legible horizontally inside the glass dome!)
  const poemMat = createPoemDissolveMaterial(poemTex);
  const poemMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.78), poemMat);
  poemMesh.renderOrder = 10;

  let sunriseGlow = 0;

  return {
    group,
    poemMesh,
    poemMat,
    refreshPoemTexture() {
      const next = createSunrisePoemTexture();
      poemMat.uniforms.uMap.value.dispose();
      poemMat.uniforms.uMap.value = next;
    },
    setSunriseState({ reveal = 0, dissolve = 0, glow = 0 }) {
      poemMat.uniforms.uReveal.value = reveal;
      poemMat.uniforms.uDissolve.value = dissolve;
      sunriseGlow = glow;
    },
    update(t) {
      poemMat.uniforms.uTime.value = t;

      // Living wispy cloud undulation
      cloudGroup.rotation.z = Math.sin(t * 0.35) * 0.06;
      blue1.mesh.position.x = -0.02 + Math.sin(t * 0.42) * 0.04;
      gold1.mesh.position.x = -0.14 + Math.cos(t * 0.38) * 0.05;
      gold1.mat.opacity = 0.72 + sunriseGlow * 0.26;
      gold2.mat.opacity = 0.5 + sunriseGlow * 0.24;

      // Gleaming morning star pulse
      const pulse = 0.22 + Math.sin(t * 2.2) * 0.02 + sunriseGlow * 0.04;
      morningStar.scale.setScalar(pulse);

      for (const s of stars) {
        s.mesh.scale.setScalar(s.baseScale * (0.7 + 0.3 * Math.sin(t * 2.2 + s.phase)));
      }
    },
  };
}
