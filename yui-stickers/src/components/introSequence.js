import { BUILTIN_STICKERS } from '../stickers/stickerCatalog.js';
import { renderBuiltinDieCut } from '../stickers/dieCutGenerator.js';

/**
 * Choreographs the exact opening sequence from the video (00:00 -> 00:05.2):
 *  1. Warm latte-beige split curtains smoothly curve & part open from center seam
 *  2. Giant charcoal die-cut sticker collage bursts & floats inside the hero card, then swooshes inward
 *  3. Paw-print flag pops up with 4 radiant dashes
 *  4. Golden ink ribbon draws out -> morphs into calligraphic yui. + cat mascot logo + yuidot
 *  5. Anime girl & chubby cat peek up from bottom corners + greeting typewriter bubble!
 */
export class IntroSequence {
  constructor({ onComplete }) {
    this.onComplete = onComplete || (() => {});
    this.curtainEl = document.getElementById('intro-curtain');
    this.curtainLeft = document.getElementById('curtain-left');
    this.curtainRight = document.getElementById('curtain-right');
    this.collageEl = document.getElementById('intro-collage');
    this.flagLayerEl = document.getElementById('intro-flag-layer');
    this.heroLogoEl = document.getElementById('hero-logo');
    this.girlWrap = document.getElementById('mascot-girl-wrap');
    this.catWrap = document.getElementById('mascot-cat-wrap');
    this.timers = [];
    this.collageCache = null;
  }

  _schedule(fn, ms) {
    const id = setTimeout(fn, ms);
    this.timers.push(id);
  }

  _clearTimers() {
    this.timers.forEach((id) => clearTimeout(id));
    this.timers = [];
  }

  _buildCollageOnce() {
    if (this.collageCache) return;
    // Generate crisp charcoal die-cut stickers matching t_1.2.png!
    const items = [
      { id: 'cat', left: '49%', top: '52%', w: '30%', rot: -5, z: 4 },
      { id: 'sleepyCat', left: '24%', top: '31%', w: '24%', rot: -8, z: 2 },
      { id: 'yui', left: '78%', top: '20%', w: '40%', rot: -4, z: 3 },
      { id: 'rabbit', left: '70%', top: '48%', w: '21%', rot: 5, z: 2 },
      { id: 'ribbon', left: '31%', top: '57%', w: '17%', rot: 14, z: 2 },
      { id: 'fish', left: '47%', top: '88%', w: '22%', rot: -3, z: 2 },
      { id: 'paw', left: '64%', top: '83%', w: '18%', rot: -6, z: 3 },
      { id: 'carrot', left: '82%', top: '76%', w: '19%', rot: 10, z: 2 },
    ];
    this.collageCache = items.map((item) => {
      const def = BUILTIN_STICKERS.find((s) => s.id === item.id);
      const rendered = renderBuiltinDieCut(def, '#2b2928', { borderPx: 30 });
      return { ...item, url: rendered.previewUrl };
    });
  }

