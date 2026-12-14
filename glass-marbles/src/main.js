import * as THREE from 'three';
import './style.css';
import { GlassAudio } from './audio/glassAudio.js';
import { MARBLE_CONFIGS, MARBLE_RADIUS, createGlassMarble } from './marbles/marbleFactory.js';
import { MarblePhysics } from './interaction/physics.js';
import { InteractionController } from './interaction/controller.js';
import { createCausticProjectionMaterial } from './shaders/projectionShader.js';
import { createGoldenHourTexture, createAdAstraTexture } from './textures/proceduralArt.js';

const DEFAULT_LIGHT_DIR = new THREE.Vector3(-0.48, 0.78, -0.40).normalize();

class GlassMarblesApp {
  constructor() {
    this.canvas = document.getElementById('scene-canvas');
    this.ringCursorEl = document.getElementById('ring-cursor');
    this.hintPillEl = document.getElementById('hint-pill');
    this.btnOverview = document.getElementById('btn-overview');
    this.btnTour = document.getElementById('btn-tour');
    this.btnDrop = document.getElementById('btn-drop');
    this.btnSound = document.getElementById('btn-sound');

    this.audio = new GlassAudio();
    this.clock = new THREE.Clock();
    this.elapsed = 0;
    this.isPortrait = window.innerHeight > window.innerWidth;

    this._initRendererAndScene();
    this._initStudioTable();
    this._initMarbles();
    this._initTableProjections();
    this._initPhysicsAndController();
    this._initCameraTargets();
    this._initControls();

    // Re-paint poetic typography textures once web fonts finish loading
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => this._refreshTypographyTextures());
    }

    // Launch opening staggered drop-in choreography!
    this.physics.triggerDropIn(this.isPortrait);
    this._showHint('Click any marble to inspect · Drag to roll & clink', 5200);

    // Showcase tour state
    this.tourActive = false;
    this.tourTime = 0;
    this.tourFlags = {};

    window.addEventListener('resize', () => this._onResize());
    this._onResize();

    // Expose light inspection hook for debugging/testing
    window.__marblesApp = this;

    this._animate();
  }

  _initRendererAndScene() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#f5f7f9');

    this.camera = new THREE.PerspectiveCamera(
      28,
      window.innerWidth / window.innerHeight,
      0.5,
      120
    );

    // Clean bright gallery studio illumination for 3D interior dioramas
    const hemi = new THREE.HemisphereLight('#ffffff', '#dce4ee', 1.45);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight('#fffdf8', 1.55);
    this.keyLight.position.set(-7, 13, -6);
    this.scene.add(this.keyLight);

    const fillLight = new THREE.DirectionalLight('#e8f1ff', 0.68);
    fillLight.position.set(8, 9, 7);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#ffffff', 0.45);
    rimLight.position.set(0, 4, -10);
    this.scene.add(rimLight);
  }

  _initStudioTable() {
    // Luminous matte-white gallery studio floor with ultra-subtle soft corner light falloff
    const tableMat = new THREE.ShaderMaterial({
      uniforms: {
        uCenterCol: { value: new THREE.Color('#fcfdfe') },
        uEdgeCol: { value: new THREE.Color('#eaeff4') },
      },
      vertexShader: /* glsl */ `
        varying vec2 vWorldXZ;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldXZ = wp.xz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uCenterCol;
        uniform vec3 uEdgeCol;
        varying vec2 vWorldXZ;
        void main() {
          // Gentle studio softbox glow peaking slightly upper-left, matching video1.mp4!
          float dist = length((vWorldXZ - vec2(-1.4, -0.8)) / vec2(12.5, 9.5));
          float grad = smoothstep(0.0, 1.35, dist);
          vec3 col = mix(uCenterCol, uEdgeCol, grad * 0.85);
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }
      `,
      depthWrite: true,
    });

    const table = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.y = 0;
    table.renderOrder = -10;
    this.scene.add(table);
  }

  _initMarbles() {
    const sharedGeometries = {
      innerSphere: new THREE.SphereGeometry(MARBLE_RADIUS * 0.992, 56, 42),
      outerSphere: new THREE.SphereGeometry(MARBLE_RADIUS, 56, 42),
      shadowPlane: new THREE.PlaneGeometry(MARBLE_RADIUS * 6.4, MARBLE_RADIUS * 6.4),
    };

    this.marbles = MARBLE_CONFIGS.map((cfg) => {
      const m = createGlassMarble(cfg, sharedGeometries);
      this.scene.add(m.shadowMesh);
      this.scene.add(m.root);
      return m;
    });
  }

  _initTableProjections() {
    // 1. "Golden Hour" caustic table projection beneath Butterfly marble
    this.goldenMat = createCausticProjectionMaterial(createGoldenHourTexture(), {
      glowColor: '#f3c15c',
    });
    this.goldenPlane = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 1.68), this.goldenMat);
    this.goldenPlane.rotation.x = -Math.PI / 2;
    this.goldenPlane.position.y = 0.008;
    this.goldenPlane.renderOrder = 2;
    this.scene.add(this.goldenPlane);

    // 2. "Ad astra" constellation caustic table projection beneath Snowflake + Moon pair
    this.adAstraMat = createCausticProjectionMaterial(createAdAstraTexture(), {
      glowColor: '#8eb8e8',
    });
    this.adAstraPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.15, 1.66), this.adAstraMat);
    this.adAstraPlane.rotation.x = -Math.PI / 2;
    this.adAstraPlane.position.y = 0.008;
    this.adAstraPlane.renderOrder = 2;
    this.scene.add(this.adAstraPlane);
  }

  _refreshTypographyTextures() {
    const nextGolden = createGoldenHourTexture();
    this.goldenMat.uniforms.uMap.value.dispose();
    this.goldenMat.uniforms.uMap.value = nextGolden;

    const nextAdAstra = createAdAstraTexture();
    this.adAstraMat.uniforms.uMap.value.dispose();
    this.adAstraMat.uniforms.uMap.value = nextAdAstra;

    const sunrise = this.marbles.find((m) => m.id === 'sunrise');
    if (sunrise && sunrise.interior.refreshPoemTexture) {
      sunrise.interior.refreshPoemTexture();
    }
  }

  _initPhysicsAndController() {
    this.physics = new MarblePhysics(this.marbles, {
      onBounce: (marble, intensity) => {
        this.audio.playTableBounce(intensity, marble.config.pitchShift);
      },
      onClink: (a, b, intensity, isMagicalPair) => {
        this.audio.playMarbleClink(intensity, isMagicalPair);
        if (isMagicalPair) {
          // If user clinked Snowflake & Moon in Overview, smoothly frame the "Ad astra" pair!
          if (this.controller.mode === 'overview') {
            this.controller.focusMarble(a);
          }
          this._showHint('Ad astra — Drag marbles apart to release', 3600);
        }
      },
    });

    this.controller = new InteractionController({
      canvas: this.canvas,
      camera: this.camera,
      marbles: this.marbles,
      physics: this.physics,
      audio: this.audio,
      ringCursorEl: this.ringCursorEl,
      onModeChange: ({ mode, marble }) => {
        this.btnOverview.classList.toggle('is-active', mode === 'overview');
        if (mode === 'overview') {
          this._showHint('Click any marble to inspect · Drag to slide & clink', 3400);
        } else if (mode === 'pair') {
          this._showHint('Drag Snowflake & Moon together until they clink', 4400);
        } else if (marble) {
          this._showHint(marble.config.hint, 4800);
        }
      },
      onUserInterrupt: () => {
        if (this.tourActive) this.stopTour();
      },
    });
  }

  _initCameraTargets() {
    this.camPos = new THREE.Vector3(0, 17, 2.2);
    this.camLook = new THREE.Vector3(0, 0.5, 0);
    this.targetCamPos = this.camPos.clone();
    this.targetCamLook = this.camLook.clone();
    this._snapCameraToOverview();
  }

  _getOverviewFraming() {
    const aspect = window.innerWidth / window.innerHeight;
    if (this.isPortrait) {
      const h = Math.max(22.5, 12.2 / Math.max(aspect, 0.45));
      return {
        pos: new THREE.Vector3(0.1, h, h * 0.13 + 0.15),
        look: new THREE.Vector3(0.1, 0.55, 0.15),
      };
    }
    // Luxurious gallery overview spacing matching overview.png!
    const h = Math.max(19.2, 19.8 / Math.min(aspect / 1.65, 1.05));
    return {
      pos: new THREE.Vector3(0.0, h, h * 0.13),
      look: new THREE.Vector3(0.0, 0.55, 0.16),
    };
  }

  _snapCameraToOverview() {
    const f = this._getOverviewFraming();
    this.camPos.copy(f.pos);
    this.camLook.copy(f.look);
    this.targetCamPos.copy(f.pos);
    this.targetCamLook.copy(f.look);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  _computeCameraTargets() {
    if (this.controller.mode === 'overview') {
      const f = this._getOverviewFraming();
      this.targetCamPos.copy(f.pos);
      this.targetCamLook.copy(f.look);
      return;
    }

    if (this.controller.mode === 'pair') {
      const snow = this.marbles.find((m) => m.id === 'snowflake');
      const moon = this.marbles.find((m) => m.id === 'moon');
      const midX = (snow.pos.x + moon.pos.x) * 0.5;
      const midZ = (snow.pos.z + moon.pos.z) * 0.5;
      const sep = Math.hypot(snow.pos.x - moon.pos.x, snow.pos.z - moon.pos.z);

      // Frame both marbles comfortably, shifting focus slightly down (+Z) when docked to showcase "Ad astra"!
      const docked = this.physics.pairDocked ? 1 : 0;
      const zBias = 0.25 + docked * 0.58;
      const baseH = this.isPortrait ? 15.6 : 10.6;
      const h = Math.max(baseH, sep * (this.isPortrait ? 2.65 : 1.85) + 4.8);

      this.targetCamLook.set(midX, 0.65, midZ + zBias);
      this.targetCamPos.set(midX, h, midZ + zBias + h * 0.11);
      return;
    }

    const m = this.controller.focusedMarble;
    if (!m) return;

    // Close-up framing tailored to each marble's showcase composition
    if (m.id === 'butterfly') {
      // Generous top & bottom gallery margin showing both full Butterfly marble & "Golden Hour" caustic!
      const h = this.isPortrait ? 11.4 : 8.9;
      const zBias = 0.80;
      this.targetCamLook.set(m.pos.x, 0.60, m.pos.z + zBias);
      this.targetCamPos.set(m.pos.x, h, m.pos.z + zBias + h * 0.10);
    } else {
      const h = this.isPortrait ? 8.4 : 6.4;
      this.targetCamLook.set(m.pos.x, 0.85, m.pos.z);
      this.targetCamPos.set(m.pos.x, h, m.pos.z + h * 0.10);
    }
  }

  _initControls() {
    this.btnOverview.classList.add('is-active');

    this.btnOverview.addEventListener('click', () => {
      this.audio.unlock();
      this.stopTour();
      this.controller.setOverview();
    });

    this.btnDrop.addEventListener('click', () => {
      this.audio.unlock();
      this.stopTour();
      this.controller.setOverview();
      this.physics.triggerDropIn(this.isPortrait);
    });

    this.btnTour.addEventListener('click', () => {
      this.audio.unlock();
      if (this.tourActive) {
        this.stopTour();
      } else {
        this.startTour();
      }
    });

    this.btnSound.addEventListener('click', () => {
      const next = !this.audio.enabled;
      this.audio.setEnabled(next);
      this.btnSound.classList.toggle('is-active', next);
      this.btnSound.querySelector('.icon-sound-on').style.display = next ? '' : 'none';
      this.btnSound.querySelector('.icon-sound-off').style.display = next ? 'none' : '';
    });
  }

  _showHint(text, durationMs = 4000) {
    if (!this.hintPillEl) return;
    clearTimeout(this._hintTimeout);
    this.hintPillEl.textContent = text;
    this.hintPillEl.classList.add('is-visible');
    if (durationMs > 0) {
      this._hintTimeout = setTimeout(() => {
        this.hintPillEl.classList.remove('is-visible');
      }, durationMs);
    }
  }

  /**
   * Runs the full 32-second choreographed Showcase Tour mirroring video1.mp4!
   */
  startTour() {
    this.tourActive = true;
    this.tourTime = 0;
    this.tourFlags = {};
    this.btnTour.classList.add('is-active');
    this.controller.setOverview();
    this.physics.triggerDropIn(this.isPortrait);
    this._showHint('Showcase Tour · Click anywhere to take control', 3500);
  }

  stopTour() {
    this.tourActive = false;
    this.btnTour.classList.remove('is-active');
    this.ringCursorEl.classList.remove('is-visible', 'is-pressed');
  }

  _updateTour(dt) {
    if (!this.tourActive) return;
    this.tourTime += dt;
    const t = this.tourTime;

    const byId = (id) => this.marbles.find((m) => m.id === id);

    // 0.0 - 4.0s: Staggered drop-in on overview
    // 4.0 - 7.3s: Focus Wave & sweep-rotate it
    if (t >= 4.0 && !this.tourFlags.wave) {
      this.tourFlags.wave = true;
      this.controller.focusMarble(byId('wave'));
    }
    if (t >= 4.9 && t < 6.8) {
      const wave = byId('wave');
      const p = (t - 4.9) / 1.9;
      wave.angVel.set(0.25 * Math.cos(p * Math.PI), 0.75 * Math.sin(p * Math.PI), -0.45);
      const ang = -2.1 + p * 1.45;
      wave.customLightDir = new THREE.Vector3(Math.cos(ang) * 0.65, 0.76, Math.sin(ang) * 0.65).normalize();
      this.controller.rollSpeedVisual = 0.45;
    }

    // 7.4 - 11.2s: Focus Sakura, lift & bounce it!
    if (t >= 7.4 && !this.tourFlags.sakura) {
      this.tourFlags.sakura = true;
      byId('wave').customLightDir = null;
      this.controller.focusMarble(byId('sakura'));
    }
    if (t >= 8.9 && !this.tourFlags.sakuraBounce) {
      this.tourFlags.sakuraBounce = true;
      this.physics.bounceMarble(byId('sakura'), 2.35);
    }

    // 11.4 - 16.8s: Focus Butterfly, orbit sunlight into "Golden Hour"
    if (t >= 11.4 && !this.tourFlags.butterfly) {
      this.tourFlags.butterfly = true;
      this.controller.focusMarble(byId('butterfly'));
    }
    if (t >= 12.2 && t < 16.4) {
      const p = THREE.MathUtils.clamp((t - 12.2) / 2.2, 0, 1);
      const ease = p * p * (3 - 2 * p);
      this.controller.goldenAngle = THREE.MathUtils.lerp(-2.85, -0.82, ease);
      const bf = byId('butterfly');
      bf.customLightDir = new THREE.Vector3(
        Math.cos(this.controller.goldenAngle) * 0.72,
        0.69,
        Math.sin(this.controller.goldenAngle) * 0.72
      ).normalize();
    }

    // 17.0 - 23.6s: Pair Snowflake & Moon -> glide together -> clink -> "Ad astra"!
    if (t >= 17.0 && !this.tourFlags.pair) {
      this.tourFlags.pair = true;
      this.controller.focusMarble(byId('snowflake'));
    }
    if (t >= 18.4 && t < 20.6 && !this.physics.pairDocked) {
      const snow = byId('snowflake');
      const moon = byId('moon');
      const midX = (snow.pos.x + moon.pos.x) * 0.5;
      const midZ = (snow.pos.z + moon.pos.z) * 0.5;
      const targetSX = midX - MARBLE_RADIUS * 1.0;
      const targetMX = midX + MARBLE_RADIUS * 1.0;
      snow.vel.x = (targetSX - snow.pos.x) * 3.4;
      snow.vel.z = (midZ - snow.pos.z) * 3.4;
      moon.vel.x = (targetMX - moon.pos.x) * 3.4;
      moon.vel.z = (midZ - moon.pos.z) * 3.4;
      this.controller.rollSpeedVisual = 0.5;
    }

    // 23.8 - 31.2s: Focus Sunrise -> turn -> reveal poem -> smoky dissolve!
    if (t >= 23.8 && !this.tourFlags.sunrise) {
      this.tourFlags.sunrise = true;
      this.controller.focusMarble(byId('sunrise'));
    }
    if (t >= 25.0 && t < 26.8) {
      const sr = byId('sunrise');
      sr.angVel.set(0.12, 0.95, -0.15);
      this.controller.rollSpeedVisual = 0.42;
    }
    if (t >= 26.7 && !this.tourFlags.sunrisePoem) {
      this.tourFlags.sunrisePoem = true;
      this.controller.triggerSunriseReveal();
    }

    // 31.5s: Return gracefully to Gallery Overview
    if (t >= 31.6) {
      this.controller.setOverview();
      this.stopTour();
    }
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.isPortrait = h > w;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);

    this.physics.setLayout(this.isPortrait);
    // Gently pull home positions when switching orientation in overview
    if (this.controller.mode === 'overview' && this.elapsed > 0.5) {
      for (const m of this.marbles) {
        if (!m.isGrabbed && !this.physics.pairDocked) {
          m.pos.x = THREE.MathUtils.clamp(m.pos.x, -this.physics.bounds.x, this.physics.bounds.x);
          m.pos.z = THREE.MathUtils.clamp(m.pos.z, -this.physics.bounds.z, this.physics.bounds.z);
        }
      }
    }
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    // 1. Update optional showcase choreography
    this._updateTour(dt);

    // 2. Step marble physics & collisions
    this.physics.step(dt, {
      focusedMarbleId: this.controller.focusedMarble ? this.controller.focusedMarble.id : null,
      pairMode: this.controller.mode === 'pair',
    });

    // 3. Step interactive states (Golden Hour, Ad astra, Sunrise poem, rolling audio)
    this.controller.update(dt);

    // 4. Smooth spring-damped camera tracking
    this._computeCameraTargets();
    const camLerp = 1 - Math.exp(-4.6 * dt);
    this.camPos.lerp(this.targetCamPos, camLerp);
    this.camLook.lerp(this.targetCamLook, camLerp);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // 5. Update every marble's interior animation, light uniforms & Sunrise camera-facing poem
    for (const m of this.marbles) {
      if (m.interior.update) m.interior.update(this.elapsed, dt);

      const activeLight = m.customLightDir || DEFAULT_LIGHT_DIR;
      m.innerGlassMat.uniforms.uLightDir.value.lerp(activeLight, Math.min(1, dt * 8));
      m.innerGlassMat.uniforms.uTime.value = this.elapsed;
      m.outerGlassMat.uniforms.uLightDir.value.lerp(activeLight, Math.min(1, dt * 8));
      m.shadowMat.uniforms.uLightDir.value.lerp(activeLight, Math.min(1, dt * 8));

      // Keep Sunrise's inside-sphere poetry gently aligned facing the camera inside the cavity!
      if (m.poemPivot) {
        m.poemPivot.quaternion.copy(this.camera.quaternion);
        // Position slightly forward inside sphere cavity behind front glass dome
        const toCam = this.camera.position.clone().sub(m.root.position).normalize();
        m.poemPivot.position.copy(toCam).multiplyScalar(0.32);
      }
    }

    // 6. Position & animate tabletop caustic artwork projections ("Golden Hour" & "Ad astra")
    const bf = this.marbles.find((m) => m.id === 'butterfly');
    if (bf) {
      this.goldenPlane.position.set(bf.pos.x, 0.008, bf.pos.z + 1.82);
      this.goldenMat.uniforms.uFocus.value = this.controller.goldenFocus;
      this.goldenMat.uniforms.uTime.value = this.elapsed;
      this.goldenPlane.visible = this.controller.goldenFocus > 0.004;
    }

    const snow = this.marbles.find((m) => m.id === 'snowflake');
    const moon = this.marbles.find((m) => m.id === 'moon');
    if (snow && moon) {
      const midX = (snow.pos.x + moon.pos.x) * 0.5;
      const midZ = (snow.pos.z + moon.pos.z) * 0.5;
      this.adAstraPlane.position.set(midX, 0.008, midZ + 1.92);
      this.adAstraMat.uniforms.uFocus.value = this.controller.adAstraFocus;
      this.adAstraMat.uniforms.uTime.value = this.elapsed;
      this.adAstraPlane.visible = this.controller.adAstraFocus > 0.004;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

new GlassMarblesApp();
