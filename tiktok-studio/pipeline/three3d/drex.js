// Тираннозавр 2D: рисованная «марионетка» (профиль вправо), единицы — метры, y вверх, (0,0) — земля под бедром.
// drawRex(g, p): g уже переведён в метры (см. rexCanvas). p: ph, walk, jaw, bow, neck, look, blink, breathe, tail, far
const INK = '#15110c';
const C = {
  top: '#41603a', base: '#6e8c46', side: '#88a256', belly: '#e3d3a0', bellyS: '#c2ad78',
  stripe: 'rgba(38,58,34,.85)', shade: 'rgba(40,46,20,.4)', rim: 'rgba(240,250,200,.55)',
  far: '#4c6634', farS: '#3b5129', mouth: '#5b1a1c', tongue: '#b0484a', tooth: '#f4ecd2', eye: '#f2b236',
};
const LW = .045, HS = 1.65;

function rot([x, y], [cx, cy], a) { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; }
function crSpline(pts, seg = 8) {   // Catmull-Rom → плотная ломаная
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = j => .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push(pts[0].length > 2 ? [f(0), f(1), f(2), f(3)] : [f(0), f(1)]);
    }
  }
  out.push(pts[pts.length - 1]); return out;
}
function poly(g, pts, close = true) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
function smoothPoly(g, pts) { poly(g, crSpline([...pts, pts[0], pts[1]], 6).slice(0, -6)); }
let IK = 1;
function ink(g, w = LW) { g.lineWidth = w * IK; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
// капсула-конус между двумя окружностями
function taper(g, [ax, ay], [bx, by], ra, rb) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6, a = Math.atan2(dy, dx), s = Math.asin(Math.max(-1, Math.min(1, (ra - rb) / d)));
  g.beginPath(); g.arc(ax, ay, ra, a + Math.PI / 2 + s, a - Math.PI / 2 - s + Math.PI * 2, false);
  g.arc(bx, by, rb, a - Math.PI / 2 - s, a + Math.PI / 2 + s, false); g.closePath();
}
function ik(h, f, l1, l2, dir = 1) {   // колено: двухзвенная ИК, колено вперёд (+x)
  const dx = f[0] - h[0], dy = f[1] - h[1]; let d = Math.hypot(dx, dy); d = Math.min(d, l1 + l2 - 1e-3);
  const a = Math.atan2(dy, dx), b = Math.acos((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d));
  return [h[0] + Math.cos(a + b * dir) * l1, h[1] + Math.sin(a + b * dir) * l1];
}

