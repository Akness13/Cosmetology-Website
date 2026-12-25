// «Застрял в мире динозавров»: плоские персонажи (Canvas 2D) в стиле студии — толстый контур, cel-заливка.
// Люди — холст 600×1400 (ноги внизу). Тираннозавр — 2000×1000 (сбоку) и 1200×1400 (анфас).
import { INK, applyRim } from './zchars.js';
const SKIN = '#f2d2b4';
function outline(g, w = 11) { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function stick(g, pts, w = 15, col = INK) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.lineWidth = w; g.strokeStyle = col; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); }
function limb(g, pts, w, fill) { stick(g, pts, w + 10); stick(g, pts, w, fill); }
function blob(g, x, y, rx, ry, fill, w = 8, rot = 0) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fillStyle = fill; g.fill(); outline(g, w); }

// ---------------------------------------------------------------- ТЁМА (15)
// p: view front|side|back, pose stand|walk|run|crouch|sit|fall, phase, eyes dot|wide|shut|look, mouth line|o|smile|tight,
//    phone (0..1 свечение экрана), torch (фонарь в руке), rim, wet, dirt
const HOOD = '#2f8f86', HOOD_D = '#22695f', JEANS = '#3b5683', JEANS_D = '#2c4166', SHOE = '#e9e4da', HAIR = '#3a2418', PACK = '#d0782e';
function curls(g, x, y, r, back) {
  const n = back ? 16 : 11;
  g.fillStyle = HAIR;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (1.02 + i / (n - 1) * .96), rr = r * (back ? .92 : 1.0);
    const cx = x + Math.cos(a) * rr * .92, cy = y + Math.sin(a) * rr * .95 - r * .05;
    g.beginPath(); g.arc(cx, cy, r * .3, 0, 7); g.fill(); outline(g, 8);
  }
  g.beginPath(); g.ellipse(x, y - r * .42, r * .92, r * .6, 0, Math.PI, 0); g.fill();
  if (back) { for (let i = 0; i < 9; i++) { const cx = x - r * .7 + (i % 3) * r * .7, cy = y - r * .3 + Math.floor(i / 3) * r * .42; g.beginPath(); g.arc(cx, cy, r * .3, 0, 7); g.fill(); outline(g, 7); } }
  else { for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x - r * .62 + i * r * .31, y - r * .62 + Math.sin(i * 2.1) * r * .06, r * .24, 0, 7); g.fill(); outline(g, 7); } }
}
function glasses(g, x, y, r, side) {
  g.lineWidth = 9; g.strokeStyle = INK;
  if (side) { g.beginPath(); g.arc(x + r * .5, y - r * .06, r * .2, 0, 7); g.fillStyle = 'rgba(200,230,255,.25)'; g.fill(); g.stroke(); stick(g, [[x + r * .3, y - r * .1], [x - r * .2, y - r * .05]], 7); return; }
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(x + sx * r * .4, y + r * .1, r * .27, 0, 7); g.fillStyle = 'rgba(200,230,255,.22)'; g.fill(); g.stroke(); }
  stick(g, [[x - r * .13, y + r * .06], [x + r * .13, y + r * .06]], 8);
  g.fillStyle = 'rgba(255,255,255,.7)'; for (const sx of [-1, 1]) { g.beginPath(); g.ellipse(x + sx * r * .4 - r * .1, y - r * .02, r * .06, r * .1, -.6, 0, 7); g.fill(); }
}
function sneaker(g, x, y, dir = 1) { g.beginPath(); g.moveTo(x - 30 * dir, y - 14); g.quadraticCurveTo(x + 10 * dir, y - 30, x + 44 * dir, y - 6); g.lineTo(x + 44 * dir, y + 12); g.lineTo(x - 34 * dir, y + 12); g.closePath(); g.fillStyle = SHOE; g.fill(); outline(g, 8); stick(g, [[x - 34 * dir, y + 6], [x + 44 * dir, y + 6]], 6, '#c0472f'); }
function phoneHand(g, x, y, glow) {
  if (glow > 0) { const gr = g.createRadialGradient(x, y, 10, x, y, 260); gr.addColorStop(0, `rgba(170,210,255,${.55 * glow})`); gr.addColorStop(1, 'rgba(170,210,255,0)'); g.fillStyle = gr; g.fillRect(x - 260, y - 260, 520, 520); }
  g.beginPath(); g.roundRect(x - 38, y - 64, 76, 128, 14); g.fillStyle = '#16161c'; g.fill(); outline(g, 7);
  g.beginPath(); g.roundRect(x - 28, y - 54, 56, 108, 8); g.fillStyle = glow > 0 ? `rgb(${120 + 100 * glow},${160 + 80 * glow},${220 + 35 * glow})` : '#222'; g.fill();
  blob(g, x - 10, y + 50, 30, 26, SKIN, 7);
}
function torchHand(g, x, y, on) {
  g.save(); g.translate(x, y); g.rotate(-.5);
  if (on === 'branch') { g.beginPath(); g.moveTo(-50, -9); g.lineTo(130, -7); g.lineTo(132, 7); g.lineTo(-50, 11); g.closePath(); g.fillStyle = '#5a3a22'; g.fill(); outline(g, 6);
    g.beginPath(); g.ellipse(124, 0, 16, 11, 0, 0, 7); g.fillStyle = '#ff7a20'; g.fill(); g.restore(); blob(g, x, y, 28, 26, SKIN, 7); return; }
  if (on) { const gr = g.createLinearGradient(0, 0, 420, 0); gr.addColorStop(0, 'rgba(255,250,215,.8)'); gr.addColorStop(1, 'rgba(255,250,215,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(40, -16); g.lineTo(420, -120); g.lineTo(420, 120); g.lineTo(40, 16); g.fill(); }
  g.beginPath(); g.roundRect(-40, -16, 90, 32, 8); g.fillStyle = '#3a3a40'; g.fill(); outline(g, 7);
  g.restore(); blob(g, x, y, 28, 26, SKIN, 7);
}
function face(g, hx, hy, r, p) {
  blob(g, hx, hy, r * .97, r * 1.04, SKIN, 12);
  blob(g, hx - r * .96, hy + r * .16, r * .12, r * .2, SKIN, 7); blob(g, hx + r * .96, hy + r * .16, r * .12, r * .2, SKIN, 7);
  curls(g, hx, hy, r, false);
  const e = p.eyes || 'dot', ey = hy + r * .1, lx = p.eyes === 'look' ? r * .08 : 0;
  for (const sx of [-1, 1]) {
    const ex = hx + sx * r * .4;
    if (e === 'wide') { blob(g, ex, ey, r * .17, r * .19, '#fff', 6); g.beginPath(); g.arc(ex, ey + 2, r * (p.shine ? .08 : .06), 0, 7); g.fillStyle = INK; g.fill(); if (p.shine) { g.beginPath(); g.arc(ex + r * .03, ey - r * .02, r * .025, 0, 7); g.fillStyle = '#fff'; g.fill(); } }
    else if (e === 'shut') { g.beginPath(); g.moveTo(ex - r * .13, ey + 4); g.quadraticCurveTo(ex, ey - 8, ex + r * .13, ey + 4); outline(g, 8); }
    else { g.beginPath(); g.arc(ex + lx * r * .01 * 0 + lx, ey + 2, r * .075, 0, 7); g.fillStyle = INK; g.fill(); g.beginPath(); g.arc(ex + lx - 4, ey - 3, r * .025, 0, 7); g.fillStyle = '#fff'; g.fill(); }
  }
  glasses(g, hx, hy, r, false);
  const by = hy - r * (e === 'wide' ? .32 : .2);
  stick(g, [[hx - r * .58, by + 10], [hx - r * .22, by - 2]], 9); stick(g, [[hx + r * .58, by + 10], [hx + r * .22, by - 2]], 9);
  g.fillStyle = 'rgba(160,90,60,.35)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(hx + (i % 2 ? 1 : -1) * r * (.42 + (i % 3) * .07), hy + r * (.4 + (i % 2) * .05), 4, 0, 7); g.fill(); }   // веснушки
  if (p.dirt) { g.fillStyle = 'rgba(90,60,40,.35)'; g.beginPath(); g.ellipse(hx + r * .5, hy + r * .55, r * .18, r * .1, .4, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx - r * .6, hy - r * .4, r * .12, r * .07, -.3, 0, 7); g.fill(); }
  const m = p.mouth || 'line', my = hy + r * .64;
  if (m === 'smile') { g.beginPath(); g.moveTo(hx - r * .22, my - 6); g.quadraticCurveTo(hx, my + 18, hx + r * .22, my - 6); outline(g, 8); }
  else if (m === 'o') blob(g, hx, my + 4, r * .1, r * .14, INK, 4);
  else if (m === 'tight') stick(g, [[hx - r * .12, my], [hx + r * .12, my]], 9);
  else if (m === 'talk') blob(g, hx, my + 2, r * .14, r * .07, INK, 4);
  else stick(g, [[hx - r * .16, my], [hx + r * .16, my + 2]], 8);
}
export function drawTema(g, p = {}) {
  const view = p.view || 'front', pose = p.pose || 'stand', ph = p.phase || 0;
  const bob = pose === 'walk' || pose === 'run' ? Math.abs(Math.sin(ph)) * -14 : 0;
  g.save(); g.translate(0, bob);
  if (pose === 'crouch' || pose === 'sit') {
    // сидит на корточках / у костра, колени к груди, лицом к зрителю
    const y0 = pose === 'sit' ? 1200 : 1180;
    limb(g, [[240, y0 - 140], [200, y0 - 300], [230, y0 + 120]], 36, JEANS); limb(g, [[360, y0 - 140], [400, y0 - 300], [370, y0 + 120]], 36, JEANS);
    sneaker(g, 220, y0 + 140, -1); sneaker(g, 380, y0 + 140, 1);
    g.save(); g.translate(0, 470); torso(g, 'front', p, true); g.restore();
    if (p.phone !== undefined) phoneHand(g, 300, 980, p.phone);
    else { blob(g, 215, 920, 28, 26, SKIN, 7); blob(g, 385, 920, 28, 26, SKIN, 7); }
    g.save(); g.translate(0, 470); face(g, 300, 300, 160, p); g.restore();
  } else if (view === 'side') {
    const lean = pose === 'run' ? .2 : pose === 'walk' ? .05 : pose === 'fall' ? -.5 : 0;
    const a = pose === 'stand' ? 0 : Math.sin(ph) * (pose === 'run' ? .7 : .42);
    for (const [ang, lift] of [[a, Math.max(0, Math.cos(ph)) * 26], [-a, Math.max(0, -Math.cos(ph)) * 26]]) {
      const kx = 300 + Math.sin(ang) * 180, ky = 960 + Math.cos(ang) * 180, fx = kx + Math.sin(ang * .6) * 175, fy = Math.min(1320, ky + 175) - lift;
      limb(g, [[300, 960], [kx, ky], [fx, fy]], 32, JEANS); sneaker(g, fx + 8, fy + 8);
    }
    g.save(); g.translate(300, 980); g.rotate(lean); g.translate(-300, -980);
    g.beginPath(); g.roundRect(150, 520, 120, 250, 30); g.fillStyle = PACK; g.fill(); outline(g, 10);   // рюкзак
    const sw = pose === 'stand' ? 0 : Math.sin(ph) * .7;
    if (p.phone === undefined && !p.torch) limb(g, [[310, 540], [310 - Math.sin(sw) * 110, 710], [300 - Math.sin(sw) * 170, 860]], 28, HOOD_D);
    g.beginPath(); g.moveTo(235, 480); g.bezierCurveTo(330, 450, 395, 480, 400, 540); g.lineTo(410, 990); g.lineTo(225, 990); g.bezierCurveTo(215, 800, 215, 600, 235, 480); g.closePath(); g.fillStyle = HOOD; g.fill(); outline(g, 11);
    g.beginPath(); g.moveTo(240, 480); g.quadraticCurveTo(200, 430, 230, 400); g.lineTo(260, 470); g.fillStyle = HOOD_D; g.fill(); outline(g, 8);   // капюшон
    stick(g, [[230, 960], [408, 960]], 14, HOOD_D);
    // голова в профиль
    const hx = 320, hy = 300, r = 160;
    blob(g, hx, hy, r * .9, r, SKIN, 11);
    g.beginPath(); g.moveTo(hx + r * .86, hy - r * .02); g.quadraticCurveTo(hx + r * 1.08, hy + r * .14, hx + r * .84, hy + r * .24); g.fillStyle = SKIN; g.fill(); outline(g, 8);
    const ew = p.eyes === 'wide';
    if (ew) { blob(g, hx + r * .5, hy - r * .08, r * .12, r * .14, '#fff', 5); g.beginPath(); g.arc(hx + r * .55, hy - r * .07, r * .05, 0, 7); g.fillStyle = INK; g.fill(); }
    else { g.beginPath(); g.arc(hx + r * .52, hy - r * .06, r * .08, 0, 7); g.fillStyle = INK; g.fill(); }
    stick(g, [[hx + r * .32, hy - r * (ew ? .4 : .32)], [hx + r * .66, hy - r * (ew ? .38 : .28)]], 8);
    if ((p.mouth || '') === 'o') blob(g, hx + r * .62, hy + r * .5, r * .08, r * .11, INK, 4); else stick(g, [[hx + r * .5, hy + r * .5], [hx + r * .7, hy + r * .47]], 7);
    g.fillStyle = HAIR;
    for (let i = 0; i < 10; i++) { const a = Math.PI * (.95 + i / 9 * 1.0); g.beginPath(); g.arc(hx - r * .08 + Math.cos(a) * r * .85, hy - r * .1 + Math.sin(a) * r * .9, r * .3, 0, 7); g.fill(); outline(g, 7); }
    g.beginPath(); g.ellipse(hx - r * .1, hy - r * .35, r * .85, r * .62, 0, Math.PI, 0); g.fill();
    for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(hx - r * .7 + i * r * .05, hy - r * .1 + i * r * .22, r * .26, 0, 7); g.fill(); outline(g, 7); }
    blob(g, hx - r * .2, hy + r * .1, r * .13, r * .2, SKIN, 7);
    glasses(g, hx, hy, r, true);
    // ближняя рука
    if (p.phone !== undefined) { limb(g, [[300, 540], [360, 700], [440, 620]], 28, HOOD); phoneHand(g, 460, 600, p.phone); }
    else if (p.torch) { limb(g, [[300, 540], [380, 700], [470, 660]], 28, HOOD); torchHand(g, 470, 660, p.torch); }
    else { limb(g, [[300, 540], [300 + Math.sin(sw) * 110, 710], [310 + Math.sin(sw) * 170, 860]], 28, HOOD); blob(g, 310 + Math.sin(sw) * 170, 870, 26, 24, SKIN, 7); }
    g.restore();
  } else {
    if (pose === 'walk') {
      for (const s of [-1, 1]) { const k = Math.sin(ph) * s; limb(g, [[300 + s * 50, 990], [300 + s * 52, 1160 - Math.max(0, k) * 30], [300 + s * 55, 1310 - Math.max(0, k) * 40]], 34, JEANS); sneaker(g, 300 + s * 60, 1325 - Math.max(0, k) * 40, s); }
    } else { limb(g, [[250, 990], [245, 1310]], 34, JEANS); limb(g, [[350, 990], [355, 1310]], 34, JEANS); sneaker(g, 235, 1325, -1); sneaker(g, 365, 1325, 1); }
    torso(g, view, p, false);
    if (view === 'back') { const hx = 300, hy = 300; blob(g, hx, hy, 155, 165, SKIN, 12); curls(g, hx, hy, 160, true); blob(g, hx - 152, hy + 30, 18, 30, SKIN, 7); blob(g, hx + 152, hy + 30, 18, 30, SKIN, 7); }
    else face(g, 300, 300, 160, p);
  }
  if (p.old && view !== 'back' && view !== 'side') {   // взрослый Тёма: борода, шрам, седина, выгоревшее худи
    const fy = (pose === 'crouch' || pose === 'sit') ? 470 : 0, hx = 300, hy = 300 + fy, r = 160;
    g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(228,218,196,.45)'; g.fillRect(0, hy + r * 1.1, 600, 1400); g.restore();
    g.beginPath(); g.moveTo(hx - r * .94, hy + r * .12); g.quadraticCurveTo(hx - r * .95, hy + r * 1.3, hx, hy + r * 1.5); g.quadraticCurveTo(hx + r * .95, hy + r * 1.3, hx + r * .94, hy + r * .12);
    g.quadraticCurveTo(hx + r * .62, hy + r * .5, hx + r * .3, hy + r * .46); g.quadraticCurveTo(hx, hy + r * .38, hx - r * .3, hy + r * .46); g.quadraticCurveTo(hx - r * .62, hy + r * .5, hx - r * .94, hy + r * .12); g.closePath();
    g.fillStyle = '#5a3a24'; g.fill(); outline(g, 9);
    g.strokeStyle = 'rgba(30,18,10,.5)'; g.lineWidth = 4; for (let i = 0; i < 9; i++) { const x = hx - r * .7 + i * r * .17; g.beginPath(); g.moveTo(x, hy + r * .7); g.lineTo(x + 6, hy + r * 1.1 - Math.abs(i - 4) * 12); g.stroke(); }
    g.fillStyle = 'rgba(230,230,230,.55)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(hx - r * .4 + i * r * .16, hy + r * (1.0 + (i % 2) * .15), 5, 18, .2, 0, 7); g.fill(); }
    const m = p.mouth || 'line', my = hy + r * .72;
    if (m === 'o') blob(g, hx, my, r * .11, r * .12, '#2a1410', 4); else if (m === 'smile') { g.beginPath(); g.moveTo(hx - r * .2, my - 4); g.quadraticCurveTo(hx, my + 14, hx + r * .2, my - 4); outline(g, 7); } else stick(g, [[hx - r * .16, my], [hx + r * .16, my]], 7, '#2a1410');
    stick(g, [[hx + r * .26, hy - r * .48], [hx + r * .5, hy - r * .18]], 7, '#c06a5a');   // шрам над бровью
    g.fillStyle = 'rgba(225,225,225,.6)'; for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(hx - r * .5 + i * r * .14, hy - r * .78 + Math.sin(i) * 10, 9, 0, 7); g.fill(); }
  }
  g.restore();
  applyRim(g, p.rim);
  if (p.wet) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(30,40,70,.28)'; g.fillRect(0, 0, 600, 1400); g.restore(); }
}
function torso(g, view, p, crouch) {
  const ph = p.phase || 0, walk = p.pose === 'walk';
  if (view === 'back') {
    limb(g, [[200, 530], [170, 760], [172, 930]], 28, HOOD_D); limb(g, [[400, 530], [430, 760], [428, 930]], 28, HOOD_D);
    blob(g, 172, 940, 26, 24, SKIN, 7); blob(g, 428, 940, 26, 24, SKIN, 7);
  }
  const body = new Path2D(); body.moveTo(205, 480); body.bezierCurveTo(260, 455, 340, 455, 395, 480); body.lineTo(425, crouch ? 900 : 1000); body.lineTo(175, crouch ? 900 : 1000); body.closePath();
  g.fillStyle = HOOD; g.fill(body); g.lineWidth = 11; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(body);
  if (view === 'back') {
    g.beginPath(); g.roundRect(200, 500, 200, 300, 40); g.fillStyle = PACK; g.fill(); outline(g, 10);
    g.beginPath(); g.roundRect(225, 640, 150, 110, 20); g.fillStyle = '#b5631f'; g.fill(); outline(g, 7);
    g.beginPath(); g.moveTo(230, 480); g.quadraticCurveTo(300, 540, 370, 480); g.lineTo(360, 455); g.quadraticCurveTo(300, 490, 240, 455); g.fillStyle = HOOD_D; g.fill(); outline(g, 7);
    return;
  }
  // капюшон-воротник, шнурки, карман-кенгуру, лямки рюкзака
  g.beginPath(); g.moveTo(215, 478); g.quadraticCurveTo(300, 540, 385, 478); g.quadraticCurveTo(300, 505, 215, 478); g.fillStyle = HOOD_D; g.fill(); outline(g, 8);
  stick(g, [[280, 505], [276, 590]], 6, '#f2efe6'); stick(g, [[320, 505], [324, 590]], 6, '#f2efe6');
  g.beginPath(); g.moveTo(215, crouch ? 760 : 820); g.lineTo(385, crouch ? 760 : 820); g.lineTo(400, crouch ? 880 : 960); g.lineTo(200, crouch ? 880 : 960); g.closePath(); g.fillStyle = HOOD_D; g.fill(); outline(g, 7);
  stick(g, [[225, 490], [238, 780]], 14, PACK); stick(g, [[375, 490], [362, 780]], 14, PACK);
  if (crouch) return;
  if (p.phone !== undefined) { limb(g, [[205, 530], [175, 760], [176, 930]], 28, HOOD); blob(g, 176, 940, 26, 24, SKIN, 7); limb(g, [[395, 530], [440, 700], [340, 640]], 28, HOOD); phoneHand(g, 330, 610, p.phone); return; }
  if (p.torch) { limb(g, [[205, 530], [175, 760], [176, 930]], 28, HOOD); blob(g, 176, 940, 26, 24, SKIN, 7); limb(g, [[395, 530], [460, 700], [470, 760]], 28, HOOD); torchHand(g, 470, 770, p.torch); return; }
  if (p.arms === 'up') { limb(g, [[205, 530], [120, 400], [110, 250]], 28, HOOD); limb(g, [[395, 530], [480, 400], [490, 250]], 28, HOOD); blob(g, 110, 240, 26, 24, SKIN, 7); blob(g, 490, 240, 26, 24, SKIN, 7); return; }
  const s = walk ? Math.sin(ph) * 30 : 0;
  limb(g, [[205, 530], [175 - s * .3, 760], [176 - s, 930]], 28, HOOD); limb(g, [[395, 530], [425 + s * .3, 760], [424 + s, 930]], 28, HOOD);
  blob(g, 176 - s, 940, 26, 24, SKIN, 7); blob(g, 424 + s, 940, 26, 24, SKIN, 7);
}

