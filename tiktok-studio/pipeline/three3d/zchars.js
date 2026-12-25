// «Идти за закатом»: плоские персонажи (Canvas 2D), тот же стиль, что у «Мамы дома»: толстый контур, cel-заливка.
// Полный рост — холст 600×1400 (ноги внизу). rim: 'left' — тёплый контровой свет слева (солнце позади колонны
// при съёмке сбоку), 'back' — силуэт против солнца (камера смотрит на закат), 'front' — солнце светит в лицо.
export const INK = '#120c0a';
const SKIN = '#f0d9c0';
function outline(g, w = 11) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function stick(g, pts, w = 15, col = INK) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function limb(g, pts, w, fill) { stick(g, pts, w + 10); stick(g, pts, w, fill); }
function blob(g, x, y, rx, ry, fill, w = 8, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill(); outline(g, w); }

export function applyRim(g, mode, W = 600, H = 1400) {
  if (!mode) return;
  g.save(); g.globalCompositeOperation = 'source-atop';
  if (mode === 'back') {
    g.fillStyle = 'rgba(25,10,20,.55)'; g.fillRect(0, 0, W, H);
    for (const [a, b] of [[0, .22], [1, .78]]) { const gr = g.createLinearGradient(a * W, 0, b * W, 0); gr.addColorStop(0, 'rgba(255,150,60,.85)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
    const gt = g.createLinearGradient(0, 0, 0, H * .25); gt.addColorStop(0, 'rgba(255,170,80,.6)'); gt.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gt; g.fillRect(0, 0, W, H);
  } else if (mode === 'left') {
    const gr = g.createLinearGradient(0, 0, W * .55, 0); gr.addColorStop(0, 'rgba(255,140,50,.75)'); gr.addColorStop(1, 'rgba(255,140,50,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const gd = g.createLinearGradient(W * .5, 0, W, 0); gd.addColorStop(0, 'rgba(20,25,60,0)'); gd.addColorStop(1, 'rgba(20,25,60,.45)'); g.fillStyle = gd; g.fillRect(0, 0, W, H);
  } else if (mode === 'front') {
    g.fillStyle = 'rgba(255,150,70,.22)'; g.fillRect(0, 0, W, H);
  }
  g.restore();
}

// ---------------------------------------------------------------- голова в профиль (смотрит вправо)
function headSide(g, x, y, r, hair, p = {}) {
  blob(g, x, y, r * .9, r, SKIN, 11);
  g.beginPath(); g.moveTo(x + r * .86, y - r * .05); g.quadraticCurveTo(x + r * 1.08, y + r * .12, x + r * .84, y + r * .22); g.fillStyle = SKIN; g.fill(); outline(g, 8);   // нос
  g.beginPath(); g.arc(x + r * .5, y - r * .08, r * .1, 0, 7); g.fillStyle = INK; g.fill();                      // глаз
  stick(g, [[x + r * .35, y - r * .3], [x + r * .66, y - r * .26]], 8);                                          // бровь
  if (p.mouth === 'o') blob(g, x + r * .62, y + r * .45, r * .08, r * .11, INK, 4);
  else stick(g, [[x + r * .5, y + r * .48], [x + r * .7, y + r * .45]], 7);
  hair(g, x, y, r);
}

// ---------------------------------------------------------------- ЛЁВА (17)
// p: view front|back|side, pose stand|walk|kneel|run, phase, eyes dot|wide|shut, mouth line|o|tight, rim, scarf (развевается 0..1)
const COAT = '#6b5a3a', COAT_D = '#4f4128', SCARF = '#d2452c', HAIR_L = '#8a6a3c';
function levaHairFront(g, x, y, r) {
  g.beginPath(); g.moveTo(x - r * .98, y - r * .1); g.bezierCurveTo(x - r * 1.05, y - r * .9, x - r * .3, y - r * 1.25, x + r * .1, y - r * 1.12);
  g.lineTo(x + r * .3, y - r * 1.32); g.lineTo(x + r * .42, y - r * 1.06); g.lineTo(x + r * .7, y - r * 1.18); g.lineTo(x + r * .72, y - r * .9);
  g.bezierCurveTo(x + r * 1.05, y - r * .7, x + r * 1.05, y - r * .3, x + r * .98, y - r * .1);
  g.bezierCurveTo(x + r * .7, y - r * .45, x + r * .2, y - r * .55, x - r * .1, y - r * .4); g.lineTo(x - r * .3, y - r * .2); g.lineTo(x - r * .4, y - r * .45);
  g.bezierCurveTo(x - r * .7, y - r * .4, x - r * .9, y - r * .25, x - r * .98, y - r * .1); g.closePath(); g.fillStyle = HAIR_L; g.fill(); outline(g, 9);
}
function goggles(g, x, y, r, side) {
  g.lineWidth = 16; g.strokeStyle = '#2b2420'; g.beginPath(); g.moveTo(x - r * .95, y - r * .62); g.quadraticCurveTo(x, y - r * .8, x + r * .95, y - r * .62); g.stroke();
  const lens = side ? [x + r * .45] : [x - r * .38, x + r * .38];
  for (const lx of lens) { blob(g, lx, y - r * .7, r * .26, r * .2, '#8fb7c4', 9); g.beginPath(); g.arc(lx - r * .08, y - r * .75, r * .06, 0, 7); g.fillStyle = 'rgba(255,255,255,.8)'; g.fill(); }
}
function legsWalk(g, ph, x0, y0, len, w, boot, pants) {
  const a = Math.sin(ph) * .42, b = -a;
  for (const [ang, lift] of [[a, Math.max(0, Math.cos(ph)) * 22], [b, Math.max(0, -Math.cos(ph)) * 22]]) {
    const kx = x0 + Math.sin(ang) * len * .5, ky = y0 + Math.cos(ang) * len * .5;
    const fx = kx + Math.sin(ang * .6) * len * .5, fy = Math.min(y0 + len, ky + len * .5) - lift;
    limb(g, [[x0, y0], [kx, ky], [fx, fy]], w, pants);
    blob(g, fx + 14, fy + 6, 34, 17, boot, 8);
  }
}
export function drawLeva(g, p = {}) {
  const view = p.view || 'front', pose = p.pose || 'stand', ph = p.phase || 0;
  const bob = pose === 'walk' || pose === 'run' ? Math.abs(Math.sin(ph)) * -14 : 0;
  g.save(); g.translate(0, bob);
  if (view === 'side') {
    const lean = pose === 'run' ? .16 : pose === 'walk' ? .05 : 0;
    legsWalk(g, pose === 'stand' ? 0 : ph * (pose === 'run' ? 1 : 1), 300, 960, 360, 30, '#2c211b', '#3d3a44');
    g.save(); g.translate(300, 980); g.rotate(lean); g.translate(-300, -980);
    if (p.carry) {   // Миша на спине: ноги свисают, голова у левого плеча
      limb(g, [[200, 760], [150, 840], [160, 960]], 26, '#3a3d4a'); blob(g, 168, 968, 30, 16, '#2c211b', 7);
      g.beginPath(); g.moveTo(140, 470); g.bezierCurveTo(250, 440, 280, 520, 270, 790); g.lineTo(140, 800); g.closePath(); g.fillStyle = COAT_M; g.fill(); outline(g, 10);
      blob(g, 190, 360, 112, 118, SKIN, 10);
      g.beginPath(); g.moveTo(80, 370); g.bezierCurveTo(70, 220, 300, 200, 300, 330); g.lineTo(130, 330); g.closePath(); g.fillStyle = HAT; g.fill(); outline(g, 9);
      blob(g, 110, 400, 34, 58, HAT, 8, .2);
      if (p.mishaEyes === 'shut') { g.beginPath(); g.moveTo(222, 382); g.quadraticCurveTo(240, 372, 256, 382); outline(g, 7); }
      else { g.beginPath(); g.arc(240, 380, 11, 0, 7); g.fillStyle = INK; g.fill(); }
      if (p.mishaFrost) { g.fillStyle = 'rgba(235,245,255,.85)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(120 + i * 13, 300 + Math.sin(i * 2.3) * 14, 5 + (i % 3) * 2, 0, 7); g.fill(); } }
      if (p.whisper) blob(g, 268, 425, 9, 12, INK, 3);
    } else {
    // рюкзак
    g.beginPath(); g.roundRect(150, 500, 120, 260, 26); g.fillStyle = '#5a4634'; g.fill(); outline(g, 10);
    stick(g, [[160, 560], [260, 560]], 6, '#2b2420');
    }
    // дальняя рука
    const sw = pose === 'stand' ? 0 : Math.sin(ph) * .6;
    limb(g, [[310, 520], [310 - Math.sin(sw) * 110, 700], [300 - Math.sin(sw) * 170, 860]], 26, COAT_D);
    // пальто в профиль
    g.beginPath(); g.moveTo(240, 470); g.bezierCurveTo(330, 440, 390, 470, 400, 520); g.lineTo(420, 1010); g.lineTo(230, 1010); g.bezierCurveTo(220, 800, 220, 600, 240, 470); g.closePath();
    g.fillStyle = COAT; g.fill(); outline(g, 11);
    stick(g, [[232, 820], [416, 820]], 12, '#3a2c1a');   // пояс-верёвка
    g.beginPath(); g.roundRect(300, 880, 60, 50, 6); g.fillStyle = COAT_D; g.fill(); outline(g, 6);   // заплата
    // шарф: хвост летит назад (влево)
    const fl = p.scarf ?? .6;
    g.beginPath(); g.moveTo(250, 470); g.quadraticCurveTo(150 - fl * 60, 480 + Math.sin(ph * 2) * 20, 80 - fl * 80, 540 + fl * 20); g.lineTo(100 - fl * 70, 590); g.quadraticCurveTo(170, 540, 260, 530); g.closePath(); g.fillStyle = SCARF; g.fill(); outline(g, 8);
    blob(g, 320, 480, 90, 44, SCARF, 9);
    headSide(g, 320, 290, 165, (g, x, y, r) => {
      g.beginPath(); g.moveTo(x - r * .85, y + r * .2); g.bezierCurveTo(x - r * 1.05, y - r * .8, x - r * .2, y - r * 1.2, x + r * .4, y - r * 1.05); g.lineTo(x + r * .62, y - r * 1.2); g.lineTo(x + r * .62, y - r * .9);
      g.bezierCurveTo(x + r * .8, y - r * .7, x + r * .85, y - r * .5, x + r * .82, y - r * .45); g.bezierCurveTo(x + r * .4, y - r * .62, x, y - r * .5, x - r * .3, y - r * .2); g.lineTo(x - r * .6, y + r * .35); g.closePath();
      g.fillStyle = HAIR_L; g.fill(); outline(g, 9);
      blob(g, x - r * .3, y + r * .05, r * .14, r * .2, SKIN, 7);   // ухо
      goggles(g, x, y, r, true);
    }, p);
    // ближняя рука
    if (p.carry) { limb(g, [[300, 520], [250, 700], [200, 760]], 26, COAT); blob(g, 200, 765, 26, 24, '#3a2c22', 7); blob(g, 360, 560, 30, 26, MITT, 7); }
    else { limb(g, [[300, 520], [300 + Math.sin(sw) * 110, 700], [310 + Math.sin(sw) * 170, 860]], 26, COAT);
    blob(g, 310 + Math.sin(sw) * 170, 870, 26, 24, '#3a2c22', 7); }
    g.restore();
  } else if (pose === 'kneel') {
    // на одном колене, лицом к зрителю (или спиной), рука тянется к брату (вправо)
    limb(g, [[255, 1200], [240, 1335]], 30, '#3d3a44'); blob(g, 240, 1345, 34, 16, '#3d3a44', 8);
    limb(g, [[345, 1200], [440, 1170], [450, 1330]], 30, '#3d3a44'); blob(g, 465, 1340, 40, 18, '#2c211b', 8);
    g.save(); g.translate(0, 190); drawLevaTorso(g, view, p, 1); g.restore();
  } else {
    if (pose === 'walk') legsWalk(g, ph, 300, 990, 350, 30, '#2c211b', '#3d3a44');
    else { limb(g, [[255, 990], [250, 1330]], 30, '#3d3a44'); limb(g, [[345, 990], [350, 1330]], 30, '#3d3a44'); blob(g, 240, 1340, 40, 18, '#2c211b', 8); blob(g, 360, 1340, 40, 18, '#2c211b', 8); }
    drawLevaTorso(g, view, p, 0);
  }
  g.restore();
  applyRim(g, p.rim);
}
function drawLevaTorso(g, view, p, kneel) {
  const reach = kneel;
  // руки
  if (reach) { limb(g, [[400, 530], [470, 700], [540, 820]], 26, COAT); blob(g, 548, 830, 26, 24, '#3a2c22', 7); }
  else { limb(g, [[210, 520], [180, 760], [176, 930]], 26, COAT); limb(g, [[390, 520], [420, 760], [424, 930]], 26, COAT); blob(g, 176, 940, 26, 24, '#3a2c22', 7); blob(g, 424, 940, 26, 24, '#3a2c22', 7); }
  if (view === 'back') { g.beginPath(); g.roundRect(195, 500, 210, 300, 34); g.fillStyle = '#5a4634'; g.fill(); outline(g, 10); }
  const body = new Path2D(); body.moveTo(205, 470); body.bezierCurveTo(260, 446, 340, 446, 395, 470); body.lineTo(430, 1030); body.lineTo(170, 1030); body.closePath();
  g.fillStyle = COAT; g.fill(body); g.lineWidth = 11; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(body);
  if (view === 'back') { g.beginPath(); g.roundRect(205, 500, 190, 290, 30); g.fillStyle = '#5a4634'; g.fill(); outline(g, 10); stick(g, [[220, 640], [380, 640]], 7, '#2b2420'); }
  else { stick(g, [[300, 500], [300, 1025]], 6); stick(g, [[180, 830], [420, 830]], 12, '#3a2c1a'); stick(g, [[235, 490], [255, 820]], 9, '#2b2420'); stick(g, [[365, 490], [345, 820]], 9, '#2b2420'); }
  blob(g, 300, 478, 120, 46, SCARF, 9);
  const hx = 300 + (p.headX || 0), hy = 295;
  if (view === 'back') {
    blob(g, hx, hy, 160, 175, HAIR_L, 12);
    g.lineWidth = 16; g.strokeStyle = '#2b2420'; g.beginPath(); g.moveTo(hx - 160, hy - 60); g.quadraticCurveTo(hx, hy - 30, hx + 160, hy - 60); g.stroke();
    // хвост шарфа
    g.beginPath(); g.moveTo(330, 490); g.quadraticCurveTo(380, 600, 360, 700); g.lineTo(320, 690); g.quadraticCurveTo(330, 600, 300, 500); g.fillStyle = SCARF; g.fill(); outline(g, 8);
  } else {
    blob(g, hx, hy, 160, 175, SKIN, 12);
    levaHairFront(g, hx, hy, 165); if (!p.kid) goggles(g, hx, hy, 165, false);
    if (p.frost) { g.fillStyle = 'rgba(240,248,255,.9)'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(hx - 150 + i * 12, hy - 150 + Math.abs(Math.sin(i * 1.7)) * 40, 5 + (i % 4) * 2, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(230,90,80,.35)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(hx + sx * 100, hy + 80, 34, 22, 0, 0, 7); g.fill(); } }
    const e = p.eyes || 'dot';
    for (const ex of [hx - 62, hx + 62]) {
      if (e === 'wide') { blob(g, ex, hy + 20, 32, 32, '#fff', 7); g.beginPath(); g.arc(ex, hy + 22, p.shine ? 12 : 9, 0, 7); g.fillStyle = INK; g.fill(); if (p.shine) { g.beginPath(); g.arc(ex + 4, hy + 17, 4, 0, 7); g.fillStyle = '#fff'; g.fill(); } }
      else if (e === 'shut') { g.beginPath(); g.moveTo(ex - 22, hy + 24); g.quadraticCurveTo(ex, hy + 12, ex + 22, hy + 24); outline(g, 8); }
      else { g.beginPath(); g.arc(ex, hy + 24, p.shine ? 16 : 14, 0, 7); g.fillStyle = INK; g.fill(); if (p.shine) { g.beginPath(); g.arc(ex + 5, hy + 18, 5, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(ex - 5, hy + 30, 2.2, 0, 7); g.fill(); } }
    }
    const by = e === 'wide' ? hy - 34 : hy - 22;
    const bc = p.frost ? '#e8f2ff' : INK; stick(g, [[hx - 98, by + 16], [hx - 36, by]], p.frost ? 14 : 9, bc); stick(g, [[hx + 98, by + 16], [hx + 36, by]], p.frost ? 14 : 9, bc);
    const m = p.mouth || 'line';
    if (m === 'smile') { g.beginPath(); g.moveTo(hx - 34, hy + 108); g.quadraticCurveTo(hx, hy + 138, hx + 34, hy + 108); outline(g, 8); }
    else if (m === 'o') blob(g, hx, hy + 120, 16, 22, INK, 4); else if (m === 'tight') stick(g, [[hx - 18, hy + 118], [hx + 18, hy + 118]], 9); else stick(g, [[hx - 26, hy + 120], [hx + 26, hy + 120]], 8);
    blob(g, hx - 158, hy + 30, 18, 30, SKIN, 7); blob(g, hx + 158, hy + 30, 18, 30, SKIN, 7);
  }
}

// ---------------------------------------------------------------- МИША (10)
// p: view front|side, pose stand|walk|hurt, phase, mouth line|o|talk, eyes dot|wide|tear, rim
const HAT = '#7c7f88', COAT_M = '#3f6b8a', MITT = '#c8342a';
function ushanka(g, x, y, r, side) {
  if (side) {
    g.beginPath(); g.moveTo(x - r * 1.0, y + r * .1); g.bezierCurveTo(x - r * 1.05, y - r * 1.1, x + r * .95, y - r * 1.2, x + r * .95, y - r * .2); g.lineTo(x - r * .2, y - r * .25); g.closePath(); g.fillStyle = HAT; g.fill(); outline(g, 9);
    blob(g, x - r * .35, y + r * .25, r * .32, r * .5, HAT, 8, .2);   // ухо шапки
    stick(g, [[x - r * .3, y + r * .7], [x - r * .2, y + r * .95]], 5);
  } else {
    g.beginPath(); g.moveTo(x - r * 1.02, y - r * .05); g.bezierCurveTo(x - r * 1.05, y - r * 1.2, x + r * 1.05, y - r * 1.2, x + r * 1.02, y - r * .05); g.closePath(); g.fillStyle = HAT; g.fill(); outline(g, 9);
    g.beginPath(); g.roundRect(x - r * 1.0, y - r * .5, r * 2, r * .32, r * .15); g.fillStyle = '#9a9ca3'; g.fill(); outline(g, 8);
    for (const s of [-1, 1]) blob(g, x + s * r * .95, y + r * .25, r * .28, r * .52, HAT, 8);
  }
}
export function drawMisha(g, p = {}) {
  const view = p.view || 'front', pose = p.pose || 'stand', ph = p.phase || 0;
  const bob = pose === 'walk' ? Math.abs(Math.sin(ph)) * -12 : 0;
  g.save(); g.translate(0, bob);
  if (pose === 'hurt') {
    // сидит на земле, обхватив лодыжку; правая нога вытянута
    limb(g, [[250, 1060], [120, 1180], [60, 1290]], 34, '#3a3d4a'); blob(g, 50, 1300, 40, 22, '#2c211b', 8);
    limb(g, [[350, 1060], [470, 1250], [560, 1290]], 34, '#3a3d4a'); blob(g, 570, 1300, 40, 22, '#2c211b', 8);
    g.save(); g.translate(0, 300);
    drawMishaTorso(g, 'front', p, true);
    g.restore();
    limb(g, [[225, 950], [380, 1080], [500, 1240]], 24, COAT_M); limb(g, [[380, 950], [470, 1090], [535, 1250]], 24, COAT_M);
    blob(g, 505, 1250, 28, 26, MITT, 7); blob(g, 540, 1258, 28, 26, MITT, 7);
  } else if (view === 'side') {
    legsWalk(g, pose === 'walk' ? ph : 0, 300, 1000, 330, 28, '#2c211b', '#3a3d4a');
    const sw = pose === 'walk' ? Math.sin(ph) * .6 : 0;
    limb(g, [[310, 640], [310 - Math.sin(sw) * 90, 800], [300 - Math.sin(sw) * 140, 920]], 24, '#2f5570');
    g.beginPath(); g.moveTo(230, 600); g.bezierCurveTo(320, 580, 380, 600, 390, 640); g.lineTo(405, 1020); g.lineTo(220, 1020); g.closePath(); g.fillStyle = COAT_M; g.fill(); outline(g, 11);
    headSide(g, 320, 420, 165, (g, x, y, r) => ushanka(g, x, y, r, true), p);
    limb(g, [[300, 640], [300 + Math.sin(sw) * 90, 800], [310 + Math.sin(sw) * 140, 920]], 24, COAT_M); blob(g, 310 + Math.sin(sw) * 140, 930, 26, 24, MITT, 7);
  } else {
    if (pose === 'walk') legsWalk(g, ph, 300, 1010, 330, 28, '#2c211b', '#3a3d4a');
    else { limb(g, [[260, 1010], [255, 1320]], 28, '#3a3d4a'); limb(g, [[340, 1010], [345, 1320]], 28, '#3a3d4a'); blob(g, 245, 1330, 38, 18, '#2c211b', 8); blob(g, 355, 1330, 38, 18, '#2c211b', 8); }
    limb(g, [[215, 650], [190, 840], [190, 960]], 24, COAT_M); limb(g, [[385, 650], [410, 840], [410, 960]], 24, COAT_M);
    blob(g, 190, 970, 28, 26, MITT, 7); blob(g, 410, 970, 28, 26, MITT, 7);
    drawMishaTorso(g, view, p, false);
  }
  g.restore();
  applyRim(g, p.rim);
}
function drawMishaTorso(g, view, p, sit) {
  g.beginPath(); g.moveTo(215, 610); g.bezierCurveTo(260, 590, 340, 590, 385, 610); g.lineTo(415, sit ? 780 : 1030); g.lineTo(185, sit ? 780 : 1030); g.closePath(); g.fillStyle = COAT_M; g.fill(); outline(g, 11);
  for (const y of [680, 760, 840]) if (!sit || y < 760) { g.beginPath(); g.arc(300, y, 10, 0, 7); g.fillStyle = '#d9c9a0'; g.fill(); outline(g, 4); }
  const hx = 300, hy = 430;
  blob(g, hx, hy, 160, 168, SKIN, 12);
  ushanka(g, hx, hy, 165, false);
  const e = p.eyes || 'wide';
  for (const ex of [hx - 60, hx + 60]) {
    if (e === 'shut') { g.beginPath(); g.moveTo(ex - 22, hy + 40); g.quadraticCurveTo(ex, hy + 28, ex + 22, hy + 40); outline(g, 8); }
    else { blob(g, ex, hy + 36, 36, 38, '#fff', 7); g.beginPath(); g.arc(ex + 4, hy + 40, 13, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(ex + 9, hy + 33, 5, 0, 7); g.fillStyle = '#fff'; g.fill(); }
  }
  if (p.frost) { g.fillStyle = 'rgba(240,248,255,.95)'; for (const ex of [hx - 60, hx + 60]) for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(ex - 21 + i * 7, hy + 36 + Math.abs(i - 3) * 1.5, 5, 0, 7); g.fill(); } for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(hx - 165 + i * 11.4, hy - 60 + Math.sin(i * 1.7) * 8, 6 + (i % 3) * 2, 0, 7); g.fill(); } }
  if (p.eyes === 'tear') { g.beginPath(); g.moveTo(hx + 96, hy + 70); g.quadraticCurveTo(hx + 110, hy + 100, hx + 98, hy + 110); g.quadraticCurveTo(hx + 84, hy + 100, hx + 96, hy + 70); g.fillStyle = 'rgba(190,225,255,.95)'; g.fill(); outline(g, 4); }
  stick(g, [[hx - 92, hy - 26], [hx - 34, hy - 14]], 8); stick(g, [[hx + 92, hy - 26], [hx + 34, hy - 14]], 8);
  const m = p.mouth || 'line';
  if (m === 'o') blob(g, hx, hy + 112, 16, 20, INK, 4); else if (m === 'smile') { g.beginPath(); g.moveTo(hx - 30, hy + 104); g.quadraticCurveTo(hx, hy + 128, hx + 30, hy + 104); outline(g, 8); }
  else { g.beginPath(); g.moveTo(hx - 26, hy + 116); g.quadraticCurveTo(hx, hy + 104, hx + 26, hy + 116); outline(g, 8); }
  g.fillStyle = 'rgba(220,90,80,.25)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(hx + s * 105, hy + 85, 26, 16, 0, 0, 7); g.fill(); }
}

// ---------------------------------------------------------------- СТАРШАЯ КОЛОННЫ
// p: headX (покачать головой), eyes dot|down, rim
export function lantern(g, x, y, k = 1, s = 1) {   // фонарь «летучая мышь», ручка в (x, y)
  g.save(); g.translate(x, y); g.scale(s, s);
  if (k > 0) { g.save(); g.filter = 'blur(26px)'; g.fillStyle = `rgba(255,200,110,${.55 * k})`; g.beginPath(); g.arc(0, 95, 80, 0, 7); g.fill(); g.restore(); }
  stick(g, [[-30, 25], [0, 0], [30, 25]], 7);
  g.beginPath(); g.roundRect(-34, 35, 68, 110, 14); g.fillStyle = k > 0 ? '#ffd98a' : '#555'; g.fill(); outline(g, 8);
  stick(g, [[-34, 90], [34, 90]], 6); blob(g, 0, 28, 22, 12, '#4a4f58', 6);
  g.restore();
}
export function drawElder(g, p = {}) {
  const CO = '#5e6066';
  limb(g, [[260, 1080], [255, 1330]], 28, '#2a2a30'); limb(g, [[340, 1080], [345, 1330]], 28, '#2a2a30');
  blob(g, 245, 1340, 38, 18, '#1c1a18', 8); blob(g, 355, 1340, 38, 18, '#1c1a18', 8);
  limb(g, [[205, 480], [175, 760], [190, 960]], 28, CO); limb(g, [[395, 480], [425, 760], [410, 960]], 28, CO);
  g.beginPath(); g.moveTo(200, 430); g.bezierCurveTo(260, 410, 340, 410, 400, 430); g.lineTo(450, 1120); g.lineTo(150, 1120); g.closePath(); g.fillStyle = CO; g.fill(); outline(g, 11);
  stick(g, [[300, 450], [300, 1115]], 6); stick(g, [[170, 800], [430, 800]], 14, '#2f2a24');
  blob(g, 190, 970, 26, 24, '#d8c3aa', 7); blob(g, 410, 970, 26, 24, '#d8c3aa', 7);
  if (p.lamp) lantern(g, 410, 975, p.lamp);
  const hx = 300 + (p.headX || 0), hy = 270;
  // капюшон
  g.beginPath(); g.moveTo(hx - 190, hy + 190); g.bezierCurveTo(hx - 230, hy - 120, hx - 120, hy - 230, hx, hy - 230); g.bezierCurveTo(hx + 120, hy - 230, hx + 230, hy - 120, hx + 190, hy + 190); g.closePath(); g.fillStyle = '#4a4c52'; g.fill(); outline(g, 11);
  blob(g, hx, hy, 135, 165, '#e3cdb2', 11);
  g.beginPath(); g.moveTo(hx - 135, hy - 10); g.bezierCurveTo(hx - 120, hy - 150, hx + 120, hy - 150, hx + 135, hy - 10); g.bezierCurveTo(hx + 60, hy - 90, hx - 60, hy - 90, hx - 135, hy - 10); g.fillStyle = '#b9b8b4'; g.fill(); outline(g, 8);
  // коса через плечо
  for (let k = 0; k < 6; k++) blob(g, hx + 110 + k * 4, hy + 170 + k * 52, 26, 30, '#b9b8b4', 6);
  const dn = p.eyes === 'down';
  const lx = p.eyes === 'left' ? -14 : p.eyes === 'right' ? 14 : 0;
  for (const ex of [hx - 52, hx + 52]) { if (dn) { stick(g, [[ex - 22, hy + 24], [ex + 22, hy + 28]], 8); } else { if (p.wide) blob(g, ex, hy + 22, 26, 22, '#f4efe6', 6); g.beginPath(); g.arc(ex + lx, hy + 22, 12, 0, 7); g.fillStyle = INK; g.fill(); } }
  stick(g, [[hx - 86, hy - 18], [hx - 26, hy - 8]], 10); stick(g, [[hx + 86, hy - 18], [hx + 26, hy - 8]], 10);
  if (p.mouth === 'o') blob(g, hx, hy + 110, 15, 19, INK, 4); else stick(g, [[hx - 30, hy + 108], [hx + 30, hy + 108]], 9);
  stick(g, [[hx - 70, hy + 70], [hx - 60, hy + 110]], 4, 'rgba(90,60,40,.5)'); stick(g, [[hx + 70, hy + 70], [hx + 60, hy + 110]], 4, 'rgba(90,60,40,.5)');
  applyRim(g, p.rim);
}

// ---------------------------------------------------------------- ЧЕЛОВЕК КОЛОННЫ (профиль, вправо), холст 400×1000
// p: seed (вариант одежды), phase, pull (тянет верёвку саней), rim
export function drawWalker(g, p = {}) {
  const s = p.seed || 0, ph = p.phase || 0;
  const cols = ['#5d5446', '#4a5562', '#6a4a3a', '#55604a', '#5a4a5e'], c = cols[s % cols.length];
  g.save(); g.scale(400 / 600, 1000 / 1400);
  g.translate(0, -Math.abs(Math.sin(ph)) * 12);
  const lean = p.pull ? .22 : .06;
  legsWalk(g, ph, 300, 960, 360, 30, '#231b16', '#34323a');
  g.translate(300, 980); g.rotate(lean); g.translate(-300, -980);
  if (s % 3 !== 2) { g.beginPath(); g.roundRect(140, 470, 140, 300, 30); g.fillStyle = ['#5a4634', '#3f3a34', '#6b5a44'][s % 3]; g.fill(); outline(g, 10); }   // мешок
  if (s % 4 === 1) { g.beginPath(); g.roundRect(150, 330, 110, 170, 20); g.fillStyle = '#7a6a50'; g.fill(); outline(g, 8); }   // скатка
  g.beginPath(); g.moveTo(240, 450); g.bezierCurveTo(330, 420, 390, 450, 400, 500); g.lineTo(425, 1010); g.lineTo(225, 1010); g.closePath(); g.fillStyle = c; g.fill(); outline(g, 11);
  // голова в капюшоне
  g.beginPath(); g.ellipse(320, 290, 160, 175, 0, 0, 7); g.fillStyle = '#3c3a3e'; g.fill(); outline(g, 11);
  g.beginPath(); g.ellipse(380, 300, 95, 120, 0, 0, 7); g.fillStyle = s % 2 ? '#e8cfb4' : '#d4b394'; g.fill(); outline(g, 9);
  g.beginPath(); g.arc(420, 286, 12, 0, 7); g.fillStyle = INK; g.fill();
  if (s % 2) { g.beginPath(); g.roundRect(300, 330, 170, 70, 30); g.fillStyle = ['#7a2c22', '#4a5a6a', '#6a6a3a'][s % 3]; g.fill(); outline(g, 8); }   // шарф на лице
  if (p.pull) { limb(g, [[330, 520], [420, 600], [470, 560]], 24, c); blob(g, 475, 560, 24, 22, '#2a2420', 7); stick(g, [[470, 560], [600, 700]], 8, '#3a2c1a'); }
  else if (p.lamp) { limb(g, [[320, 520], [400, 660], [470, 700]], 24, c); blob(g, 475, 700, 24, 22, '#2a2420', 7); lantern(g, 478, 705, p.lamp, .9); }
  else { const sw = Math.sin(ph) * .6; limb(g, [[320, 520], [320 + Math.sin(sw) * 100, 700], [330 + Math.sin(sw) * 160, 860]], 24, c); }
  g.restore();
  applyRim(g, p.rim, 400, 1000);
}

// ---------------------------------------------------------------- САНИ (профиль, перед вправо), холст 1200×500
// p: seed, sleepers (головы спящих под одеялами), rim
export function drawSled(g, p = {}) {
  const s = p.seed || 0;
  // полозья
  g.beginPath(); g.moveTo(60, 440); g.lineTo(1050, 440); g.quadraticCurveTo(1170, 440, 1150, 330); outline(g, 18);
  for (const x of [200, 450, 700, 950]) stick(g, [[x, 440], [x, 360]], 14);
  // платформа
  g.beginPath(); g.roundRect(80, 330, 980, 50, 10); g.fillStyle = '#6b4a2e'; g.fill(); outline(g, 10);
  if (p.sleepers) {
    g.beginPath(); g.moveTo(100, 340); g.bezierCurveTo(150, 200, 300, 200, 360, 260); g.bezierCurveTo(420, 190, 560, 190, 620, 250); g.bezierCurveTo(680, 180, 830, 190, 880, 250); g.bezierCurveTo(940, 210, 1030, 230, 1040, 340); g.closePath();
    g.fillStyle = ['#7a4a3a', '#4a5a6a', '#6a5a3a'][s % 3]; g.fill(); outline(g, 10);
    for (const [x, y] of [[230, 230], [500, 220], [760, 222], [960, 250]]) { blob(g, x, y - 20, 56, 50, '#e3c9ab', 8); g.beginPath(); g.moveTo(x - 20, y - 18); g.quadraticCurveTo(x - 10, y - 24, x, y - 18); outline(g, 5); g.beginPath(); g.moveTo(x + 14, y - 18); g.quadraticCurveTo(x + 24, y - 24, x + 34, y - 18); outline(g, 5); blob(g, x, y - 52, 58, 30, ['#5a3a2a', '#3a3530', '#7a6a50'][(x + s) % 3], 6); }
  } else {
    for (const [x, w, h, c] of [[110, 260, 200, '#5a4a3a'], [380, 220, 260, '#4a4f3a'], [610, 300, 180, '#6a5038'], [920, 120, 130, '#3f4450']]) { g.beginPath(); g.roundRect(x, 340 - h, w, h, 30); g.fillStyle = c; g.fill(); outline(g, 10); stick(g, [[x + 10, 340 - h * .5], [x + w - 10, 340 - h * .5]], 6, '#2b2420'); }
  }
  stick(g, [[1150, 330], [1200, 300]], 8, '#3a2c1a');
  applyRim(g, p.rim, 1200, 500);
}

// ---------------------------------------------------------------- МАМА (флешбэк, 8 лет назад)
// p: pose stand|point|give, mouth line|o|smile, eyes dot|tear, rim
export function drawMom(g, p = {}) {
  const pose = p.pose || 'stand', CO = '#5f7a5a', HAIR = '#4a2e20';
  if (p.view === 'back') {   // спиной: пальто, пучок, красный шарф
    limb(g, [[262, 1060], [256, 1335]], 26, '#3a3540'); limb(g, [[338, 1060], [344, 1335]], 26, '#3a3540'); blob(g, 246, 1345, 36, 16, '#2a2220', 8); blob(g, 354, 1345, 36, 16, '#2a2220', 8);
    g.beginPath(); g.moveTo(205, 470); g.bezierCurveTo(260, 450, 340, 450, 395, 470); g.bezierCurveTo(450, 720, 450, 880, 430, 1070); g.lineTo(170, 1070); g.bezierCurveTo(150, 880, 150, 700, 205, 470); g.closePath(); g.fillStyle = CO; g.fill(); outline(g, 11);
    stick(g, [[300, 480], [300, 1060]], 6, '#3e5240'); limb(g, [[210, 500], [190, 700], [200, 860]], 24, CO); limb(g, [[390, 500], [410, 700], [400, 860]], 24, CO);
    blob(g, 300, 472, 110, 40, '#d2452c', 9); blob(g, 300, 290, 150, 168, HAIR, 12); blob(g, 300, 140, 70, 60, HAIR, 9);
    g.strokeStyle = '#2a1a10'; g.lineWidth = 12; g.beginPath(); g.moveTo(155, 250); g.lineTo(445, 250); g.stroke();   // ремешок очков
    if (p.frost) { g.fillStyle = 'rgba(240,248,255,.9)'; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(160 + i * 13, 170 + Math.abs(Math.sin(i * 1.7)) * 50, 4 + (i % 4) * 2, 0, 7); g.fill(); } }
    applyRim(g, p.rim); return; }
  if (pose === 'give') {   // присела на одно колено, протягивает компас вправо
    limb(g, [[255, 1180], [235, 1335]], 28, '#3a3540'); blob(g, 230, 1345, 34, 16, '#3a3540', 8);
    limb(g, [[345, 1180], [440, 1150], [450, 1330]], 28, '#3a3540'); blob(g, 465, 1340, 40, 18, '#2a2220', 8);
    g.translate(0, 180);
  } else {
    limb(g, [[262, 1060], [256, 1335]], 26, '#3a3540'); limb(g, [[338, 1060], [344, 1335]], 26, '#3a3540');
    blob(g, 246, 1345, 36, 16, '#2a2220', 8); blob(g, 354, 1345, 36, 16, '#2a2220', 8);
  }
  // пальто с животом
  g.beginPath(); g.moveTo(205, 470); g.bezierCurveTo(260, 450, 340, 450, 395, 470); g.bezierCurveTo(470, 720, 470, 880, 430, 1070); g.lineTo(170, 1070); g.bezierCurveTo(150, 880, 150, 700, 205, 470); g.closePath();
  g.fillStyle = CO; g.fill(); outline(g, 11);
  g.beginPath(); g.ellipse(310, 820, 120, 150, 0, 0, 7); g.fillStyle = '#e8d6c0'; g.fill(); outline(g, 8);   // свитер на животе
  stick(g, [[230, 480], [215, 1060]], 7, '#3e5240'); stick(g, [[370, 480], [400, 1060]], 7, '#3e5240');
  if (pose === 'point') { limb(g, [[390, 500], [480, 620], [560, 700]], 24, CO); blob(g, 566, 706, 24, 22, '#f0d9c0', 7); limb(g, [[210, 500], [250, 700], [300, 800]], 24, CO); blob(g, 304, 806, 24, 22, '#f0d9c0', 7); }
  else if (pose === 'give') { limb(g, [[390, 500], [470, 640], [560, 640]], 24, CO); blob(g, 566, 640, 24, 22, '#f0d9c0', 7);
    g.beginPath(); g.arc(572, 610, 30, 0, 7); g.fillStyle = '#c9a24a'; g.fill(); outline(g, 7); g.beginPath(); g.arc(572, 610, 20, 0, 7); g.fillStyle = '#f4ecd6'; g.fill(); stick(g, [[572, 610], [560, 596]], 4, '#c03020');
    limb(g, [[210, 500], [250, 700], [300, 800]], 24, CO); blob(g, 304, 806, 24, 22, '#f0d9c0', 7); }
  else { limb(g, [[210, 500], [250, 700], [300, 800]], 24, CO); limb(g, [[390, 500], [380, 700], [330, 810]], 24, CO); blob(g, 304, 806, 24, 22, '#f0d9c0', 7); blob(g, 330, 814, 24, 22, '#f0d9c0', 7); }
  blob(g, 300, 472, 110, 40, '#d2452c', 9);   // красный шарф — тот самый, что теперь носит Лёва
  const hx = 300, hy = 290;
  blob(g, hx, hy - 150, 70, 60, HAIR, 9);   // пучок
  blob(g, hx, hy, 150, 168, '#f2dcc4', 12);
  g.beginPath(); g.moveTo(hx - 152, hy + 20); g.bezierCurveTo(hx - 160, hy - 160, hx + 160, hy - 160, hx + 152, hy + 20); g.bezierCurveTo(hx + 110, hy - 70, hx - 30, hy - 110, hx - 152, hy + 20); g.fillStyle = HAIR; g.fill(); outline(g, 9);
  goggles(g, hx, hy - 10, 150, false);    // мамины очки — потом их носит Лёва
  for (const ex of [hx - 55, hx + 55]) { if (p.eyes === 'shut') { g.beginPath(); g.moveTo(ex - 20, hy + 30); g.quadraticCurveTo(ex, hy + 20, ex + 20, hy + 30); outline(g, 7); } else { g.beginPath(); g.arc(ex, hy + 28, p.shine ? 15 : 13, 0, 7); g.fillStyle = INK; g.fill(); if (p.shine) { g.beginPath(); g.arc(ex + 5, hy + 22, 5, 0, 7); g.fillStyle = '#fff'; g.fill(); } } stick(g, [[ex - 20, hy + 8], [ex + 22, hy + 4]], 7); }
  if (p.eyes === 'tear') { g.beginPath(); g.moveTo(hx + 80, hy + 60); g.quadraticCurveTo(hx + 94, hy + 90, hx + 82, hy + 100); g.quadraticCurveTo(hx + 68, hy + 90, hx + 80, hy + 60); g.fillStyle = 'rgba(190,225,255,.95)'; g.fill(); outline(g, 4); }
  const m = p.mouth || 'smile';
  if (m === 'o') blob(g, hx, hy + 112, 15, 20, INK, 4);
  else if (m === 'smile') { g.beginPath(); g.moveTo(hx - 30, hy + 100); g.quadraticCurveTo(hx, hy + 124, hx + 30, hy + 100); outline(g, 8); }
  else stick(g, [[hx - 24, hy + 110], [hx + 24, hy + 110]], 8);
  g.fillStyle = 'rgba(220,100,90,.25)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(hx + sx * 95, hy + 78, 24, 15, 0, 0, 7); g.fill(); }
  if (p.frost) { g.fillStyle = 'rgba(240,248,255,.9)'; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(hx - 140 + i * 13, hy - 120 + Math.abs(Math.sin(i * 1.7)) * 40, 4 + (i % 4) * 2, 0, 7); g.fill(); } }
  applyRim(g, p.rim);
}

// ---------------------------------------------------------------- КОМПАС (вставка 900×900): рука в варежке держит латунный компас
// p: ang — угол стрелки от «С» (рад), frost — иней на стекле, glow — тёплый отсвет огня
export function drawCompass(g, p = {}) {
  const cx = 450, cy = 420;
  g.beginPath(); g.ellipse(450, 860, 330, 260, 0, Math.PI, 0); g.fillStyle = p.kid ? '#f0d9c0' : '#c8342a'; g.fill(); outline(g, 12);   // ладонь / варежка
  blob(g, cx, cy, 300, 300, '#b8873a', 14); blob(g, cx, cy, 262, 262, '#f3ead2', 10);
  for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, r1 = i % 9 === 0 ? 200 : 228; stick(g, [[cx + Math.sin(a) * r1, cy - Math.cos(a) * r1], [cx + Math.sin(a) * 248, cy - Math.cos(a) * 248]], i % 9 === 0 ? 8 : 4); }
  g.fillStyle = INK; g.font = '700 70px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [['С', 0], ['В', 1], ['Ю', 2], ['З', 3]].forEach(([l, k]) => { const a = k * Math.PI / 2; g.fillStyle = k === 0 ? '#b0281c' : INK; g.fillText(l, cx + Math.sin(a) * 160, cy - Math.cos(a) * 160); });
  g.save(); g.translate(cx, cy); g.rotate(p.ang || 0);
  g.beginPath(); g.moveTo(0, -210); g.lineTo(30, 0); g.lineTo(-30, 0); g.closePath(); g.fillStyle = '#c0281c'; g.fill(); outline(g, 6);
  g.beginPath(); g.moveTo(0, 210); g.lineTo(30, 0); g.lineTo(-30, 0); g.closePath(); g.fillStyle = '#e8e2d0'; g.fill(); outline(g, 6);
  g.restore(); blob(g, cx, cy, 22, 22, '#b8873a', 6);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(cx - 90, cy - 120, 90, 40, -.6, 0, 7); g.fill();
  if (p.frost) { const gr = g.createRadialGradient(cx, cy, 120, cx, cy, 270); gr.addColorStop(0, 'rgba(220,235,255,0)'); gr.addColorStop(1, 'rgba(225,238,255,.85)'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 262, 0, 7); g.fill(); }
  if (p.glow) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(255,140,50,${.25 * p.glow})`; g.fillRect(0, 0, 900, 900); g.restore(); }
}

// ---------------------------------------------------------------- БОЧКА (развёртка 1024×512): ржавчина + надпись мелом
export function drawBarrel(g, p = {}) {
  g.fillStyle = '#5a3422'; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${i % 2 ? '150,70,30' : '30,15,10'},${(i * 37 % 100) / 900})`; g.beginPath(); g.arc((i * 211) % 1024, (i * 97) % 512, 6 + (i % 7) * 5, 0, 7); g.fill(); }
  for (const y of [70, 440]) { g.fillStyle = '#3a2016'; g.fillRect(0, y - 14, 1024, 28); }
  const txt = ['ЛЁВА,', 'НЕ ОТКРЫВАЙ', 'ЛЮК'], k = p.reveal ?? 1;
  const total = txt.join('').length; let shown = Math.floor(total * k);
  g.font = '700 64px "Comic Sans MS", cursive'; g.fillStyle = 'rgba(240,240,232,.92)'; g.textAlign = 'center';
  txt.forEach((line, i) => { const part = line.slice(0, Math.max(0, shown)); shown -= line.length; g.save(); g.translate(512, 190 + i * 82); g.rotate(-.03 + i * .02); g.fillText(part, 0, 0); g.restore(); });
}

