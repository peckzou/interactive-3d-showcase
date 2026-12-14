/**
 * Hand-drawn SVG Anime Girl (bottom-left) & Chubby White Cat (bottom-right) interactive mascots,
 * matching the expressions, colors, avatar, and typewriter dialogue bubbles from the video!
 */

const GIRL_LINES = [
  '初めまして！\nゆいどっとです。',
  '白いカードをクリックすると\nステッカーがぺたっと貼れるよ！',
  '貼ったステッカーは端をつまんで\n剥がしたり動かしたりできるんだ〜',
  '下の「自作貼紙」から手描きや\n画像アップも試してみてね✨',
];

const CAT_LINES = [
  '遊びに来てくれてありがとう！\nゆっくりしていってね。',
  'ホームページにお仕事実績・\n自主制作の作品がたくさんあるから見てね',
  'お腹すいたな〜🐟',
  'おもちゃばこみたいに可愛い貼紙を\nいっぱいぺたぺた貼ってね！',
  'お気に入りの貼紙ができたら\n画像保存もできるよ🐾',
];

export function renderGirlSvg(mood = 'normal') {
  const eyeLeft =
    mood === 'happy'
      ? `<path d="M40 76 Q48 68 56 76" stroke="#2d2622" stroke-width="3.4" stroke-linecap="round" fill="none"/>`
      : mood === 'blink'
      ? `<line x1="40" y1="76" x2="55" y2="76" stroke="#2d2622" stroke-width="3.2" stroke-linecap="round"/>`
      : `<rect x="41" y="71" width="14" height="11" rx="4" fill="#d99f4c"/><rect x="41" y="70" width="14" height="5" rx="2" fill="#3a2f28"/><circle cx="45" cy="74" r="2.2" fill="#fff"/>`;

  const eyeRight =
    mood === 'happy'
      ? `<path d="M74 76 Q82 68 90 76" stroke="#2d2622" stroke-width="3.4" stroke-linecap="round" fill="none"/>`
      : mood === 'blink'
      ? `<line x1="75" y1="76" x2="90" y2="76" stroke="#2d2622" stroke-width="3.2" stroke-linecap="round"/>`
      : `<rect x="75" y="71" width="14" height="11" rx="4" fill="#d99f4c"/><rect x="75" y="70" width="14" height="5" rx="2" fill="#3a2f28"/><circle cx="79" cy="74" r="2.2" fill="#fff"/>`;

  const mouth =
    mood === 'happy'
      ? `<path d="M60 90 Q65 96 70 90" stroke="#2d2622" stroke-width="2.8" stroke-linecap="round" fill="none"/>`
      : `<ellipse cx="65" cy="92" rx="4.2" ry="5" fill="#f3a89b" stroke="#2d2622" stroke-width="2.6"/>`;

  return `
    <svg viewBox="0 0 136 108" width="118" height="94" fill="none">
      <!-- Cute looping ahoge hair sprout -->
      <path d="M27 32 C13 26, 12 10, 23 12 C32 14, 23 28, 33 34" stroke="#2d2622" stroke-width="3.8" stroke-linecap="round" fill="none"/>
      <!-- Round fluffy milk-tea hair dome matching f_22.png -->
      <path d="M10 108 C10 60, 22 18, 68 18 C114 18, 126 60, 126 108 Z" fill="#cbb7a1" stroke="#2d2622" stroke-width="4.2" stroke-linejoin="round"/>
      <!-- Soft lighter hair highlight -->
      <path d="M36 33 Q68 25 98 37" stroke="#e6d9c9" stroke-width="6.5" stroke-linecap="round" opacity="0.68"/>
      <!-- Cute round face peek -->
      <path d="M32 68 C32 50, 104 50, 104 68 L104 106 L32 106 Z" fill="#fff6eb"/>
      <!-- Fluffy bangs framing face -->
      <path d="M22 68 L36 62 L42 46 L54 63 L65 48 L76 64 L88 48 L96 64 L110 68 L110 106 L100 106 L100 72 C84 68, 52 68, 36 72 L36 106 L22 106 Z" fill="#cbb7a1"/>
      <path d="M34 67 Q46 53 55 65 Q66 51 77 65 Q87 53 100 67" stroke="#2d2622" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      <line x1="36" y1="69" x2="36" y2="106" stroke="#2d2622" stroke-width="3.6"/>
      <line x1="100" y1="69" x2="100" y2="106" stroke="#2d2622" stroke-width="3.6"/>
      <!-- Little side ribbon bow -->
      <path d="M24 62 C15 56, 14 68, 24 65 C16 71, 20 77, 26 67" stroke="#2d2622" stroke-width="2.6" stroke-linecap="round" fill="#fff6eb"/>
      <circle cx="25" cy="65" r="2.2" fill="#2d2622"/>
      <!-- Rosy blush cheeks -->
      <ellipse cx="45" cy="87" rx="7" ry="4" fill="#f3a9a0" opacity="${mood === 'happy' ? '0.8' : '0.48'}"/>
      <ellipse cx="91" cy="87" rx="7" ry="4" fill="#f3a9a0" opacity="${mood === 'happy' ? '0.8' : '0.48'}"/>
      <!-- Eyes & mouth -->
      <g transform="translate(3, 0)">
        ${eyeLeft}
        ${eyeRight}
        ${mouth}
      </g>
    </svg>
  `;
}

