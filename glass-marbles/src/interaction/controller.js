import * as THREE from 'three';
import { MARBLE_RADIUS } from '../marbles/marbleFactory.js';

const TABLE_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), -MARBLE_RADIUS);
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _planeHit = new THREE.Vector3();
const _rotQuat = new THREE.Quaternion();
const _axis = new THREE.Vector3();

/**
 * Unified Desktop + Multi-Touch Interactive Controller for the 6 Glass Marbles.
 *
 * Modes:
 *  - 'overview': all 6 marbles visible; click marble -> focus; drag marble -> slide/roll/collide across table!
 *  - 'inspect': focused on a single marble (wave, sakura, butterfly, sunrise):
 *      - Wave: drag across sphere -> silky 3D roll + shifting caustic light
 *      - Sakura: click -> lift & bounce with glass clinks; drag -> inspect 3D blossoms
 *      - Butterfly: move/drag cursor around the sphere -> orbits studio light -> focuses "Golden Hour" caustic on table!
 *      - Sunrise: drag horizontally across sphere -> swirls nebula & reveals "You fell asleep. I saved the sunrise for you." + smoky dissolve!
 *  - 'pair': focused on Snowflake + Moon together:
 *      - Drag either marble (or both with multi-touch!) together until they kiss & clink -> focuses "Ad astra" constellation!
 */