// ---------------------------------------------------------------- НЕЗНАКОМЕЦ (серия 3): белый маскхалат, маска с тёмным стеклом, фонарь
// p: lamp 0..1, arm lamp|point|down, snow 0..1 (снег на плечах), tilt
export function drawStranger(g, p = {}) {
  const W = '#e6ebf0', W2 = '#c3ccd6', lamp = p.lamp ?? 1;
  limb(g, [[255, 1000], [245, 1350]], 46, W2); limb(g, [[345, 1000], [355, 1350]], 46, W2);
  blob(g, 240, 1360, 42, 20, '#9aa5b2', 8); blob(g, 360, 1360, 42, 20, '#9aa5b2', 8);
  const body = new Path2D(); body.moveTo(190, 470); body.bezierCurveTo(170, 650, 160, 860, 175, 1040); body.lineTo(425, 1040); body.bezierCurveTo(440, 860, 430, 650, 410, 470); body.closePath();
  g.fillStyle = W; g.fill(body); g.save(); g.clip(body); g.fillStyle = 'rgba(120,140,170,.22)'; g.fillRect(320, 440, 160, 700); g.restore();
  g.lineWidth = 11; g.strokeStyle = INK; g.stroke(body);
  stick(g, [[300, 500], [300, 1000]], 6); stick(g, [[180, 760], [420, 760]], 12, '#8a6a4a');    // молния, ремень
  const arm = p.arm || 'lamp';
  if (arm === 'carry') {   // Миша на руках поперёк груди: голова у левого локтя
    g.save(); g.translate(300 + (p.mx || 0), 600); g.rotate(-1.42); g.scale(.5, .5); g.translate(-300, -760);
    drawMisha(g, { pose: 'stand', eyes: 'shut', frost: p.mishaFrost ?? 1 }); g.restore();
    limb(g, [[205, 500], [170, 600], [235, 690]], 34, W); limb(g, [[395, 500], [445, 580], [390, 665]], 34, W);
    blob(g, 245, 692, 26, 26, '#4a4f58', 7); blob(g, 378, 668, 26, 26, '#4a4f58', 7);
  } else
  limb(g, [[205, 500], [165, 720], [160, 900]], 34, W);
  if (arm === 'carry') {}
  else if (arm === 'lamp') limb(g, [[395, 500], [460, 640], [470, 760]], 34, W);
  else if (arm === 'point') limb(g, [[395, 500], [480, 560], [560, 520]], 34, W);
  else limb(g, [[395, 500], [435, 720], [440, 900]], 34, W);
  if (arm !== 'carry') blob(g, 160, 910, 26, 26, '#4a4f58', 7);
  if (arm === 'lamp') {   // фонарь «летучая мышь»
    const lx = 470, ly = 840;
    if (lamp > 0) { g.save(); g.filter = 'blur(26px)'; g.fillStyle = `rgba(255,200,110,${.5 * lamp})`; g.beginPath(); g.arc(lx, ly, 70, 0, 7); g.fill(); g.restore(); }
    stick(g, [[lx - 30, ly - 70], [lx, ly - 95], [lx + 30, ly - 70]], 7);
    g.beginPath(); g.roundRect(lx - 34, ly - 60, 68, 110, 14); g.fillStyle = lamp > 0 ? '#ffd98a' : '#555'; g.fill(); outline(g, 8);
    stick(g, [[lx - 34, ly - 5], [lx + 34, ly - 5]], 6); blob(g, lx, ly - 70, 26, 26, '#4a4f58', 7);
  } else if (arm === 'point') blob(g, 566, 518, 26, 26, '#4a4f58', 7);
  else if (arm !== 'carry') blob(g, 440, 910, 26, 26, '#4a4f58', 7);
  // капюшон + маска
  g.save(); g.translate(300, 290); g.rotate(p.tilt || 0);
  blob(g, 0, 0, 175, 185, W, 12);
  blob(g, 0, 20, 125, 120, '#3a4048', 10);
  const gl = g.createLinearGradient(-110, -80, 110, 120); gl.addColorStop(0, '#2b3a4c'); gl.addColorStop(.45, '#0d1118'); gl.addColorStop(1, '#1d2836');
  g.beginPath(); g.ellipse(0, 6, 100, 78, 0, 0, 7); g.fillStyle = gl; g.fill(); outline(g, 8);
  g.beginPath(); g.ellipse(-40, -24, 34, 14, -.4, 0, 7); g.fillStyle = 'rgba(255,220,160,.45)'; g.fill();     // блик фонаря на стекле
  blob(g, 0, 118, 40, 30, '#2c3036', 7); for (const dx of [-14, 0, 14]) { g.beginPath(); g.arc(dx, 118, 5, 0, 7); g.fillStyle = '#6a7078'; g.fill(); }
  if (p.snow) { g.fillStyle = 'rgba(250,252,255,.95)'; for (let i = 0; i < 22; i++) { g.beginPath(); g.arc(-160 + i * 15, -160 + Math.abs(Math.sin(i * 1.3)) * 50, 9 + (i % 3) * 3, 0, 7); g.fill(); } }
  g.restore();
  if (p.snow) { g.fillStyle = 'rgba(250,252,255,.95)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.arc(190 + i * 16, 470 + Math.sin(i) * 8, 12, 0, 7); g.fill(); } }
}