// ---------------------------------------------------------------- ПАПА (палеонтолог)
// p: pose stand|kneel, point (рука к камню влево), brush, rim
export function drawDad(g, p = {}) {
  const VEST = '#b49a62', SHIRT = '#6f8a5a', PANTS = '#7a6a52', BOOT = '#4a3424', HAT = '#c9ad78';
  if (p.pose === 'kneel') {
    limb(g, [[255, 1180], [240, 1330]], 34, PANTS); blob(g, 240, 1340, 38, 16, BOOT, 8);
    limb(g, [[345, 1180], [440, 1150], [450, 1320]], 34, PANTS); blob(g, 470, 1335, 44, 18, BOOT, 8);
    g.save(); g.translate(0, 180);
  } else { limb(g, [[250, 990], [245, 1310]], 36, PANTS); limb(g, [[350, 990], [355, 1310]], 36, PANTS); blob(g, 235, 1325, 46, 20, BOOT, 8); blob(g, 365, 1325, 46, 20, BOOT, 8); g.save(); }
  const body = new Path2D(); body.moveTo(195, 470); body.bezierCurveTo(260, 440, 340, 440, 405, 470); body.lineTo(430, 1010); body.lineTo(170, 1010); body.closePath();
  g.fillStyle = SHIRT; g.fill(body); g.lineWidth = 11; g.strokeStyle = INK; g.stroke(body);
  g.beginPath(); g.moveTo(195, 470); g.lineTo(265, 480); g.lineTo(255, 1005); g.lineTo(172, 1005); g.closePath(); g.fillStyle = VEST; g.fill(); outline(g, 8);
  g.beginPath(); g.moveTo(405, 470); g.lineTo(335, 480); g.lineTo(345, 1005); g.lineTo(428, 1005); g.closePath(); g.fillStyle = VEST; g.fill(); outline(g, 8);
  for (const [x, y] of [[205, 620], [370, 620], [205, 800], [370, 800]]) { g.beginPath(); g.roundRect(x, y, 50, 60, 6); g.fillStyle = '#9c8350'; g.fill(); outline(g, 5); }
  if (p.point) { limb(g, [[205, 530], [80, 560], [-20, 540]], 28, SHIRT); blob(g, 0, 538, 30, 22, SKIN, 7); stick(g, [[20, 532], [-40, 520]], 12, SKIN); }
  else limb(g, [[205, 530], [170, 760], [176, 920]], 28, SHIRT), blob(g, 176, 930, 28, 26, SKIN, 7);
  if (p.brush) { limb(g, [[395, 530], [470, 700], [520, 820]], 28, SHIRT); blob(g, 525, 830, 28, 26, SKIN, 7); stick(g, [[525, 830], [570, 930]], 12, '#8a5a2a'); stick(g, [[570, 930], [585, 975]], 18, '#e0d6c0'); }
  else limb(g, [[395, 530], [430, 760], [424, 920]], 28, SHIRT), blob(g, 424, 930, 28, 26, SKIN, 7);
  const hx = 300, hy = 300;
  blob(g, hx, hy, 150, 165, SKIN, 12);
  g.beginPath(); g.moveTo(hx - 140, hy + 20); g.bezierCurveTo(hx - 140, hy + 210, hx + 140, hy + 210, hx + 140, hy + 20); g.bezierCurveTo(hx + 90, hy + 90, hx - 90, hy + 90, hx - 140, hy + 20); g.fillStyle = '#5a3a26'; g.fill(); outline(g, 8);   // борода
  stick(g, [[hx - 40, hy + 95], [hx + 40, hy + 95]], 8);
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(hx + sx * 55, hy + 10, 13, 0, 7); g.fillStyle = INK; g.fill(); stick(g, [[hx + sx * 90, hy - 30], [hx + sx * 30, hy - 40]], 10); }
  // панама
  g.beginPath(); g.ellipse(hx, hy - 105, 230, 46, 0, 0, 7); g.fillStyle = HAT; g.fill(); outline(g, 9);
  g.beginPath(); g.moveTo(hx - 140, hy - 105); g.bezierCurveTo(hx - 140, hy - 250, hx + 140, hy - 250, hx + 140, hy - 105); g.closePath(); g.fillStyle = HAT; g.fill(); outline(g, 9);
  stick(g, [[hx - 138, hy - 130], [hx + 138, hy - 130]], 16, '#7a5a34');
  g.restore();
  applyRim(g, p.rim);
}