export class InteractionController {
  constructor({
    canvas,
    camera,
    marbles,
    physics,
    audio,
    ringCursorEl,
    onModeChange,
    onUserInterrupt,
  }) {
    this.canvas = canvas;
    this.camera = camera;
    this.marbles = marbles;
    this.physics = physics;
    this.audio = audio;
    this.ringCursor = ringCursorEl;
    this.onModeChange = onModeChange || (() => {});
    this.onUserInterrupt = onUserInterrupt || (() => {});

    this.mode = 'overview'; // 'overview' | 'inspect' | 'pair'
    this.focusedMarble = null;

    // Multi-pointer tracking (supports single mouse AND two-finger multi-touch drag!)
    this.pointers = new Map();
    this.hoveredMarble = null;

    // Per-experience reveal states
    this.goldenAngle = -2.35; // Studio light azimuth around Butterfly (radians; golden sweet spot around -0.82..-0.35)
    this.goldenFocus = 0;
    this.goldenPlayedChime = false;
    this.butterflyOrbiting = false;

    this.adAstraFocus = 0;

    // Sunrise poem state machine: 'idle' | 'reveal' | 'hold' | 'dissolve'
    this.sunriseState = 'idle';
    this.sunriseTimer = 0;
    this.sunriseSpinAccum = 0;
    this.sunriseReveal = 0;
    this.sunriseDissolve = 0;
    this.sunriseGlow = 0;

    this.rollSpeedVisual = 0;

    this._bindEvents();
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    window.addEventListener('pointermove', (e) => this._onPointerMove(e));
    window.addEventListener('pointerup', (e) => this._onPointerUp(e));
    window.addEventListener('pointercancel', (e) => this._onPointerUp(e));

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.mode !== 'overview') {
        this.onUserInterrupt();
        this.setOverview();
      }
    });
  }

  _getNDC(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return _ndc;
  }

  _raycastMarble(clientX, clientY) {
    _raycaster.setFromCamera(this._getNDC(clientX, clientY), this.camera);
    const meshes = this.marbles.filter((m) => m.root.visible).map((m) => m.outerGlassMesh);
    const hits = _raycaster.intersectObjects(meshes, false);
    if (hits.length === 0) return null;
    const id = hits[0].object.userData.marbleId;
    return this.marbles.find((m) => m.id === id) || null;
  }

  _raycastTable(clientX, clientY, out = _planeHit) {
    _raycaster.setFromCamera(this._getNDC(clientX, clientY), this.camera);
    return _raycaster.ray.intersectPlane(TABLE_PLANE, out);
  }

  _updateRingCursor(x, y, visible, pressed = false) {
    if (!this.ringCursor) return;
    this.ringCursor.style.left = `${x}px`;
    this.ringCursor.style.top = `${y}px`;
    this.ringCursor.classList.toggle('is-visible', visible);
    this.ringCursor.classList.toggle('is-pressed', pressed);
  }

  setOverview() {
    this.mode = 'overview';
    this.focusedMarble = null;
    this.butterflyOrbiting = false;
    this._resetButterflyLight();
    this.onModeChange({ mode: 'overview', marble: null });
  }

  focusMarble(marble) {
    if (!marble) return;
    if (marble.id === 'snowflake' || marble.id === 'moon') {
      this.mode = 'pair';
      this.focusedMarble = marble;
      this.onModeChange({ mode: 'pair', marble });
      return;
    }

    this.mode = 'inspect';
    this.focusedMarble = marble;
    if (marble.id === 'butterfly') {
      // Start light at left-top so moving around the rim into upper-right reveals Golden Hour cleanly
      this.goldenAngle = -2.45;
      this.goldenPlayedChime = false;
    } else {
      this._resetButterflyLight();
    }
    if (marble.id === 'sunrise') {
      this.sunriseSpinAccum = 0;
    }
    this.onModeChange({ mode: 'inspect', marble });
  }

  _resetButterflyLight() {
    const bf = this.marbles.find((m) => m.id === 'butterfly');
    if (bf) bf.customLightDir = null;
  }

  triggerSunriseReveal() {
    if (this.sunriseState === 'idle' || this.sunriseState === 'dissolve') {
      this.sunriseState = 'reveal';
      this.sunriseTimer = 0;
      this.sunriseReveal = 0;
      this.sunriseDissolve = 0;
      this.audio.playRevealShimmer('sunrise');
    }
  }

  _onPointerDown(e) {
    this.audio.unlock();
    this.onUserInterrupt();

    const hitMarble = this._raycastMarble(e.clientX, e.clientY);
    const tablePt = new THREE.Vector3();
    this._raycastTable(e.clientX, e.clientY, tablePt);

    let action = 'none';

    if (this.mode === 'overview') {
      if (hitMarble) {
        action = 'slide';
        hitMarble.isGrabbed = true;
      }
    } else if (this.mode === 'pair') {
      if (hitMarble && (hitMarble.id === 'snowflake' || hitMarble.id === 'moon')) {
        action = 'slide';
        hitMarble.isGrabbed = true;
      } else if (!hitMarble) {
        action = 'bg-click';
      } else {
        action = 'focus-other';
      }
    } else if (this.mode === 'inspect') {
      if (this.focusedMarble && this.focusedMarble.id === 'butterfly') {
        // In Butterfly mode, dragging around/outside the marble orbits the studio light to find Golden Hour!
        // Clicking far outside still lets you return to overview if it's a quick tap without dragging.
        const distFromBf = Math.hypot(
          tablePt.x - this.focusedMarble.pos.x,
          tablePt.z - this.focusedMarble.pos.z
        );
        if (distFromBf < MARBLE_RADIUS * 2.8) {
          action = 'orbit-light';
          this.butterflyOrbiting = true;
          this._updateButterflyLightFromPoint(tablePt);
        } else {
          action = 'bg-click';
        }
      } else if (hitMarble && hitMarble === this.focusedMarble) {
        action = 'rotate';
      } else if (hitMarble && hitMarble !== this.focusedMarble) {
        action = 'focus-other';
      } else {
        action = 'bg-click';
      }
    }

    const pState = {
      id: e.pointerId,
      action,
      marble: hitMarble || (action === 'orbit-light' ? this.focusedMarble : null),
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      totalMove: 0,
      grabOffset: hitMarble ? hitMarble.pos.clone().sub(tablePt) : new THREE.Vector3(),
      lastTablePt: tablePt.clone(),
    };
    this.pointers.set(e.pointerId, pState);

    if (action === 'slide' || action === 'rotate' || action === 'orbit-light') {
      this.canvas.classList.add('is-dragging');
      this._updateRingCursor(e.clientX, e.clientY, true, true);
    }
  }

  _onPointerMove(e) {
    const pState = this.pointers.get(e.pointerId);

    if (!pState) {
      // Hover behavior
      const hovered = this._raycastMarble(e.clientX, e.clientY);
      this.hoveredMarble = hovered;
      this.canvas.classList.toggle('is-hover-marble', Boolean(hovered));

      // Subtle hover-orbit in Butterfly inspect mode so moving mouse around the rim ALSO shifts sunlight!
      if (this.mode === 'inspect' && this.focusedMarble && this.focusedMarble.id === 'butterfly') {
        const pt = new THREE.Vector3();
        if (this._raycastTable(e.clientX, e.clientY, pt)) {
          const dist = Math.hypot(
            pt.x - this.focusedMarble.pos.x,
            pt.z - this.focusedMarble.pos.z
          );
          if (dist > MARBLE_RADIUS * 0.72 && dist < MARBLE_RADIUS * 2.55) {
            this._updateButterflyLightFromPoint(pt);
            this._updateRingCursor(e.clientX, e.clientY, true, false);
            return;
          }
        }
      }
      this._updateRingCursor(e.clientX, e.clientY, false, false);
      return;
    }

    const dx = e.clientX - pState.lastX;
    const dy = e.clientY - pState.lastY;
    pState.totalMove += Math.hypot(dx, dy);
    pState.lastX = e.clientX;
    pState.lastY = e.clientY;

    if (pState.action === 'slide' && pState.marble) {
      const pt = new THREE.Vector3();
      if (this._raycastTable(e.clientX, e.clientY, pt)) {
        const targetX = THREE.MathUtils.clamp(
          pt.x + pState.grabOffset.x,
          -this.physics.bounds.x,
          this.physics.bounds.x
        );
        const targetZ = THREE.MathUtils.clamp(
          pt.z + pState.grabOffset.z,
          -this.physics.bounds.z,
          this.physics.bounds.z
        );
        const moveX = targetX - pState.marble.pos.x;
        const moveZ = targetZ - pState.marble.pos.z;

        pState.marble.pos.x = targetX;
        pState.marble.pos.z = targetZ;
        pState.marble.vel.set(moveX * 22, 0, moveZ * 22);

        const dist = Math.hypot(moveX, moveZ);
        if (dist > 0.0005) {
          _axis.set(moveZ, 0, -moveX).normalize();
          _rotQuat.setFromAxisAngle(_axis, dist / MARBLE_RADIUS);
          pState.marble.quat.premultiply(_rotQuat).normalize();
          pState.marble.phase += dist * 1.4;
          this.rollSpeedVisual = Math.min(1, this.rollSpeedVisual + dist * 2.5);
        }
      }
      this._updateRingCursor(e.clientX, e.clientY, true, true);
    } else if (pState.action === 'rotate' && pState.marble) {
      const m = pState.marble;
      const rotSpeed = 0.0095;
      const rx = dy * rotSpeed;
      const rz = -dx * rotSpeed;

      // Rotate sphere organically under the finger/mouse (matching wave & sunrise close-up turns!)
      if (m.id === 'sunrise') {
        // Horizontal turn rotates Twilight nebula gracefully around Y + subtle X tilt
        const yaw = dx * 0.0085;
        const pitch = dy * 0.0045;
        _rotQuat.setFromEuler(new THREE.Euler(pitch, yaw, -dx * 0.0025));
        m.quat.premultiply(_rotQuat).normalize();
        m.angVel.set(pitch * 10, yaw * 14, 0);
        m.phase += Math.abs(dx) * 0.025;

        this.sunriseSpinAccum += Math.hypot(dx, dy);
        if (this.sunriseSpinAccum > 85 && this.sunriseState === 'idle') {
          this.triggerSunriseReveal();
        }
      } else {
        // Tactile trackball-style rolling in place for Wave, Sakura, etc.
        _rotQuat.setFromEuler(new THREE.Euler(rx, dx * 0.004, rz));
        m.quat.premultiply(_rotQuat).normalize();
        m.angVel.set(rx * 16, dx * 0.05, rz * 16);
        m.phase += Math.hypot(dx, dy) * 0.028;

        // Also slightly shift the light specular highlight on Wave marble during drag!
        if (m.id === 'wave') {
          const cur = m.customLightDir || new THREE.Vector3(-0.48, 0.78, -0.4).normalize();
          const ang = Math.atan2(cur.z, cur.x) + dx * 0.006;
          m.customLightDir = new THREE.Vector3(
            Math.cos(ang) * 0.65,
            0.76,
            Math.sin(ang) * 0.65
          ).normalize();
        }
      }

      this.rollSpeedVisual = Math.min(1, this.rollSpeedVisual + Math.hypot(dx, dy) * 0.025);
      this._updateRingCursor(e.clientX, e.clientY, true, true);
    } else if (pState.action === 'orbit-light' && this.focusedMarble) {
      const pt = new THREE.Vector3();
      if (this._raycastTable(e.clientX, e.clientY, pt)) {
        this._updateButterflyLightFromPoint(pt);
      }
      this._updateRingCursor(e.clientX, e.clientY, true, true);
    }
  }

  _updateButterflyLightFromPoint(pt) {
    const bf = this.marbles.find((m) => m.id === 'butterfly');
    if (!bf) return;
    const vx = pt.x - bf.pos.x;
    const vz = pt.z - bf.pos.z;
    if (Math.hypot(vx, vz) < 0.08) return;
    this.goldenAngle = Math.atan2(vz, vx);
    bf.customLightDir = new THREE.Vector3(
      Math.cos(this.goldenAngle) * 0.72,
      0.69,
      Math.sin(this.goldenAngle) * 0.72
    ).normalize();
  }

  _onPointerUp(e) {
    const pState = this.pointers.get(e.pointerId);
    if (!pState) return;
    this.pointers.delete(e.pointerId);

    if (pState.marble) {
      pState.marble.isGrabbed = false;
    }

    const wasClick = pState.totalMove < 10;

    if (wasClick) {
      if (this.mode === 'overview' && pState.marble) {
        this.focusMarble(pState.marble);
      } else if (this.mode === 'inspect') {
        if (pState.action === 'rotate' && this.focusedMarble) {
          // Clicking Sakura (or any inspected marble!) lifts & bounces it with crisp glass clinks!
          if (this.focusedMarble.id === 'sakura' || this.focusedMarble.id === 'wave') {
            this.physics.bounceMarble(this.focusedMarble, 2.25);
          } else if (this.focusedMarble.id === 'sunrise') {
            this.triggerSunriseReveal();
          }
        } else if (pState.action === 'focus-other' && pState.marble) {
          this.focusMarble(pState.marble);
        } else if (pState.action === 'bg-click') {
          this.setOverview();
        }
      } else if (this.mode === 'pair') {
        if (pState.action === 'bg-click') {
          this.setOverview();
        } else if (pState.action === 'focus-other' && pState.marble) {
          this.focusMarble(pState.marble);
        }
      }
    }

    if (this.pointers.size === 0) {
      this.canvas.classList.remove('is-dragging');
      this.butterflyOrbiting = false;
      this._updateRingCursor(e.clientX, e.clientY, false, false);
    }
  }

  /**
   * Per-frame update for Golden Hour focus, Ad astra focus, Sunrise poem dissolve, and rolling audio.
   */
  update(dt) {
    // 1. Update Golden Hour optical caustic focus when light shines from upper-right through Butterfly!
    // In XZ coordinates: top-right is x > 0, z < 0 -> angle around -PI/4 (-0.78 rad)
    let goldenTarget = 0;
    const bf = this.marbles.find((m) => m.id === 'butterfly');
    if (this.mode === 'inspect' && this.focusedMarble === bf && bf.customLightDir) {
      // Shortest angular distance to sweet spot (-0.82 rad, ~1:30 o'clock matching bf_142.png & butterfly_golden.png!)
      const sweetAngle = -0.82;
      let diff = this.goldenAngle - sweetAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      goldenTarget = THREE.MathUtils.smoothstep(1.15 - Math.abs(diff), 0.0, 0.72);
    }
    this.goldenFocus = THREE.MathUtils.lerp(this.goldenFocus, goldenTarget, Math.min(1, dt * 3.4));
    if (bf && bf.interior.setGoldenFocus) {
      bf.interior.setGoldenFocus(this.goldenFocus);
    }
    if (this.goldenFocus > 0.72 && !this.goldenPlayedChime) {
      this.goldenPlayedChime = true;
      this.audio.playRevealShimmer('golden');
    } else if (this.goldenFocus < 0.2) {
      this.goldenPlayedChime = false;
    }

    // 2. Update "Ad astra" constellation caustic focus when Snowflake & Moon touch!
    const adAstraTarget = this.physics.pairDocked ? 1.0 : 0.0;
    this.adAstraFocus = THREE.MathUtils.lerp(
      this.adAstraFocus,
      adAstraTarget,
      Math.min(1, dt * (adAstraTarget > this.adAstraFocus ? 2.4 : 4.2))
    );
    const snow = this.marbles.find((m) => m.id === 'snowflake');
    const moon = this.marbles.find((m) => m.id === 'moon');
    if (snow && snow.interior.setPairActive) snow.interior.setPairActive(this.adAstraFocus);
    if (moon && moon.interior.setPairActive) moon.interior.setPairActive(this.adAstraFocus);

    // 3. Update Sunrise inside-sphere poem reveal -> hold -> smoky mist dissolve!
    const sunrise = this.marbles.find((m) => m.id === 'sunrise');
    if (this.sunriseState === 'reveal') {
      this.sunriseTimer += dt;
      this.sunriseReveal = THREE.MathUtils.clamp(this.sunriseTimer / 1.15, 0, 1);
      this.sunriseGlow = this.sunriseReveal;
      if (this.sunriseTimer >= 1.15) {
        this.sunriseState = 'hold';
        this.sunriseTimer = 0;
      }
    } else if (this.sunriseState === 'hold') {
      this.sunriseTimer += dt;
      this.sunriseReveal = 1;
      this.sunriseGlow = 1;
      if (this.sunriseTimer >= 2.8) {
        this.sunriseState = 'dissolve';
        this.sunriseTimer = 0;
      }
    } else if (this.sunriseState === 'dissolve') {
      this.sunriseTimer += dt;
      this.sunriseDissolve = THREE.MathUtils.clamp(this.sunriseTimer / 1.85, 0, 1);
      this.sunriseGlow = 1 - this.sunriseDissolve;
      if (this.sunriseTimer >= 1.85) {
        this.sunriseState = 'idle';
        this.sunriseTimer = 0;
        this.sunriseReveal = 0;
        this.sunriseDissolve = 0;
        this.sunriseGlow = 0;
        this.sunriseSpinAccum = 0;
      }
    } else {
      this.sunriseReveal = THREE.MathUtils.lerp(this.sunriseReveal, 0, dt * 4);
      this.sunriseGlow = THREE.MathUtils.lerp(this.sunriseGlow, 0, dt * 3);
    }

    if (sunrise && sunrise.interior.setSunriseState) {
      sunrise.interior.setSunriseState({
        reveal: this.sunriseReveal,
        dissolve: this.sunriseDissolve,
        glow: this.sunriseGlow,
      });
    }

    // 4. Rolling glass friction audio decay
    this.rollSpeedVisual *= Math.exp(-dt * 8.0);
    this.audio.updateRoll(this.rollSpeedVisual);

    // 5. Smooth hover glow on outer glass shell
    for (const m of this.marbles) {
      const targetHover = this.hoveredMarble === m ? 1.0 : 0.0;
      m.hover = THREE.MathUtils.lerp(m.hover, targetHover, Math.min(1, dt * 8));
      m.outerGlassMat.uniforms.uHoverBoost.value = m.hover;
    }
  }
}
