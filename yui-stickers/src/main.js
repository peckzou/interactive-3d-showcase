import './style.css';
import { BUILTIN_STICKERS } from './stickers/stickerCatalog.js';
import { renderBuiltinDieCut } from './stickers/dieCutGenerator.js';
import { StickerWebGLStage } from './stickers/stickerWebGLStage.js';
import { StickerAudio } from './audio/stickerAudio.js';
import { initSideMarquees } from './components/sideMarquee.js';
import { MascotController, renderGirlSvg, renderCatSvg } from './components/mascots.js';
import { IntroSequence } from './components/introSequence.js';
import { CustomStickerModal } from './components/customStickerModal.js';

class YuiStickerStudioApp {
  constructor() {
    this.audio = new StickerAudio();
    this.heroCard = document.getElementById('hero-card');
    this.webglCanvas = document.getElementById('sticker-webgl-canvas');
    this.stickerTray = document.getElementById('sticker-tray');
    this.cardTip = document.getElementById('card-tip');
    this.stickerCounter = document.getElementById('sticker-counter');
    this.sizeSlider = document.getElementById('sticker-size-slider');

    this.currentInk = '#96816d'; // Warm latte ink matching the video's stickers!
    this.selectedStickerId = 'random'; // Default: random cycle on every click just like the video!
    this.sizeMultiplier = 1.0;
    this.randomBag = [];

    // Cached rendered die-cut assets per (stickerId, ink)
    this.assetCache = new Map();
    // User-created custom stickers (draw / text / upload)
    this.customStickers = [];

    initSideMarquees();
    this.mascots = new MascotController({ audio: this.audio });

    this.stage = new StickerWebGLStage(this.webglCanvas, this.heroCard, {
      onStick: () => {
        this.audio.unlock();
        this.audio.playStick();
        this.cardTip.classList.remove('is-visible');
      },
      onPeel: () => {
        this.audio.unlock();
        this.audio.playPeel();
      },
      onCountChange: (count) => {
        this.stickerCounter.textContent = `${count} 枚`;
        this.mascots.reactToSticker(count);
      },
    });

    this.stage.getNextStickerAsset = () => this._resolveNextStickerSpec();

    this.makerModal = new CustomStickerModal({
      onCreateSticker: (customDef) => {
        this.customStickers.unshift(customDef);
        this.selectedStickerId = customDef.id;
        this._renderTray();
        // Also immediately slap one playfully onto the hero card so the user sees their creation in 3D right away!
        const cx = this.heroCard.clientWidth * (0.28 + Math.random() * 0.44);
        const cy = this.heroCard.clientHeight * (0.24 + Math.random() * 0.46);
        this.stage.addSticker({
          cssX: cx,
          cssY: cy,
          asset: customDef.asset,
          widthPx: customDef.baseWidth * this.sizeMultiplier,
        });
      },
    });

    this.intro = new IntroSequence({
      onComplete: () => {
        this.mascots.showWelcomeGreeting();
        if (this.stage.getActiveCount() === 0) {
          this.cardTip.classList.add('is-visible');
        }
      },
    });

    this._renderTray();
    this._bindControls();

    const ro = new ResizeObserver(() => this.stage.resize());
    ro.observe(this.heroCard);

    // Expose hook for automated visual QA
    window.__stickerStudio = this;

    // Play faithful opening choreography right on load!
    this.intro.play({ skipCurtain: false });
  }

  _getBuiltinAsset(def, ink) {
    const key = `${def.id}__${ink}`;
    if (!this.assetCache.has(key)) {
      this.assetCache.set(key, renderBuiltinDieCut(def, ink, { borderPx: 34 }));
    }
    return this.assetCache.get(key);
  }

  _pickNextRandomBuiltin() {
    if (this.randomBag.length === 0) {
      // Weighted natural mix matching the video's iconic order (rabbit -> yui. -> fish -> ribbon -> cat -> paw -> carrot -> sleepyCat)
      this.randomBag = ['rabbit', 'yui', 'rabbit', 'fish', 'ribbon', 'cat', 'paw', 'carrot', 'sleepyCat'];
    }
    const id = this.randomBag.shift();
    return BUILTIN_STICKERS.find((s) => s.id === id) || BUILTIN_STICKERS[0];
  }

  _resolveNextStickerSpec() {
    if (this.selectedStickerId === 'random') {
      const def = this._pickNextRandomBuiltin();
      return {
        asset: this._getBuiltinAsset(def, this.currentInk),
        widthPx: def.baseWidth * this.sizeMultiplier,
      };
    }

    const custom = this.customStickers.find((c) => c.id === this.selectedStickerId);
    if (custom) {
      return {
        asset: custom.asset,
        widthPx: custom.baseWidth * this.sizeMultiplier,
      };
    }

    const def = BUILTIN_STICKERS.find((s) => s.id === this.selectedStickerId) || BUILTIN_STICKERS[0];
    return {
      asset: this._getBuiltinAsset(def, this.currentInk),
      widthPx: def.baseWidth * this.sizeMultiplier,
    };
  }

