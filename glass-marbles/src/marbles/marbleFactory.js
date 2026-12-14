import * as THREE from 'three';
import { createInnerGlassMaterial, createOuterGlassMaterial } from '../shaders/glassShellShader.js';
import { createCausticShadowMaterial } from '../shaders/causticShadowShader.js';
import { createWaveInterior } from './waveMarble.js';
import { createSakuraInterior } from './sakuraMarble.js';
import { createButterflyInterior } from './butterflyMarble.js';
import { createSnowflakeInterior } from './snowflakeMarble.js';
import { createMoonInterior } from './moonMarble.js';
import { createSunriseInterior } from './sunriseMarble.js';

export const MARBLE_RADIUS = 1.0;

/**
 * Optical, physical, acoustic, and layout configuration for all 6 bespoke glass marbles.
 * Tuned frame-by-frame against video1.mp4 (16:9) & video2.mp4 (9:16).
 */
export const MARBLE_CONFIGS = [
  {
    id: 'wave',
    title: 'Ocean Wave & Paper Boat',
    hint: 'Drag to roll the wave & rock the origami boat',
    pitchShift: 1.08,
    dropOrder: 5,
    landscapePos: [-0.88, -1.78],
    portraitPos: [-1.32, -1.55],
    innerGlass: {
      bodyColor: '#effafd',
      rimColor: '#9be0ea',
      bodyOpacity: 0.22,
      centerClarity: 0.78,
      bounceColor: '#e6feff',
      bounceStrength: 0.76,
    },
    outerGlass: {
      tintColor: '#bdecf3',
      rimDarkColor: '#2c4652',
      windowIntensity: 0.94,
      fresnelTintStrength: 0.28,
    },
    caustic: {
      causticColor: '#4cd5e6',
      shadowTint: '#7294a0',
      causticIntensity: 1.24,
    },
    buildInterior: createWaveInterior,
  },
  {
    id: 'sakura',
    title: 'Cherry Blossom',
    hint: 'Click to lift & bounce · Drag to inspect the blossoms',
    pitchShift: 1.14,
    dropOrder: 4,
    landscapePos: [-4.05, -0.32],
    portraitPos: [-1.38, 0.85],
    innerGlass: {
      bodyColor: '#fdf9fb',
      rimColor: '#ecd4de',
      bodyOpacity: 0.16,
      centerClarity: 0.86,
      bounceColor: '#fff2f7',
      bounceStrength: 0.65,
    },
    outerGlass: {
      tintColor: '#f5dde6',
      rimDarkColor: '#484048',
      windowIntensity: 0.90,
      fresnelTintStrength: 0.20,
    },
    caustic: {
      causticColor: '#f2c0d1',
      shadowTint: '#94868e',
      causticIntensity: 0.95,
    },
    buildInterior: createSakuraInterior,
  },
  {
    id: 'butterfly',
    title: 'Golden Hour',
    hint: 'Move cursor around the marble to focus the golden light',
    pitchShift: 1.02,
    dropOrder: 3,
    landscapePos: [-3.76, 2.22],
    portraitPos: [-1.34, 3.22],
    innerGlass: {
      bodyColor: '#fdfcf5',
      rimColor: '#ece0be',
      bodyOpacity: 0.20,
      centerClarity: 0.82,
      bounceColor: '#fff7de',
      bounceStrength: 0.80,
    },
    outerGlass: {
      tintColor: '#f3e8c6',
      rimDarkColor: '#453e32',
      windowIntensity: 0.92,
      fresnelTintStrength: 0.24,
    },
    caustic: {
      causticColor: '#f4ce7c',
      shadowTint: '#918978',
      causticIntensity: 1.12,
    },
    buildInterior: createButterflyInterior,
  },
  {
    id: 'snowflake',
    title: 'Winter Crystal',
    hint: 'Drag Snowflake & Moon together until they clink',
    pitchShift: 1.18,
    dropOrder: 2,
    landscapePos: [1.18, 2.34],
    portraitPos: [0.68, 0.85],
    innerGlass: {
      bodyColor: '#8cd0e0',
      rimColor: '#56aec4',
      bodyOpacity: 0.72,
      centerClarity: 0.14,
      bounceColor: '#dffbff',
      bounceStrength: 0.92,
    },
    outerGlass: {
      tintColor: '#98dce9',
      rimDarkColor: '#254f5e',
      windowIntensity: 0.92,
      fresnelTintStrength: 0.36,
    },
    caustic: {
      causticColor: '#6ad2e6',
      shadowTint: '#6a96a4',
      causticIntensity: 1.22,
    },
    buildInterior: createSnowflakeInterior,
  },
  {
    id: 'moon',
    title: 'Crescent Orbit',
    hint: 'Bring Moon & Snowflake together to awaken "Ad astra"',
    pitchShift: 0.96,
    dropOrder: 1,
    landscapePos: [4.26, 1.02],
    portraitPos: [1.82, 2.75],
    innerGlass: {
      bodyColor: '#8d96cb',
      rimColor: '#6470b4',
      bodyOpacity: 0.76,
      centerClarity: 0.12,
      bounceColor: '#e4e8ff',
      bounceStrength: 0.88,
    },
    outerGlass: {
      tintColor: '#a8b2e6',
      rimDarkColor: '#2e355c',
      windowIntensity: 0.92,
      fresnelTintStrength: 0.38,
    },
    caustic: {
      causticColor: '#9fa8e6',
      shadowTint: '#727a9c',
      causticIntensity: 1.08,
    },
    buildInterior: createMoonInterior,
  },
  {
    id: 'sunrise',
    title: 'Saved Sunrise',
    hint: 'Drag horizontally across the marble to reveal the message',
    pitchShift: 0.90,
    dropOrder: 0,
    landscapePos: [3.22, -1.72],
    portraitPos: [0.58, -3.22],
    innerGlass: {
      bodyColor: '#3d5e9c',
      rimColor: '#223b72',
      bodyOpacity: 0.90,
      centerClarity: 0.06,
      bounceColor: '#c2d8ff',
      bounceStrength: 0.96,
    },
    outerGlass: {
      tintColor: '#769be0',
      rimDarkColor: '#1d2f56',
      windowIntensity: 0.96,
      fresnelTintStrength: 0.42,
    },
    caustic: {
      causticColor: '#6f98eb',
      shadowTint: '#596e94',
      causticIntensity: 1.24,
    },
    buildInterior: createSunriseInterior,
  },
];

