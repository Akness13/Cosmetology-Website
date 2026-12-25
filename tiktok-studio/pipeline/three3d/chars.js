// Плоские 2D-персонажи «Мамы дома», нарисованные Canvas 2D: толстый контур, cel-заливка.
// Все функции рисуют в холст 600×1400 (полный рост) или квадратные вставки.
export const INK = '#0b0d14';
const SKIN = '#f1ece1';

function outline(g, w = 11) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function outlineP(g, path, w = 11) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(path); }
function stick(g, pts, w = 15) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineWidth = w; g.strokeStyle = INK; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function hand(g, x, y, r = 22, col = SKIN) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); outline(g, 8); }
function rim(g, path, col, blur = 10) { g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.fill(path); g.restore(); }

// ---------------------------------------------------------------- ГЕРОЙ
// p: view front|back, pose stand|mouth|fist|walk|frozen|reach, eyes dot|wide|shut, mouth line|o|wave|tight,
//    phase (шаг), pale 0..1, jolt 0..1, phone 0..1 (свечение телефона в кулаке)
export function drawHero(g, p = {}) {
  const view = p.view || 'front', pose = p.pose || 'stand', ph = p.phase || 0;
  const jx = (p.jolt || 0) * 8;
  g.save(); g.translate(jx, 0);
  // ноги
  const lift = pose === 'walk' ? Math.max(0, Math.sin(ph)) * 40 : 0, lift2 = pose === 'walk' ? Math.max(0, -Math.sin(ph)) * 40 : 0;
  stick(g, [[262, 990], [255, 1345 - lift]], 17); stick(g, [[338, 990], [345, 1345 - lift2]], 17);
  for (const [x, y] of [[248, 1352 - lift], [352, 1352 - lift2]]) { g.beginPath(); g.ellipse(x, y, 34, 17, 0, 0, 7); g.fillStyle = '#e9e6df'; g.fill(); outline(g, 8); }
  // руки за телом (для вида сзади рисуем поверх позже)
  const sh = pose === 'frozen' ? 478 : 500;
  const armsBehind = () => {
    if (pose === 'stand') { stick(g, [[215, sh], [188, 760], [184, 950]]); stick(g, [[385, sh], [412, 760], [416, 950]]); }
    if (pose === 'frozen') { stick(g, [[222, sh], [206, 720], [204, 945]]); stick(g, [[378, sh], [394, 720], [396, 945]]); }
    if (pose === 'walk') { stick(g, [[215, sh], [150, 690], [132, 820]]); stick(g, [[385, sh], [450, 690], [468, 820]]); }
    if (pose === 'reach') { stick(g, [[215, sh], [190, 760], [186, 950]]); }
  };
  armsBehind();
  // худи
  const body = new Path2D();
  body.moveTo(208, 470); body.bezierCurveTo(250, 450, 350, 450, 392, 470); body.bezierCurveTo(420, 600, 428, 820, 424, 1005);
  body.bezierCurveTo(340, 1022, 260, 1022, 176, 1005); body.bezierCurveTo(172, 820, 180, 600, 208, 470); body.closePath();
  g.fillStyle = '#4b505b'; g.fill(body);
  g.save(); g.clip(body); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(330, 440, 200, 600); g.restore();
  if (view === 'front') {
    g.beginPath(); g.roundRect(226, 790, 148, 110, 22); g.lineWidth = 6; g.strokeStyle = 'rgba(10,12,20,.7)'; g.stroke();
    stick(g, [[276, 488], [270, 600]], 5); stick(g, [[324, 488], [330, 600]], 5);
  } else {
    // капюшон на спине
    g.beginPath(); g.moveTo(222, 476); g.bezierCurveTo(230, 640, 370, 640, 378, 476); g.fillStyle = '#3e434d'; g.fill(); outline(g, 8);
  }
  outlineP(g, body, 11);
  // голова
  const hx = 300, hy = 300;
  if (view === 'front') {
    g.beginPath(); g.ellipse(hx, hy, 165, 180, 0, 0, 7);
    const pale = p.pale || 0;
    g.fillStyle = pale ? `rgb(${241 - 18 * pale},${236 - 8 * pale},${225 + 6 * pale})` : SKIN; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(40,30,20,.12)'; g.beginPath(); g.ellipse(hx + 70, hy + 30, 150, 190, 0, 0, 7); g.fill(); g.restore();
    g.beginPath(); g.ellipse(hx, hy, 165, 180, 0, 0, 7); outline(g, 12);
    // волосы: вихор + прядь на лоб
    g.beginPath(); g.moveTo(140, 250);
    g.bezierCurveTo(130, 130, 220, 92, 300, 96); g.lineTo(318, 62); g.lineTo(338, 104); g.lineTo(372, 82); g.lineTo(380, 122);
    g.bezierCurveTo(440, 150, 470, 200, 460, 252); g.bezierCurveTo(420, 210, 380, 200, 330, 214);
    g.lineTo(300, 262); g.lineTo(286, 214); g.bezierCurveTo(230, 206, 180, 220, 140, 250); g.closePath();
    g.fillStyle = '#3a2618'; g.fill(); outline(g, 9);
    // брови (страх)
    const by = p.eyes === 'wide' ? 238 : 252;
    stick(g, [[196, by + 20], [262, by]], 9); stick(g, [[404, by + 20], [338, by]], 9);
    // глаза
    for (const ex of [235, 365]) {
      if (p.eyes === 'wide') { g.beginPath(); g.arc(ex, 325, 34, 0, 7); g.fillStyle = '#fff'; g.fill(); outline(g, 7); g.beginPath(); g.arc(ex, 327, p.shine ? 13 : 9, 0, 7); g.fillStyle = INK; g.fill(); if (p.shine) { g.beginPath(); g.arc(ex + 5, 321, 4.5, 0, 7); g.fillStyle = '#fff'; g.fill(); } }
      else if (p.eyes === 'shut') { g.beginPath(); g.moveTo(ex - 24, 330); g.quadraticCurveTo(ex, 318, ex + 24, 330); outline(g, 8); }
      else { g.beginPath(); g.arc(ex, 330, p.shine ? 16 : 14, 0, 7); g.fillStyle = INK; g.fill(); if (p.shine) { g.beginPath(); g.arc(ex + 5, 324, 5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(ex - 5, 336, 2.2, 0, 7); g.fill(); } }
    }
    // рот
    const m = p.mouth || 'line';
    if (m === 'o') { g.beginPath(); g.ellipse(300, 432, 17, 24, 0, 0, 7); g.fillStyle = INK; g.fill(); }
    if (m === 'line') stick(g, [[275, 430], [325, 430]], 8);
    if (m === 'tight') stick(g, [[282, 428], [318, 428]], 9);
    if (m === 'wave') { g.beginPath(); g.moveTo(265, 432); for (let i = 1; i <= 6; i++) g.lineTo(265 + i * 12, 432 + (i % 2 ? -8 : 8)); outline(g, 7); }
    if (pale) { g.beginPath(); g.moveTo(452, 280); g.quadraticCurveTo(470, 310, 456, 322); g.quadraticCurveTo(440, 310, 452, 280); g.fillStyle = 'rgba(190,225,255,.9)'; g.fill(); outline(g, 4); }
  } else {
    // вид сзади: затылок — волосы, уши
    for (const ex of [138, 462]) { g.beginPath(); g.ellipse(ex, 315, 22, 34, 0, 0, 7); g.fillStyle = SKIN; g.fill(); outline(g, 8); }
    g.beginPath(); g.ellipse(hx, hy, 165, 180, 0, 0, 7); g.fillStyle = '#3a2618'; g.fill(); outline(g, 12);
    g.strokeStyle = 'rgba(255,210,150,.18)'; g.lineWidth = 5; for (const k of [-70, -25, 25, 70]) { g.beginPath(); g.moveTo(hx + k * .3, 140); g.quadraticCurveTo(hx + k, 300, hx + k * .85, 460); g.stroke(); }
  }
  // руки поверх (позы с кистями у лица / у груди)
  if (pose === 'mouth') { stick(g, [[215, sh], [168, 650], [262, 438]]); stick(g, [[385, sh], [432, 650], [338, 440]]); hand(g, 272, 436, 30); hand(g, 328, 438, 30); }
  if (pose === 'fist') {
    stick(g, [[215, sh], [168, 650], [272, 438]]); hand(g, 284, 436, 30);
    stick(g, [[385, sh], [430, 700], [330, 660]]);
    if (p.phone) { g.save(); g.filter = 'blur(10px)'; g.fillStyle = `rgba(170,205,255,${.8 * p.phone})`; g.beginPath(); g.arc(318, 652, 40, 0, 7); g.fill(); g.restore(); }
    g.beginPath(); g.roundRect(296, 618, 46, 70, 8); g.fillStyle = '#1c2230'; g.fill(); outline(g, 6); hand(g, 322, 660, 28);
  }
  if (pose === 'walk' || pose === 'stand' || pose === 'frozen') {
    const pts = pose === 'walk' ? [[132, 826], [468, 826]] : pose === 'frozen' ? [[204, 952], [396, 952]] : [[184, 956], [416, 956]];
    for (const [x, y] of pts) hand(g, x, y, 22);
  }
  if (pose === 'reach') { stick(g, [[385, sh], [440, 700], [478, 880]]); hand(g, 482, 892, 24); hand(g, 186, 956, 22); }
  g.restore();
}

// ---------------------------------------------------------------- СУЩЕСТВО
// p: view front|back|side, tilt (рад), phone 0..1 (свечение в правой руке), smile 0..1, rimCol (контровой свет)
export function drawCreature(g, p = {}) {
  const view = p.view || 'front', tilt = p.tilt ?? 0.3, ph = p.phase || 0;
  const dress = new Path2D();
  if (view === 'side') { dress.moveTo(255, 470); dress.bezierCurveTo(240, 650, 230, 850, 220, 1030); dress.lineTo(400, 1030); dress.bezierCurveTo(380, 850, 360, 650, 345, 470); dress.closePath(); }
  else { dress.moveTo(212, 470); dress.bezierCurveTo(196, 650, 168, 850, 158, 1040); dress.lineTo(442, 1040); dress.bezierCurveTo(432, 850, 404, 650, 388, 470); dress.closePath(); }
  const headPath = () => { const hp = new Path2D(); hp.ellipse(0, 0, 160, 176, 0, 0, 7); hp.arc(view === 'side' ? -120 : 0, view === 'side' ? -130 : -158, 62, 0, 7); return hp; };
  if (p.rimCol) { // контровой свет: размытый силуэт под фигурой
    rim(g, dress, p.rimCol, 12);
    g.save(); g.translate(300, 280); g.rotate(tilt); rim(g, headPath(), p.rimCol, 12); g.restore();
  }
  if (p.faceOnly) { drawHeadOnly(); return; }
  // ноги
  const l1 = Math.max(0, Math.sin(ph)) * 30, l2 = Math.max(0, -Math.sin(ph)) * 30;
  stick(g, [[255, 1030], [250, 1362 - l1]], 16); stick(g, [[345, 1030], [352, 1362 - l2]], 16);
  g.fillStyle = INK; g.beginPath(); g.ellipse(242, 1368 - l1, 32, 14, 0, 0, 7); g.ellipse(360, 1368 - l2, 32, 14, 0, 0, 7); g.fill();
  // руки (слишком длинные)
  if (view === 'side') { stick(g, [[300, 490], [330, 760], [420, 790]]); }
  else {
    stick(g, [[220, 485], [172, 700], [150, 1100]]);
    if (p.phone !== undefined) stick(g, [[380, 485], [438, 640], [452, 760], [410, 820]]); else stick(g, [[380, 485], [428, 700], [450, 1100]]);
  }
  // платье
  g.fillStyle = '#3b3d45'; g.fill(dress);
  g.save(); g.clip(dress); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(view === 'back' ? 170 : 320, 440, 180, 700); g.restore();
  outlineP(g, dress, 11);
  // телефон в руке
  if (p.phone !== undefined) {
    const px = view === 'side' ? 432 : 404, py = view === 'side' ? 776 : 812;
    if (p.phone > 0) { g.save(); g.filter = 'blur(12px)'; g.fillStyle = `rgba(180,215,255,${.9 * p.phone})`; g.beginPath(); g.arc(px, py, 48, 0, 7); g.fill(); g.restore(); }
    g.beginPath(); g.roundRect(px - 20, py - 34, 40, 66, 7); g.fillStyle = p.phone > 0 ? `rgb(${60 + 170 * p.phone},${70 + 170 * p.phone},${90 + 160 * p.phone})` : '#151a24'; g.fill(); outline(g, 6);
    stick(g, [[px - 24, py + 10], [px + 18, py + 14]], 9); stick(g, [[px - 22, py - 8], [px + 20, py - 6]], 8);
  }
  drawHeadOnly();
  function drawHeadOnly() {
  // голова с неестественным наклоном
  g.save(); g.translate(300, 280); g.rotate(tilt);
  const HAIR = '#2a1d17';
  if (view === 'back') {
    for (const ex of [-150, 150]) { g.beginPath(); g.ellipse(ex, 30, 22, 34, 0, 0, 7); g.fillStyle = SKIN; g.fill(); outline(g, 8); }
    g.beginPath(); g.ellipse(0, 0, 160, 176, 0, 0, 7); g.fillStyle = HAIR; g.fill(); outline(g, 12);
    g.beginPath(); g.arc(0, -158, 62, 0, 7); g.fillStyle = HAIR; g.fill(); outline(g, 12);
    g.strokeStyle = 'rgba(255,200,130,.3)'; g.lineWidth = 5; for (const k of [-60, -20, 20, 60]) { g.beginPath(); g.moveTo(k * .3, -150); g.quadraticCurveTo(k, -20, k * .8, 130); g.stroke(); }
  } else if (view === 'side') {
    g.beginPath(); g.arc(-120, -130, 62, 0, 7); g.fillStyle = HAIR; g.fill(); outline(g, 12);
    g.beginPath(); g.ellipse(0, 0, 160, 176, 0, 0, 7); g.fillStyle = SKIN; g.fill();
    g.save(); g.clip(); g.fillStyle = HAIR; g.beginPath(); g.ellipse(-70, -40, 150, 170, 0, 0, 7); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, 0, 160, 176, 0, 0, 7); outline(g, 12);
    g.beginPath(); g.moveTo(158, 10); g.quadraticCurveTo(182, 26, 158, 44); outline(g, 8);              // нос
    g.beginPath(); g.ellipse(88, -8, 30, 52, 0.05, 0, 7); g.fillStyle = INK; g.fill();                     // огромный чёрный глаз
    g.beginPath(); g.ellipse(80, -26, 8, 12, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill();
    // улыбка до уха
    g.beginPath(); g.moveTo(150, 86); g.quadraticCurveTo(60, 128, -40, 70); g.quadraticCurveTo(60, 104, 150, 86); g.fillStyle = '#fbf8f0'; g.fill(); outline(g, 8);
    for (let x = 0; x < 140; x += 18) stick(g, [[x, 92 + (x < 60 ? -8 : 0)], [x + 2, 104]], 3);
  } else {
    g.beginPath(); g.ellipse(0, 0, 160, 176, 0, 0, 7); g.fillStyle = SKIN; g.fill();
    g.save(); g.clip(); g.fillStyle = 'rgba(40,30,20,.12)'; g.beginPath(); g.ellipse(70, 30, 150, 190, 0, 0, 7); g.fill();
    g.fillStyle = HAIR; g.beginPath(); g.moveTo(-170, -40); g.bezierCurveTo(-150, -190, 150, -190, 170, -40); g.bezierCurveTo(110, -110, 30, -120, 0, -98); g.bezierCurveTo(-30, -120, -110, -110, -170, -40); g.fill(); g.restore();
    g.beginPath(); g.ellipse(0, 0, 160, 176, 0, 0, 7); outline(g, 12);
    g.beginPath(); g.arc(0, -158, 62, 0, 7); g.fillStyle = HAIR; g.fill(); outline(g, 12);
    for (const ex of [-66, 66]) { g.beginPath(); g.ellipse(ex, 4, 40, 56, 0, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.ellipse(ex - 12, -18, 10, 14, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); }
    const s = p.smile ?? 1;
    g.beginPath(); g.moveTo(-150, 78); g.quadraticCurveTo(0, 118 + 30 * s, 150, 78); g.quadraticCurveTo(0, 150 + 40 * s, -150, 78); g.fillStyle = '#fbf8f0'; g.fill(); outline(g, 8);
    for (let x = -120; x <= 120; x += 20) stick(g, [[x, 92 + Math.abs(x) * -.05 + 14 * s], [x, 108 + 22 * s - Math.abs(x) * .12]], 3);
  }
  g.restore();
  }
}

// ---------------------------------------------------------------- РЕКВИЗИТ
export function drawCoat(g, p = {}) { // пальто: hanging — висит на крючке, иначе брошено на стул
  const pocketGlow = p.glow || 0;
  const c = new Path2D();
  if (p.hanging) { c.moveTo(150, 60); c.bezierCurveTo(230, 20, 270, 20, 350, 60); c.lineTo(400, 300); c.bezierCurveTo(430, 600, 430, 900, 420, 1080); c.lineTo(80, 1080); c.bezierCurveTo(70, 900, 70, 600, 100, 300); c.closePath(); }
  else { c.moveTo(110, 40); c.bezierCurveTo(200, 10, 300, 10, 390, 40); c.lineTo(420, 300); c.bezierCurveTo(430, 450, 400, 600, 380, 680); c.lineTo(120, 680); c.bezierCurveTo(90, 560, 70, 420, 80, 300); c.closePath(); }
  g.fillStyle = '#c8a77a'; g.fill(c);
  g.save(); g.clip(c); g.fillStyle = 'rgba(80,50,20,.28)'; g.fillRect(250, 0, 250, 1100); g.fillStyle = '#b08e62'; g.fillRect(234, 40, 22, 1080); g.restore();
  outlineP(g, c, 11);
  const [px, py, pw, ph] = p.hanging ? [130, 620, 110, 90] : [150, 320, 90, 70];
  if (pocketGlow > 0) { g.save(); g.filter = 'blur(14px)'; g.fillStyle = `rgba(190,220,255,${pocketGlow})`; g.fillRect(px - 10, py - 10, pw + 20, ph + 20); g.restore(); }
  g.beginPath(); g.rect(px, py, pw, ph); g.fillStyle = pocketGlow > 0 ? `rgba(220,235,255,${.6 * pocketGlow})` : 'rgba(0,0,0,0)'; g.fill(); outline(g, 8);
  g.fillStyle = INK; for (const y of (p.hanging ? [300, 450, 600, 750] : [200, 300, 400])) { g.beginPath(); g.arc(282, y, 9, 0, 7); g.fill(); }
}
export function drawPhoneHands(g, p = {}) { // вставка 800×800: руки героя печатают, экран на минимальной яркости
  const glow = p.glow ?? 1, typed = p.text || '';
  g.save(); g.filter = 'blur(30px)'; g.fillStyle = `rgba(120,160,230,${.5 * glow})`; g.fillRect(200, 140, 400, 560); g.restore();
  g.beginPath(); g.roundRect(250, 120, 300, 560, 36); g.fillStyle = '#10141c'; g.fill(); outline(g, 12);
  g.beginPath(); g.roundRect(270, 150, 260, 490, 20); g.fillStyle = `rgb(${30 + 50 * glow},${40 + 70 * glow},${70 + 90 * glow})`; g.fill();
  // трещина
  stick(g, [[470, 160], [430, 260], [455, 330], [400, 420]], 3);
  // пузырь сообщения
  g.beginPath(); g.roundRect(300, 420, 210, 70, 18); g.fillStyle = 'rgba(120,170,255,.9)'; g.fill();
  g.fillStyle = '#fff'; g.font = '600 30px Osw'; g.textBaseline = 'middle'; g.fillText(typed, 316, 456);
  // пальцы-варежки
  for (const [x, y, r] of [[230, 560, 70], [570, 560, 70], [360, 600, 34], [440, 590, 34]]) { g.beginPath(); g.ellipse(x, y, r * .8, r, 0, 0, 7); g.fillStyle = SKIN; g.fill(); outline(g, 10); }
  stick(g, [[200, 640], [140, 800]], 22); stick(g, [[600, 640], [660, 800]], 22);
}
export function drawKeyNote(g) { // вставка 800×800: рука, ключ с красной биркой, сложенная записка
  stick(g, [[620, 800], [520, 560]], 22);
  g.save(); g.translate(400, 380); g.rotate(-0.25);
  g.beginPath(); g.rect(-150, -40, 250, 170); g.fillStyle = '#f2ecdc'; g.fill(); outline(g, 9);
  g.strokeStyle = 'rgba(80,110,170,.5)'; g.lineWidth = 3; for (let y = -10; y < 130; y += 26) { g.beginPath(); g.moveTo(-140, y); g.lineTo(90, y); g.stroke(); }
  stick(g, [[-25, -40], [-25, 130]], 4);
  g.restore();
  // ключ
  g.save(); g.translate(330, 330); g.rotate(0.6);
  g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fillStyle = '#c9b27a'; g.fill(); outline(g, 8);
  g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fillStyle = '#0b0d14'; g.fill();
  g.beginPath(); g.rect(30, -9, 150, 18); g.fillStyle = '#c9b27a'; g.fill(); outline(g, 7);
  g.beginPath(); g.moveTo(140, 9); g.lineTo(140, 34); g.lineTo(160, 34); g.lineTo(160, 22); g.lineTo(180, 22); g.lineTo(180, 9); g.fillStyle = '#c9b27a'; g.fill(); outline(g, 6);
  g.beginPath(); g.ellipse(-60, -50, 34, 22, -0.6, 0, 7); g.fillStyle = '#c0392b'; g.fill(); outline(g, 7);
  g.restore();
  // пальцы держат
  for (const [x, y] of [[470, 520], [520, 480], [560, 440]]) { g.beginPath(); g.ellipse(x, y, 34, 44, -0.5, 0, 7); g.fillStyle = SKIN; g.fill(); outline(g, 9); }
}
export function drawNote(g, text) { // вставка 900×900: развёрнутая записка в клетку, почерк мамы
  g.save(); g.translate(450, 470); g.rotate(-0.04);
  g.beginPath(); g.rect(-330, -250, 660, 470); g.fillStyle = '#f4efe2'; g.fill(); outline(g, 10);
  g.strokeStyle = 'rgba(80,120,190,.35)'; g.lineWidth = 2; for (let x = -320; x < 330; x += 30) { g.beginPath(); g.moveTo(x, -250); g.lineTo(x, 220); g.stroke(); } for (let y = -240; y < 220; y += 30) { g.beginPath(); g.moveTo(-330, y); g.lineTo(330, y); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -250); g.lineTo(0, 220); g.stroke();   // сгиб
  g.fillStyle = '#1d3f9a'; g.font = 'italic 700 74px Corm'; g.textBaseline = 'middle';
  const words = text.split(' '); const rows = [[]]; let rw = 0;
  for (const w of words) { const ww = g.measureText(w + ' ').width; if (rw + ww > 560 && rows[rows.length - 1].length) { rows.push([]); rw = 0; } rows[rows.length - 1].push(w); rw += ww; }
  rows.forEach((r, i) => { g.save(); g.translate(-290, -120 + i * 100); g.rotate(-0.02 + i * 0.01); g.fillText(r.join(' '), 0, 0); g.restore(); });
  g.restore();
  for (const [x, y, s] of [[110, 520, 1], [790, 470, -1]]) { stick(g, [[x - 60 * s, 900], [x, y + 60]], 22); g.beginPath(); g.ellipse(x, y, 46, 60, 0.3 * s, 0, 7); g.fillStyle = SKIN; g.fill(); outline(g, 9); }
}
export function drawCreatureHand(g, p = {}) { // вставка 800×800: длинные чёрные пальцы держат телефон
  const glow = p.glow ?? 1;
  if (glow > 0) { g.save(); g.filter = 'blur(40px)'; g.fillStyle = `rgba(170,205,255,${.7 * glow})`; g.fillRect(230, 120, 340, 560); g.restore(); }
  g.beginPath(); g.roundRect(280, 140, 240, 470, 30); g.fillStyle = '#10141c'; g.fill(); outline(g, 12);
  g.beginPath(); g.roundRect(298, 168, 204, 410, 16); g.fillStyle = glow > 0 ? `rgb(${40 + 200 * glow},${50 + 190 * glow},${70 + 170 * glow})` : '#06080c'; g.fill();
  if (glow > 0.3) { g.fillStyle = `rgba(20,30,50,${glow})`; g.font = '600 34px Osw'; g.textAlign = 'center'; g.font = '600 30px Osw'; g.fillText('+7 913 ··· 42 17', 400, 300); g.font = '600 24px Osw'; g.fillText('вызов…', 400, 340); g.textAlign = 'left'; }
  stick(g, [[120, 800], [250, 560], [300, 470]], 20);
  for (const [a, b] of [[[300, 470], [250, 330]], [[300, 470], [540, 420]], [[300, 470], [552, 330]], [[300, 470], [548, 250]]]) stick(g, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 30], b], 13);
}

