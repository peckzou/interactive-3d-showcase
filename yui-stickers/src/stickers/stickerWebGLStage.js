import * as THREE from 'three';

const SHARED_PEEL_GLSL = /* glsl */ `
  // Computes realistic cylindrical sticker curl deformation along uPeelAngle.
  // Returns deformed position in local sticker pixel space + outLift (height above paper) + outTheta (bend angle).
  vec3 computeStickerCurl(vec3 pos, vec2 size, float peel, float angle, float liftScale, out float outLift, out float outTheta) {
    vec2 dir = vec2(cos(angle), sin(angle));
    float halfSpan = 0.5 * (abs(dir.x) * size.x + abs(dir.y) * size.y);
    float s = dot(pos.xy, dir);

    // When peel = 0: hinge sits just beyond +halfSpan -> completely flat!
    // As peel goes 0 -> 1: hinge rolls smoothly from +halfSpan to -halfSpan.
    float hinge = (1.06 - peel * 2.12) * halfSpan;
    float d = s - hinge;

    // Expressive rolling bend radius proportional to sticker size for tactile peel & slap-down
    float R = max(size.x, size.y) * 0.25;
    float maxArc = 2.45; // lush physical curl (~140 deg)

    vec3 outPos = pos;
    float lift = 0.0;
    float theta = 0.0;

    if (d > 0.0 && peel > 0.001) {
      float sArc = min(d, R * maxArc);
      float sTail = max(0.0, d - R * maxArc);
      theta = sArc / R;

      float newAlong = hinge + R * sin(theta) + sTail * cos(theta);
      lift = R * (1.0 - cos(theta)) + sTail * sin(theta);

      // Move vertex along dir from s -> newAlong, lift in +Z
      outPos.xy += dir * (newAlong - s);
      outPos.z += lift * liftScale;
    }

    // Subtle overall hover/drag elevation once more than half peeled
    float floatZ = smoothstep(0.42, 1.05, peel) * 24.0 * liftScale;
    outPos.z += floatZ;

    outLift = lift * liftScale + floatZ;
    outTheta = theta;
    return outPos;
  }
`;

