import * as THREE from 'three';
import { MARBLE_RADIUS } from '../marbles/marbleFactory.js';

const GRAVITY = -34.0;
const BOUNCE_RESTITUTION = 0.44;
const TABLE_FRICTION = 3.2;
const ANG_DAMPING = 4.2;
const UP = new THREE.Vector3(0, 1, 0);

const _tmpAxis = new THREE.Vector3();
const _tmpQuat = new THREE.Quaternion();
const _delta = new THREE.Vector3();
const _normal = new THREE.Vector3();

export class MarblePhysics {
  constructor(marbles, { onBounce, onClink } = {}) {
    this.marbles = marbles;
    this.onBounce = onBounce || (() => {});
    this.onClink = onClink || (() => {});
    this.bounds = { x: 5.5, z: 3.4 };
    this.pairDocked = false;
    this.pairDockCooldown = 0;
  }

  setLayout(isPortrait) {
    this.bounds = isPortrait ? { x: 2.75, z: 4.55 } : { x: 5.6, z: 3.35 };
    for (const m of this.marbles) {
      const [hx, hz] = isPortrait ? m.config.portraitPos : m.config.landscapePos;
      m.homePos.set(hx, 0, hz);
    }
  }

  /**
   * Triggers the iconic staggered opening drop-in choreography from above the studio table.
   */
  triggerDropIn(isPortrait) {
    this.setLayout(isPortrait);
    this.pairDocked = false;

    for (const m of this.marbles) {
      m.pos.set(m.homePos.x, 10.2 + m.config.dropOrder * 0.45, m.homePos.z);
      m.vel.set((Math.random() - 0.5) * 0.28, -1.5, (Math.random() - 0.5) * 0.28);
      m.angVel.set((Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 2.4);
      m.quat.setFromEuler(
        new THREE.Euler(
          (Math.random() - 0.5) * 0.7,
          (Math.random() - 0.5) * 0.5,
          (Math.random() - 0.5) * 0.7
        )
      );
      m.dropDelay = m.config.dropOrder * 0.32 + 0.05;
      m.isDroppedIn = false;
      m.isGrabbed = false;
      m.customLightDir = null;
    }
  }

  /**
   * Lifts and drops a marble so it bounces cleanly on the tabletop (Sakura interaction!).
   */
  bounceMarble(marble, liftHeight = 2.35) {
    marble.pos.y = Math.max(marble.pos.y, 0.05);
    // Launch smoothly upward so it visibly floats up (shadow recedes & softens) before falling & clinking!
    const vUp = Math.sqrt(2 * Math.abs(GRAVITY) * liftHeight) * 0.72;
    marble.vel.y = vUp;
    marble.angVel.x += (Math.random() - 0.5) * 2.2;
    marble.angVel.z += (Math.random() - 0.5) * 2.2;
  }

  step(dt, { focusedMarbleId = null, pairMode = false } = {}) {
    const stepDt = Math.min(dt, 0.033);
    if (this.pairDockCooldown > 0) this.pairDockCooldown = Math.max(0, this.pairDockCooldown - stepDt);

    for (const m of this.marbles) {
      // Staggered wait before drop begins
      if (m.dropDelay > 0) {
        m.dropDelay -= stepDt;
        m.root.visible = false;
        m.shadowMesh.visible = false;
        continue;
      }
      m.root.visible = true;
      m.shadowMesh.visible = true;

      if (m.isGrabbed) {
        // Grabbed marbles are driven directly by controller; only apply gentle spin damping
        m.angVel.multiplyScalar(Math.exp(-ANG_DAMPING * 1.4 * stepDt));
        this._applyAngularVelocity(m, stepDt);
        continue;
      }

      // Vertical gravity & realistic glass bounce on y = 0
      if (m.pos.y > 0 || m.vel.y > 0) {
        m.vel.y += GRAVITY * stepDt;
        m.pos.y += m.vel.y * stepDt;

        if (m.pos.y <= 0) {
          m.pos.y = 0;
          const impactSpeed = Math.abs(m.vel.y);
          if (impactSpeed > 0.65) {
            m.vel.y = impactSpeed * BOUNCE_RESTITUTION;
            // Subtle organic tumble deflection on bounce
            m.vel.x *= 0.86;
            m.vel.z *= 0.86;
            m.angVel.x += (Math.random() - 0.5) * impactSpeed * 0.14;
            m.angVel.z += (Math.random() - 0.5) * impactSpeed * 0.14;
            const normIntensity = THREE.MathUtils.clamp(impactSpeed / 18.0, 0.08, 1.0);
            this.onBounce(m, normIntensity);
          } else {
            m.vel.y = 0;
            m.isDroppedIn = true;
          }
        }
      }

      // Horizontal motion & rolling without slipping
      const speedXZ = Math.hypot(m.vel.x, m.vel.z);
      if (speedXZ > 0.001) {
        const dx = m.vel.x * stepDt;
        const dz = m.vel.z * stepDt;
        m.pos.x += dx;
        m.pos.z += dz;

        // If resting on table, roll sphere truthfully in direction of travel
        if (m.pos.y < 0.05) {
          const dist = Math.hypot(dx, dz);
          _tmpAxis.set(dz, 0, -dx).normalize();
          _tmpQuat.setFromAxisAngle(_tmpAxis, dist / MARBLE_RADIUS);
          m.quat.premultiply(_tmpQuat).normalize();
          m.phase += dist * 1.4;
        }

        const friction = Math.exp(-TABLE_FRICTION * stepDt);
        m.vel.x *= friction;
        m.vel.z *= friction;
        if (speedXZ < 0.01) {
          m.vel.x = 0;
          m.vel.z = 0;
        }
      }

      // Apply free spin angular velocity (inspect drag inertia)
      if (m.angVel.lengthSq() > 0.0001) {
        this._applyAngularVelocity(m, stepDt);
        m.angVel.multiplyScalar(Math.exp(-ANG_DAMPING * stepDt));
      } else if (m.pos.y === 0 && speedXZ < 0.05 && focusedMarbleId !== m.id) {
        // Gently self-right dioramas to picturesque resting pose when idle in overview
        m.quat.slerp(m.restQuat, Math.min(1, stepDt * 1.65));
      }

      // Soft studio tabletop boundary reflection
      if (Math.abs(m.pos.x) > this.bounds.x) {
        m.pos.x = Math.sign(m.pos.x) * this.bounds.x;
        m.vel.x *= -0.5;
      }
      if (Math.abs(m.pos.z) > this.bounds.z) {
        m.pos.z = Math.sign(m.pos.z) * this.bounds.z;
        m.vel.z *= -0.5;
      }
    }

    // Pairwise marble-marble elastic collisions & glass clinking
    const minDist = MARBLE_RADIUS * 2.02;
    for (let i = 0; i < this.marbles.length; i++) {
      const a = this.marbles[i];
      if (!a.root.visible) continue;
      for (let j = i + 1; j < this.marbles.length; j++) {
        const b = this.marbles[j];
        if (!b.root.visible) continue;

        _delta.subVectors(b.pos, a.pos);
        const dy = Math.abs(_delta.y);
        if (dy > MARBLE_RADIUS * 1.6) continue;

        const distXZ = Math.hypot(_delta.x, _delta.z);
        const isAdAstraPair =
          (a.id === 'snowflake' && b.id === 'moon') || (a.id === 'moon' && b.id === 'snowflake');

        // Gentle magnetic settle when Snowflake & Moon come close!
        if (isAdAstraPair && distXZ < MARBLE_RADIUS * 2.55 && distXZ > minDist * 1.02) {
          if (!a.isGrabbed && !b.isGrabbed && this.pairDockCooldown <= 0) {
            const pull = (MARBLE_RADIUS * 2.55 - distXZ) * 4.5 * stepDt;
            const nx = _delta.x / (distXZ || 1);
            const nz = _delta.z / (distXZ || 1);
            a.vel.x += nx * pull;
            a.vel.z += nz * pull;
            b.vel.x -= nx * pull;
            b.vel.z -= nz * pull;
          }
        }

        if (distXZ < minDist && distXZ > 0.0001) {
          const overlap = minDist - distXZ;
          const nx = _delta.x / distXZ;
          const nz = _delta.z / distXZ;

          // Position separation respecting grabbed state
          if (a.isGrabbed && !b.isGrabbed) {
            b.pos.x += nx * overlap;
            b.pos.z += nz * overlap;
          } else if (b.isGrabbed && !a.isGrabbed) {
            a.pos.x -= nx * overlap;
            a.pos.z -= nz * overlap;
          } else {
            a.pos.x -= nx * overlap * 0.5;
            a.pos.z -= nz * overlap * 0.5;
            b.pos.x += nx * overlap * 0.5;
            b.pos.z += nz * overlap * 0.5;
          }

          // Relative velocity along contact normal
          const rvx = b.vel.x - a.vel.x;
          const rvz = b.vel.z - a.vel.z;
          const relNormal = rvx * nx + rvz * nz;

          if (relNormal < 0 || (isAdAstraPair && !this.pairDocked)) {
            const impact = Math.abs(relNormal);
            // For Snowflake + Moon kiss: soften rebound so they rest harmoniously side-by-side!
            const rest = isAdAstraPair ? 0.16 : 0.65;
            const jImp = -(1 + rest) * Math.min(relNormal, -0.35) * 0.5;

            if (!a.isGrabbed) {
              a.vel.x -= nx * jImp;
              a.vel.z -= nz * jImp;
            }
            if (!b.isGrabbed) {
              b.vel.x += nx * jImp;
              b.vel.z += nz * jImp;
            }

            if (isAdAstraPair) {
              if (!this.pairDocked) {
                this.pairDocked = true;
                this.onClink(a, b, Math.max(0.65, impact / 6), true);
              }
            } else if (impact > 0.35) {
              this.onClink(a, b, THREE.MathUtils.clamp(impact / 7.0, 0.15, 1.0), false);
            }
          }
        }
      }
    }

    // Track whether Snowflake & Moon remain docked side-by-side
    const snow = this.marbles.find((m) => m.id === 'snowflake');
    const moon = this.marbles.find((m) => m.id === 'moon');
    if (snow && moon) {
      const pairDist = Math.hypot(snow.pos.x - moon.pos.x, snow.pos.z - moon.pos.z);
      if (pairDist > MARBLE_RADIUS * 2.75 && this.pairDocked) {
        this.pairDocked = false;
        this.pairDockCooldown = 0.6;
      }
      // Subtle gentle alignment so Snowflake sits gracefully left of Moon when docked
      if (this.pairDocked && !snow.isGrabbed && !moon.isGrabbed && pairMode) {
        const dz = moon.pos.z - snow.pos.z;
        snow.pos.z += dz * stepDt * 1.5;
        moon.pos.z -= dz * stepDt * 1.5;
      }
    }

    // Sync Three.js transforms
    for (const m of this.marbles) {
      m.root.position.set(m.pos.x, m.pos.y + MARBLE_RADIUS, m.pos.z);
      m.rotGroup.quaternion.copy(m.quat);
      m.shadowMesh.position.set(m.pos.x, 0.003, m.pos.z);
      m.shadowMat.uniforms.uHeight.value = m.pos.y;
      m.shadowMat.uniforms.uPhase.value = m.phase;
    }
  }

  _applyAngularVelocity(m, dt) {
    const mag = m.angVel.length();
    if (mag < 0.0001) return;
    _normal.copy(m.angVel).divideScalar(mag);
    _tmpQuat.setFromAxisAngle(_normal, mag * dt);
    m.quat.premultiply(_tmpQuat).normalize();
    m.phase += mag * dt;
  }
}