// ---------------------------------------------------------------- ТИРАННОЗАВР
const RX = '#5d6a3c', RX_D = '#3f4a28', RX_B = '#b8a47a', RX_S = '#2f3820';
// сбоку, смотрит вправо. Холст 2000×1000; ступни на нижнем крае. p: phase (шаг), jaw 0..1, eye
export function drawRexSide(g, p = {}) {
  const ph = p.phase || 0, jaw = p.jaw || 0;
  const legs = (far) => {
    const a = Math.sin(ph + (far ? Math.PI : 0)) * .32, lift = Math.max(0, Math.cos(ph + (far ? Math.PI : 0))) * 40;
    const hx = 980 + (far ? -30 : 30), hy = 560, kx = hx + Math.sin(a) * 140 - 90, ky = hy + 200, ax = kx + 60 + Math.sin(a) * 120, ay = 860 - lift, fx = ax + 40, fy = 985 - lift;
    const col = far ? RX_D : RX;
    g.beginPath(); g.ellipse(hx, hy + 40, 150, 210, -.25 + a * .5, 0, 7); g.fillStyle = col; g.fill(); outline(g, 14);   // бедро
    limb(g, [[kx, ky], [ax, ay], [fx, fy]], 70, col);
    g.beginPath(); g.moveTo(fx - 60, fy); g.lineTo(fx + 120, fy - 6); g.lineTo(fx + 150, fy + 12); g.lineTo(fx - 70, fy + 14); g.closePath(); g.fillStyle = col; g.fill(); outline(g, 10);
    for (const cx of [fx + 150, fx + 110, fx + 70]) { g.beginPath(); g.moveTo(cx, fy + 4); g.lineTo(cx + 26, fy + 12); g.lineTo(cx, fy + 14); g.fillStyle = '#ddd2b8'; g.fill(); }
  };
  legs(true);
  // хвост + тело одной формой
  const body = new Path2D();
  body.moveTo(40, 330 + Math.sin(ph) * 10);
  body.bezierCurveTo(300, 300, 600, 250, 900, 300);
  body.bezierCurveTo(1150, 280, 1350, 300, 1480, 360);      // спина к шее
  body.bezierCurveTo(1520, 420, 1500, 520, 1440, 560);      // шея снизу
  body.bezierCurveTo(1300, 640, 1150, 720, 980, 720);       // живот
  body.bezierCurveTo(800, 720, 650, 600, 450, 480);
  body.bezierCurveTo(300, 420, 150, 380, 40, 350 + Math.sin(ph) * 10);
  body.closePath();
  g.fillStyle = RX; g.fill(body); g.lineWidth = 15; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(body);
  g.save(); g.clip(body);
  g.fillStyle = RX_B; g.beginPath(); g.ellipse(1050, 760, 420, 130, -.12, 0, 7); g.fill();   // светлое брюхо
  g.fillStyle = RX_S; for (let i = 0; i < 14; i++) { const x = 200 + i * 90; g.beginPath(); g.moveTo(x, 250); g.lineTo(x + 50, 250); g.lineTo(x + 20, 400 + (i % 3) * 30); g.closePath(); g.fill(); }   // полосы
  g.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 300; i++) { g.beginPath(); g.arc(100 + (i * 97) % 1400, 280 + (i * 53) % 420, 6 + (i % 4) * 3, 0, 7); g.fill(); }   // чешуя
  g.restore();
  // ручка
  limb(g, [[1360, 560], [1420, 620], [1460, 600]], 26, RX_D); stick(g, [[1460, 600], [1490, 590]], 9); stick(g, [[1460, 600], [1486, 620]], 9);
  legs(false);
  // голова
  g.save(); g.translate(1460, 380);
  const head = new Path2D();
  head.moveTo(-60, -90); head.bezierCurveTo(60, -150, 330, -130, 470, -60); head.lineTo(490, 10); head.lineTo(20, 40); head.bezierCurveTo(-40, 20, -80, -30, -60, -90); head.closePath();
  // нижняя челюсть, открывается
  g.save(); g.translate(30, 20); g.rotate(jaw * .42);
  g.beginPath(); g.moveTo(-40, 0); g.lineTo(440, 0); g.bezierCurveTo(430, 60, 300, 100, 80, 100); g.bezierCurveTo(0, 90, -50, 50, -40, 0); g.closePath(); g.fillStyle = RX; g.fill(); outline(g, 13);
  g.fillStyle = '#f2ecd8'; for (let i = 0; i < 10; i++) { const x = 60 + i * 38; g.beginPath(); g.moveTo(x, 2); g.lineTo(x + 12, -26); g.lineTo(x + 24, 2); g.fill(); }
  g.restore();
  if (jaw > .05) { g.beginPath(); g.moveTo(40, 20); g.lineTo(460, 10); g.lineTo(440, 30 + jaw * 160); g.lineTo(60, 30 + jaw * 60); g.closePath(); g.fillStyle = '#5a1e1e'; g.fill(); }
  g.fillStyle = RX; g.fill(head); g.lineWidth = 14; g.strokeStyle = INK; g.stroke(head);
  g.fillStyle = '#f2ecd8'; for (let i = 0; i < 11; i++) { const x = 70 + i * 36; g.beginPath(); g.moveTo(x, 28); g.lineTo(x + 12, 62); g.lineTo(x + 24, 26); g.fill(); }
  g.beginPath(); g.moveTo(40, -100); g.quadraticCurveTo(110, -140, 170, -110); g.lineTo(150, -88); g.closePath(); g.fillStyle = RX_D; g.fill(); outline(g, 8);   // надбровье
  blob(g, 125, -70, 26, 22, '#e8b23a', 7); g.beginPath(); g.ellipse(128, -70, 6, 17, 0, 0, 7); g.fillStyle = INK; g.fill();   // глаз
  g.beginPath(); g.arc(430, -60, 10, 0, 7); g.fillStyle = INK; g.fill();   // ноздря
  stick(g, [[200, -40], [400, -50]], 6, RX_D);
  g.restore();
}
// анфас: голова крупно сверху, туловище, ноги. Холст 1200×1400. p: jaw, eye ('look'|'dot'), sniff (раздутые ноздри), headDrop (0..1 голова ниже)
export function drawRexFront(g, p = {}) {
  const jaw = p.jaw || 0, drop = p.headDrop || 0, ph = p.phase || 0;
  if (p.headOnly) { g.save(); g.translate(-200, -60 - (360 - 300)); g.scale(1, 1); }
  if (!p.headOnly) {
  for (const s of [-1, 1]) {
    const lift = Math.max(0, Math.sin(ph) * s) * 40;
    g.beginPath(); g.ellipse(600 + s * 210, 820, 170, 240, s * .1, 0, 7); g.fillStyle = s < 0 ? RX_D : RX; g.fill(); outline(g, 14);
    limb(g, [[600 + s * 230, 980], [600 + s * 250, 1200 - lift], [600 + s * 240, 1370 - lift]], 90, s < 0 ? RX_D : RX);
    for (const k of [-1, 0, 1]) { g.beginPath(); g.ellipse(600 + s * 240 + k * 50, 1385 - lift, 40, 22, 0, 0, 7); g.fillStyle = RX_D; g.fill(); outline(g, 8); }
  }
  g.beginPath(); g.moveTo(600, 360); g.bezierCurveTo(820, 380, 880, 700, 800, 980); g.lineTo(400, 980); g.bezierCurveTo(320, 700, 380, 380, 600, 360); g.closePath(); g.fillStyle = RX; g.fill(); outline(g, 15);
  g.beginPath(); g.ellipse(600, 800, 120, 190, 0, 0, 7); g.fillStyle = '#8e8a5c'; g.fill();
  g.fillStyle = RX_S; for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(600 + sx * (150 + i * 30), 480 + i * 110); g.lineTo(600 + sx * (260 + i * 20), 470 + i * 110); g.lineTo(600 + sx * (240 + i * 25), 520 + i * 110); g.fill(); }
  for (const s of [-1, 1]) { limb(g, [[600 + s * 210, 760], [600 + s * 250, 830], [600 + s * 225, 870]], 26, RX_D); }
  }
  const hy = p.headOnly ? 420 : 360 + drop * 260;
  g.save(); g.translate(600, hy);
  g.beginPath(); g.moveTo(-250, -170); g.bezierCurveTo(-120, -260, 120, -260, 250, -170); g.bezierCurveTo(300, -40, 250, 100, 170, 180); g.lineTo(-170, 180); g.bezierCurveTo(-250, 100, -300, -40, -250, -170); g.closePath();
  g.fillStyle = RX; g.fill(); outline(g, 15);
  g.fillStyle = RX_S; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 60 - 20, -230); g.lineTo(i * 60 + 20, -230); g.lineTo(i * 60, -140); g.fill(); }
  // морда/пасть
  g.beginPath(); g.moveTo(-170, 120); g.lineTo(170, 120); g.bezierCurveTo(170, 200 + jaw * 120, -170, 200 + jaw * 120, -170, 120); g.fillStyle = jaw > .05 ? '#5a1e1e' : RX; g.fill(); outline(g, 12);
  g.fillStyle = '#f2ecd8'; for (let i = 0; i < 9; i++) { const x = -150 + i * 37; g.beginPath(); g.moveTo(x, 120); g.lineTo(x + 13, 160); g.lineTo(x + 26, 120); g.fill(); }
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(s * 220, -110); g.quadraticCurveTo(s * 150, -160, s * 80, -120); g.lineTo(s * 100, -95); g.closePath(); g.fillStyle = RX_D; g.fill(); outline(g, 9);
    blob(g, s * 165, -60, 34, 28, '#e8b23a', 8); g.beginPath(); g.ellipse(s * 165 + (p.eye === 'look' ? -s * 8 : 0), -60, 8, 22, 0, 0, 7); g.fillStyle = INK; g.fill();
    const nr = p.sniff ? 22 : 14; g.beginPath(); g.ellipse(s * 55, 40, nr, nr * .7, 0, 0, 7); g.fillStyle = INK; g.fill();
  }
  g.restore();
  if (p.headOnly) g.restore();
}

