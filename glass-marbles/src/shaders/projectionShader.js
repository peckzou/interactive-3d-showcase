import * as THREE from 'three';

/**
 * Optical Caustic Table Projection Shader for "Golden Hour" & "Ad astra".
 * Smoothly animates optical lens defocus (bokeh/Gaussian blur) -> razor-sharp focus
 * as uFocus progresses from 0.0 to 1.0, replicating the sunlight-coming-into-focus
 * projection seen in both reference videos!
 */
export function createCausticProjectionMaterial(texture, { glowColor = '#f4c76b' } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uFocus: { value: 0.0 },
      uTime: { value: 0.0 },
      uGlowColor: { value: new THREE.Color(glowColor) },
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
      uniform float uFocus;
      uniform float uTime;
      uniform vec3 uGlowColor;

      varying vec2 vUv;

      void main() {
        if (uFocus <= 0.003) discard;

        // Optical defocus blur radius collapses smoothly to zero as uFocus -> 1.0
        float blurAmt = pow(1.0 - clamp(uFocus, 0.0, 1.0), 1.65) * 0.036;

        // Subtle shimmering caustic micro-wave while focusing
        float shimmer = (1.0 - uFocus) * 0.004 * sin(vUv.x * 24.0 + uTime * 3.0);
        vec2 uv0 = vUv + vec2(shimmer, shimmer * 0.5);

        vec4 acc = texture2D(uMap, uv0) * 0.24;

        // 12-tap concentric optical bokeh blur kernel
        const float PI2 = 6.2831853;
        for (int i = 0; i < 8; i++) {
          float a = float(i) * (PI2 / 8.0) + 0.2;
          vec2 off1 = vec2(cos(a), sin(a)) * blurAmt * 0.55;
          vec2 off2 = vec2(cos(a + 0.39), sin(a + 0.39)) * blurAmt;
          acc += texture2D(uMap, clamp(uv0 + off1, 0.002, 0.998)) * 0.055;
          acc += texture2D(uMap, clamp(uv0 + off2, 0.002, 0.998)) * 0.04;
        }

        // Gentle luminous caustic warmth/cool halo around projected motif
        float edgeGlow = smoothstep(0.0, 0.5, acc.a) * (1.0 - smoothstep(0.45, 0.95, acc.a));
        vec3 col = mix(acc.rgb, uGlowColor, edgeGlow * 0.25 + (1.0 - uFocus) * 0.35);

        // Smooth reveal alpha curve
        float revealAlpha = smoothstep(0.0, 0.45, uFocus);
        float alpha = acc.a * revealAlpha;

        // Gentle radial edge fade to prevent clipping rectangle
        vec2 centered = (vUv - 0.5) * 2.0;
        float vignette = smoothstep(1.02, 0.82, max(abs(centered.x), abs(centered.y)));
        alpha *= vignette;

        if (alpha < 0.003) discard;
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}
