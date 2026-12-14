import * as THREE from 'three';

const SHARED_VERT = /* glsl */ `
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  void main() {
    vLocalPos = position;
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPosition.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`;

/**
 * Inner Back-Face Glass Cavity Shader (renderOrder = 1)
 * Fixed BackSide normal orientation (inward normal = -vWorldNormal) + proper sRGB output encoding!
 * Creates crystal-clear optical centers for clear marbles (Wave, Sakura, Butterfly) and
 * luminous translucent sapphire/glacier/periwinkle depth for tinted marbles (Snowflake, Moon, Sunrise).
 */
export function createInnerGlassMaterial({
  bodyColor = '#f4fcfd',
  rimColor = '#a6dfe8',
  bodyOpacity = 0.24,
  centerClarity = 0.85,
  bounceColor = '#ffffff',
  bounceStrength = 0.72,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLightDir: { value: new THREE.Vector3(-0.48, 0.78, -0.4).normalize() },
      uBodyColor: { value: new THREE.Color(bodyColor) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uBounceColor: { value: new THREE.Color(bounceColor) },
      uBodyOpacity: { value: bodyOpacity },
      uCenterClarity: { value: centerClarity },
      uBounceStrength: { value: bounceStrength },
      uTime: { value: 0 },
    },
    vertexShader: SHARED_VERT,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform vec3 uBodyColor;
      uniform vec3 uRimColor;
      uniform vec3 uBounceColor;
      uniform float uBodyOpacity;
      uniform float uCenterClarity;
      uniform float uBounceStrength;
      uniform float uTime;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;

      void main() {
        // On BackSide, sphere geometry normal points outward; inward facing wall normal is -vWorldNormal!
        vec3 Nout = normalize(vWorldNormal);
        vec3 Nin = -Nout;
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uLightDir);

        // ndotv = 1.0 at exact center of sphere, 0.0 at grazing silhouette rim!
        float ndotv = clamp(dot(Nin, V), 0.0, 1.0);
        float edge = 1.0 - ndotv;

        // Beer-Lambert optical glass absorption: luminous clear center -> richer tinted rim halo
        float rimGrad = smoothstep(0.18, 0.94, edge);
        vec3 col = mix(uBodyColor, uRimColor, pow(rimGrad, 1.45));

        // Soft top-left -> bottom-right internal gallery illumination
        float shade = clamp(dot(Nout, L) * 0.45 + 0.55, 0.0, 1.0);
        col *= mix(0.90, 1.09, shade);

        // Luminous opposite-side internal caustic exit crescent (lower-right inner glass wall)
        vec3 oppDir = normalize(vec3(-L.x, -0.22, -L.z));
        float bounceAlign = clamp(dot(Nout, oppDir), 0.0, 1.0);
        float bounceCrescent = pow(bounceAlign, 3.0) * smoothstep(0.25, 0.78, edge) * smoothstep(0.99, 0.70, edge);
        col += uBounceColor * bounceCrescent * uBounceStrength * 0.65;

        // Delicate luminous inner silver-white refraction ring just inside outer glass meniscus
        float innerSilverRing = smoothstep(0.68, 0.85, edge) * smoothstep(0.985, 0.88, edge);
        col = mix(col, mix(uRimColor, vec3(1.0), 0.72), innerSilverRing * 0.62);

        // Optical opacity: ultra-clear center for clear marbles, glowing deep tint for blue/violet marbles
        float centerAlpha = uBodyOpacity * (1.0 - uCenterClarity * pow(ndotv, 1.15));
        float rimAlpha = pow(edge, 1.8) * (0.28 + uBodyOpacity * 0.48);
        float alpha = clamp(centerAlpha + rimAlpha + bounceCrescent * 0.28, 0.0, 0.94);

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });
}

/**
 * Outer Front-Face Optical Glass Dome Shader (renderOrder = 14)
 * Renders in front of the 3D diorama with proper sRGB encoding:
 *  - Crisp dark thin outer meniscus contour + double silvery glass bevel
 *  - Curved sunlit studio window reflection offset gracefully onto the upper-left dome
 *  - Opposite-side lower-right caustic exit rim highlight + subtle chromatic rim sheen
 */