export function createGlassMarble(config, sharedGeometries) {
  const root = new THREE.Group();
  root.name = `marble_${config.id}`;

  const rotGroup = new THREE.Group();
  root.add(rotGroup);

  const dioramaMount = new THREE.Group();
  dioramaMount.rotation.x = -Math.PI / 2;
  dioramaMount.scale.setScalar(1.08);
  rotGroup.add(dioramaMount);

  const interior = config.buildInterior();
  dioramaMount.add(interior.group);

  const innerGlassMat = createInnerGlassMaterial(config.innerGlass);
  const innerGlassMesh = new THREE.Mesh(sharedGeometries.innerSphere, innerGlassMat);
  innerGlassMesh.renderOrder = 1;
  root.add(innerGlassMesh);

  const outerGlassMat = createOuterGlassMaterial(config.outerGlass);
  const outerGlassMesh = new THREE.Mesh(sharedGeometries.outerSphere, outerGlassMat);
  outerGlassMesh.renderOrder = 14;
  outerGlassMesh.userData.marbleId = config.id;
  root.add(outerGlassMesh);

  let poemPivot = null;
  if (interior.poemMesh) {
    poemPivot = new THREE.Group();
    poemPivot.add(interior.poemMesh);
    root.add(poemPivot);
  }

  const shadowMat = createCausticShadowMaterial(config.caustic);
  const shadowMesh = new THREE.Mesh(sharedGeometries.shadowPlane, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = 0.003;
  shadowMesh.renderOrder = 0;

  return {
    id: config.id,
    config,
    root,
    rotGroup,
    dioramaMount,
    interior,
    poemPivot,
    innerGlassMat,
    outerGlassMat,
    outerGlassMesh,
    shadowMesh,
    shadowMat,

    pos: new THREE.Vector3(config.landscapePos[0], 0, config.landscapePos[1]),
    homePos: new THREE.Vector3(config.landscapePos[0], 0, config.landscapePos[1]),
    vel: new THREE.Vector3(),
    angVel: new THREE.Vector3(),
    quat: new THREE.Quaternion(),
    restQuat: new THREE.Quaternion(),
    phase: 0,
    hover: 0,
    isGrabbed: false,
    isDroppedIn: false,
    dropDelay: 0,
    customLightDir: null,
  };
}
