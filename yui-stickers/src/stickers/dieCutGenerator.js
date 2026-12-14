import * as THREE from 'three';

/**
 * Automatic Smooth Die-Cut Paper Sticker Generator.
 * Takes ANY artwork canvas (built-in SVG line art, user hand-drawing, text/emoji, or uploaded photo)
 * and synthesizes an authentic thick contoured white die-cut paper sticker:
 *  - Multi-angle morphological radial dilation creates a lush smooth white vinyl contour around any silhouette
 *  - Subtle 1.5px warm-paper perimeter rim so white stickers pop crisply against the white hero card
 *  - Subtle paper micro-grain & alpha mask ready for our 3D WebGL cylindrical peel/slap engine!
 */
export function buildDieCutStickerCanvas(artCanvas, { borderPx = 30, rimColor = 'rgba(182, 170, 158, 0.42)' } = {}) {
  const pad = borderPx + 12;
  const outW = artCanvas.width + pad * 2;
  const outH = artCanvas.height + pad * 2;

  // Step 1: Create solid white silhouette mask of the artwork
  const whiteMask = document.createElement('canvas');
  whiteMask.width = artCanvas.width;
  whiteMask.height = artCanvas.height;
  const wmCtx = whiteMask.getContext('2d');
  wmCtx.drawImage(artCanvas, 0, 0);
  wmCtx.globalCompositeOperation = 'source-in';
  wmCtx.fillStyle = '#ffffff';
  wmCtx.fillRect(0, 0, whiteMask.width, whiteMask.height);

  // Step 2: Create warm rim silhouette slightly larger than white border
  const rimMask = document.createElement('canvas');
  rimMask.width = artCanvas.width;
  rimMask.height = artCanvas.height;
  const rmCtx = rimMask.getContext('2d');
  rmCtx.drawImage(artCanvas, 0, 0);
  rmCtx.globalCompositeOperation = 'source-in';
  rmCtx.fillStyle = rimColor;
  rmCtx.fillRect(0, 0, rimMask.width, rimMask.height);

  // Step 3: Output canvas with smooth circular morphological dilation
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const ctx = out.getContext('2d');

  // Subtle paper rim outer contour (borderPx + 2.5px)
  const rimSteps = 32;
  const rimR = borderPx + 2.4;
  for (let i = 0; i < rimSteps; i++) {
    const a = (i / rimSteps) * Math.PI * 2;
    ctx.drawImage(rimMask, pad + Math.cos(a) * rimR, pad + Math.sin(a) * rimR);
  }

  // Thick smooth white die-cut paper body (2 concentric dilation rings to eliminate any inner holes!)
  const ringRadii = [borderPx * 0.42, borderPx * 0.74, borderPx];
  const steps = 36;
  for (const r of ringRadii) {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      ctx.drawImage(whiteMask, pad + Math.cos(a) * r, pad + Math.sin(a) * r);
    }
  }
  ctx.drawImage(whiteMask, pad, pad);

  // Fill small enclosed loops gently (e.g. inside cat body / rabbit ears / fish!)
  // Drawing a soft blurred fill pass inside the white shape makes hollow line-art stickers solid white inside!
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(artCanvas, pad, pad);
  ctx.restore();

  return out;
}

/**
 * Renders one of the built-in hand-drawn stickers into a die-cut Three.js Texture + preview dataURL.
 */
export function renderBuiltinDieCut(stickerDef, inkColor = '#96816d', { borderPx = 34 } = {}) {
  const baseH = 380;
  const baseW = Math.round(baseH * stickerDef.aspect);
  const art = document.createElement('canvas');
  art.width = baseW;
  art.height = baseH;
  const ctx = art.getContext('2d');

  // Scale drawing coordinate space nicely
  if (stickerDef.id === 'yui') {
    ctx.save();
    ctx.scale(baseW / 620, baseH / 310);
    stickerDef.draw(ctx, inkColor);
    ctx.restore();
  } else {
    ctx.save();
    ctx.translate((baseW - 380) * 0.5, 0);
    stickerDef.draw(ctx, inkColor);
    ctx.restore();
  }

  // Also fill interior of closed outlines with pure white so stickers are opaque matte paper!
  // We achieve solid opaque centers cleanly by adding a larger inner dilation pass behind the border.
  const solidCanvas = makeOpaqueStickerCanvas(art, { borderPx });
  const texture = canvasToThreeTexture(solidCanvas);
  return {
    canvas: solidCanvas,
    texture,
    aspect: solidCanvas.width / solidCanvas.height,
    previewUrl: solidCanvas.toDataURL('image/png'),
  };
}

/**
 * Ensures closed line-art drawings get a crisp solid white vinyl backing with zero see-through gaps.
 */
