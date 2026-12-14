import { renderTextDieCut, renderCustomImageDieCut } from '../stickers/dieCutGenerator.js';

/**
 * Interactive Modal for Creating Custom Die-Cut Stickers:
 *  - Tab 1: Smooth Freehand Doodle Pad
 *  - Tab 2: Custom Text / Emoji / Kaomoji Sticker
 *  - Tab 3: Upload PNG / JPG / SVG with Automatic Smooth Die-Cut Border & Smart White-BG Removal
 */
export class CustomStickerModal {
  constructor({ onCreateSticker }) {
    this.onCreateSticker = onCreateSticker;

    this.modal = document.getElementById('maker-modal');
    this.backdrop = document.getElementById('maker-backdrop');
    this.closeBtn = document.getElementById('maker-close');
    this.cancelBtn = document.getElementById('maker-cancel');
    this.confirmBtn = document.getElementById('maker-confirm');
    this.tabs = Array.from(document.querySelectorAll('.maker-tab'));
    this.panels = Array.from(document.querySelectorAll('.maker-panel'));

    // Draw tab elements
    this.drawCanvas = document.getElementById('draw-canvas');
    this.drawCtx = this.drawCanvas.getContext('2d');
    this.drawBrushSize = document.getElementById('draw-brush-size');
    this.drawClearBtn = document.getElementById('draw-clear-btn');
    this.drawColor = '#96816d';
    this.isDrawing = false;
    this.hasDrawing = false;
    this.lastPt = null;

    // Text tab elements
    this.textInput = document.getElementById('custom-text-input');
    this.textFontSelect = document.getElementById('custom-text-font');
    this.textPreviewCanvas = document.getElementById('text-preview-canvas');
    this.textColor = '#96816d';

    // Upload tab elements
    this.uploadInput = document.getElementById('upload-file-input');
    this.uploadDropzone = document.getElementById('upload-dropzone');
    this.uploadPlaceholder = document.getElementById('upload-placeholder');
    this.uploadPreviewCanvas = document.getElementById('upload-preview-canvas');
    this.uploadRemoveBg = document.getElementById('upload-remove-bg');
    this.uploadedImage = null;

    this.activeTab = 'draw';

    this._bindModalEvents();
    this._initDrawPad();
    this._initTextMaker();
    this._initUploadMaker();
  }

  open(tab = 'draw') {
    this.modal.hidden = false;
    this.switchTab(tab);
    if (tab === 'text') this._renderTextPreview();
  }

  close() {
    this.modal.hidden = true;
  }

  switchTab(tab) {
    this.activeTab = tab;
    this.tabs.forEach((b) => b.classList.toggle('is-active', b.dataset.tab === tab));
    this.panels.forEach((p) => p.classList.toggle('is-active', p.id === `tab-${tab}`));
    if (tab === 'text') this._renderTextPreview();
  }

