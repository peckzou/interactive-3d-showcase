import * as THREE from 'three';
import { createMoonSurfaceTexture, createStarFlareTexture } from '../textures/proceduralArt.js';

export function createMoonInterior() {
  const group = new THREE.Group();
  const moonTex = createMoonSurfaceTexture();
  const starTex = createStarFlareTexture();

  // 1. 3D Textured Crescent Moon Sphere with custom lunar terminator shader!
  // Matches adastra.png: glowing textured warm-ivory crescent on upper-left limb,
  // velvety periwinkle-indigo night hemisphere seamlessly harmonizing with the glass!
  const moonMat = new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: moonTex },
      uSunDir: { value: new THREE.Vector3(-0.76, 0.66, -0.52).normalize() },
      uBoost: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalLocal;
      varying vec3 vViewDir;

      void main() {
        vUv = uv;
        vNormalLocal = normalize(normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vViewDir = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform vec3 uSunDir;
      uniform float uBoost;

      varying vec2 vUv;
      varying vec3 vNormalLocal;
      varying vec3 vViewDir;

      void main() {
        vec3 N = normalize(vNormalLocal);
        vec3 S = normalize(uSunDir);

        vec3 albedo = texture2D(uMap, vUv).rgb;

        // Crisp yet silky curved crescent lunar phase terminator
        float ndots = dot(N, S);
        float crescent = smoothstep(0.28, 0.50, ndots);

        // Luminous warm pearl-cream crescent highlights with crater texture relief
        vec3 litCol = albedo * vec3(1.12, 1.08, 1.00) * (1.06 + uBoost * 0.16);
        // Velvety twilight periwinkle shadowed hemisphere harmonizing with glass (matches adastra.png!)
        vec3 darkCol = mix(vec3(0.42, 0.48, 0.76), albedo * vec3(0.46, 0.52, 0.80), 0.20);

        // Soft pale moonlit earthshine rim on shadowed edge
        float limb = pow(1.0 - clamp(abs(N.z), 0.0, 1.0), 2.4);
        darkCol += vec3(0.12, 0.15, 0.26) * limb;

        vec3 col = mix(darkCol, litCol, crescent);
        col += vec3(0.14, 0.12, 0.08) * crescent * limb;

        gl_FragColor = vec4(col, 0.96);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
  });

  const moonSphere = new THREE.Mesh(new THREE.SphereGeometry(0.35, 36, 28), moonMat);
  moonSphere.position.set(-0.02, 0.04, 0.04);
  moonSphere.renderOrder = 5;
  group.add(moonSphere);

  // 2. Delicate tilted elliptical glowing orbital ring around the moon (visible in snow_moon_pre.png!)
  const ringPivot = new THREE.Group();
  ringPivot.position.copy(moonSphere.position);
  ringPivot.rotation.set(1.16, -0.32, 0.42);

  const ringPts = [];
  const ringSegs = 72;
  for (let i = 0; i <= ringSegs; i++) {
    const a = (i / ringSegs) * Math.PI * 2;
    ringPts.push(new THREE.Vector3(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0));
  }
  const ringCurve = new THREE.CatmullRomCurve3(ringPts, true);
  const ringGeo = new THREE.TubeGeometry(ringCurve, 72, 0.0042, 6, true);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#e8efff',
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const orbitRing = new THREE.Mesh(ringGeo, ringMat);
  orbitRing.renderOrder = 4;
  ringPivot.add(orbitRing);

  // Two tiny gleaming orbital satellites/stars riding the ring
  const orbStarMat = new THREE.SpriteMaterial({
    map: starTex,
    color: '#ffffff',
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
  });
  const orbStar1 = new THREE.Sprite(orbStarMat);
  orbStar1.scale.setScalar(0.12);
  orbStar1.renderOrder = 6;
  ringPivot.add(orbStar1);

  const orbStar2 = new THREE.Sprite(orbStarMat);
  orbStar2.scale.setScalar(0.08);
  orbStar2.renderOrder = 6;
  ringPivot.add(orbStar2);

  group.add(ringPivot);

  // 3. 3D Starfield suspended inside the lavender-indigo glass sphere
  const starGeo = new THREE.SphereGeometry(0.011, 8, 8);
  const starDotMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.88,
  });
  const starCoords = [
    [0.42, 0.22, 0.14, 1.3],
    [0.14, 0.56, -0.10, 0.95],
    [-0.48, -0.26, 0.12, 1.1],
    [-0.08, -0.52, 0.16, 0.95],
    [0.32, -0.44, -0.14, 0.85],
    [-0.52, 0.26, -0.18, 0.8],
    [0.54, -0.06, -0.12, 0.75],
    [-0.24, 0.54, 0.14, 0.7],
    [0.18, -0.34, 0.28, 0.65],
    [-0.36, -0.44, -0.16, 0.75],
    [0.44, 0.42, -0.20, 0.6],
    [-0.12, 0.22, -0.42, 0.65],
  ];
  const stars = [];
  for (const [x, y, z, s] of starCoords) {
    const st = new THREE.Mesh(starGeo, starDotMat);
    st.position.set(x, y, z);
    st.scale.setScalar(s);
    st.renderOrder = 6;
    group.add(st);
    stars.push({ mesh: st, baseScale: s, phase: Math.random() * Math.PI * 2 });
  }

  // One dainty gleaming 4-point star near upper-right of the moon (seen in adastra.png!)
  const glintStar = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: starTex,
      color: '#f2f6ff',
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    })
  );
  glintStar.position.set(0.42, 0.22, 0.16);
  glintStar.scale.setScalar(0.16);
  glintStar.renderOrder = 6;
  group.add(glintStar);

  let pairBoost = 0;

  return {
    group,
    setPairActive(v) {
      pairBoost = v;
    },
    update(t) {
      // Gentle orbital node drift & starlight twinkle
      const a1 = t * 0.35 + 0.5;
      const a2 = a1 + Math.PI * 0.85;
      orbStar1.position.set(Math.cos(a1) * 0.56, Math.sin(a1) * 0.56, 0);
      orbStar2.position.set(Math.cos(a2) * 0.56, Math.sin(a2) * 0.56, 0);

      ringMat.opacity = 0.38 + pairBoost * 0.28;
      moonMat.uniforms.uBoost.value = pairBoost;
      glintStar.scale.setScalar(0.15 + Math.sin(t * 2.6) * 0.025 + pairBoost * 0.05);

      for (const s of stars) {
        const tw = 0.72 + 0.28 * Math.sin(t * 2.4 + s.phase);
        s.mesh.scale.setScalar(s.baseScale * tw);
      }
    },
  };
}