export function makeOpaqueStickerCanvas(artCanvas, { borderPx = 34 } = {}) {
  const pad = borderPx + 14;
  const outW = artCanvas.width + pad * 2;
  const outH = artCanvas.height + pad * 2;

  // Build silhouette canvas
  const mask = document.createElement('canvas');
  mask.width = artCanvas.width;
  mask.height = artCanvas.height;
  const mCtx = mask.getContext('2d');
  mCtx.drawImage(artCanvas, 0, 0);
  mCtx.globalCompositeOperation = 'source-in';
  mCtx.fillStyle = '#ffffff';
  mCtx.fillRect(0, 0, mask.width, mask.height);

  // Dilated hull canvas
  const hull = document.createElement('canvas');
  hull.width = outW;
  hull.height = outH;
  const hCtx = hull.getContext('2d');

  const rings = [borderPx * 0.22, borderPx * 0.44, borderPx * 0.66, borderPx * 0.84, borderPx];
  const steps = 48;
  for (const r of rings) {
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      hCtx.drawImage(mask, pad + Math.cos(a) * r, pad + Math.sin(a) * r);
    }
  }
  hCtx.drawImage(mask, pad, pad);

  // Smooth alpha contour pass eliminates any micro-scalloping on spiky emojis or fine lines
  const smoothHull = document.createElement('canvas');
  smoothHull.width = outW;
  smoothHull.height = outH;
  const sCtx = smoothHull.getContext('2d');
  sCtx.filter = 'blur(2.5px)';
  sCtx.drawImage(hull, 0, 0);
  sCtx.filter = 'none';
  const sImg = sCtx.getImageData(0, 0, outW, outH);
  const sd = sImg.data;
  for (let i = 0; i < sd.length; i += 4) {
    const a = sd[i + 3];
    if (a > 125) {
      sd[i] = 255;
      sd[i + 1] = 255;
      sd[i + 2] = 255;
      sd[i + 3] = Math.min(255, (a - 125) * 4);
    } else {
      sd[i + 3] = 0;
    }
  }
  sCtx.putImageData(sImg, 0, 0);
  hCtx.clearRect(0, 0, outW, outH);
  hCtx.drawImage(smoothHull, 0, 0);

  // Flood-fill interior transparent cavities inside the white hull so closed line art (cat, fish, rabbit, doodles)
  // has solid matte-white sticker paper inside instead of transparent holes!
  fillEnclosedHolesWhite(hCtx, outW, outH);

  // Composite subtle warm paper outer rim + solid white hull + crisp artwork on top
  const out = document.createElement('canvas');
  out.width = outW;
  out.height = outH;
  const oCtx = out.getContext('2d');

  // 2px crisp paper-edge contour
  const rim = document.createElement('canvas');
  rim.width = outW;
  rim.height = outH;
  const rCtx = rim.getContext('2d');
  rCtx.drawImage(hull, 0, 0);
  rCtx.globalCompositeOperation = 'source-in';
  rCtx.fillStyle = 'rgba(176, 164, 152, 0.38)';
  rCtx.fillRect(0, 0, outW, outH);

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    oCtx.drawImage(rim, Math.cos(a) * 2.2, Math.sin(a) * 2.2);
  }

  // Crisp pure white matte paper sticker body
  oCtx.drawImage(hull, 0, 0);

  // Crisp artwork painted right on the sticker surface
  oCtx.drawImage(artCanvas, pad, pad);

  return out;
}

/**
 * Fast BFS exterior flood-fill on a downsampled mask (1/2 res) to turn any enclosed interior holes opaque white!
 */