export function createOuterGlassMaterial({
  tintColor = '#d2eff5',
  rimDarkColor = '#2d3f4f',
  windowIntensity = 0.92,
  fresnelTintStrength = 0.28,
  surfaceGloss = 1.0,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLightDir: { value: new THREE.Vector3(-0.48, 0.78, -0.4).normalize() },
      uTintColor: { value: new THREE.Color(tintColor) },
      uRimDarkColor: { value: new THREE.Color(rimDarkColor) },
      uWindowIntensity: { value: windowIntensity },
      uFresnelTintStrength: { value: fresnelTintStrength },
      uSurfaceGloss: { value: surfaceGloss },
      uHoverBoost: { value: 0.0 },
    },
    vertexShader: SHARED_VERT,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform vec3 uTintColor;
      uniform vec3 uRimDarkColor;
      uniform float uWindowIntensity;
      uniform float uFresnelTintStrength;
      uniform float uSurfaceGloss;
      uniform float uHoverBoost;

      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vLocalPos;
      varying vec3 vViewDir;

      // Evaluates a curved soft sunlit gallery window reflection positioned gracefully on the upper-left dome
      float evalStudioWindow(vec3 N, vec3 V, vec3 L) {
        vec3 R = reflect(-V, N);

        // Tilt window reflection out toward the upper dome rim (matching reference close-ups!)
        vec3 winDir = normalize(vec3(L.x * 1.18, max(L.y * 0.72, 0.35), L.z * 1.18));

        vec3 refUp = abs(winDir.y) > 0.92 ? vec3(0.0, 0.0, -1.0) : vec3(0.0, 1.0, 0.0);
        vec3 winRight = normalize(cross(refUp, winDir));
        vec3 winUp = normalize(cross(winDir, winRight));

        float d = dot(R, winDir);
        if (d <= 0.25) return 0.0;

        vec3 proj = R / max(d, 0.35) - winDir;
        float u = dot(proj, winRight);
        float v = dot(proj, winUp);

        // Slight natural perspective tilt
        float ang = -0.36;
        float ca = cos(ang), sa = sin(ang);
        vec2 p = vec2(ca * u - sa * v, sa * u + ca * v);

        // Sleek rectangular window softbox proportioned cleanly to reference video
        vec2 halfSize = vec2(0.24, 0.145);
        vec2 edgeDist = abs(p) - halfSize;
        float boxDist = length(max(edgeDist, 0.0)) + min(max(edgeDist.x, edgeDist.y), 0.0);
        float windowMask = 1.0 - smoothstep(-0.024, 0.036, boxDist);

        // Very soft sunlit glass mullions (delicate luminous dividers, NOT harsh dark bars!)
        float vBar1 = smoothstep(0.004, 0.022, abs(p.x + 0.075));
        float vBar2 = smoothstep(0.004, 0.022, abs(p.x - 0.082));
        float hBar = smoothstep(0.004, 0.026, abs(p.y - 0.01));
        float mullions = mix(0.68, 1.0, vBar1 * vBar2) * mix(0.84, 1.0, hBar);

        // Soft glowing highlight gradient & bloom aura
        float bloom = exp(-max(boxDist, 0.0) * 11.0) * 0.14;

        return windowMask * mullions + bloom;
      }

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uLightDir);

        float ndotv = clamp(dot(N, V), 0.0, 1.0);
        float edge = 1.0 - ndotv;
        float fresnel = pow(edge, 3.6);

        // 1. Crisp solid-glass thick edge bevel (outer dark meniscus + bright double silver rim!)
        float outerDarkRing = smoothstep(0.21, 0.04, ndotv);
        float innerBevelDark = smoothstep(0.35, 0.27, ndotv) * smoothstep(0.18, 0.25, ndotv) * 0.24;
        float brightRim = smoothstep(0.46, 0.22, ndotv) * smoothstep(0.075, 0.19, ndotv);
        float litRimMod = 0.58 + 0.42 * clamp(dot(N, L) * 0.65 + 0.5, 0.0, 1.0);

        // 2. Opposite-side luminous internal-exit crescent hugging the lower-right rim
        vec3 oppL = normalize(vec3(-L.x, -0.18, -L.z));
        float oppBounce = pow(clamp(dot(N, oppL), 0.0, 1.0), 3.4) * smoothstep(0.58, 0.15, ndotv) * smoothstep(0.03, 0.14, ndotv);

        // 3. Curved sunlit studio window reflection
        float windowSpec = evalStudioWindow(N, V, L) * uWindowIntensity;

        // 4. Secondary delicate broad top-left sky sheen
        vec3 H = normalize(L + V);
        float broadSheen = pow(clamp(dot(N, H), 0.0, 1.0), 28.0) * 0.09 * uSurfaceGloss;

        // Compose glass dome color
        vec3 col = mix(vec3(0.97, 0.99, 1.0), uTintColor, uFresnelTintStrength);

        // Silvery white bevel highlight
        col = mix(col, vec3(0.98, 0.99, 1.0), brightRim * 0.78);

        // Subtle secondary inner glass refraction step
        col = mix(col, uRimDarkColor, innerBevelDark);

        // Crisp dark outer edge meniscus
        col = mix(col, uRimDarkColor, outerDarkRing * 0.84);

        // Glowing opposite caustic exit crescent
        vec3 bounceCol = mix(vec3(1.0), uTintColor * 1.15, 0.25);
        col = mix(col, bounceCol, clamp(oppBounce * 0.85, 0.0, 1.0));

        // Sunlit studio window reflection
        col = mix(col, vec3(1.0), clamp(windowSpec * 0.96, 0.0, 1.0));
        col += vec3(1.0) * (broadSheen + uHoverBoost * brightRim * 0.24);

        // Crystal-clear interior center: near-invisible over diorama except specular window & rim!
        float rimAlpha =
          fresnel * 0.36 +
          brightRim * 0.58 * litRimMod +
          innerBevelDark * 0.55 +
          outerDarkRing * 0.84 +
          oppBounce * 0.68;

        float specAlpha = clamp(windowSpec * 0.88 + broadSheen * 0.65, 0.0, 0.94);
        float alpha = clamp(max(rimAlpha, specAlpha), 0.0, 0.96);

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
  });
}