  _bindModalEvents() {
    this.backdrop.addEventListener('click', () => this.close());
    this.closeBtn.addEventListener('click', () => this.close());
    this.cancelBtn.addEventListener('click', () => this.close());

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.modal.hidden) this.close();
    });

    this.tabs.forEach((btn) => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });

    this.confirmBtn.addEventListener('click', () => this._handleConfirm());
  }

  _initDrawPad() {
    const getPos = (e) => {
      const r = this.drawCanvas.getBoundingClientRect();
      return {
        x: ((e.clientX - r.left) / r.width) * this.drawCanvas.width,
        y: ((e.clientY - r.top) / r.height) * this.drawCanvas.height,
      };
    };

    this.drawCanvas.addEventListener('pointerdown', (e) => {
      this.isDrawing = true;
      this.hasDrawing = true;
      this.lastPt = getPos(e);
      this.drawCanvas.setPointerCapture(e.pointerId);

      // Draw crisp starting dot for taps
      const ctx = this.drawCtx;
      ctx.fillStyle = this.drawColor;
      ctx.beginPath();
      ctx.arc(this.lastPt.x, this.lastPt.y, Number(this.drawBrushSize.value) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    });

    this.drawCanvas.addEventListener('pointermove', (e) => {
      if (!this.isDrawing || !this.lastPt) return;
      const pt = getPos(e);
      const ctx = this.drawCtx;
      ctx.strokeStyle = this.drawColor;
      ctx.lineWidth = Number(this.drawBrushSize.value);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(this.lastPt.x, this.lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      this.lastPt = pt;
    });

    const stop = () => {
      this.isDrawing = false;
      this.lastPt = null;
    };
    this.drawCanvas.addEventListener('pointerup', stop);
    this.drawCanvas.addEventListener('pointercancel', stop);

    this.drawClearBtn.addEventListener('click', () => {
      this.drawCtx.clearRect(0, 0, this.drawCanvas.width, this.drawCanvas.height);
      this.hasDrawing = false;
    });

    document.querySelectorAll('#draw-colors .ink-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#draw-colors .ink-dot').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        this.drawColor = btn.dataset.color;
      });
    });
  }

  _initTextMaker() {
    this.textInput.addEventListener('input', () => this._renderTextPreview());
    this.textFontSelect.addEventListener('change', () => this._renderTextPreview());
    document.querySelectorAll('#text-colors .ink-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#text-colors .ink-dot').forEach((b) => b.classList.remove('is-selected'));
        btn.classList.add('is-selected');
        this.textColor = btn.dataset.color;
        this._renderTextPreview();
      });
    });
  }

  _renderTextPreview() {
    const res = renderTextDieCut(this.textInput.value, {
      color: this.textColor,
      fontStyle: this.textFontSelect.value,
    });
    const ctx = this.textPreviewCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.textPreviewCanvas.width, this.textPreviewCanvas.height);
    const scale = Math.min(
      (this.textPreviewCanvas.width - 36) / res.canvas.width,
      (this.textPreviewCanvas.height - 36) / res.canvas.height
    );
    const dw = res.canvas.width * scale;
    const dh = res.canvas.height * scale;
    ctx.save();
    ctx.shadowColor = 'rgba(80, 68, 56, 0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(
      res.canvas,
      (this.textPreviewCanvas.width - dw) * 0.5,
      (this.textPreviewCanvas.height - dh) * 0.5,
      dw,
      dh
    );
    ctx.restore();
    res.texture.dispose();
  }

  _initUploadMaker() {
    const loadFile = (file) => {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          this.uploadedImage = img;
          this._renderUploadPreview();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    };

    this.uploadInput.addEventListener('change', (e) => loadFile(e.target.files[0]));
    this.uploadRemoveBg.addEventListener('change', () => {
      if (this.uploadedImage) this._renderUploadPreview();
    });

    this.uploadDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.uploadDropzone.classList.add('is-dragover');
    });
    this.uploadDropzone.addEventListener('dragleave', () => {
      this.uploadDropzone.classList.remove('is-dragover');
    });
    this.uploadDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      this.uploadDropzone.classList.remove('is-dragover');
      const file = e.dataTransfer.files[0];
      if (file) loadFile(file);
    });
  }

  _renderUploadPreview() {
    if (!this.uploadedImage) return;
    const res = renderCustomImageDieCut(this.uploadedImage, {
      removeLightBg: this.uploadRemoveBg.checked,
      borderPx: 26,
    });
    this.uploadPlaceholder.hidden = true;
    this.uploadPreviewCanvas.hidden = false;

    const ctx = this.uploadPreviewCanvas.getContext('2d');
    ctx.clearRect(0, 0, this.uploadPreviewCanvas.width, this.uploadPreviewCanvas.height);
    const scale = Math.min(
      (this.uploadPreviewCanvas.width - 36) / res.canvas.width,
      (this.uploadPreviewCanvas.height - 36) / res.canvas.height
    );
    const dw = res.canvas.width * scale;
    const dh = res.canvas.height * scale;
    ctx.save();
    ctx.shadowColor = 'rgba(80, 68, 56, 0.18)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.drawImage(
      res.canvas,
      (this.uploadPreviewCanvas.width - dw) * 0.5,
      (this.uploadPreviewCanvas.height - dh) * 0.5,
      dw,
      dh
    );
    ctx.restore();
    res.texture.dispose();
  }

  _handleConfirm() {
    if (this.activeTab === 'draw') {
      if (!this.hasDrawing) {
        this.drawCanvas.classList.add('is-shake');
        setTimeout(() => this.drawCanvas.classList.remove('is-shake'), 380);
        return;
      }
      const asset = renderCustomImageDieCut(this.drawCanvas, { removeLightBg: false, borderPx: 28 });
      this.onCreateSticker({
        id: `custom_draw_${Date.now()}`,
        name: '手描き',
        baseWidth: 118,
        isCustom: true,
        asset,
      });
      this.drawCtx.clearRect(0, 0, this.drawCanvas.width, this.drawCanvas.height);
      this.hasDrawing = false;
      this.close();
    } else if (this.activeTab === 'text') {
      const label = (this.textInput.value || 'yui.').trim();
      const asset = renderTextDieCut(label, {
        color: this.textColor,
        fontStyle: this.textFontSelect.value,
      });
      this.onCreateSticker({
        id: `custom_text_${Date.now()}`,
        name: label.slice(0, 6),
        baseWidth: Math.min(185, Math.max(105, 86 + label.length * 11)),
        isCustom: true,
        asset,
      });
      this.close();
    } else if (this.activeTab === 'upload') {
      if (!this.uploadedImage) {
        this.uploadInput.click();
        return;
      }
      const asset = renderCustomImageDieCut(this.uploadedImage, {
        removeLightBg: this.uploadRemoveBg.checked,
        borderPx: 28,
      });
      this.onCreateSticker({
        id: `custom_img_${Date.now()}`,
        name: '画像',
        baseWidth: 128,
        isCustom: true,
        asset,
      });
      this.close();
    }
  }
}