export function drawSlitEye(g, p = {}) { // глаз, прижатый к щели шкафа (холст 600×900)
  g.fillStyle = '#e6ddcc'; g.fillRect(0, 0, 600, 900);
  g.strokeStyle = 'rgba(90,60,40,.35)'; g.lineWidth = 6; for (const y of [170, 215, 690, 740]) { g.beginPath(); g.moveTo(90, y); g.quadraticCurveTo(300, y + (y < 450 ? -40 : 40), 510, y); g.stroke(); }
  g.beginPath(); g.ellipse(300, 450, 240, 175, 0, 0, 7); g.fillStyle = '#f7f3ea'; g.fill(); outline(g, 14);
  g.save(); g.beginPath(); g.ellipse(300, 450, 240, 175, 0, 0, 7); g.clip();
  g.beginPath(); g.arc(300 + (p.look || 0) * 40, 450, 150, 0, 7); g.fillStyle = INK; g.fill();
  g.beginPath(); g.ellipse(250, 390, 38, 52, -0.4, 0, 7); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill();
  g.beginPath(); g.ellipse(360, 520, 14, 18, 0, 0, 7); g.fillStyle = 'rgba(255,255,255,.5)'; g.fill();
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 275, 600, 60); g.restore();
  g.beginPath(); g.ellipse(300, 450, 240, 175, 0, 0, 7); outline(g, 14);
}