  _animateCurtainOpen(durationMs = 740) {
    this.curtainEl.style.display = 'block';
    this.curtainEl.style.opacity = '1';
    const start = performance.now();

    const frame = (now) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Smooth cubic ease-in-out
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      // Bottom parts wider ahead of top, reproducing the exact graceful curtain silhouette in p_0.65.png!
      const topGap = ease * ease * 520;
      const botGap = Math.pow(ease, 0.72) * 560;
      const lxTop = Math.max(-40, 500 - topGap);
      const lxBot = Math.max(-60, 500 - botGap);
      const rxTop = Math.min(1040, 500 + topGap);
      const rxBot = Math.min(1060, 500 + botGap);

      this.curtainLeft.setAttribute(
        'd',
        `M0,0 L${lxTop},0 Q${lxTop},460 ${lxBot},800 L0,800 Z`
      );
      this.curtainRight.setAttribute(
        'd',
        `M${rxTop},0 L1000,0 L1000,800 L${rxBot},800 Q${rxTop},460 ${rxTop},0 Z`
      );

      if (t < 1) {
        requestAnimationFrame(frame);
      } else {
        this.curtainEl.style.display = 'none';
      }
    };
    requestAnimationFrame(frame);
  }

  _resetLogoStrokes() {
    this.heroLogoEl.classList.remove('is-visible', 'is-drawn');
    const strokes = this.heroLogoEl.querySelectorAll('.draw-stroke, #logo-yui-gold');
    strokes.forEach((p) => {
      const len = p.getTotalLength ? p.getTotalLength() : 600;
      p.style.transition = 'none';
      p.style.strokeDasharray = `${len}`;
      p.style.strokeDashoffset = `${len}`;
      p.style.opacity = p.id === 'logo-yui-gold' ? '1' : '';
    });
    this.heroLogoEl.querySelectorAll('.pop-dot, .subword-group').forEach((el) => {
      el.classList.remove('is-popped');
    });
  }

  play({ skipCurtain = false } = {}) {
    this._clearTimers();
    this._buildCollageOnce();

    // Hide mascots & reset logo
    this.girlWrap.classList.remove('is-in');
    this.catWrap.classList.remove('is-in');
    this._resetLogoStrokes();
    this.flagLayerEl.innerHTML = '';
    this.flagLayerEl.className = 'intro-flag-layer';

    // Step 1: Populate giant die-cut sticker collage inside card
    this.collageEl.innerHTML = '';
    this.collageEl.className = 'intro-collage is-active';
    this.collageCache.forEach((item, idx) => {
      const img = document.createElement('img');
      img.src = item.url;
      img.className = 'collage-sticker';
      img.style.left = item.left;
      img.style.top = item.top;
      img.style.width = item.w;
      img.style.zIndex = String(item.z);
      img.style.setProperty('--rot', `${item.rot}deg`);
      img.style.setProperty('--delay', `${idx * 45}ms`);
      this.collageEl.appendChild(img);
    });

    const t0 = skipCurtain ? 0 : 120;
    if (!skipCurtain) {
      this._animateCurtainOpen(760);
    } else {
      this.curtainEl.style.display = 'none';
    }

    // Step 2: Swoosh collage stickers inward & launch paw-print flag!
    this._schedule(() => {
      this.collageEl.classList.add('is-exiting');
    }, t0 + 1150);

    this._schedule(() => {
      this.collageEl.className = 'intro-collage';
      this.collageEl.innerHTML = '';
      this.flagLayerEl.innerHTML = `
        <div class="paw-flag-stage">
          <svg viewBox="0 0 220 220" width="170" height="170" fill="none">
            <g class="flag-sparks" stroke="#d9d7d4" stroke-width="11" stroke-linecap="round">
              <line x1="54" y1="42" x2="72" y2="58"/>
              <line x1="150" y1="158" x2="168" y2="174"/>
              <circle cx="44" cy="112" r="5" fill="#d9d7d4" stroke="none"/>
              <circle cx="176" cy="108" r="5" fill="#d9d7d4" stroke="none"/>
            </g>
            <g class="flag-body">
              <!-- Flag pole & notched pennant -->
              <rect x="74" y="54" width="14" height="92" rx="7" transform="rotate(32 81 100)" stroke="#242221" stroke-width="8" fill="#fff"/>
              <path d="M98 64 L164 102 L144 114 L148 136 L76 96 Z" fill="#fff" stroke="#242221" stroke-width="8" stroke-linejoin="round"/>
              <!-- Cute paw inside flag -->
              <g transform="translate(115 99) rotate(30) scale(0.55)">
                <ellipse cx="0" cy="8" rx="14" ry="11" fill="#242221"/>
                <circle cx="-15" cy="-7" r="5.5" fill="#242221"/>
                <circle cx="-5" cy="-14" r="5.8" fill="#242221"/>
                <circle cx="7" cy="-14" r="5.8" fill="#242221"/>
                <circle cx="16" cy="-6" r="5.5" fill="#242221"/>
              </g>
            </g>
          </svg>
        </div>
      `;
      this.flagLayerEl.classList.add('is-pop');
    }, t0 + 1500);

    // Step 3: Paw-flag zips away into the calligraphic yui. stroke reveal + mascots pop up!
    this._schedule(() => {
      this.flagLayerEl.classList.add('is-flyout');
      this.heroLogoEl.classList.add('is-visible');

      const gold = document.getElementById('logo-yui-gold');
      const yui = document.getElementById('logo-yui-stroke');
      const catOutline = document.getElementById('logo-cat-outline');
      const catTail = document.getElementById('logo-cat-tail');

      // Golden leader sweep first, followed swiftly by crisp charcoal ink!
      requestAnimationFrame(() => {
        gold.style.transition = 'stroke-dashoffset 0.72s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease 0.55s';
        gold.style.strokeDashoffset = '0';
        gold.style.opacity = '0';

        yui.style.transition = 'stroke-dashoffset 0.85s cubic-bezier(0.22, 1, 0.36, 1) 0.14s';
        yui.style.strokeDashoffset = '0';

        catOutline.style.transition = 'stroke-dashoffset 0.78s cubic-bezier(0.22, 1, 0.36, 1) 0.35s';
        catOutline.style.strokeDashoffset = '0';

        catTail.style.transition = 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.68s';
        catTail.style.strokeDashoffset = '0';
      });
    }, t0 + 2350);

    // Pop eyes, dots, subwordmark, and mascots!
    this._schedule(() => {
      this.flagLayerEl.innerHTML = '';
      this.flagLayerEl.className = 'intro-flag-layer';
      this.heroLogoEl.querySelectorAll('.pop-dot, .subword-group').forEach((el, idx) => {
        setTimeout(() => el.classList.add('is-popped'), idx * 80);
      });
      this.girlWrap.classList.add('is-in');
      this.catWrap.classList.add('is-in');
    }, t0 + 3050);

    this._schedule(() => {
      this.onComplete();
    }, t0 + 3550);
  }
}