  _renderTray() {
    const randomBtn = document.getElementById('mode-random-btn');
    randomBtn.classList.toggle('is-selected', this.selectedStickerId === 'random');

    this.stickerTray.innerHTML = '';

    // Show user's custom stickers first so they are immediately handy!
    for (const c of this.customStickers) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sticker-chip ${this.selectedStickerId === c.id ? 'is-selected' : ''}`;
      btn.innerHTML = `<img src="${c.asset.previewUrl}" alt="${c.name}" /><span class="chip-label">${c.name}</span>`;
      btn.addEventListener('click', () => {
        this.selectedStickerId = c.id;
        this._renderTray();
      });
      this.stickerTray.appendChild(btn);
    }

    // Show all 8 authentic yui. die-cut stickers in the active ink tone
    for (const def of BUILTIN_STICKERS) {
      const asset = this._getBuiltinAsset(def, this.currentInk);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sticker-chip ${this.selectedStickerId === def.id ? 'is-selected' : ''}`;
      btn.innerHTML = `<img src="${asset.previewUrl}" alt="${def.name}" /><span class="chip-label">${def.name}</span>`;
      btn.addEventListener('click', () => {
        this.selectedStickerId = def.id;
        this._renderTray();
      });
      this.stickerTray.appendChild(btn);
    }
  }

  _bindControls() {
    document.getElementById('mode-random-btn').addEventListener('click', () => {
      this.selectedStickerId = 'random';
      this._renderTray();
    });

    document.querySelectorAll('#ink-swatches .ink-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#ink-swatches .ink-dot').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        this.currentInk = btn.dataset.ink;
        this._renderTray();
      });
    });

    this.sizeSlider.addEventListener('input', () => {
      this.sizeMultiplier = Number(this.sizeSlider.value);
    });

    document.getElementById('btn-undo').addEventListener('click', () => {
      this.audio.unlock();
      this.stage.undoLast();
    });

    document.getElementById('btn-clear').addEventListener('click', () => {
      this.audio.unlock();
      this.stage.clearAll();
    });

    const replayIntro = () => {
      this.audio.unlock();
      this.intro.play({ skipCurtain: false });
    };
    document.getElementById('btn-replay').addEventListener('click', replayIntro);
    document.getElementById('nav-motion').addEventListener('click', replayIntro);
    document.getElementById('nav-logo-btn').addEventListener('click', (e) => {
      e.preventDefault();
      replayIntro();
    });

    document.getElementById('btn-open-maker').addEventListener('click', () => this.makerModal.open('draw'));
    document.getElementById('btn-contact-create').addEventListener('click', () => this.makerModal.open('draw'));
    document.getElementById('nav-draw').addEventListener('click', () => this.makerModal.open('draw'));
    document.getElementById('nav-upload').addEventListener('click', () => this.makerModal.open('upload'));
    document.getElementById('nav-studio').addEventListener('click', () => {
      document.getElementById('sticker-dock').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    const soundBtn = document.getElementById('btn-sound');
    soundBtn.addEventListener('click', () => {
      const next = !this.audio.enabled;
      this.audio.setEnabled(next);
      soundBtn.classList.toggle('is-active', next);
      soundBtn.querySelector('.snd-on').style.display = next ? '' : 'none';
      soundBtn.querySelector('.snd-off').style.display = next ? 'none' : '';
    });

    const doExport = () => this._exportDecoratedCardPNG();
    document.getElementById('btn-save-png').addEventListener('click', doExport);
    document.getElementById('nav-export').addEventListener('click', doExport);
  }

  /**
   * Renders the full decorated hero card (white rounded card + center yui. logo + all stuck 3D stickers + mascots)
   * into a crisp 2x PNG and triggers download!
   */
  async _exportDecoratedCardPNG() {
    const w = this.heroCard.clientWidth;
    const h = this.heroCard.clientHeight;
    const scale = 2;

    const out = document.createElement('canvas');
    out.width = w * scale;
    out.height = h * scale;
    const ctx = out.getContext('2d');
    ctx.scale(scale, scale);

    // 1. Rounded white card background
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(0, 0, w, h, 26);
    ctx.fill();
    ctx.clip();

    const drawSvgString = (svgStr, x, y, dw, dh) =>
      new Promise((resolve) => {
        const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, x, y, dw, dh);
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve();
        };
        img.src = url;
      });

    // 2. Center yui. calligraphic SVG logo
    const logoSvg = document.getElementById('hero-logo-svg').cloneNode(true);
    logoSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    // Remove gold stroke & ensure final strokes are fully visible
    logoSvg.querySelector('#logo-yui-gold')?.remove();
    logoSvg.querySelectorAll('.draw-stroke').forEach((p) => {
      p.style.strokeDasharray = 'none';
      p.style.strokeDashoffset = '0';
    });
    logoSvg.querySelectorAll('.pop-dot, .subword-group').forEach((el) => {
      el.style.transform = 'none';
      el.style.opacity = '1';
    });
    const logoW = Math.min(580, w * 0.64);
    const logoH = logoW * (220 / 620);
    await drawSvgString(
      new XMLSerializer().serializeToString(logoSvg),
      (w - logoW) * 0.5,
      (h - logoH) * 0.5,
      logoW,
      logoH
    );

    // 3. WebGL 3D Sticker Layer!
    ctx.drawImage(this.webglCanvas, 0, 0, w, h);

    // 4. Bottom-left girl & bottom-right cat mascots
    const girlSvg = renderGirlSvg('normal').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    const catSvg = renderCatSvg('normal').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ');
    await drawSvgString(girlSvg, 10, h - 94, 112, 96);
    await drawSvgString(catSvg, w - 136, h - 88, 124, 90);

    const a = document.createElement('a');
    a.download = `yui-sticker-card-${Date.now()}.png`;
    a.href = out.toDataURL('image/png');
    a.click();
  }
}

new YuiStickerStudioApp();