// ---------------------------------------------------------------- ЭДМОНТОЗАВР (силуэт стада вдали), 1400×700, смотрит вправо
export function drawEdmonto(g, p = {}) {
  const ph = p.phase || 0, col = p.col || '#6a7a58', ink = p.ink ?? true;
  const body = new Path2D();
  body.moveTo(20, 300); body.bezierCurveTo(300, 200, 600, 170, 850, 230); body.bezierCurveTo(950, 250, 1050, 230, 1150, 160);
  body.lineTo(1300, 180); body.lineTo(1370, 230); body.lineTo(1300, 260); body.lineTo(1170, 250);
  body.bezierCurveTo(1080, 330, 960, 400, 850, 420); body.bezierCurveTo(650, 460, 450, 420, 300, 360); body.bezierCurveTo(200, 330, 100, 320, 20, 320); body.closePath();
  for (const s of [0, 1]) { const a = Math.sin(ph + s * Math.PI) * .25; limb(g, [[640 + s * 40, 400], [640 + s * 40 + Math.sin(a) * 110, 540], [650 + s * 40 + Math.sin(a) * 160, 690]], 60, col); }
  limb(g, [[980, 380], [990 + Math.sin(ph) * 40, 540], [1000 + Math.sin(ph) * 60, 690]], 34, col);
  g.fillStyle = col; g.fill(body); if (ink) { g.lineWidth = 12; g.strokeStyle = INK; g.stroke(body); }
  g.beginPath(); g.arc(1230, 200, 9, 0, 7); g.fillStyle = INK; g.fill();
}