// ---------- нога ----------
function leg(g, hip, ph, walk, far, lift = 0) {
  const S = 1.05 * walk, u = ((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  let fx, fy, tilt;
  if (u < Math.PI) { const k = u / Math.PI; fx = .55 + S - 2 * S * k; fy = 0; tilt = 0; }
  else { const k = (u - Math.PI) / Math.PI, e = .5 - .5 * Math.cos(Math.PI * k); fx = .55 - S + 2 * S * e; fy = Math.sin(Math.PI * k) * .55 * walk; tilt = Math.sin(Math.PI * k) * .7 * walk - (k > .8 ? 0 : 0); }
  fy += lift;
  const toe = [fx, fy];                               // основание пальцев
  const ank = rot([fx - .3, fy + .72], toe, -tilt * .6);  // плюсна
  const knee = ik(hip, ank, 1.6, 1.5, 1);
  const col = far ? C.far : C.base, colS = far ? C.farS : C.side;
  // пальцы (дальний палец, потом ближний)
  const tA = rot([toe[0] + .62, toe[1] - .02], toe, -tilt), tB = rot([toe[0] + .5, toe[1] + .05], toe, -tilt - .12);
  for (const [tp, k] of [[tB, .8], [tA, 1]]) {
    taper(g, toe, tp, .17, .08 * k); g.fillStyle = k < 1 ? (far ? C.farS : '#5c7a3a') : col; g.fill(); ink(g);
    const cl = rot([tp[0] + .14, tp[1] - .06], tp, -tilt); g.beginPath(); g.moveTo(tp[0] - .02, tp[1] + .07); g.quadraticCurveTo(cl[0], cl[1] + .1, cl[0], cl[1]); g.lineTo(tp[0] - .02, tp[1] - .06); g.closePath(); g.fillStyle = '#e9dfc2'; g.fill(); ink(g, LW * .8);
  }
  taper(g, ank, toe, .2, .17); g.fillStyle = col; g.fill(); ink(g);           // плюсна
  // задний коготь-шпора
  taper(g, knee, ank, .4, .2); g.fillStyle = col; g.fill(); ink(g);          // голень
  // бедро-«окорок»: мощная мышца
  const mid = [(hip[0] + knee[0]) / 2, (hip[1] + knee[1]) / 2], a = Math.atan2(knee[1] - hip[1], knee[0] - hip[0]);
  g.save(); g.translate(mid[0], mid[1]); g.rotate(a);
  const L = Math.hypot(knee[0] - hip[0], knee[1] - hip[1]);
  const thigh = () => { g.beginPath(); g.moveTo(-L * .7, 0);
  g.bezierCurveTo(-L * .62, -1.15, L * .35, -.85, L * .58, -.28);
  g.quadraticCurveTo(L * .66, 0, L * .58, .3);
  g.bezierCurveTo(L * .3, .75, -L * .55, 1.05, -L * .7, 0); g.closePath(); };
  thigh(); g.fillStyle = col; g.fill();
  if (!far) { g.save(); g.clip(); g.fillStyle = C.shade; g.beginPath(); g.ellipse(L * .1, .55, L * .7, .42, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,220,.13)'; g.beginPath(); g.ellipse(-L * .15, -.45, L * .45, .25, -.2, 0, 7); g.fill(); g.restore(); }
  thigh(); ink(g);
  g.beginPath(); g.moveTo(-L * .1, -.35); g.quadraticCurveTo(L * .2, -.15, L * .38, .1); ink(g, LW * .6);  // линия мышцы
  g.restore();
  // колено поверх
  g.beginPath(); g.arc(knee[0], knee[1], .3, 0, 7); g.fillStyle = col; g.fill();
  g.beginPath(); g.arc(knee[0], knee[1], .3, -1.2, 1.3); ink(g, LW * .8);
  if (far) { g.save(); g.globalCompositeOperation = 'source-atop'; g.restore(); }
  return { knee, ank, toe };
}

// ---------- голова ----------
function head(g, p) {
  const jaw = Math.max(0, Math.min(1, p.jaw || 0)) * .62;
  const hinge = [.12, -.02];
  // нижняя челюсть + пасть
  const J = [[.12, -.02], [.55, -.04], [1.05, -.05], [1.42, -.04], [1.47, -.12], [1.35, -.24], [.95, -.33], [.5, -.4], [.18, -.38], [-.05, -.24]].map(q => rot(q, hinge, -jaw));
  if (jaw > .02) {   // тёмная пасть и язык
    g.beginPath(); g.moveTo(.1, 0); g.lineTo(1.5, .02); g.lineTo(J[3][0], J[3][1]); g.lineTo(J[1][0], J[1][1]); g.closePath(); g.fillStyle = C.mouth; g.fill();
    g.beginPath(); const tm = rot([.75, -.1], hinge, -jaw * .8); g.ellipse(tm[0], tm[1] + .03, .42, .09, -jaw * .8, 0, 7); g.fillStyle = C.tongue; g.fill();
    // нижние зубы
    for (let i = 0; i < 9; i++) { const k = .28 + i * .13, b = rot([k, -.04], hinge, -jaw), t = rot([k + .03, .07 + (i % 2) * .02], hinge, -jaw); tri(g, b, t, .035, -jaw); }
  }
  smoothPoly(g, J); g.fillStyle = C.base; g.fill();
  g.save(); g.clip(); g.fillStyle = C.belly; g.beginPath(); const jb = rot([.75, -.42], hinge, -jaw); g.ellipse(jb[0], jb[1], .75, .14, -jaw, 0, 7); g.fill(); g.restore();
  smoothPoly(g, J); ink(g);
  // верхние зубы
  for (let i = 0; i < 11; i++) { const k = .3 + i * .112, y0 = -.02 - Math.sin(i * .9) * .005; tri(g, [k, y0 + .02], [k - .01, y0 - .1 - (i % 3 === 1 ? .04 : 0)], .036, 0); }
  // череп
  const S = [[-.12, -.18], [-.18, .18], [-.02, .46], [.3, .58], [.52, .7], [.72, .62], [1.0, .5], [1.3, .42], [1.5, .36], [1.62, .22], [1.6, .04], [1.4, -.01], [.9, -.02], [.4, -.03], [.1, -.06]];
  smoothPoly(g, S); g.fillStyle = C.base; g.fill();
  g.save(); g.clip();
  g.fillStyle = C.top; g.beginPath(); g.moveTo(-.3, .3); g.bezierCurveTo(.3, .62, 1.0, .5, 1.75, .32); g.lineTo(1.75, 1); g.lineTo(-.3, 1); g.fill();
  g.fillStyle = C.belly; g.beginPath(); g.moveTo(.2, -.06); g.quadraticCurveTo(.9, .1, 1.62, .03); g.lineTo(1.62, -.2); g.lineTo(.2, -.2); g.fill();
  g.fillStyle = 'rgba(30,45,25,.35)'; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(.2 + i * .1, .5 - Math.abs(i - 5) * .02 + (i % 2) * .03, .022, .016, 0, 0, 7); g.fill(); }
  g.fillStyle = C.shade; g.beginPath(); g.ellipse(.2, .0, .45, .3, 0, 0, 7); g.fill();   // тень под скулой
  g.restore(); smoothPoly(g, S); ink(g);
  // скуловая мышца, ноздря, надглазье
  g.beginPath(); g.moveTo(.02, .3); g.quadraticCurveTo(.25, .12, .2, -.04); ink(g, LW * .6);
  g.beginPath(); g.ellipse(1.47, .3, .06, .03, -.4, 0, 7); g.fillStyle = INK; g.fill();
  const ex = .66, ey = .44, open = 1 - (p.blink || 0);
  g.beginPath(); g.ellipse(ex, ey, .12, .1, 0, 0, 7); g.fillStyle = '#2a3a22'; g.fill();
  if (open > .1) {
    g.save(); g.beginPath(); g.ellipse(ex + .01, ey - .005, .085, .075 * open, 0, 0, 7); g.fillStyle = C.eye; g.fill(); ink(g, LW * .6); g.clip();
    const lx = ex + .015 + (p.look || 0) * .03; g.beginPath(); g.ellipse(lx, ey - .005, .018, .07, 0, 0, 7); g.fillStyle = INK; g.fill();
    g.beginPath(); g.arc(lx + .03, ey + .03, .016, 0, 7); g.fillStyle = '#fff'; g.fill(); g.restore();
  } else { g.beginPath(); g.moveTo(ex - .08, ey); g.lineTo(ex + .09, ey); ink(g, LW * .8); }
  // тяжёлая надбровная дуга — придаёт «взгляд»
  g.beginPath(); g.moveTo(ex - .2, ey + .06); g.quadraticCurveTo(ex, ey + .2, ex + .2, ey + .12); g.quadraticCurveTo(ex + .05, ey + .1, ex - .2, ey + .06);
  g.fillStyle = C.top; g.fill(); ink(g, LW * .8);
  g.beginPath(); g.moveTo(ex + .2, ey + .14); g.lineTo(ex + .3, ey + .2); g.lineTo(ex + .3, ey + .12); g.closePath(); g.fillStyle = C.top; g.fill(); ink(g, LW * .6); // слёзный рожок
  if (jaw <= .02) { g.beginPath(); g.moveTo(.15, -.04); g.bezierCurveTo(.6, -.01, 1.0, -.06, 1.45, -.01); ink(g, LW * .7); }
}
function tri(g, base, tip, w, a) {
  const dx = Math.cos(a) * w, dy = Math.sin(a) * w;
  g.beginPath(); g.moveTo(base[0] - dx, base[1] - dy); g.lineTo(tip[0], tip[1]); g.lineTo(base[0] + dx, base[1] + dy); g.closePath(); g.fillStyle = C.tooth; g.fill(); ink(g, LW * .45);
}

// ---------- лапка ----------
function arm(g, sh, t) {
  const sw = Math.sin(t * 1.3) * .12;
  const el = [sh[0] + .3, sh[1] - .32 + sw * .3], wr = [el[0] + .32, el[1] + .06 + sw];
  taper(g, sh, el, .13, .09); g.fillStyle = C.side; g.fill(); ink(g);
  taper(g, el, wr, .09, .07); g.fillStyle = C.side; g.fill(); ink(g);
  for (const d of [[.13, -.06], [.12, .04]]) { g.beginPath(); g.moveTo(wr[0], wr[1]); g.quadraticCurveTo(wr[0] + d[0], wr[1] + d[1] + .03, wr[0] + d[0] + .02, wr[1] + d[1] - .05); ink(g, LW * 1.6); g.strokeStyle = '#e9dfc2'; g.lineWidth = LW * .6; g.stroke(); }
}

// ---------- целиком ----------
export function rexRig(p = {}) {
  const t = p.t || 0, walk = p.walk ?? 1, ph = p.ph || 0;
  const bob = walk * .1 * Math.cos(2 * ph), breathe = Math.sin(t * 1.6) * .02;
  const bow = p.bow || 0, neckA = p.neck || 0;
  const hip = [0, 3.45 + bob - bow * .35];
  const sway = (p.tail ?? Math.sin(t * 1.1 + ph * .5)) * .25;
  // позвоночник: x, y, верх, низ
  let sp = [
    [-5.5, 3.15 + sway * 1.6, .05, .05], [-4.5, 3.35 + sway, .24, .21], [-3.3, 3.58 + sway * .5, .42, .38], [-2.1, 3.76, .57, .58],
    [-0.9, 3.88, .7, .8], [0.15, 3.92, .76, 1.22 + breathe], [1.3, 3.82, .74, 1.38 + breathe], [2.2, 3.8, .7, 1.05], [2.8, 4.12, .62, .66], [3.2, 4.5, .55, .52]];
  const pitch = -bow * .3, chest = [2.2, 3.72];
  sp = sp.map(([x, y, a, b]) => {
    let q = [x, y + bob - bow * .35];
    if (x > .2) q = rot(q, hip, pitch * Math.min(1, (x - .2) / 1.2));
    else q = rot(q, hip, -pitch * .35 * Math.min(1, (.2 - x) / 3));
    return [q[0], q[1], a, b];
  });
  const ch = sp[7];
  for (let i = 8; i < sp.length; i++) { const q = rot([sp[i][0], sp[i][1]], [ch[0], ch[1]], -neckA * .75 + (p.neckUp || 0)); sp[i][0] = q[0]; sp[i][1] = q[1]; }
  const end = sp[sp.length - 1], pre = sp[sp.length - 2];
  const headA = -.1 - bow * .2 - neckA * .25 + (p.headTilt || 0);
  return { t, walk, ph, hip, sp, end, headA, bow };
}
export function rexHeadPos(p) { const r = rexRig(p); const a = r.headA; const tip = [1.55, .2]; return [r.end[0] - .15 + HS * (tip[0] * Math.cos(a) - tip[1] * Math.sin(a)), r.end[1] - .2 + HS * (tip[0] * Math.sin(a) + tip[1] * Math.cos(a))]; }

export function drawRex(g, p = {}) {
  const r = rexRig(p), { t, walk, ph, hip, sp } = r;
  // дальняя нога
  leg(g, [hip[0] + .15, hip[1] + .1], ph + Math.PI, walk, true);
  // тело
  const S = crSpline(sp, 10), top = [], bot = [];
  for (let i = 0; i < S.length; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(S.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d;
    top.push([S[i][0] + nx * S[i][2], S[i][1] + ny * S[i][2]]); bot.push([S[i][0] - nx * S[i][3], S[i][1] - ny * S[i][3]]);
  }
  const outline = [...top, ...bot.slice().reverse()];
  poly(g, outline); g.fillStyle = C.base; g.fill();
  g.save(); poly(g, outline); g.clip();
  { const gr = g.createLinearGradient(0, 5, 0, 2.2); gr.addColorStop(0, 'rgba(255,255,220,.0)'); gr.addColorStop(.5, 'rgba(255,255,220,.08)'); gr.addColorStop(1, 'rgba(20,30,10,.25)'); g.fillStyle = gr; g.fillRect(-8, 1.5, 14, 4); }
  // спина темнее, бок светлее, брюхо кремовое
  poly(g, [...top, ...S.slice().reverse().map(([x, y], i) => [x, y + .12])]); g.fillStyle = C.top; g.fill();
  const bl = bot.map(([x, y], i) => { const s = S[i]; return [x + (s[0] - x) * .42, y + (s[1] - y) * .42]; });
  poly(g, [...bl, ...bot.slice().reverse()]); g.fillStyle = C.belly; g.fill();
  // полосы по спине
  for (let i = 6; i < top.length - 8; i += 5) { const a = top[i], s = S[i], k = .55 + .2 * Math.sin(i); g.beginPath(); g.moveTo(a[0] - .14, a[1] + .02); g.lineTo(a[0] + .12, a[1] + .02); g.lineTo(a[0] + (s[0] - a[0]) * k - .22, a[1] + (s[1] - a[1]) * k); g.closePath(); g.fillStyle = C.stripe; g.fill(); }
  // тень снизу (cel) и блик сверху
  g.lineJoin = 'round';
  poly(g, bot, false); g.lineWidth = .5; g.strokeStyle = C.shade; g.stroke();
  poly(g, top, false); g.lineWidth = .12; g.strokeStyle = C.rim; g.stroke();
  // чешуйчатые пятна
  g.fillStyle = 'rgba(30,48,26,.28)';
  for (let i = 4; i < S.length - 6; i += 2) { const s = S[i], a = top[i]; for (let k = 0; k < 2; k++) { const f = .25 + ((i * 7 + k * 13) % 10) / 22; g.beginPath(); g.ellipse(a[0] + (s[0] - a[0]) * f + k * .1, a[1] + (s[1] - a[1]) * f, .05, .035, 0, 0, 7); g.fill(); } }
  g.restore();
  poly(g, outline); ink(g);
  // гребень-бугорки на спине
  for (let i = 8; i < top.length - 12; i += 3) { const a = top[i]; g.beginPath(); g.arc(a[0], a[1] - .01, .045, Math.PI * 1.05, Math.PI * 1.95, true); g.fillStyle = C.top; g.fill(); ink(g, LW * .7); }
  // складки на шее
  for (const i of [S.length - 9, S.length - 6]) { const a = top[i], b = bot[i]; g.beginPath(); g.moveTo(a[0] + (b[0] - a[0]) * .55, a[1] + (b[1] - a[1]) * .55); g.quadraticCurveTo(a[0] + (b[0] - a[0]) * .75 + .06, a[1] + (b[1] - a[1]) * .75, b[0] + .02, b[1] + .04); ink(g, LW * .55); }
  // лапка
  const sh = bot[Math.round(S.length * .72)]; arm(g, [sh[0] - .05, sh[1] + .32], t);
  // ближняя нога
  leg(g, hip, ph, walk, false);
  // голова
  g.save(); g.translate(r.end[0] - .15, r.end[1] - .2); g.rotate(r.headA); g.scale(HS, HS); IK = 1 / HS; head(g, p); IK = 1; g.restore();
}

// Рисует окно win=[x0,y0,x1,y1] (метры) в канвас; flip — смотрит влево
export function rexCanvas(g, cw, chh, win, p = {}) {
  const [x0, y0, x1, y1] = win, s = cw / (x1 - x0);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, chh);
  if (p.flip) g.setTransform(-s, 0, 0, -s, x1 * s, y1 * s);
  else g.setTransform(s, 0, 0, -s, -x0 * s, y1 * s);
  drawRex(g, p);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
