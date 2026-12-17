// Трицератопс 2D: рисованная «марионетка» (профиль вправо), единицы — метры, y вверх, (0,0) — земля под телом.
// drawTrike(g, p): p: ph (фаза шага), walk (0..1), head (−1 вниз … +1 вверх), jaw, look, blink, calf (детёныш), seed, snort
const INK = '#15110c';
const PAL = [
  { top: '#5e4a2e', base: '#8d6d44', side: '#a5845a', belly: '#dcc59c', stripe: 'rgba(60,42,22,.55)', far: '#6a5436', frill: '#a8714a', band: '#b8443a', spot: '#e8c27a' },
  { top: '#56502e', base: '#7f7444', side: '#988c58', belly: '#d8cc9c', stripe: 'rgba(50,46,22,.55)', far: '#5f583a', frill: '#9a7a4a', band: '#a8483a', spot: '#e0c890' },
  { top: '#634634', base: '#93684a', side: '#ab8260', belly: '#e0c4a0', stripe: 'rgba(66,40,26,.55)', far: '#6e5040', frill: '#b07a52', band: '#c05038', spot: '#f0cc88' },
];
const CALF = { top: '#7a6440', base: '#b09466', side: '#c4aa7c', belly: '#ecdcb8', stripe: 'rgba(90,66,36,.45)', far: '#8a7450', frill: '#c09468', band: '#c8705a', spot: '#f4dca8' };
const LW = .045;
let IK = 1;
function ink(g, w = LW) { g.lineWidth = w * IK; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
function rot([x, y], [cx, cy], a) { const c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; return [cx + dx * c - dy * s, cy + dx * s + dy * c]; }
function crSpline(pts, seg = 8) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < seg; k++) { const t = k / seg, t2 = t * t, t3 = t2 * t;
      const f = j => .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3);
      out.push([f(0), f(1)]); }
  }
  out.push(pts[pts.length - 1]); return out;
}
function poly(g, pts, close = true) { g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); if (close) g.closePath(); }
function smooth(g, pts) { const n = pts.length; poly(g, crSpline([pts[n - 1], ...pts, pts[0], pts[1]], 6).slice(6, -6)); }
function taper(g, [ax, ay], [bx, by], ra, rb) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1e-6, a = Math.atan2(dy, dx), s = Math.asin(Math.max(-1, Math.min(1, (ra - rb) / d)));
  g.beginPath(); g.arc(ax, ay, ra, a + Math.PI / 2 + s, a - Math.PI / 2 - s + Math.PI * 2, false);
  g.arc(bx, by, rb, a - Math.PI / 2 - s, a + Math.PI / 2 + s, false); g.closePath();
}
function ik(h, f, l1, l2, dir = 1) {
  const dx = f[0] - h[0], dy = f[1] - h[1]; let d = Math.hypot(dx, dy); d = Math.min(d, l1 + l2 - 1e-3);
  const a = Math.atan2(dy, dx), b = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [h[0] + Math.cos(a + b * dir) * l1, h[1] + Math.sin(a + b * dir) * l1];
}
function rng(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

// нога-колонна: стопа на земле в фазе опоры, дуга в фазе переноса
function leg(g, top, ph, walk, front, col, S) {
  const u = ((ph % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2), A = .42 * walk;
  let fx, fy;
  if (u < Math.PI) { const k = u / Math.PI; fx = A - 2 * A * k; fy = 0; }
  else { const k = (u - Math.PI) / Math.PI, e = .5 - .5 * Math.cos(Math.PI * k); fx = -A + 2 * A * e; fy = Math.sin(Math.PI * k) * .28 * walk; }
  const foot = [top[0] + fx + (front ? .08 : 0), fy + .16];
  const l1 = front ? .78 : 1.02, l2 = front ? .72 : .95;
  const knee = ik(top, foot, l1, l2, front ? -1 : 1);
  taper(g, knee, foot, front ? .22 : .27, .2); g.fillStyle = col; g.fill(); ink(g);
  // стопа-«копыто» с тремя когтями
  g.beginPath(); g.ellipse(foot[0] + .06, foot[1] - .06, .3, .14, 0, 0, Math.PI * 2); g.fillStyle = col; g.fill(); ink(g);
  for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(foot[0] + .2 + i * .07, foot[1] - .12 + i * .01, .07, .05, 0, 0, Math.PI * 2); g.fillStyle = '#e6dcc0'; g.fill(); ink(g, LW * .7); }
  taper(g, top, knee, front ? .36 : .52, front ? .22 : .27); g.fillStyle = col; g.fill(); ink(g);
  if (S) { g.save(); taper(g, top, knee, front ? .36 : .52, front ? .22 : .27); g.clip(); g.fillStyle = 'rgba(255,240,210,.12)'; g.fillRect(top[0] - .6, top[1] - 1.2, .45, 1.4); g.restore(); }
}

function head(g, p, C, calf) {
  const look = p.look || 0, blink = p.blink || 0, jaw = (p.jaw || 0) * .35;
  // воротник: большой округлый щит назад-вверх
  const fr = calf ? .55 : 1.12, fc = calf ? [.0, .35] : [-.05, .5];
  const F = [];
  for (let i = 0; i <= 28; i++) { const a = .85 + i / 28 * 3.35, sc = i % 2 ? 1 : 1.06; F.push([fc[0] + Math.cos(a) * fr * sc * .92, fc[1] + Math.sin(a) * fr * sc]); }
  const FP = [[.3, .3], ...F, [.3, -.3]];
  poly(g, FP); g.fillStyle = C.frill; g.fill(); ink(g);
  g.save(); poly(g, FP); g.clip();
  g.lineWidth = fr * .17; g.strokeStyle = C.band; g.beginPath(); F.forEach((q, i) => { const x = fc[0] + (q[0] - fc[0]) * .8, y = fc[1] + (q[1] - fc[1]) * .8; i ? g.lineTo(x, y) : g.moveTo(x, y); }); g.stroke();
  g.fillStyle = C.spot; for (let i = 2; i < F.length - 2; i += 3) { const q = F[i]; g.beginPath(); g.ellipse(fc[0] + (q[0] - fc[0]) * .55, fc[1] + (q[1] - fc[1]) * .55, fr * .08, fr * .06, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.12)'; g.beginPath(); g.ellipse(fc[0] + .2, fc[1] - .1, fr * .5, fr * .5, 0, 0, Math.PI * 2); g.fill();
  g.restore();
  for (let i = 1; i < F.length - 1; i += 2) { const q = F[i]; g.beginPath(); g.arc(q[0], q[1], fr * .065, 0, Math.PI * 2); g.fillStyle = C.top; g.fill(); ink(g, LW * .7); }
  // череп
  const SK = calf ? [[-.1, .38], [.4, .5], [.85, .42], [1.05, .2], [1.12, -.1], [.95, -.3], [.5, -.42], [.05, -.36]]
                  : [[-.05, .45], [.55, .62], [1.15, .5], [1.45, .3], [1.72, -.18], [1.5, -.38], [.85, -.5], [.1, -.42]];
  // нижняя челюсть
  const J = calf ? [[.25, -.2], [.95, -.25], [1.0, -.34], [.5, -.46], [.1, -.35]] : [[.3, -.25], [1.45, -.35], [1.48, -.46], [.8, -.62], [.12, -.45]];
  g.save(); g.translate(.3, -.3); g.rotate(-jaw); g.translate(-.3, .3);
  smooth(g, J); g.fillStyle = C.side; g.fill(); ink(g);
  g.restore();
  smooth(g, SK); g.fillStyle = C.base; g.fill(); ink(g);
  g.save(); smooth(g, SK); g.clip(); g.fillStyle = C.belly; g.beginPath(); g.ellipse(.6, -.55, 1.2, .3, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,240,210,.18)'; g.beginPath(); g.ellipse(.5, .5, .9, .2, 0, 0, Math.PI * 2); g.fill(); g.restore();
  // клюв
  const B = calf ? [[.92, .05], [1.14, -.08], [1.02, -.3], [.86, -.2]] : [[1.42, .12], [1.78, -.2], [1.55, -.42], [1.38, -.25]];
  smooth(g, B); g.fillStyle = '#4a4440'; g.fill(); ink(g);
  // ноздря
  g.beginPath(); g.ellipse(calf ? .82 : 1.32, calf ? .08 : .14, .06, .04, -.3, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  if (p.snort) { g.fillStyle = `rgba(235,230,215,${.6 * p.snort})`; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc((calf ? .9 : 1.5) + p.snort * (.3 + i * .12), (calf ? .05 : .1) - i * .03 + Math.sin(i * 2) * .06, .08 + i * .04 * p.snort, 0, Math.PI * 2); g.fill(); } }
  // носовой рог
  const nh = calf ? [[.7, .38], [.78, .5], [.86, .4]] : [[1.1, .48], [1.32, .9], [1.36, .44]];
  poly(g, nh); g.fillStyle = '#e8dcc0'; g.fill(); ink(g);
  // надбровные рога: взрослые — вперёд-вверх, детёныш — назад
  if (calf) { g.beginPath(); g.moveTo(.14, .42); g.quadraticCurveTo(.1, .86, -.14, .98); g.quadraticCurveTo(.34, .98, .5, .44); g.closePath(); }
  else { g.beginPath(); g.moveTo(.42, .5); g.quadraticCurveTo(.75, 1.35, 1.75, 1.55); g.quadraticCurveTo(.95, 1.1, .72, .52); g.closePath(); }
  g.fillStyle = '#efe4c8'; g.fill(); ink(g);
  // глаз
  const ex = calf ? .48 : .55, ey = calf ? .22 : .3, er = calf ? .09 : .085;
  g.beginPath(); g.ellipse(ex, ey, er * 1.25, er, 0, 0, Math.PI * 2); g.fillStyle = '#f2c050'; g.fill(); ink(g, LW * .8);
  g.beginPath(); g.arc(ex + er * .35 * (1 + look * .5), ey, er * .55, 0, Math.PI * 2); g.fillStyle = INK; g.fill();
  g.beginPath(); g.arc(ex + er * .5, ey + er * .35, er * .18, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill();
  if (blink > 0) { g.beginPath(); g.ellipse(ex, ey, er * 1.35, er * 1.1, 0, Math.PI, Math.PI + Math.PI * blink, true); g.lineTo(ex, ey); g.fillStyle = C.base; g.fill(); }
  g.beginPath(); g.moveTo(ex - er * 1.3, ey + er * 1.1); g.quadraticCurveTo(ex, ey + er * 1.8, ex + er * 1.4, ey + er * .9); ink(g, LW * 1.2);   // бровный валик
}

export function drawTrike(g, p = {}) {
  const calf = !!p.calf, C = calf ? CALF : PAL[(p.seed || 0) % PAL.length];
  const ph = p.ph || 0, walk = p.walk ?? 1, k = calf ? .42 : 1;
  g.save(); g.scale(k, k); IK = calf ? 1.25 : 1;
  const bob = walk * Math.abs(Math.cos(ph)) * .05;
  g.translate(0, bob);
  // дальние ноги
  leg(g, [-1.0, 1.9], ph + Math.PI, walk, false, C.far);
  leg(g, [1.6, 1.45], ph, walk, true, C.far);
  // хвост
  const sw = Math.sin(ph) * .08 * walk + (p.tail || 0);
  const T = crSpline([[-1.2, 1.9], [-2.8, 1.75], [-3.7, 1.35 + sw], [-4.4, 1.05 + sw * 2]], 6);
  const up = [], dn = [];
  T.forEach((q, i) => { const a = T[Math.min(T.length - 1, i + 1)], b = T[Math.max(0, i - 1)], dx = a[0] - b[0], dy = a[1] - b[1], d = Math.hypot(dx, dy) || 1, r = .55 - .5 * i / (T.length - 1);
    up.push([q[0] - dy / d * r, q[1] + dx / d * r]); dn.push([q[0] + dy / d * r, q[1] - dx / d * r]); });
  poly(g, [...up, ...dn.reverse()]); g.fillStyle = C.base; g.fill(); ink(g);
  g.save(); poly(g, [...up, ...dn]); g.clip(); g.fillStyle = C.top; poly(g, up.concat([...up].reverse().map(q => [q[0], q[1] - .25]))); g.fill(); g.restore();
  // туловище
  const BODY = [[-2.0, 2.15], [-.9, 2.78], [.4, 2.7], [1.7, 2.35], [2.5, 1.95], [2.55, 1.2], [1.8, .95], [.3, .88], [-1.2, 1.05], [-2.0, 1.5]];
  smooth(g, BODY); g.fillStyle = C.base; g.fill();
  g.save(); smooth(g, BODY); g.clip();
  g.fillStyle = C.top; g.beginPath(); g.ellipse(0, 2.9, 3.0, .75, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = C.belly; g.beginPath(); g.ellipse(.4, .7, 2.6, .5, 0, 0, Math.PI * 2); g.fill();
  g.strokeStyle = C.stripe; g.lineWidth = .14; for (let i = 0; i < 7; i++) { const x = -1.8 + i * .62; g.beginPath(); g.moveTo(x, 2.9); g.quadraticCurveTo(x + .18, 2.3, x - .05, 1.75); g.stroke(); }
  const r = rng(3 + (p.seed || 0)); g.fillStyle = 'rgba(255,235,200,.16)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(-2 + r() * 4.6, 1 + r() * 1.8, .03 + r() * .06, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(255,240,210,.16)'; g.beginPath(); g.ellipse(-.4, 2.55, 2.2, .18, -.05, 0, Math.PI * 2); g.fill();
  g.restore();
  smooth(g, BODY); ink(g);
  // хвост поверх стыка — контур
  // ближние ноги
  leg(g, [-1.0, 1.9], ph, walk, false, C.base, 1);
  leg(g, [1.6, 1.45], ph + Math.PI, walk, true, C.base, 1);
  // голова на шее
  const hd = p.head || 0, ha = hd < 0 ? hd * .95 : hd * .45;
  g.save(); g.translate(2.35, 1.62); g.rotate(ha + Math.sin(ph * 2) * .025 * walk);
  if (calf) g.scale(1.35, 1.35);
  head(g, p, C, calf);
  g.restore();
  g.restore(); IK = 1;
}
export function trikeCanvas(g, cw, chh, win, p = {}) {
  const [x0, y0, x1, y1] = win, s = cw / (x1 - x0);
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, chh);
  if (p.flip) g.setTransform(-s, 0, 0, -s, x1 * s, y1 * s);
  else g.setTransform(s, 0, 0, -s, -x0 * s, y1 * s);
  drawTrike(g, p);
  g.setTransform(1, 0, 0, 1, 0, 0);
}