// ---------------------------------------------------------------- ТЁМА ВЗРОСЛЫЙ (35): двадцать лет в меловом периоде
// Взрослые пропорции (голова ~1/7 роста), длинные спутанные волосы с сединой, густая борода, загар и морщины,
// те же круглые очки — треснутые и перемотанные изолентой; выгоревшее рваное худи без рукавов, заплаты из кожи,
// верёвочный пояс с костяным ножом, джинсы обрезаны и разлохмачены, ноги обмотаны кожей.
// p: pose stand|sit, eyes dot|look|shut|wide, mouth line|o|smile, shine, rim
export function drawOldTema(g, p = {}) {
  const sit = p.pose === 'sit', SK = '#c8946a', SK_D = '#a8744e', HD = '#7ea49a', HD_D = '#5e8076', DEN = '#6f84a0', DEN_D = '#55697f', HR = '#3a2618', GR = 'rgba(210,205,195,.75)', HIDE = '#8a643e';
  const rag = (x0, x1, y, amp, n) => { g.lineTo(x1, y); for (let i = n; i >= 0; i--) g.lineTo(x0 + (x1 - x0) * i / n, y + (i % 2 ? amp : 0) + Math.sin(i * 2.7) * amp * .4); };
  const dy = sit ? 330 : 0;
  // ---- ноги
  if (sit) {   // сидит по-турецки
    for (const s of [-1, 1]) { limb(g, [[300 + s * 70, 1180], [300 + s * 230, 1260], [300 - s * 40, 1310]], 52, DEN);
      g.beginPath(); g.ellipse(300 - s * 50, 1312, 62, 30, 0, 0, 7); g.fillStyle = HIDE; g.fill(); outline(g, 8); stick(g, [[300 - s * 90, 1300], [300 - s * 10, 1322]], 4, '#3a2410'); }
  } else {
    for (const s of [-1, 1]) { const x = 300 + s * 62;
      g.beginPath(); g.moveTo(x - 46, 860); g.lineTo(x + 46, 860); g.lineTo(x + 40, 1130); rag(x - 42, x + 40, 1130, 22, 6); g.closePath(); g.fillStyle = DEN; g.fill(); outline(g, 10);   // обрезанные джинсы
      g.beginPath(); g.moveTo(x - 30, 1140); g.lineTo(x + 30, 1140); g.lineTo(x + 28, 1300); g.lineTo(x - 28, 1300); g.closePath(); g.fillStyle = SK_D; g.fill(); outline(g, 8);   // голень
      for (let k = 0; k < 4; k++) stick(g, [[x - 32, 1180 + k * 34], [x + 32, 1196 + k * 34]], 10, HIDE);   // обмотки
      g.beginPath(); g.ellipse(x + s * 10, 1318, 52, 26, 0, 0, 7); g.fillStyle = HIDE; g.fill(); outline(g, 8); stick(g, [[x - 30, 1306], [x + 40, 1326]], 4, '#3a2410'); }
    stick(g, [[260, 1000], [270, 1080]], 4, 'rgba(255,255,255,.35)'); stick(g, [[350, 940], [345, 1020]], 4, 'rgba(255,255,255,.35)');   // потёртости
  }
  g.save(); g.translate(0, dy);
  // ---- корпус: выгоревшее худи, рваный низ, дыры и кожаные заплаты
  g.beginPath(); g.moveTo(150, 400); g.bezierCurveTo(220, 370, 380, 370, 450, 400); g.lineTo(470, 600); g.lineTo(455, 870); rag(145, 455, 870, 26, 10); g.lineTo(130, 600); g.closePath();
  g.fillStyle = HD; g.fill(); outline(g, 11);
  g.save(); g.clip(); g.fillStyle = 'rgba(255,240,210,.16)'; g.beginPath(); g.ellipse(250, 470, 120, 70, -.3, 0, 7); g.fill(); g.beginPath(); g.ellipse(420, 520, 60, 110, .2, 0, 7); g.fill(); g.fillStyle = 'rgba(90,60,30,.22)'; g.beginPath(); g.ellipse(360, 760, 90, 60, .3, 0, 7); g.fill(); g.restore();   // выгоревшие полосы, грязь
  g.beginPath(); g.moveTo(200, 700); g.lineTo(400, 700); g.lineTo(415, 800); g.lineTo(190, 800); g.closePath(); g.fillStyle = HD_D; g.fill(); outline(g, 7);   // карман
  blob(g, 230, 560, 30, 22, '#2a1a12', 5); blob(g, 395, 640, 18, 26, '#2a1a12', 5);   // дыры
  g.beginPath(); g.roundRect(330, 470, 90, 80, 10); g.fillStyle = HIDE; g.fill(); outline(g, 6); g.setLineDash([9, 7]); g.strokeStyle = '#2a1608'; g.lineWidth = 4; g.strokeRect(338, 478, 74, 64); g.setLineDash([]);   // заплата
  g.beginPath(); g.roundRect(170, 610, 70, 60, 8); g.fillStyle = '#6a4a2a'; g.fill(); outline(g, 6);
  stick(g, [[150, 860], [455, 860]], 16, '#8a7448'); stick(g, [[150, 860], [455, 860]], 4, '#5a4a28');   // верёвочный пояс
  g.save(); g.translate(400, 880); g.rotate(.5); g.beginPath(); g.moveTo(0, 0); g.lineTo(14, 120); g.lineTo(-6, 120); g.closePath(); g.fillStyle = '#e8dcc0'; g.fill(); outline(g, 5); g.fillStyle = HIDE; g.fillRect(-10, -36, 24, 40); g.restore();   // костяной нож
  stick(g, [[190, 400], [215, 700]], 16, '#a8703e'); stick(g, [[410, 400], [390, 560]], 16, '#a8703e'); stick(g, [[390, 560], [380, 610]], 10, 'rgba(168,112,62,.6)');   // лямки старого рюкзака, одна оборвана
  // ---- руки: рукава оторваны у локтя, жилистые предплечья
  for (const s of [-1, 1]) { const sx = 300 + s * 160;
    g.beginPath(); g.moveTo(sx - 36, 410); g.lineTo(sx + 36, 410); g.lineTo(sx + s * 20 + 32, 620); rag(sx + s * 20 - 38, sx + s * 20 + 32, 620, 18, 4); g.closePath(); g.fillStyle = HD; g.fill(); outline(g, 9);
    const hx = sit ? 300 + s * 120 : sx + s * 28, hy = sit ? 880 : 860;
    limb(g, [[sx + s * 20, 630], [hx, hy]], 40, SK); stick(g, [[sx + s * 16, 680], [hx - s * 4, hy - 80]], 4, SK_D);
    blob(g, hx, hy + 20, 36, 34, SK, 8); }
  // ---- голова: загар, морщины, шрам, треснутые очки, длинные волосы, борода
  const hx = 300, hy = 225, r = 118;
  g.fillStyle = HR; g.beginPath(); g.moveTo(hx - r * 1.05, hy - r * .4); g.quadraticCurveTo(hx - r * 1.45, hy + r * 1.4, hx - r * 1.2, hy + r * 1.75); g.lineTo(hx + r * 1.2, hy + r * 1.75); g.quadraticCurveTo(hx + r * 1.45, hy + r * 1.4, hx + r * 1.05, hy - r * .4); g.closePath(); g.fill(); outline(g, 9);   // волосы за спиной до плеч
  g.strokeStyle = GR; g.lineWidth = 5; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(hx + s * r * (.95 + i * .1), hy); g.quadraticCurveTo(hx + s * r * (1.25 + i * .05), hy + r * .9, hx + s * r * (1.1 + i * .05), hy + r * 1.6); g.stroke(); }
  blob(g, hx, hy, r * .86, r * 1.06, SK, 11);
  blob(g, hx - r * .86, hy + r * .12, r * .12, r * .2, SK, 7); blob(g, hx + r * .86, hy + r * .12, r * .12, r * .2, SK, 7);
  g.fillStyle = 'rgba(120,70,40,.25)'; g.beginPath(); g.ellipse(hx - r * .5, hy + r * .35, r * .18, r * .3, .2, 0, 7); g.fill(); g.beginPath(); g.ellipse(hx + r * .5, hy + r * .35, r * .18, r * .3, -.2, 0, 7); g.fill();   // впалые щёки
  // чёлка: спутанные пряди
  g.fillStyle = HR; for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i / 8 * .9); g.beginPath(); g.ellipse(hx + Math.cos(a) * r * .8, hy - r * .55 + Math.sin(a) * r * .5, r * .3, r * .22, a, 0, 7); g.fill(); outline(g, 6); }
  g.beginPath(); g.ellipse(hx, hy - r * .78, r * .86, r * .42, 0, Math.PI, 0); g.fill();
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(hx - r * .5 + i * r * .32, hy - r * .6); g.quadraticCurveTo(hx - r * .45 + i * r * .32, hy - r * .2, hx - r * .55 + i * r * .34, hy - r * .1); g.lineWidth = 16; g.strokeStyle = HR; g.stroke(); }
  g.strokeStyle = GR; g.lineWidth = 4; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(hx - r * .6 + i * r * .4, hy - r * .9); g.quadraticCurveTo(hx - r * .5 + i * r * .4, hy - r * .5, hx - r * .6 + i * r * .42, hy - r * .3); g.stroke(); }
  // морщины на лбу и у глаз
  g.strokeStyle = 'rgba(90,50,30,.5)'; g.lineWidth = 4; for (let i = 0; i < 2; i++) { g.beginPath(); g.moveTo(hx - r * .3, hy - r * (.28 - i * .1)); g.quadraticCurveTo(hx, hy - r * (.34 - i * .1), hx + r * .3, hy - r * (.28 - i * .1)); g.stroke(); }
  const e = p.eyes || 'dot', ey = hy + r * .08, lx = e === 'look' ? -r * .09 : 0;
  for (const s of [-1, 1]) { const ex = hx + s * r * .38;
    if (e === 'shut') { g.beginPath(); g.moveTo(ex - r * .13, ey + 2); g.quadraticCurveTo(ex, ey + 10, ex + r * .13, ey + 2); outline(g, 7); }
    else { const rr = e === 'wide' ? r * .085 : r * .07; g.beginPath(); g.arc(ex + lx, ey, rr, 0, 7); g.fillStyle = INK; g.fill(); if (p.shine) { g.beginPath(); g.arc(ex + lx + rr * .4, ey - rr * .45, rr * .38, 0, 7); g.fillStyle = '#fff'; g.fill(); } }
    for (let k = 0; k < 3; k++) stick(g, [[ex + s * r * .3, ey - r * .02 + k * r * .07], [ex + s * r * .44, ey - r * .08 + k * r * .1]], 3, 'rgba(90,50,30,.55)');   // гусиные лапки
  }
  const by = hy - r * (e === 'wide' ? .3 : .2); stick(g, [[hx - r * .58, by + 8], [hx - r * .18, by]], 11, HR); stick(g, [[hx + r * .58, by + 8], [hx + r * .18, by]], 11, HR);
  stick(g, [[hx + r * .26, hy - r * .46], [hx + r * .52, hy - r * .12]], 7, '#9a4a3a');   // шрам через бровь
  // очки: те же круглые, левое стекло треснуло, перемычка перемотана изолентой
  g.lineWidth = 8; g.strokeStyle = INK; for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * r * .38, hy + r * .08, r * .25, 0, 7); g.fillStyle = 'rgba(200,230,255,.2)'; g.fill(); g.stroke(); }
  g.strokeStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx - r * .55, hy - r * .1); g.lineTo(hx - r * .38, hy + r * .1); g.lineTo(hx - r * .25, hy + r * .02); g.moveTo(hx - r * .38, hy + r * .1); g.lineTo(hx - r * .45, hy + r * .3); g.stroke();
  g.beginPath(); g.roundRect(hx - r * .17, hy + r * .0, r * .34, r * .16, 4); g.fillStyle = '#d8d4c8'; g.fill(); outline(g, 5); stick(g, [[hx - r * .1, hy + r * .02], [hx - r * .08, hy + r * .14]], 2, '#8a8678'); stick(g, [[hx + r * .06, hy + r * .02], [hx + r * .08, hy + r * .14]], 2, '#8a8678');
  // нос
  g.beginPath(); g.moveTo(hx + r * .02, hy + r * .18); g.quadraticCurveTo(hx + r * .12, hy + r * .42, hx - r * .04, hy + r * .46); g.strokeStyle = SK_D; g.lineWidth = 6; g.stroke();
  // борода: густая, спутанная, до груди, с сединой
  g.beginPath(); g.moveTo(hx - r * .88, hy + r * .2); g.quadraticCurveTo(hx - r * 1.05, hy + r * 1.3, hx - r * .55, hy + r * 1.85); g.lineTo(hx - r * .3, hy + r * 1.7); g.lineTo(hx - r * .1, hy + r * 2.05); g.lineTo(hx + r * .12, hy + r * 1.75); g.lineTo(hx + r * .35, hy + r * 2.0); g.lineTo(hx + r * .55, hy + r * 1.75);
  g.quadraticCurveTo(hx + r * 1.05, hy + r * 1.3, hx + r * .88, hy + r * .2); g.quadraticCurveTo(hx + r * .6, hy + r * .55, hx + r * .25, hy + r * .52); g.quadraticCurveTo(hx, hy + r * .46, hx - r * .25, hy + r * .52); g.quadraticCurveTo(hx - r * .6, hy + r * .55, hx - r * .88, hy + r * .2); g.closePath();
  g.fillStyle = '#4a3020'; g.fill(); outline(g, 9);
  g.strokeStyle = 'rgba(20,10,4,.45)'; g.lineWidth = 4; for (let i = 0; i < 12; i++) { const x = hx - r * .75 + i * r * .136; g.beginPath(); g.moveTo(x, hy + r * .75); g.quadraticCurveTo(x + 8, hy + r * 1.2, x - 4, hy + r * (1.55 + Math.sin(i) * .2)); g.stroke(); }
  g.strokeStyle = GR; g.lineWidth = 5; for (let i = 0; i < 5; i++) { const x = hx - r * .4 + i * r * .2; g.beginPath(); g.moveTo(x, hy + r * .9); g.quadraticCurveTo(x + 6, hy + r * 1.3, x, hy + r * 1.7); g.stroke(); }
  // усы и рот
  g.beginPath(); g.moveTo(hx - r * .38, hy + r * .66); g.quadraticCurveTo(hx, hy + r * .5, hx + r * .38, hy + r * .66); g.quadraticCurveTo(hx, hy + r * .6, hx - r * .38, hy + r * .66); g.fillStyle = '#3a2418'; g.fill(); outline(g, 5);
  const m = p.mouth || 'line', my = hy + r * .76;
  if (m === 'o') blob(g, hx, my + 4, r * .1, r * .12, '#1a0a06', 4); else if (m === 'smile') { g.beginPath(); g.moveTo(hx - r * .16, my - 2); g.quadraticCurveTo(hx, my + 10, hx + r * .16, my - 2); outline(g, 6); } else stick(g, [[hx - r * .13, my], [hx + r * .13, my]], 6, '#1a0a06');
  g.restore();
  applyRim(g, p.rim);
}