export function renderCatSvg(mood = 'normal') {
  const eyes =
    mood === 'happy'
      ? `<path d="M40 52 Q47 45 54 52" stroke="#242221" stroke-width="4" stroke-linecap="round" fill="none"/>
         <path d="M76 52 Q83 45 90 52" stroke="#242221" stroke-width="4" stroke-linecap="round" fill="none"/>`
      : mood === 'excited'
      ? `<circle cx="47" cy="52" r="5" fill="#242221"/><circle cx="45" cy="50" r="1.8" fill="#fff"/>
         <circle cx="83" cy="52" r="5" fill="#242221"/><circle cx="81" cy="50" r="1.8" fill="#fff"/>`
      : mood === 'blink'
      ? `<line x1="41" y1="53" x2="53" y2="53" stroke="#242221" stroke-width="3.8" stroke-linecap="round"/>
         <line x1="77" y1="53" x2="89" y2="53" stroke="#242221" stroke-width="3.8" stroke-linecap="round"/>`
      : `<circle cx="47" cy="53" r="4.2" fill="#242221"/>
         <circle cx="83" cy="53" r="4.2" fill="#242221"/>`;

  const paws =
    mood === 'excited'
      ? `<path d="M24 76 C18 64, 30 58, 36 68" fill="#ffffff" stroke="#242221" stroke-width="4.2" stroke-linecap="round"/>
         <path d="M106 76 C112 64, 100 58, 94 68" fill="#ffffff" stroke="#242221" stroke-width="4.2" stroke-linecap="round"/>`
      : '';

  const blush =
    mood === 'happy' || mood === 'excited'
      ? `<ellipse cx="36" cy="62" rx="6" ry="3.5" fill="#f7b3a8" opacity="0.72"/>
         <ellipse cx="94" cy="62" rx="6" ry="3.5" fill="#f7b3a8" opacity="0.72"/>`
      : '';

  return `
    <svg viewBox="0 0 130 96" width="124" height="90" fill="none">
      <!-- Plump mochi cat silhouette matching f_16.png -->
      <path
        d="M14 96 C14 66, 22 44, 36 38 C38 20, 48 14, 57 28 C62 27, 68 27, 73 28 C82 14, 92 20, 94 38 C108 44, 116 66, 116 96 Z"
        fill="#ffffff"
        stroke="#242221"
        stroke-width="4.6"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
      ${blush}
      ${eyes}
      <!-- Signature :3 cat mouth -->
      <path d="M56 62 C58 67, 63 67, 65 62 C67 67, 72 67, 74 62" stroke="#242221" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
      ${paws}
    </svg>
  `;
}

