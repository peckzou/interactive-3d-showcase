import * as THREE from 'three';

/**
 * Real-Time Optical Shadow & Focused Refractive Caustic Shader on the White Studio Tabletop.
 * Tuned with sRGB output encoding so studio shadows have silky gallery depth AND colored
 * focused caustic cores blaze crisply inside the shadow penumbra just like the reference videos!
 */
export function createCausticShadowMaterial({
  causticColor = '#5fd4e3',
  shadowTint = '#7b8c9c',
  causticIntensity = 1.0,
} = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uLightDir: { value: new THREE.Vector3(-0.48, 0.78, -0.4).normalize() },
      uHeight: { value: 0.0 },
      uCausticColor: { value: new THREE.Color(causticColor) },
      uShadowTint: { value: new THREE.Color(shadowTint) },
      uCausticIntensity: { value: causticIntensity },
      uPhase: { value: 0.0 },
      uRadius: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uLightDir;
      uniform float uHeight;
      uniform vec3 uCausticColor;
      uniform vec3 uShadowTint;
      uniform float uCausticIntensity;
      uniform float uPhase;

      varying vec2 vUv;

      void main() {
        // Plane spans [-3.2R, +3.2R] on XZ
        vec2 p = (vUv - 0.5) * 6.4;

        // Plane has rotation.x = -PI/2 -> UV.x = +worldX, UV.y = -worldZ
        vec2 lightXZ = vec2(uLightDir.x, -uLightDir.z);
        float horizLen = length(lightXZ);
        vec2 dir = horizLen > 0.001 ? -lightXZ / horizLen : vec2(0.7, -0.7);
        vec2 perp = vec2(-dir.y, dir.x);

        float elevation = max(uLightDir.y, 0.28);
        float stretch = clamp(horizLen / elevation, 0.35, 1.45);

        float h = max(uHeight, 0.0);
        float hSoft = 1.0 + h * 0.52;
        float hFade = 1.0 / (1.0 + h * 0.48);

        // 1. Tight contact AO right where the glass sphere kisses the white table
        float contactDist = length(p);
        float contactAO = exp(-contactDist * contactDist / (0.34 * hSoft * hSoft)) * 0.52 * exp(-h * 1.5);

        // 2. Silky directional studio drop shadow stretched opposite the light
        vec2 shadowCenter = dir * (0.56 * stretch + h * 0.62 * stretch);
        vec2 rel = p - shadowCenter;
        float along = dot(rel, dir);
        float across = dot(rel, perp);

        float rx = (1.12 + 0.44 * stretch) * hSoft;
        float ry = 0.96 * hSoft;
        float ellipDist = length(vec2(along / rx, across / ry));
        float castShadow = smoothstep(1.36, 0.08, ellipDist) * 0.54 * hFade;
        float outerPenumbra = smoothstep(1.88, 0.28, ellipDist) * 0.16 * hFade;

        float totalShadow = clamp(contactAO + castShadow + outerPenumbra, 0.0, 0.72);

        // 3. Vibrant focused optical caustic lens beam inside the outer shadow!
        vec2 causticCenter = dir * (1.08 * stretch + h * 0.70 * stretch);
        vec2 cRel = p - causticCenter;
        float cAlong = dot(cRel, dir);
        float cAcross = dot(cRel, perp);

        float cSoft = 1.0 + h * 0.70;
        float cDist = length(vec2(cAlong / (0.64 * cSoft), cAcross / (0.42 * cSoft)));
        float causticHalo = exp(-cDist * cDist * 1.85) * uCausticIntensity * exp(-h * 0.85);

        // Blazing focused white-hot lens cusp core
        vec2 coreRel = p - dir * (1.18 * stretch + h * 0.74 * stretch);
        float coreAlong = dot(coreRel, dir);
        float coreAcross = dot(coreRel, perp);
        float coreDist = length(vec2(coreAlong / (0.34 * cSoft), coreAcross / (0.19 * cSoft)));
        float causticCore = exp(-coreDist * coreDist * 2.65) * uCausticIntensity * exp(-h * 1.1);

        // Intersecting diagonal optical caustic cusp rays (signature X-cusp on Wave marble!)
        float shimmer = 0.86 + 0.14 * sin(uPhase * 2.4 + cAlong * 2.8);
        float ray1 = exp(-pow(abs(cAcross - (cAlong + 0.22) * 0.42) * 5.6 / cSoft, 2.0));
        float ray2 = exp(-pow(abs(cAcross + (cAlong + 0.22) * 0.42) * 5.6 / cSoft, 2.0));
        float rayMask = smoothstep(1.05, 0.06, length(vec2(cAlong / (0.88 * cSoft), cAcross / (0.56 * cSoft))));
        float causticRays = (ray1 + ray2) * rayMask * 0.44 * uCausticIntensity * shimmer * exp(-h * 1.15);

        // Rich cool-neutral shadow base tinted slightly by marble glass
        vec3 shadowCol = mix(vec3(0.42, 0.47, 0.54), uShadowTint * 0.78, 0.42);
        vec3 col = shadowCol;

        // Luminous colored glass caustic beam glowing right inside the shadow
        float coloredCaustic = clamp(causticHalo * 0.96 + causticRays * 0.55, 0.0, 1.0);
        vec3 vividCaustic = mix(uCausticColor, vec3(1.0), 0.12);
        col = mix(col, vividCaustic, coloredCaustic * 0.92);

        // Pure sunlit white focal cusp lifting bright above the surrounding shadow!
        float whiteHot = clamp(causticCore * 1.15 + causticRays * 0.65, 0.0, 1.0);
        col = mix(col, vec3(1.0, 1.0, 1.0), whiteHot * 0.95);

        // Alpha balances dark shadow + luminous colored caustic visibility
        float alpha = clamp(
          max(totalShadow, causticHalo * 0.68 + causticCore * 0.72 + causticRays * 0.42),
          0.0,
          0.90
        );

        float borderFade = smoothstep(3.12, 2.30, length(p));
        alpha *= borderFade;

        if (alpha < 0.002) discard;

        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}
