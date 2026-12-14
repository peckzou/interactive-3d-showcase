import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { srgb = true, repeat = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.anisotropy = 8;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

/**
 * Impasto oil-painted brushstroke texture for the curling ocean wave ribbons.
 */
export function createWaveBrushTexture() {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Vertical gradient from deep indigo-teal trough -> cerulean -> turquoise -> luminous seafoam crest
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, 'rgba(240, 252, 250, 0.96)');
  grad.addColorStop(0.16, 'rgba(155, 224, 218, 0.95)');
  grad.addColorStop(0.38, 'rgba(54, 152, 168, 0.95)');
  grad.addColorStop(0.65, 'rgba(26, 98, 128, 0.96)');
  grad.addColorStop(0.85, 'rgba(42, 124, 146, 0.92)');
  grad.addColorStop(1.0, 'rgba(182, 228, 232, 0.72)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Flowing painterly oil-brush striations along U
  const palettes = [
    'rgba(248, 255, 253, 0.42)',
    'rgba(164, 232, 224, 0.38)',
    'rgba(32, 118, 142, 0.45)',
    'rgba(16, 68, 98, 0.42)',
    'rgba(88, 186, 194, 0.38)',
    'rgba(218, 182, 108, 0.24)', // subtle golden glint echoing the origami boat
  ];

  for (let i = 0; i < 160; i++) {
    const y0 = Math.random() * h;
    const thickness = 2 + Math.random() * 11;
    ctx.strokeStyle = palettes[Math.floor(Math.random() * palettes.length)];
    ctx.lineWidth = thickness;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const waveAmp = 8 + Math.random() * 18;
    const phase = Math.random() * Math.PI * 2;
    ctx.moveTo(0, y0);
    for (let x = 0; x <= w; x += 32) {
      const y = y0 + Math.sin((x / w) * Math.PI * 2.5 + phase) * waveAmp;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Soft alpha feathering at tip ends so ribbons blend organically
  ctx.globalCompositeOperation = 'destination-in';
  const alphaGrad = ctx.createLinearGradient(0, 0, w, 0);
  alphaGrad.addColorStop(0.0, 'rgba(0,0,0,0.0)');
  alphaGrad.addColorStop(0.08, 'rgba(0,0,0,0.92)');
  alphaGrad.addColorStop(0.88, 'rgba(0,0,0,0.96)');
  alphaGrad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = alphaGrad;
  ctx.fillRect(0, 0, w, h);

  return toTexture(c);
}

/**
 * Translucent botanical watercolor cherry-blossom petal texture with subtle tip notch.
 */
export function createSakuraPetalTexture() {
  const s = 512;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(s / 2, s * 0.88);

  // Heart-notched sakura petal silhouette
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-s * 0.28, -s * 0.18, -s * 0.38, -s * 0.56, -s * 0.14, -s * 0.78);
  ctx.quadraticCurveTo(-s * 0.04, -s * 0.82, 0, -s * 0.71);
  ctx.quadraticCurveTo(s * 0.04, -s * 0.82, s * 0.14, -s * 0.78);
  ctx.bezierCurveTo(s * 0.38, -s * 0.56, s * 0.28, -s * 0.18, 0, 0);
  ctx.closePath();

  const grad = ctx.createRadialGradient(0, -s * 0.08, s * 0.02, 0, -s * 0.42, s * 0.65);
  grad.addColorStop(0.0, 'rgba(196, 68, 92, 0.96)');
  grad.addColorStop(0.24, 'rgba(226, 118, 138, 0.90)');
  grad.addColorStop(0.56, 'rgba(244, 178, 192, 0.82)');
  grad.addColorStop(0.84, 'rgba(252, 224, 232, 0.72)');
  grad.addColorStop(1.0, 'rgba(255, 244, 247, 0.52)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Delicate translucent pink petal veins
  ctx.clip();
  for (let i = -5; i <= 5; i++) {
    ctx.strokeStyle = 'rgba(205, 86, 108, 0.16)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(i * 18, -s * 0.35, i * 34, -s * 0.78);
    ctx.stroke();
  }
  ctx.restore();

  return toTexture(c);
}

/**
 * Spring-green cherry leaf texture.
 */
export function createSakuraLeafTexture() {
  const w = 256;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  ctx.save();
  ctx.translate(w / 2, h * 0.94);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-w * 0.46, -h * 0.22, -w * 0.44, -h * 0.64, 0, -h * 0.88);
  ctx.bezierCurveTo(w * 0.44, -h * 0.64, w * 0.46, -h * 0.22, 0, 0);
  ctx.closePath();

  const grad = ctx.createLinearGradient(-w * 0.3, 0, w * 0.3, -h * 0.88);
  grad.addColorStop(0.0, 'rgba(84, 134, 62, 0.96)');
  grad.addColorStop(0.55, 'rgba(128, 176, 86, 0.94)');
  grad.addColorStop(1.0, 'rgba(168, 206, 112, 0.9)');
  ctx.fillStyle = grad;
  ctx.fill();

  // Midrib & fine veins
  ctx.clip();
  ctx.strokeStyle = 'rgba(222, 240, 186, 0.55)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -h * 0.84);
  ctx.stroke();

  ctx.lineWidth = 1.6;
  ctx.strokeStyle = 'rgba(210, 232, 168, 0.35)';
  for (let i = 1; i <= 7; i++) {
    const y = -h * (i * 0.105);
    const span = Math.sin((i / 8) * Math.PI) * w * 0.36;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(-span * 0.5, y - 16, -span, y - 34);
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(span * 0.5, y - 16, span, y - 34);
    ctx.stroke();
  }
  ctx.restore();

  return toTexture(c);
}

/**
 * High-resolution translucent amber monarch butterfly wing pair (single side: right wing).
 * Left wing mirrors UV or scale.x = -1.
 */
export function createButterflyWingTexture() {
  const w = 768;
  const h = 768;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Helper to draw wing with dark border, translucent golden interior, veins & white marginal dots
  const drawForewing = () => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(46, 378);
    ctx.bezierCurveTo(125, 228, 355, 78, 560, 62);
    ctx.bezierCurveTo(645, 58, 692, 108, 678, 198);
    ctx.bezierCurveTo(660, 305, 558, 392, 402, 412);
    ctx.bezierCurveTo(255, 430, 130, 412, 46, 378);
    ctx.closePath();

    // Rich dark espresso base frame
    ctx.fillStyle = '#291a10';
    ctx.fill();

    // Inner amber translucent membrane
    ctx.save();
    ctx.clip();
    const grad = ctx.createRadialGradient(140, 350, 25, 360, 240, 480);
    grad.addColorStop(0.0, 'rgba(92, 58, 28, 0.94)');
    grad.addColorStop(0.28, 'rgba(182, 136, 72, 0.88)');
    grad.addColorStop(0.64, 'rgba(222, 182, 118, 0.82)');
    grad.addColorStop(0.84, 'rgba(176, 128, 72, 0.85)');
    grad.addColorStop(0.95, 'rgba(42, 26, 14, 0.96)');

    ctx.beginPath();
    ctx.moveTo(64, 374);
    ctx.bezierCurveTo(148, 248, 360, 118, 534, 104);
    ctx.bezierCurveTo(604, 100, 636, 138, 624, 206);
    ctx.bezierCurveTo(606, 294, 514, 366, 382, 384);
    ctx.bezierCurveTo(250, 400, 138, 394, 64, 374);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Dark expressive radiating wing veins
    const veins = [
      [80, 360, 310, 210, 565, 115],
      [85, 365, 345, 242, 626, 165],
      [90, 372, 365, 282, 628, 232],
      [92, 376, 355, 324, 592, 296],
      [92, 380, 330, 354, 526, 352],
      [92, 382, 280, 382, 438, 388],
    ];
    ctx.strokeStyle = 'rgba(38, 22, 12, 0.88)';
    ctx.lineCap = 'round';
    for (const v of veins) {
      ctx.lineWidth = 6.5;
      ctx.beginPath();
      ctx.moveTo(v[0], v[1]);
      ctx.quadraticCurveTo(v[2], v[3], v[4], v[5]);
      ctx.stroke();
    }

    // Discal cell cross-vein
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(318, 218);
    ctx.quadraticCurveTo(372, 258, 352, 326);
    ctx.stroke();

    // Subtle warm sunlight sheen over golden wing cells
    const sheen = ctx.createLinearGradient(160, 140, 520, 340);
    sheen.addColorStop(0, 'rgba(255, 244, 214, 0.24)');
    sheen.addColorStop(0.5, 'rgba(255, 232, 178, 0.05)');
    sheen.addColorStop(1, 'rgba(255, 244, 214, 0.18)');
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, w, h);

    // Delicate pearl-white dotted spots curving along the outer dark rim!
    const dots = [
      [576, 86, 7],
      [608, 96, 7.5],
      [636, 116, 7],
      [654, 145, 7],
      [658, 178, 6.5],
      [648, 212, 6.5],
      [632, 246, 6],
      [610, 278, 6],
      [582, 308, 5.5],
      [550, 334, 5.5],
      [514, 358, 5],
      [476, 378, 4.8],
      // Secondary inner micro-dots near tip
      [548, 108, 4.8],
      [584, 128, 4.8],
      [612, 160, 4.5],
      [618, 196, 4.2],
    ];
    for (const [dx, dy, r] of dots) {
      ctx.fillStyle = 'rgba(255, 247, 234, 0.88)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, r, r * 0.72, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  };

  const drawHindwing = () => {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(48, 392);
    ctx.bezierCurveTo(185, 390, 372, 412, 456, 476);
    ctx.bezierCurveTo(518, 526, 514, 622, 438, 672);
    ctx.bezierCurveTo(350, 728, 198, 704, 114, 594);
    ctx.bezierCurveTo(68, 534, 48, 456, 48, 392);
    ctx.closePath();

    ctx.fillStyle = '#291a10';
    ctx.fill();

    ctx.save();
    ctx.clip();
    const grad = ctx.createRadialGradient(130, 430, 20, 260, 540, 340);
    grad.addColorStop(0.0, 'rgba(84, 52, 24, 0.94)');
    grad.addColorStop(0.32, 'rgba(176, 128, 68, 0.88)');
    grad.addColorStop(0.68, 'rgba(218, 176, 114, 0.82)');
    grad.addColorStop(0.88, 'rgba(162, 114, 62, 0.84)');
    grad.addColorStop(1.0, 'rgba(38, 22, 12, 0.96)');

    ctx.beginPath();
    ctx.moveTo(64, 408);
    ctx.bezierCurveTo(182, 412, 348, 434, 416, 486);
    ctx.bezierCurveTo(466, 526, 460, 598, 398, 636);
    ctx.bezierCurveTo(324, 680, 202, 658, 134, 570);
    ctx.bezierCurveTo(92, 516, 70, 458, 64, 408);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Hindwing radiating veins
    const veins = [
      [78, 412, 250, 444, 432, 496],
      [78, 420, 255, 486, 446, 558],
      [78, 428, 242, 528, 418, 624],
      [78, 434, 208, 560, 352, 668],
      [76, 438, 162, 568, 266, 668],
      [74, 442, 120, 548, 174, 632],
    ];
    ctx.strokeStyle = 'rgba(38, 22, 12, 0.88)';
    ctx.lineCap = 'round';
    for (const v of veins) {
      ctx.lineWidth = 6.0;
      ctx.beginPath();
      ctx.moveTo(v[0], v[1]);
      ctx.quadraticCurveTo(v[2], v[3], v[4], v[5]);
      ctx.stroke();
    }

    // Pearl-white marginal dots along scalloped hindwing curve
    const hDots = [
      [458, 502, 5.5],
      [476, 536, 6.2],
      [478, 574, 6.5],
      [464, 612, 6.5],
      [438, 644, 6.5],
      [402, 668, 6.5],
      [360, 684, 6.5],
      [316, 688, 6.2],
      [272, 682, 6.0],
      [228, 666, 5.8],
      [188, 644, 5.5],
      [152, 614, 5.2],
      // Second faint row
      [438, 558, 4.0],
      [428, 594, 4.0],
      [402, 626, 4.0],
      [366, 650, 4.0],
      [322, 660, 4.0],
      [274, 656, 3.8],
    ];
    for (const [dx, dy, r] of hDots) {
      ctx.fillStyle = 'rgba(255, 246, 232, 0.88)';
      ctx.beginPath();
      ctx.arc(dx, dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  };

  drawHindwing();
  drawForewing();
  return toTexture(c);
}

/**
 * Tactile lunar crater & maria albedo texture for the 3D Crescent Moon marble.
 */
export function createMoonSurfaceTexture() {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Warm ivory-pearl lunar highlands base
  ctx.fillStyle = '#f2ead8';
  ctx.fillRect(0, 0, w, h);

  // Broad lunar maria patches (muted warm taupe/slate-gray)
  for (let i = 0; i < 48; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 12 + Math.random() * 44;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, 'rgba(154, 145, 134, 0.28)');
    g.addColorStop(0.65, 'rgba(176, 166, 152, 0.14)');
    g.addColorStop(1, 'rgba(176, 166, 152, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp subtle lunar craters with highlight rim
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 2 + Math.random() * 11;
    ctx.fillStyle = 'rgba(132, 124, 114, 0.24)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 250, 240, 0.35)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.arc(x - r * 0.14, y - r * 0.14, r * 0.85, 0, Math.PI * 2);
    ctx.stroke();
  }

  return toTexture(c);
}

/**
 * Silky volumetric twilight cloud & golden sunrise streak texture for the Sunrise marble.
 */
export function createSunriseCloudTexture({ golden = false } = {}) {
  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Layered soft silky mist strokes
  for (let i = 0; i < 45; i++) {
    const y = h * (0.28 + (Math.random() - 0.5) * 0.42);
    const amp = 12 + Math.random() * 24;
    const phase = Math.random() * Math.PI * 2;
    ctx.lineWidth = 6 + Math.random() * 22;
    ctx.lineCap = 'round';
    ctx.strokeStyle = golden
      ? `rgba(${235 + Math.floor(Math.random() * 20)}, ${168 + Math.floor(Math.random() * 44)}, ${92 + Math.floor(Math.random() * 38)}, ${0.06 + Math.random() * 0.11})`
      : `rgba(${196 + Math.floor(Math.random() * 48)}, ${218 + Math.floor(Math.random() * 34)}, 255, ${0.05 + Math.random() * 0.11})`;
    ctx.beginPath();
    ctx.moveTo(w * 0.06, y);
    for (let x = w * 0.06; x <= w * 0.94; x += 24) {
      const t = (x - w * 0.06) / (w * 0.88);
      const yy = y + Math.sin(t * Math.PI * 2.2 + phase) * amp;
      ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Soft elliptical mask so edges vanish completely into glass
  ctx.globalCompositeOperation = 'destination-in';
  const mask = ctx.createRadialGradient(w / 2, h / 2, w * 0.05, w / 2, h / 2, w * 0.48);
  mask.addColorStop(0.0, 'rgba(0,0,0,1)');
  mask.addColorStop(0.55, 'rgba(0,0,0,0.82)');
  mask.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = mask;
  ctx.fillRect(0, 0, w, h);

  return toTexture(c);
}

/**
 * Crisp 4-pointed gleaming morning star flare texture.
 */
export function createStarFlareTexture() {
  const s = 256;
  const c = makeCanvas(s, s);
  const ctx = c.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  // Soft spherical glow (delicate pinpoint core, no oversized foggy blob)
  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, s * 0.30);
  glow.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  glow.addColorStop(0.14, 'rgba(232, 242, 255, 0.78)');
  glow.addColorStop(0.42, 'rgba(182, 208, 255, 0.18)');
  glow.addColorStop(1.0, 'rgba(182, 208, 255, 0.0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, s, s);

  // Razor-sharp 4-point cross spikes
  const drawSpike = (rx, ry) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry, rx, 0);
    ctx.quadraticCurveTo(0, ry, -rx, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
    ctx.fill();
    ctx.restore();
  };
  drawSpike(s * 0.44, s * 0.018);
  drawSpike(s * 0.018, s * 0.48);

  return toTexture(c);
}

/**
 * Helper to draw a dainty 4-pointed star at (x, y)
 */
function drawFourPointStar(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.16, -r * 0.16, r, 0);
  ctx.quadraticCurveTo(r * 0.16, r * 0.16, 0, r);
  ctx.quadraticCurveTo(-r * 0.16, r * 0.16, -r, 0);
  ctx.quadraticCurveTo(-r * 0.16, -r * 0.16, 0, -r);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * "Golden Hour" projected caustic illustration for the Butterfly marble.
 * Matches butterfly_golden.png: double-outlined butterfly crest, dotted gold arcs + stars,
 * warm ambient wash, and calligraphic golden "Golden Hour".
 */
export function createGoldenHourTexture() {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const cx = w / 2;

  // Soft warm amber sunlit caustic glow behind the motif
  const wash = ctx.createRadialGradient(cx, h * 0.52, 20, cx, h * 0.52, w * 0.42);
  wash.addColorStop(0.0, 'rgba(255, 224, 152, 0.28)');
  wash.addColorStop(0.55, 'rgba(252, 214, 134, 0.12)');
  wash.addColorStop(1.0, 'rgba(252, 214, 134, 0.0)');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, w, h);

  // Delicate double-contour golden butterfly line-art motif (top center)
  const drawHalfCrest = (dir) => {
    ctx.save();
    ctx.translate(cx, 186);
    ctx.scale(dir, 1);

    // Outer wing outline
    ctx.strokeStyle = 'rgba(182, 114, 28, 0.90)';
    ctx.lineWidth = 3.2;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.bezierCurveTo(18, -32, 68, -76, 132, -88);
    ctx.bezierCurveTo(126, -34, 96, 10, 62, 28);
    ctx.bezierCurveTo(64, 56, 44, 72, 24, 62);
    ctx.bezierCurveTo(10, 54, 4, 34, 0, 12);
    ctx.stroke();

    // Inner delicate nested wing vein contour lines
    ctx.strokeStyle = 'rgba(204, 142, 54, 0.56)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(14, -4);
    ctx.bezierCurveTo(42, -38, 78, -62, 114, -68);
    ctx.bezierCurveTo(104, -30, 82, 0, 54, 16);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(28, -2);
    ctx.bezierCurveTo(54, -24, 76, -42, 98, -46);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(18, 22);
    ctx.bezierCurveTo(42, 34, 48, 52, 28, 54);
    ctx.stroke();

    // Dotted graceful arc sweeping outwards from wingtip with 4-point golden stars
    const dotCount = 11;
    for (let i = 1; i <= dotCount; i++) {
      const t = i / dotCount;
      const x = 142 + t * 195;
      const y = -86 + Math.sin(t * Math.PI) * 38 + t * 24;
      if (i === 6) {
        drawFourPointStar(ctx, x, y, 16, 'rgba(188, 116, 26, 0.92)');
        drawFourPointStar(ctx, x, y, 8, 'rgba(255, 224, 148, 0.85)');
      } else {
        ctx.fillStyle = `rgba(192, 126, 42, ${0.72 - t * 0.35})`;
        ctx.beginPath();
        ctx.arc(x, y, 2.3 + (1 - t) * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Outer distant tiny diamond sparkle
    drawFourPointStar(ctx, 366, 22, 8.5, 'rgba(186, 118, 32, 0.82)');
    ctx.restore();
  };

  drawHalfCrest(1);
  drawHalfCrest(-1);

  // Calligraphic "Golden Hour" typography with subtle warm amber caustic glow
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(232, 162, 56, 0.55)';
  ctx.shadowBlur = 14;
  ctx.font = 'italic 600 94px "Playfair Display", "Cormorant Garamond", "Snell Roundhand", Georgia, serif';

  const txtGrad = ctx.createLinearGradient(cx - 260, 310, cx + 260, 395);
  txtGrad.addColorStop(0.0, '#b56e12');
  txtGrad.addColorStop(0.35, '#d68c20');
  txtGrad.addColorStop(0.65, '#b86d10');
  txtGrad.addColorStop(1.0, '#ce841c');
  ctx.fillStyle = txtGrad;
  ctx.fillText('Golden Hour', cx, 355);
  ctx.restore();

  return toTexture(c);
}

/**
 * "Ad astra" projected constellation caustic illustration for the Snowflake + Moon pair.
 * Matches adastra.png: jagged constellation crown with blue 4-pt stars & scattered stardust,
 * intersecting bottom orbital curves, and sapphire italic serif "Ad astra".
 */
export function createAdAstraTexture() {
  const w = 1280;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const cx = w / 2;

  // Soft icy-periwinkle sunlit mist beneath both marbles
  const mist = ctx.createRadialGradient(cx, h * 0.52, 30, cx, h * 0.52, w * 0.42);
  mist.addColorStop(0.0, 'rgba(164, 206, 238, 0.24)');
  mist.addColorStop(0.6, 'rgba(176, 198, 236, 0.10)');
  mist.addColorStop(1.0, 'rgba(176, 198, 236, 0.0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, 0, w, h);

  // Constellation crown vertices (exact wavy peak silhouette from adastra.png!)
  const nodes = [
    { x: 168, y: 292, big: false, star: 11 },
    { x: 262, y: 174, big: true, star: 20 },
    { x: 334, y: 222, big: false, star: 9 },
    { x: 438, y: 142, big: false, star: 11 },
    { x: 516, y: 174, big: false, star: 9 },
    { x: 584, y: 110, big: true, star: 22 },
    { x: 662, y: 162, big: false, star: 9 },
    { x: 734, y: 128, big: false, star: 11 },
    { x: 822, y: 196, big: false, star: 9 },
    { x: 924, y: 144, big: true, star: 21 },
    { x: 1018, y: 204, big: false, star: 9 },
    { x: 1102, y: 148, big: false, star: 10 },
    { x: 1144, y: 264, big: false, star: 11 },
  ];

  // Hairline constellation lines
  ctx.save();
  ctx.strokeStyle = 'rgba(72, 118, 166, 0.48)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  nodes.forEach((n, idx) => {
    if (idx === 0) ctx.moveTo(n.x, n.y);
    else ctx.lineTo(n.x, n.y);
  });
  ctx.stroke();

  // Two graceful intersecting bottom orbital sweep arcs cradling "Ad astra"
  ctx.strokeStyle = 'rgba(122, 148, 178, 0.46)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(156, 266);
  ctx.quadraticCurveTo(560, 442, 1146, 294);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(132, 156, 184, 0.36)';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(164, 344);
  ctx.quadraticCurveTo(680, 456, 1164, 248);
  ctx.stroke();

  // Draw glowing blue diamond stars at each constellation node
  for (const n of nodes) {
    if (n.big) {
      const g = ctx.createRadialGradient(n.x, n.y, 1, n.x, n.y, n.star * 1.35);
      g.addColorStop(0, 'rgba(76, 134, 198, 0.55)');
      g.addColorStop(1, 'rgba(76, 134, 198, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.star * 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
    drawFourPointStar(ctx, n.x, n.y, n.star, n.big ? 'rgba(38, 86, 142, 0.92)' : 'rgba(64, 114, 168, 0.78)');
    drawFourPointStar(ctx, n.x, n.y, n.star * 0.42, 'rgba(232, 246, 255, 0.95)');
  }

  // Scattered celestial micro-star dots hovering above & near the constellation
  const dust = [
    [222, 148, 2.5], [306, 138, 3.0], [382, 112, 2.2], [472, 102, 2.8],
    [546, 86, 2.4], [628, 76, 3.2], [696, 98, 2.2], [786, 94, 2.8],
    [872, 118, 2.4], [978, 106, 2.8], [1054, 126, 2.5], [398, 194, 2.2],
    [624, 188, 2.0], [866, 212, 2.2], [298, 252, 2.0], [1028, 248, 2.2],
  ];
  for (const [x, y, r] of dust) {
    ctx.fillStyle = 'rgba(54, 98, 152, 0.62)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Elegant italic sapphire "Ad astra" typography
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(92, 142, 202, 0.35)';
  ctx.shadowBlur = 12;
  ctx.font = 'italic 500 106px "Playfair Display", "Cormorant Garamond", "Snell Roundhand", Georgia, serif';

  const txtGrad = ctx.createLinearGradient(cx - 240, 240, cx + 240, 340);
  txtGrad.addColorStop(0.0, '#244b7a');
  txtGrad.addColorStop(0.5, '#336298');
  txtGrad.addColorStop(1.0, '#1f4470');
  ctx.fillStyle = txtGrad;
  ctx.fillText('Ad astra', cx, 304);
  ctx.restore();

  return toTexture(c);
}

/**
 * Inside-sphere luminous white poetry texture for the Twilight Sunrise marble.
 * Matches sunrise_text.png:
 *   "You fell asleep."
 *   "I saved the sunrise for you."
 */
export function createSunrisePoemTexture() {
  const w = 1024;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const cx = w / 2;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.shadowColor = 'rgba(186, 214, 255, 0.65)';
  ctx.shadowBlur = 16;
  ctx.font = '400 58px "EB Garamond", "Cormorant Garamond", Baskerville, Georgia, serif';

  ctx.fillText('You fell asleep.', cx, h * 0.42);
  ctx.fillText('I saved the sunrise for you.', cx, h * 0.59);
  ctx.restore();

  return toTexture(c);
}