function createStickerShadowMaterial(texture, sizeVec) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uSize: { value: sizeVec.clone() },
      uPeel: { value: 0.9 },
      uPeelAngle: { value: -0.25 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform vec2 uSize;
      uniform float uPeel;
      uniform float uPeelAngle;

      varying vec2 vUv;
      varying float vLift;

      ${SHARED_PEEL_GLSL}

      void main() {
        vUv = uv;
        float lift = 0.0;
        float theta = 0.0;
        vec3 curled = computeStickerCurl(position, uSize, uPeel, uPeelAngle, 1.0, lift, theta);
        vLift = lift;

        // Cast shadow onto flat paper plane z = 0, offset down-right by lift height!
        vec3 shadowPos = vec3(
          curled.x + 1.6 + lift * 0.36,
          curled.y - 2.4 - lift * 0.44,
          0.0
        );
        gl_Position = projectionMatrix * modelViewMatrix * vec4(shadowPos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uOpacity;

      varying vec2 vUv;
      varying float vLift;

      void main() {
        // Multi-tap soft shadow blur expands smoothly as sticker curls off the paper!
        float blur = 0.008 + clamp(vLift / 80.0, 0.0, 1.0) * 0.042;
        float a = texture2D(uMap, vUv).a * 0.24;

        const float PI2 = 6.2831853;
        for (int i = 0; i < 8; i++) {
          float ang = float(i) * (PI2 / 8.0);
          vec2 off1 = vec2(cos(ang), sin(ang)) * blur * 0.55;
          vec2 off2 = vec2(cos(ang + 0.39), sin(ang + 0.39)) * blur;
          a += texture2D(uMap, clamp(vUv + off1, 0.002, 0.998)).a * 0.055;
          a += texture2D(uMap, clamp(vUv + off2, 0.002, 0.998)).a * 0.04;
        }

        // Tight crisp contact shadow when flat; velvety wider warm shadow when curled up!
        float liftNorm = clamp(vLift / 60.0, 0.0, 1.0);
        float strength = mix(0.165, 0.115, liftNorm) * uOpacity;
        float finalAlpha = a * strength;
        if (finalAlpha < 0.002) discard;

        // Warm latte-neutral paper shadow matching yui. white hero card
        gl_FragColor = vec4(0.32, 0.27, 0.22, finalAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
}

function createStickerPaperMaterial(texture, sizeVec) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uMap: { value: texture },
      uSize: { value: sizeVec.clone() },
      uPeel: { value: 0.9 },
      uPeelAngle: { value: -0.25 },
      uOpacity: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform vec2 uSize;
      uniform float uPeel;
      uniform float uPeelAngle;

      varying vec2 vUv;
      varying float vLift;
      varying float vTheta;

      ${SHARED_PEEL_GLSL}

      void main() {
        vUv = uv;
        float lift = 0.0;
        float theta = 0.0;
        vec3 curled = computeStickerCurl(position, uSize, uPeel, uPeelAngle, 1.0, lift, theta);
        vLift = lift;
        vTheta = theta;

        // Subtle perspective projection feel inside orthographic stage:
        // vertices lifted toward viewer (+Z) expand gently outward from sticker center!
        float perspScale = 1.0 + curled.z * 0.0026;
        curled.xy *= perspScale;

        gl_Position = projectionMatrix * modelViewMatrix * vec4(curled, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uOpacity;

      varying vec2 vUv;
      varying float vLift;
      varying float vTheta;

      void main() {
        vec4 tex = texture2D(uMap, vUv);
        if (tex.a < 0.02) discard;

        vec3 col = tex.rgb;

        if (gl_FrontFacing) {
          // Subtle physical matte-vinyl sheen along curved peel ridge + soft crease shade
          float ridgeLight = sin(clamp(vTheta, 0.0, 3.14159)) * 0.075;
          float creaseShade = smoothstep(0.0, 0.35, vTheta) * (1.0 - smoothstep(0.35, 1.15, vTheta)) * 0.055;
          col = clamp(col + vec3(ridgeLight) - vec3(creaseShade * 0.9, creaseShade * 0.95, creaseShade), 0.0, 1.0);
        } else {
          // Warm matte adhesive paper underside if edge curls past 90 degrees!
          float shade = 0.90 + 0.08 * cos(vTheta);
          col = vec3(0.955, 0.935, 0.905) * shade;
        }

        gl_FragColor = vec4(col, tex.a * uOpacity);
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    depthTest: false,
  });
}

/**
 * Interactive 3D Die-Cut Sticker Stage overlaid 1:1 on the hero card.
 */
export class StickerWebGLStage {
  constructor(canvas, container, { onStick, onPeel, onCountChange } = {}) {
    this.canvas = canvas;
    this.container = container;
    this.onStick = onStick || (() => {});
    this.onPeel = onPeel || (() => {});
    this.onCountChange = onCountChange || (() => {});

    this.width = container.clientWidth || 860;
    this.height = container.clientHeight || 500;
    this.stickers = [];
    this.nextOrder = 10;

    this.hoveredSticker = null;
    this.draggingSticker = null;
    this.dragOffset = { x: 0, y: 0 };
    this.dragStartClient = { x: 0, y: 0 };
    this.dragMoved = false;
    this.lastClickTime = 0;
    this.lastClickedSticker = null;

    this.getNextStickerAsset = null; // Injected callback from main.js

    this._initThree();
    this._bindEvents();
    this.resize();
    this._animate();
  }

  _initThree() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true, // Enables crisp PNG export!
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(0, this.width, this.height, 0, -500, 500);
    this.camera.position.z = 260;

    // Shared 28x28 subdivided unit plane scaled per sticker for buttery-smooth curl arcs
    this.unitGeo = new THREE.PlaneGeometry(1, 1, 28, 28);
    this.clock = new THREE.Clock();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(200, Math.round(rect.width));
    const h = Math.max(150, Math.round(rect.height));
    const prevW = this.width;
    const prevH = this.height;
    this.width = w;
    this.height = h;

    this.renderer.setSize(w, h, false);
    this.camera.left = 0;
    this.camera.right = w;
    this.camera.top = h;
    this.camera.bottom = 0;
    this.camera.updateProjectionMatrix();

    // Keep placed stickers proportionally positioned on window resize!
    if (prevW > 0 && prevH > 0 && (prevW !== w || prevH !== h)) {
      const sx = w / prevW;
      const sy = h / prevH;
      for (const st of this.stickers) {
        st.x *= sx;
        st.y *= sy;
        st.group.position.set(st.x, st.y, 0);
      }
    }
  }

  /**
   * Slaps a new 3D die-cut sticker onto the card at CSS coordinates (cssX, cssY) with cylindrical roll-down!
   */
  addSticker({ cssX, cssY, asset, widthPx, rotationRad = null, peelAngle = null }) {
    const w = widthPx;
    const h = widthPx / asset.aspect;
    const x = cssX;
    const y = this.height - cssY; // WebGL Y-up
    const rot = rotationRad !== null ? rotationRad : (Math.random() - 0.5) * 0.42;
    const pAngle = peelAngle !== null ? peelAngle : (Math.random() > 0.5 ? -0.24 : Math.PI + 0.24);

    // Clone geometry scaled to exact sticker pixel dimensions so vertex shader works directly in pixels!
    const geo = new THREE.PlaneGeometry(w, h, 28, 28);
    const sizeVec = new THREE.Vector2(w, h);

    const shadowMat = createStickerShadowMaterial(asset.texture, sizeVec);
    const paperMat = createStickerPaperMaterial(asset.texture, sizeVec);

    const shadowMesh = new THREE.Mesh(geo, shadowMat);
    const paperMesh = new THREE.Mesh(geo, paperMat);

    const order = this.nextOrder;
    this.nextOrder += 4;
    shadowMesh.renderOrder = order;
    paperMesh.renderOrder = order + 1;

    const group = new THREE.Group();
    group.position.set(x, y, 0);
    group.rotation.z = rot;
    group.add(shadowMesh, paperMesh);
    this.scene.add(group);

    const sticker = {
      id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      group,
      geo,
      shadowMesh,
      paperMesh,
      shadowMat,
      paperMat,
      asset,
      x,
      y,
      w,
      h,
      rot,
      peelAngle: pAngle,
      // Starts curled upward (0.94) and smoothly rolls flat onto paper (0.0)!
      peel: 0.94,
      targetPeel: 0.0,
      peelSpeed: 8.2,
      opacity: 1.0,
      removing: false,
      scaleBounce: 1.06,
    };

    this.stickers.push(sticker);
    this.onStick(sticker);
    this.onCountChange(this.getActiveCount());
    return sticker;
  }

  getActiveCount() {
    return this.stickers.filter((s) => !s.removing).length;
  }

  undoLast() {
    for (let i = this.stickers.length - 1; i >= 0; i--) {
      if (!this.stickers[i].removing) {
        this.peelOffSticker(this.stickers[i]);
        return true;
      }
    }
    return false;
  }

  clearAll() {
    let any = false;
    this.stickers.forEach((st, idx) => {
      if (!st.removing) {
        any = true;
        setTimeout(() => this.peelOffSticker(st), idx * 45);
      }
    });
    return any;
  }

  peelOffSticker(st) {
    if (!st || st.removing) return;
    st.removing = true;
    st.targetPeel = 1.45;
    st.peelSpeed = 7.2;
    this.onPeel(st);
    this.onCountChange(this.getActiveCount());
  }

  _bringToFront(st) {
    const order = this.nextOrder;
    this.nextOrder += 4;
    st.shadowMesh.renderOrder = order;
    st.paperMesh.renderOrder = order + 1;
    const idx = this.stickers.indexOf(st);
    if (idx >= 0) {
      this.stickers.splice(idx, 1);
      this.stickers.push(st);
    }
  }

  /**
   * Pixel-accurate alpha hit test against placed stickers (top-most first).
   */
  _hitTest(cssX, cssY) {
    const wx = cssX;
    const wy = this.height - cssY;

    for (let i = this.stickers.length - 1; i >= 0; i--) {
      const st = this.stickers[i];
      if (st.removing) continue;

      // Transform pointer into sticker's unrotated local coords
      const dx = wx - st.x;
      const dy = wy - st.y;
      const c = Math.cos(-st.rot);
      const s = Math.sin(-st.rot);
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;

      if (Math.abs(lx) <= st.w * 0.5 && Math.abs(ly) <= st.h * 0.5) {
        // Check exact alpha on sticker canvas!
        const u = (lx + st.w * 0.5) / st.w;
        const v = 1.0 - (ly + st.h * 0.5) / st.h;
        const px = Math.floor(u * (st.asset.canvas.width - 1));
        const py = Math.floor(v * (st.asset.canvas.height - 1));
        const ctx = st.asset.canvas.getContext('2d', { willReadFrequently: true });
        const alpha = ctx.getImageData(px, py, 1, 1).data[3];
        if (alpha > 20) {
          return st;
        }
      }
    }
    return null;
  }

  _getCardCoords(clientX, clientY) {
    const rect = this.container.getBoundingClientRect();
    return {
      cssX: clientX - rect.left,
      cssY: clientY - rect.top,
      inside:
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom,
    };
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return; // handled by contextmenu
      const { cssX, cssY } = this._getCardCoords(e.clientX, e.clientY);
      const hit = this._hitTest(cssX, cssY);

      if (hit) {
        // Double-click peels sticker completely off!
        const now = performance.now();
        if (this.lastClickedSticker === hit && now - this.lastClickTime < 310) {
          this.peelOffSticker(hit);
          this.lastClickedSticker = null;
          return;
        }
        this.lastClickTime = now;
        this.lastClickedSticker = hit;

        // Grab existing sticker -> peel it up slightly so user can relocate it!
        this._bringToFront(hit);
        this.draggingSticker = hit;
        this.dragMoved = false;
        this.dragStartClient = { x: e.clientX, y: e.clientY };
        this.dragOffset = {
          x: hit.x - cssX,
          y: hit.y - (this.height - cssY),
        };
        hit.targetPeel = 0.56;
        hit.peelSpeed = 11.5;
        this.onPeel(hit);
        this.canvas.setPointerCapture(e.pointerId);
      } else if (this.getNextStickerAsset) {
        // Empty white card click -> SLAP DOWN A NEW 3D DIE-CUT STICKER!
        const spec = this.getNextStickerAsset();
        if (spec) {
          this.addSticker({
            cssX,
            cssY,
            asset: spec.asset,
            widthPx: spec.widthPx,
          });
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const { cssX, cssY } = this._getCardCoords(e.clientX, e.clientY);

      if (this.draggingSticker) {
        const st = this.draggingSticker;
        const dist = Math.hypot(
          e.clientX - this.dragStartClient.x,
          e.clientY - this.dragStartClient.y
        );
        if (dist > 4) this.dragMoved = true;

        st.x = cssX + this.dragOffset.x;
        st.y = this.height - cssY + this.dragOffset.y;
        st.group.position.set(st.x, st.y, 0);
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      const hit = this._hitTest(cssX, cssY);
      if (hit !== this.hoveredSticker) {
        if (this.hoveredSticker && !this.hoveredSticker.removing) {
          this.hoveredSticker.targetPeel = 0.0;
          this.hoveredSticker.peelSpeed = 10.0;
        }
        this.hoveredSticker = hit;
        if (hit && !hit.removing) {
          // Subtle inviting corner curl on hover!
          hit.targetPeel = 0.17;
          hit.peelSpeed = 9.0;
        }
      }
      this.canvas.style.cursor = hit ? 'grab' : 'crosshair';
    });

    const endDrag = (e) => {
      if (!this.draggingSticker) return;
      const st = this.draggingSticker;
      this.draggingSticker = null;
      this.canvas.style.cursor = 'grab';

      const { inside } = this._getCardCoords(e.clientX, e.clientY);
      if (!inside) {
        // Dragged outside card -> peel completely away!
        this.peelOffSticker(st);
      } else {
        // Slap & roll back flat onto the paper!
        st.targetPeel = 0.0;
        st.peelSpeed = 12.0;
        st.scaleBounce = 1.045;
        this.onStick(st);
      }
    };

    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);

    // Right-click a sticker to peel it cleanly off!
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const { cssX, cssY } = this._getCardCoords(e.clientX, e.clientY);
      const hit = this._hitTest(cssX, cssY);
      if (hit) this.peelOffSticker(hit);
    });
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);

    for (let i = this.stickers.length - 1; i >= 0; i--) {
      const st = this.stickers[i];
      const lerpFactor = 1 - Math.exp(-st.peelSpeed * dt);
      st.peel = THREE.MathUtils.lerp(st.peel, st.targetPeel, lerpFactor);
      if (Math.abs(st.peel - st.targetPeel) < 0.002) st.peel = st.targetPeel;

      // Subtle crisp press bounce as sticker finishes flattening
      st.scaleBounce = THREE.MathUtils.lerp(st.scaleBounce, 1.0, 1 - Math.exp(-14 * dt));
      st.group.scale.setScalar(st.scaleBounce);

      if (st.removing) {
        st.opacity = Math.max(0, st.opacity - dt * 3.2);
        st.group.position.y += dt * 42;
        if (st.opacity <= 0.01) {
          this.scene.remove(st.group);
          st.geo.dispose();
          st.shadowMat.dispose();
          st.paperMat.dispose();
          this.stickers.splice(i, 1);
          continue;
        }
      }

      st.shadowMat.uniforms.uPeel.value = st.peel;
      st.shadowMat.uniforms.uPeelAngle.value = st.peelAngle;
      st.shadowMat.uniforms.uOpacity.value = st.opacity;

      st.paperMat.uniforms.uPeel.value = st.peel;
      st.paperMat.uniforms.uPeelAngle.value = st.peelAngle;
      st.paperMat.uniforms.uOpacity.value = st.opacity;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
