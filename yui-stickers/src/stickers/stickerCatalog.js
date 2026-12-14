/**
 * Authentic hand-drawn yui.-style vector sticker library traced from the reference video:
 *  - Rabbit ears peek (うさぎ)
 *  - Calligraphic yui. signature
 *  - Cute bow ribbon (りぼん)
 *  - Little fish (おさかな)
 *  - Chubby cat (ねこ)
 *  - Paw print (にくきゅう)
 *  - Carrot (にんじん)
 *  - Sleepy curly-tail cat (ねむねこ)
 */
export const BUILTIN_STICKERS = [
  {
    id: 'rabbit',
    name: 'うさぎ',
    aspect: 1.0,
    baseWidth: 102,
    draw(ctx, ink) {
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Adorable peeking bunny ears & dome head (matches t_14.0.png!)
      ctx.beginPath();
      ctx.moveTo(86, 294);
      ctx.bezierCurveTo(78, 250, 86, 212, 102, 198);
      // Left tall bunny ear
      ctx.bezierCurveTo(84, 126, 98, 72, 134, 70);
      ctx.bezierCurveTo(164, 68, 174, 114, 172, 166);
      // Crown dip between ears
      ctx.quadraticCurveTo(192, 162, 208, 168);
      // Right tall bunny ear
      ctx.bezierCurveTo(208, 112, 224, 66, 258, 70);
      ctx.bezierCurveTo(292, 74, 298, 134, 276, 200);
      // Right cheek down
      ctx.bezierCurveTo(296, 218, 304, 254, 294, 294);
      ctx.stroke();

      // Tiny minimalist dot eyes
      ctx.beginPath();
      ctx.arc(154, 242, 8.5, 0, Math.PI * 2);
      ctx.arc(226, 242, 8.5, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'yui',
    name: 'yui.',
    aspect: 1.95,
    baseWidth: 196,
    draw(ctx, ink) {
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = 18;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Calligraphic "yui." signature matching t_14.0.png & p_10.98.png!
      ctx.beginPath();
      ctx.moveTo(74, 152);
      ctx.bezierCurveTo(96, 108, 128, 78, 138, 104);
      ctx.bezierCurveTo(146, 130, 74, 244, 58, 238);
      ctx.bezierCurveTo(44, 232, 72, 180, 146, 142);
      ctx.bezierCurveTo(186, 120, 216, 98, 218, 126);
      ctx.bezierCurveTo(220, 154, 204, 174, 240, 172);
      ctx.bezierCurveTo(276, 170, 306, 142, 314, 122);
      ctx.bezierCurveTo(304, 174, 342, 188, 396, 162);
      ctx.bezierCurveTo(444, 138, 492, 114, 558, 98);
      ctx.stroke();

      // i dot + signature end dot
      ctx.beginPath();
      ctx.arc(406, 86, 12, 0, Math.PI * 2);
      ctx.arc(544, 178, 14, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'ribbon',
    name: 'りぼん',
    aspect: 1.15,
    baseWidth: 100,
    draw(ctx, ink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 16;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Left loop
      ctx.beginPath();
      ctx.moveTo(192, 188);
      ctx.bezierCurveTo(132, 114, 72, 118, 74, 172);
      ctx.bezierCurveTo(76, 224, 138, 226, 192, 188);
      // Right loop
      ctx.bezierCurveTo(246, 114, 308, 118, 306, 172);
      ctx.bezierCurveTo(304, 224, 242, 226, 192, 188);
      ctx.stroke();

      // Two fluttering ribbon tails
      ctx.beginPath();
      ctx.moveTo(186, 196);
      ctx.quadraticCurveTo(154, 244, 136, 276);
      ctx.moveTo(198, 196);
      ctx.quadraticCurveTo(230, 244, 250, 274);
      ctx.stroke();
    },
  },
  {
    id: 'fish',
    name: 'おさかな',
    aspect: 1.35,
    baseWidth: 112,
    draw(ctx, ink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 15;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Cute plump fish body + forked tail (matches t_14.0.png!)
      ctx.beginPath();
      ctx.moveTo(74, 190);
      ctx.bezierCurveTo(118, 112, 246, 110, 316, 174);
      ctx.lineTo(372, 132);
      ctx.lineTo(366, 248);
      ctx.lineTo(316, 206);
      ctx.bezierCurveTo(246, 270, 118, 268, 74, 190);
      ctx.closePath();
      ctx.stroke();

      // Little X eye
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(134, 176);
      ctx.lineTo(158, 200);
      ctx.moveTo(158, 176);
      ctx.lineTo(134, 200);
      ctx.stroke();
    },
  },
  {
    id: 'cat',
    name: 'ねこ',
    aspect: 1.0,
    baseWidth: 112,
    draw(ctx, ink) {
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Center mascot chubby sitting cat (matches t_1.2.png!)
      ctx.beginPath();
      ctx.moveTo(118, 248);
      ctx.bezierCurveTo(72, 224, 68, 152, 112, 120);
      // Left ear
      ctx.bezierCurveTo(116, 78, 146, 66, 168, 96);
      ctx.quadraticCurveTo(192, 92, 214, 98);
      // Right ear
      ctx.bezierCurveTo(234, 68, 264, 78, 268, 120);
      ctx.bezierCurveTo(306, 146, 304, 216, 266, 246);
      // Plump lower belly
      ctx.bezierCurveTo(278, 286, 248, 316, 190, 316);
      ctx.bezierCurveTo(132, 316, 108, 288, 118, 248);
      ctx.stroke();

      // Little wagging tail on right
      ctx.beginPath();
      ctx.moveTo(270, 260);
      ctx.bezierCurveTo(298, 268, 322, 250, 326, 228);
      ctx.stroke();

      // Two cute pill eyes
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(148, 168);
      ctx.lineTo(148, 192);
      ctx.moveTo(196, 168);
      ctx.lineTo(196, 192);
      ctx.stroke();
    },
  },
  {
    id: 'paw',
    name: 'にくきゅう',
    aspect: 1.0,
    baseWidth: 94,
    draw(ctx, ink) {
      ctx.fillStyle = ink;

      // Central big paw pad (rounded heart-bean shape matching t_1.2.png!)
      ctx.beginPath();
      ctx.moveTo(190, 178);
      ctx.bezierCurveTo(240, 178, 270, 228, 256, 266);
      ctx.bezierCurveTo(246, 294, 214, 288, 190, 280);
      ctx.bezierCurveTo(166, 288, 134, 294, 124, 266);
      ctx.bezierCurveTo(110, 228, 140, 178, 190, 178);
      ctx.fill();

      // Four cute bean toes
      const toes = [
        [108, 174, 24, 30, -0.35],
        [160, 126, 25, 32, -0.14],
        [220, 126, 25, 32, 0.14],
        [272, 174, 24, 30, 0.35],
      ];
      for (const [x, y, rx, ry, rot] of toes) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
  },
  {
    id: 'carrot',
    name: 'にんじん',
    aspect: 0.85,
    baseWidth: 88,
    draw(ctx, ink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      ctx.save();
      ctx.translate(190, 190);
      ctx.rotate(0.28);
      ctx.translate(-190, -190);

      // Leafy green-style top sprouts
      ctx.beginPath();
      ctx.moveTo(190, 124);
      ctx.bezierCurveTo(164, 96, 152, 74, 168, 68);
      ctx.bezierCurveTo(182, 62, 188, 92, 190, 114);
      ctx.bezierCurveTo(194, 84, 206, 56, 222, 64);
      ctx.bezierCurveTo(234, 70, 218, 102, 194, 124);
      ctx.stroke();

      // Tapered carrot body
      ctx.beginPath();
      ctx.moveTo(132, 148);
      ctx.quadraticCurveTo(190, 118, 248, 148);
      ctx.bezierCurveTo(254, 206, 222, 294, 190, 322);
      ctx.bezierCurveTo(158, 294, 126, 206, 132, 148);
      ctx.closePath();
      ctx.stroke();

      // Cute horizontal carrot lines
      ctx.beginPath();
      ctx.moveTo(144, 186);
      ctx.lineTo(180, 192);
      ctx.moveTo(202, 224);
      ctx.lineTo(232, 220);
      ctx.moveTo(158, 258);
      ctx.lineTo(184, 260);
      ctx.stroke();

      ctx.restore();
    },
  },
  {
    id: 'sleepyCat',
    name: 'ねむねこ',
    aspect: 1.15,
    baseWidth: 112,
    draw(ctx, ink) {
      ctx.strokeStyle = ink;
      ctx.fillStyle = ink;
      ctx.lineWidth = 14;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Sleepy loaf cat with curly tail loop (top-left of t_1.2.png!)
      ctx.beginPath();
      ctx.moveTo(174, 272);
      ctx.bezierCurveTo(96, 272, 64, 224, 82, 166);
      ctx.bezierCurveTo(90, 114, 122, 92, 146, 124);
      ctx.quadraticCurveTo(176, 118, 202, 124);
      ctx.bezierCurveTo(226, 92, 258, 114, 264, 164);
      ctx.bezierCurveTo(280, 206, 268, 252, 232, 266);
      // Curly swirl tail
      ctx.bezierCurveTo(212, 274, 204, 246, 224, 238);
      ctx.bezierCurveTo(246, 230, 268, 270, 304, 246);
      ctx.stroke();

      // Sleepy horizontal eyes + tiny dot
      ctx.beginPath();
      ctx.moveTo(132, 196);
      ctx.lineTo(154, 196);
      ctx.moveTo(186, 196);
      ctx.lineTo(208, 196);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(322, 228, 8, 0, Math.PI * 2);
      ctx.fill();
    },
  },
];