export function drawSlitFingers(g, p = {}) { // длинные чёрные пальцы лезут в щель и цепляются за край дверцы (холст 600×900)
  const k = p.curl ?? 1;
  for (let i = 0; i < 4; i++) {
    const y = 250 + i * 120, len = 300 + (i === 1 || i === 2 ? 90 : 0);
    const ex = 30 + len * k, ey = y + 40 * k + (i - 1.5) * 10;
    g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(ex * 0.45, y - 30, ex * 0.8, y - 20 + 30 * k, ex, ey);
    g.lineWidth = 52; g.strokeStyle = '#3a404c'; g.lineCap = 'round'; g.stroke(); g.lineWidth = 44; g.strokeStyle = '#0c0e14'; g.stroke();
    g.lineWidth = 4; g.strokeStyle = 'rgba(120,130,150,.25)'; g.beginPath(); g.moveTo(10, y - 10); g.bezierCurveTo(ex * 0.45, y - 40, ex * 0.8, y - 30 + 30 * k, ex - 6, ey - 10); g.stroke();
    g.beginPath(); g.ellipse(ex + 6, ey + 4, 16, 9, 0.5, 0, 7); g.fillStyle = '#9aa0a8'; g.fill(); outline(g, 5);   // ноготь
    for (const f of [0.35, 0.65]) { g.beginPath(); g.arc(ex * f, y - 26 + (ey - y) * f * f, 4, 0, 7); g.fillStyle = 'rgba(150,175,220,.5)'; g.fill(); }
  }
}