export class MascotController {
  constructor({ audio }) {
    this.audio = audio;
    this.girlBtn = document.getElementById('mascot-girl-btn');
    this.catBtn = document.getElementById('mascot-cat-btn');
    this.girlBubble = document.getElementById('girl-bubble');
    this.catBubble = document.getElementById('cat-bubble');
    this.catPrompt = document.getElementById('cat-prompt');
    this.profileAvatar = document.getElementById('profile-avatar');

    this.girlIdx = 0;
    this.catIdx = 0;
    this.girlMood = 'normal';
    this.catMood = 'normal';
    this.typeTimers = new Map();

    this._renderInitial();
    this._bindEvents();
    this._startIdleBlink();
  }

  _renderInitial() {
    this.girlBtn.innerHTML = renderGirlSvg('normal');
    this.catBtn.innerHTML = renderCatSvg('normal');
    if (this.profileAvatar) {
      this.profileAvatar.innerHTML = renderGirlSvg('normal');
    }
  }

  showWelcomeGreeting() {
    this.catIdx = 0;
    this._typeBubble(this.catBubble, CAT_LINES[0], 34);
    if (this.catPrompt) this.catPrompt.classList.add('is-visible');
  }

  reactToSticker(count) {
    // Occasional delighted mascot blink/bounce on milestone sticker counts
    if (count === 1 || count % 5 === 0) {
      this._flashCatMood('happy', 900);
    }
  }

  _bindEvents() {
    this.girlBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playMascotPop(true);

      const line = GIRL_LINES[this.girlIdx % GIRL_LINES.length];
      this.girlIdx++;
      this._hideBubble(this.catBubble);
      this._typeBubble(this.girlBubble, line, 30);
      this._flashGirlMood('happy', 1300);
      this._bounce(this.girlBtn);
    });

    this.catBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.unlock();
      this.audio.playMascotPop(false);

      if (this.catPrompt) this.catPrompt.classList.remove('is-visible');
      this.catIdx = (this.catIdx + 1) % CAT_LINES.length;
      const line = CAT_LINES[this.catIdx];
      this._hideBubble(this.girlBubble);
      this._typeBubble(this.catBubble, line, 28);
      this._flashCatMood(this.catIdx % 2 === 1 ? 'excited' : 'happy', 1400);
      this._bounce(this.catBtn);
    });
  }

  _bounce(el) {
    el.classList.remove('is-bouncing');
    void el.offsetWidth;
    el.classList.add('is-bouncing');
  }

  _flashGirlMood(mood, ms) {
    clearTimeout(this._girlMoodTimer);
    this.girlMood = mood;
    this.girlBtn.innerHTML = renderGirlSvg(mood);
    this._girlMoodTimer = setTimeout(() => {
      this.girlMood = 'normal';
      this.girlBtn.innerHTML = renderGirlSvg('normal');
    }, ms);
  }

  _flashCatMood(mood, ms) {
    clearTimeout(this._catMoodTimer);
    this.catMood = mood;
    this.catBtn.innerHTML = renderCatSvg(mood);
    this._catMoodTimer = setTimeout(() => {
      this.catMood = 'normal';
      this.catBtn.innerHTML = renderCatSvg('normal');
    }, ms);
  }

  _hideBubble(el) {
    if (!el) return;
    clearInterval(this.typeTimers.get(el));
    el.classList.remove('is-visible');
  }

  _typeBubble(el, text, charDelay = 30) {
    if (!el) return;
    clearInterval(this.typeTimers.get(el));
    el.innerHTML = '';
    el.classList.add('is-visible');

    let i = 0;
    const timer = setInterval(() => {
      i++;
      el.innerText = text.slice(0, i);
      if (i >= text.length) {
        clearInterval(timer);
      }
    }, charDelay);
    this.typeTimers.set(el, timer);
  }

  _startIdleBlink() {
    setInterval(() => {
      if (this.girlMood === 'normal' && Math.random() < 0.55) {
        this.girlBtn.innerHTML = renderGirlSvg('blink');
        setTimeout(() => {
          if (this.girlMood === 'normal') this.girlBtn.innerHTML = renderGirlSvg('normal');
        }, 150);
      }
      if (this.catMood === 'normal' && Math.random() < 0.45) {
        this.catBtn.innerHTML = renderCatSvg('blink');
        setTimeout(() => {
          if (this.catMood === 'normal') this.catBtn.innerHTML = renderCatSvg('normal');
        }, 150);
      }
    }, 3400);
  }
}
