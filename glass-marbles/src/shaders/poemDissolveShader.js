import * as THREE from 'three';

/**
 * Inside-Sphere Luminous Poetry Shader with Smoky Cloud-Mist Dissolve.
 * Displays "You fell asleep. / I saved the sunrise for you." inside the Twilight Sunrise marble,
 * then dissolves the lettering into drifting wispy mist particles via animated fBM turbulence!
 */
export function createPoemDissolveMaterial(texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uReveal: { value: 0.0 },
      uDissolve: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uReveal;
      uniform float uDissolve;
      uniform float uTime;

      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        if (uReveal <= 0.002 || uDissolve >= 0.998) discard;

        float d = clamp(uDissolve, 0.0, 1.0);
        float dEase = d * d;

        // Turbulent curl-like smoky advection as text dissolves into mist
        vec2 flowCoord = vUv * vec2(7.5, 5.5) + vec2(uTime * 0.25, -uTime * 0.14);
        float n1 = fbm(flowCoord);
        float n2 = fbm(flowCoord + vec2(4.3, 1.9));
        vec2 drift = (vec2(n1 - 0.5, n2 - 0.42) * 0.18 + vec2(0.03, -0.02)) * dEase;

        // Slight optical softening on both fade-in and smoky dissolve
        float blur = (1.0 - uReveal) * 0.008 + dEase * 0.015;
        vec2 uv = vUv + drift;

        vec4 s0 = texture2D(uMap, uv);
        vec4 s1 = texture2D(uMap, uv + vec2(blur, 0.0));
        vec4 s2 = texture2D(uMap, uv - vec2(blur, 0.0));
        vec4 s3 = texture2D(uMap, uv + vec2(0.0, blur));
        vec4 s4 = texture2D(uMap, uv - vec2(0.0, blur));
        vec4 tex = s0 * 0.44 + (s1 + s2 + s3 + s4) * 0.14;

        // Smoky wispy erosion mask
        float mistNoise = fbm(vUv * vec2(14.0, 9.0) + vec2(uTime * 0.4, n1 * 2.2));
        float dissolveMask = smoothstep(d * 1.18 - 0.18, d * 1.18 + 0.14, mistNoise);
        float intact = 1.0 - smoothstep(0.0, 0.22, d);
        float mask = mix(dissolveMask, 1.0, intact);

        // Faint golden-pearl vapor edge while dissolving
        float vaporEdge = smoothstep(0.08, 0.55, d) * (1.0 - d) * 0.55;
        vec3 col = mix(vec3(0.98, 0.99, 1.0), vec3(0.84, 0.90, 1.0), vaporEdge);

        float alpha = tex.a * smoothstep(0.0, 1.0, uReveal) * mask * (1.0 - smoothstep(0.72, 1.0, d));

        if (alpha < 0.004) discard;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: true,
  });
}