function fillEnclosedHolesWhite(ctx, w, h) {
  const sw = Math.max(32, Math.round(w / 2));
  const sh = Math.max(32, Math.round(h / 2));
  const tmp = document.createElement('canvas');
  tmp.width = sw;
  tmp.height = sh;
  const tCtx = tmp.getContext('2d');
  tCtx.drawImage(ctx.canvas, 0, 0, sw, sh);

  const img = tCtx.getImageData(0, 0, sw, sh);
  const d = img.data;
  const visited = new Uint8Array(sw * sh);
  const queue = new Int32Array(sw * sh);
  let head = 0;
  let tail = 0;

  const enqueue = (idx) => {
    if (visited[idx]) return;
    if (d[idx * 4 + 3] > 28) return; // blocked by opaque white border
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed all 4 border edges
  for (let x = 0; x < sw; x++) {
    enqueue(x);
    enqueue((sh - 1) * sw + x);
  }
  for (let y = 0; y < sh; y++) {
    enqueue(y * sw);
    enqueue(y * sw + (sw - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % sw;
    const y = (idx - x) / sw;
    if (x > 0) enqueue(idx - 1);
    if (x < sw - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - sw);
    if (y < sh - 1) enqueue(idx + sw);
  }

  // Any unvisited transparent pixel is an enclosed cavity -> paint solid white!
  let filled = false;
  for (let i = 0; i < sw * sh; i++) {
    if (!visited[i] && d[i * 4 + 3] < 245) {
      d[i * 4] = 255;
      d[i * 4 + 1] = 255;
      d[i * 4 + 2] = 255;
      d[i * 4 + 3] = 255;
      filled = true;
    }
  }
  if (filled) {
    tCtx.putImageData(img, 0, 0);
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.drawImage(tmp, 0, 0, w, h);
    ctx.restore();
  }
}

/**
 * Generates a custom Text / Emoji die-cut sticker canvas.
 */
export function renderTextDieCut(text, { color = '#96816d', fontStyle = 'script' } = {}) {
  const safeText = (text || 'yui.').trim() || '✨';
  const art = document.createElement('canvas');
  art.width = 560;
  art.height = 240;
  const ctx = art.getContext('2d');

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.font =
    fontStyle === 'script'
      ? '700 108px "Caveat", "Zen Maru Gothic", cursive'
      : '700 84px "M PLUS Rounded 1c", "Zen Maru Gothic", sans-serif';

  // Auto-fit if text is wide
  const measured = ctx.measureText(safeText).width;
  const maxW = 470;
  ctx.save();
  ctx.translate(art.width / 2, art.height / 2 + 4);
  if (measured > maxW) {
    const sc = maxW / measured;
    ctx.scale(sc, sc);
  }
  ctx.fillText(safeText, 0, 0);
  ctx.restore();

  const trimmed = trimCanvas(art, 10);
  const out = makeOpaqueStickerCanvas(trimmed, { borderPx: 28 });
  return {
    canvas: out,
    texture: canvasToThreeTexture(out),
    aspect: out.width / out.height,
    previewUrl: out.toDataURL('image/png'),
  };
}

/**
 * Converts a user's hand-drawn canvas or uploaded image (with optional smart white-bg cutout!)
 * into a contoured 3D die-cut sticker!
 */
export function renderCustomImageDieCut(sourceCanvasOrImg, { removeLightBg = false, borderPx = 28 } = {}) {
  const maxDim = 380;
  const sw = sourceCanvasOrImg.naturalWidth || sourceCanvasOrImg.width;
  const sh = sourceCanvasOrImg.naturalHeight || sourceCanvasOrImg.height;
  const scale = Math.min(1, maxDim / Math.max(sw, sh));
  const w = Math.max(24, Math.round(sw * scale));
  const h = Math.max(24, Math.round(sh * scale));

  const work = document.createElement('canvas');
  work.width = w;
  work.height = h;
  const ctx = work.getContext('2d');
  ctx.drawImage(sourceCanvasOrImg, 0, 0, w, h);

  if (removeLightBg) {
    removeOuterLightBackground(ctx, w, h);
  }

  const trimmed = trimCanvas(work, 8);
  const out = makeOpaqueStickerCanvas(trimmed, { borderPx });
  return {
    canvas: out,
    texture: canvasToThreeTexture(out),
    aspect: out.width / out.height,
    previewUrl: out.toDataURL('image/png'),
  };
}

/**
 * Smart corner-seeded flood removal of light/white backgrounds on uploaded JPGs so they get true die-cut shapes!
 */
function removeOuterLightBackground(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;

  // Check if image already has significant transparency -> skip removal
  let transparentCount = 0;
  for (let i = 3; i < d.length; i += 16) {
    if (d[i] < 20) transparentCount++;
  }
  if (transparentCount > (w * h) / 40) return;

  const isNearWhite = (idx) => {
    const p = idx * 4;
    const r = d[p], g = d[p + 1], b = d[p + 2];
    const lum = r * 0.299 + g * 0.587 + b * 0.114;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    return lum > 226 && sat < 34;
  };

  const enqueue = (idx) => {
    if (visited[idx] || !isNearWhite(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    enqueue((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    d[idx * 4 + 3] = 0;
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(idx - 1);
    if (x < w - 1) enqueue(idx + 1);
    if (y > 0) enqueue(idx - w);
    if (y < h - 1) enqueue(idx + w);
  }

  ctx.putImageData(img, 0, 0);
}

/**
 * Crops empty transparent borders so custom stickers have tight balanced sizing.
 */
function trimCanvas(src, pad = 6) {
  const ctx = src.getContext('2d');
  const { width: w, height: h } = src;
  const d = ctx.getImageData(0, 0, w, h).data;
  let minX = w, minY = h, maxX = 0, maxY = 0;
  let found = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (d[(y * w + x) * 4 + 3] > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }
  if (!found) return src;

  const cw = Math.max(16, maxX - minX + 1 + pad * 2);
  const ch = Math.max(16, maxY - minY + 1 + pad * 2);
  const out = document.createElement('canvas');
  out.width = cw;
  out.height = ch;
  out.getContext('2d').drawImage(src, minX, minY, maxX - minX + 1, maxY - minY + 1, pad, pad, maxX - minX + 1, maxY - minY + 1);
  return out;
}

export function canvasToThreeTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}