// ---------------------------------------------------------------- НАСТОЯЩАЯ МАМА (серия 5): за стеклом балкона
// p: eyes me|past|shut, lips blue 0..1, hands glass|write|down|hug|pull, mouth line|o
export function drawRealMom(g, p = {}) {
  const HAIR = '#2a1d17', ROBE = '#6a8fa8', ROBE2 = '#557a93';
  // ноги
  stick(g, [[262, 1040], [258, 1355]], 16); stick(g, [[338, 1040], [342, 1355]], 16);
  g.fillStyle = '#c9a0a8'; g.beginPath(); g.ellipse(250, 1362, 34, 16, 0, 0, 7); g.ellipse(352, 1362, 34, 16, 0, 0, 7); g.fill(); outline(g, 7);
  // халат
  const robe = new Path2D(); robe.moveTo(205, 470); robe.bezierCurveTo(190, 650, 175, 860, 168, 1060); robe.lineTo(432, 1060); robe.bezierCurveTo(425, 860, 410, 650, 395, 470); robe.closePath();
  g.fillStyle = ROBE; g.fill(robe);
  g.save(); g.clip(robe); g.fillStyle = ROBE2; for (let y = 470; y < 1080; y += 46) g.fillRect(150, y, 300, 18); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(320, 440, 160, 700); g.restore();
  outlineP(g, robe, 11);
  g.beginPath(); g.moveTo(255, 470); g.lineTo(300, 640); g.lineTo(345, 470); outline(g, 8);     // запах халата
  stick(g, [[200, 720], [400, 735]], 12);                                                        // пояс
  // руки
  const hands = p.hands || 'glass';
  if (hands === 'glass') { stick(g, [[215, 490], [150, 400], [168, 250]]); stick(g, [[385, 490], [450, 400], [432, 250]]); hand(g, 168, 236, 34); hand(g, 432, 236, 34); }
  else if (hands === 'write') { stick(g, [[215, 490], [175, 700], [170, 900]]); stick(g, [[385, 490], [440, 380], [400, 300]]); hand(g, 396, 290, 26); stick(g, [[396, 285], [384, 250]], 10); }
  else if (hands === 'hug') { stick(g, [[385, 490], [425, 700], [430, 900]]); hand(g, 430, 905, 24); stick(g, [[215, 490], [110, 520], [16, 560]], 16); hand(g, 22, 566, 26); }
  else if (hands === 'pull') { stick(g, [[215, 490], [175, 700], [170, 900]]); hand(g, 170, 905, 24); stick(g, [[385, 490], [490, 560], [584, 600]], 16); hand(g, 578, 604, 26); }
  else { stick(g, [[215, 490], [175, 700], [170, 900]]); stick(g, [[385, 490], [425, 700], [430, 900]]); hand(g, 170, 905, 24); hand(g, 430, 905, 24); }
  // голова
  g.save(); g.translate(300, 290);
  g.beginPath(); g.arc(0, -158, 62, 0, 7); g.fillStyle = HAIR; g.fill(); outline(g, 12);
  g.beginPath(); g.ellipse(0, 0, 155, 170, 0, 0, 7); g.fillStyle = '#e9e6ee'; g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(120,150,200,.18)'; g.fillRect(-160, -170, 320, 340);
  g.fillStyle = HAIR; g.beginPath(); g.moveTo(-170, -30); g.bezierCurveTo(-150, -190, 150, -190, 170, -30); g.bezierCurveTo(100, -100, 30, -112, 0, -92); g.bezierCurveTo(-30, -112, -100, -100, -170, -30); g.fill(); g.restore();
  g.beginPath(); g.ellipse(0, 0, 155, 170, 0, 0, 7); outline(g, 12);
  // иней в волосах
  g.fillStyle = 'rgba(235,245,255,.9)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(-130 + i * 17, -95 - Math.abs(Math.sin(i)) * 25, 5, 0, 7); g.fill(); }
  const e = p.eyes || 'me', lx = e === 'past' ? 22 : 0, ly = e === 'past' ? -14 : 0;
  for (const ex of [-58, 58]) {
    if (e === 'shut') { g.beginPath(); g.moveTo(ex - 26, 8); g.quadraticCurveTo(ex, 22, ex + 26, 8); outline(g, 8); continue; }
    g.beginPath(); g.ellipse(ex, 4, 34, 30, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); outline(g, 7);
    if (p.shine) { g.beginPath(); g.arc(ex + lx, 6 + ly, 19, 0, 7); g.fillStyle = p.iris || '#6b4a34'; g.fill(); g.beginPath(); g.arc(ex + lx, 6 + ly, 10, 0, 7); g.fillStyle = INK; g.fill();
      g.beginPath(); g.arc(ex + lx + 7, ly - 2, 6.5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(ex + lx - 6, 12 + ly, 2.8, 0, 7); g.fill(); }
    else { g.beginPath(); g.arc(ex + lx, 6 + ly, 15, 0, 7); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(ex + lx + 5, ly, 5, 0, 7); g.fillStyle = '#fff'; g.fill(); }
    stick(g, [[ex - 30, -40], [ex + 26, e === 'past' ? -48 : -36]], 8);                          // брови вверх
  }
  // синие губы
  const lb = p.lips ?? 1, lc = `rgb(${Math.round(190 - 110 * lb)},${Math.round(90 + 20 * lb)},${Math.round(110 + 110 * lb)})`;
  g.beginPath(); if (p.mouth === 'o') g.ellipse(0, 92, 24 + (p.open ?? 1) * 4 - 4, 10 + (p.open ?? 1) * 20, 0, 0, 7); else { g.moveTo(-42, 92); g.quadraticCurveTo(0, 82, 42, 92); g.quadraticCurveTo(0, 108, -42, 92); }
  g.fillStyle = lc; g.fill(); outline(g, 7);
  g.fillStyle = 'rgba(230,120,130,.25)'; g.beginPath(); g.arc(-100, 60, 26, 0, 7); g.arc(100, 60, 26, 0, 7); g.fill();
  g.restore();
}
