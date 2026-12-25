// Рисованный 2D-мир: многоплановая камера (multiplane), процедурная «живопись» и свет для 2D-марионеток.
// Единицы мира — метры: x вправо, y вверх, d — глубина от камеры. Экран 1080×1920.
export const W = 1080, H = 1920;
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const sst = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
export function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function canvas(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

// ---------- цвет ----------
export function hex(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
export function mix(a, b, k) { const A = typeof a === 'string' ? hex(a) : a, B = typeof b === 'string' ? hex(b) : b; return [lerp(A[0], B[0], k), lerp(A[1], B[1], k), lerp(A[2], B[2], k)]; }
export function rgb(c, a = 1) { const [r, g, b] = typeof c === 'string' ? hex(c) : c; return `rgba(${r | 0},${g | 0},${b | 0},${a})`; }
export function shade(c, k) { return k > 0 ? mix(c, [255, 250, 235], k) : mix(c, [8, 12, 10], -k); }

// ---------- шум ----------
export function noise2(seed) {
  const P = new Uint8Array(512), r = rng(seed); const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
  const V = new Float32Array(256).map(() => r());
  const f = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = V[P[P[xi & 255] + (yi & 255)]], b = V[P[P[(xi + 1) & 255] + (yi & 255)]], c = V[P[P[xi & 255] + ((yi + 1) & 255)]], d = V[P[P[(xi + 1) & 255] + ((yi + 1) & 255)]];
    return lerp(lerp(a, b, u), lerp(c, d, u), v); };
  f.fbm = (x, y, o = 4) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { s += a * f(x, y); n += a; x *= 2.03; y *= 2.03; a *= .5; } return s / n; };
  return f;
}

// ---------- многоплановая камера ----------
// cam0 — камера, при которой «запекаются» планы: {x, y, z, F, tilt}; кадр: та же камера + zoom/сдвиги.
export function Stage(cam0, opt = {}) {
  const items = [];
  const st = {
    cam0, items, cam: Object.assign({ zoom: 1 }, cam0),
    k: d => cam0.F / (d - cam0.z),
    // точка мира → экран (для текущей камеры)
    P(x, y, d) { const c = st.cam, s = c.F / (d - c.z) * c.zoom; return [W / 2 + (x - c.x) * s, H / 2 + (c.tilt || 0) * c.zoom - (y - c.y) * s, s]; },
    // запечь план на глубине d: painter(g, M) с M.X(x), M.Y(y), M.k (px/м), M.w, M.h
    plane(d, painter, o = {}) {
      const m = o.margin ?? 1.25, res = o.res ?? 1, k = cam0.F / (d - cam0.z);
      const cw = W * (o.mw ?? m) * res, ch = H * m * res, c = canvas(cw, ch), g = c.getContext('2d');
      const U0 = cw / 2, V0 = ch / 2 + (cam0.tilt || 0) * res;
      const M = { k: k * res, w: c.width, h: c.height, X: x => U0 + (x - cam0.x) * k * res, Y: y => V0 - (y - cam0.y) * k * res, res, d,
        xAt: u => cam0.x + (u - U0) / (k * res), horizon: V0,
        sx: X => (X - W / 2) * res + U0, sy: Y => (Y - (H / 2 + (cam0.tilt || 0))) * res + V0 };
      g.save(); painter(g, M); g.restore();
      if (o.blur) { const c2 = canvas(c.width, c.height), g2 = c2.getContext('2d'); g2.filter = `blur(${o.blur * res}px)`; g2.drawImage(c, 0, 0); items.push({ d, c: c2, U0, V0, k, res, alpha: o.alpha ?? 1, comp: o.comp }); }
      else items.push({ d, c, U0, V0, k, res, alpha: o.alpha ?? 1, comp: o.comp });
      return st;
    },
    live(d, fn) { items.push({ d, fn }); return st; },
    draw(g, cam, extra = []) {
      st.cam = Object.assign({ zoom: 1 }, cam0, cam);
      const c = st.cam; const all = [...items, ...extra].sort((a, b) => b.d - a.d);
      for (const it of all) {
        if (it.fn) { g.save(); it.fn(g, st); g.restore(); continue; }
        if (it.d - c.z <= .05) continue;   // план позади камеры
        const s = (it.d - cam0.z) / (it.d - c.z) * c.zoom / it.res;
        const ox = W / 2 - it.U0 * s + (cam0.x - c.x) * it.k * s * it.res;
        const oy = H / 2 + (c.tilt || 0) * c.zoom - it.V0 * s + (c.y - cam0.y) * it.k * s * it.res;
        g.save(); g.globalAlpha = it.alpha; if (it.comp) g.globalCompositeOperation = it.comp;
        g.setTransform(s, 0, 0, s, ox, oy); g.drawImage(it.c, 0, 0); g.restore();
      }
    }
  };
  return st;
}

// ---------- свет для плоских персонажей ----------
// Рисуем персонажа в буфер, добавляем контровой свет со стороны солнца, тень с другой стороны,
// окрашивание окружением и отражённый снизу свет; затем — падающую тень на землю.
const BUF = [canvas(16, 16), canvas(16, 16), canvas(16, 16)];
function buf(i, w, h) { const c = BUF[i]; if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.filter = 'none'; g.clearRect(0, 0, c.width, c.height); return [c, g]; }
// L: {dir:[dx,dy] на солнце (экран), rim:'#fff3d0', rimK, amb:'#..', ambK, shadowK, bounce:'#..'}
export function litSprite(g, bx, by, bw, bh, paint, L, sh = null) {
  bx = Math.floor(bx); by = Math.floor(by); bw = Math.ceil(bw); bh = Math.ceil(bh);
  if (bx > W + 50 || by > H + 50 || bx + bw < -50 || by + bh < -50 || bw < 2 || bh < 2 || bw > W * 5 || bh > H * 5) return;
  const pad = 40, w = bw + pad * 2, h = bh + pad * 2;
  const [c0, g0] = buf(0, w, h); g0.translate(pad - bx, pad - by); paint(g0); g0.setTransform(1, 0, 0, 1, 0, 0);
  // падающая тень (силуэт, сплющенный и скошенный по земле)
  if (sh) {
    const [c2, g2] = buf(2, w, h); g2.drawImage(c0, 0, 0); g2.globalCompositeOperation = 'source-in'; g2.fillStyle = '#000'; g2.fillRect(0, 0, w, h);
    g.save(); g.globalAlpha = sh.k ?? .35; g.filter = `blur(${sh.blur ?? 6}px)`;
    const fy = sh.footY, sq = sh.squash ?? .28, sk = sh.skew ?? -.8;   // sq>0 — тень к зрителю (солнце сзади), <0 — от зрителя
    g.setTransform(1, 0, -sk, -sq, bx - pad + sk * (fy - by + pad), fy + sq * (fy - by + pad));
    g.drawImage(c2, 0, 0); g.restore();
  }
  if (L) {
    const [c1, g1] = buf(1, w, h);
    const [dx, dy] = L.dir || [-1, -1], n = Math.hypot(dx, dy) || 1, o = (L.rimW ?? 7);
    // контровой: часть силуэта, у которой сосед в сторону солнца — пустота
    g1.fillStyle = L.rim || '#fff2cf'; g1.fillRect(0, 0, w, h);
    g1.globalCompositeOperation = 'destination-in'; g1.drawImage(c0, 0, 0);
    g1.globalCompositeOperation = 'destination-out'; g1.drawImage(c0, -dx / n * o, -dy / n * o);
    g0.save(); g0.globalCompositeOperation = 'source-atop';
    // окружение: верх — небо, низ — земля
    if (L.amb) { g0.globalAlpha = L.ambK ?? .18; g0.fillStyle = L.amb; g0.fillRect(0, 0, w, h); g0.globalAlpha = 1; }
    const gr = g0.createLinearGradient(pad + bw * (.5 + dx / n * .5), 0, pad + bw * (.5 - dx / n * .5), 0);
    if (L.cel) { gr.addColorStop(0, `rgba(255,240,210,${(L.litK ?? .12) + .06})`); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(.56, 'rgba(0,0,0,0)'); gr.addColorStop(.585, rgb(L.shadow || '#1a2a40', (L.shadowK ?? .3) * 1.1)); gr.addColorStop(1, rgb(L.shadow || '#1a2a40', (L.shadowK ?? .3) * 1.2)); }
    else { gr.addColorStop(0, `rgba(255,240,210,${(L.litK ?? .12)})`); gr.addColorStop(.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, rgb(L.shadow || '#1a2a40', L.shadowK ?? .3)); }
    g0.fillStyle = gr; g0.fillRect(0, 0, w, h);
    const gb = g0.createLinearGradient(0, pad + bh * .55, 0, pad + bh); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, rgb(L.bounce || '#3a4a20', L.bounceK ?? .3));
    g0.fillStyle = gb; g0.fillRect(0, 0, w, h);
    g0.globalCompositeOperation = 'lighter'; g0.globalAlpha = L.rimK ?? .8; g0.filter = 'blur(1.5px)'; g0.drawImage(c1, 0, 0);
    g0.restore();
  }
  if (L && L.blur) { g.save(); g.filter = `blur(${L.blur}px)`; g.drawImage(c0, 0, 0, w, h, bx - pad, by - pad, w, h); g.restore(); }
  else g.drawImage(c0, 0, 0, w, h, bx - pad, by - pad, w, h);
}
export function contact(g, x, y, rx, ry, a = .4) {
  if (!(rx > 0) || !(ry > 0)) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, rx); gr.addColorStop(0, `rgba(20,24,10,${a})`); gr.addColorStop(1, 'rgba(20,24,10,0)');
  g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = gr; g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore();
}

// ---------- живопись: небо ----------
export function paintSky(g, w, h, S) {
  // S: {zen, mid, hor, sun:[u,v] (доли), sunCol, glow, clouds: n, cloudLit, cloudShade, cloudY:[a,b], seed}
  const gr = g.createLinearGradient(0, 0, 0, h * S.horV);
  gr.addColorStop(0, S.zen); gr.addColorStop(.55, S.mid); gr.addColorStop(1, S.hor); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = S.hor; g.fillRect(0, h * S.horV, w, h);
  const [sx, sy] = [S.sun[0] * w, S.sun[1] * h];
  for (const [r, a] of [[w * 1.1, .16], [w * .4, .26], [w * .12, .55]]) { const sg = g.createRadialGradient(sx, sy, 0, sx, sy, r); sg.addColorStop(0, rgb(S.sunCol, a * (S.glow ?? 1))); sg.addColorStop(1, rgb(S.sunCol, 0)); g.fillStyle = sg; g.fillRect(0, 0, w, h); }
  const r = rng(S.seed || 5);
  // перистые
  g.save(); g.globalAlpha = S.cirrus ?? .35;
  for (let i = 0; i < 40; i++) { const y = h * (.05 + r() * (S.horV - .2)), x = r() * w, L = 120 + r() * 380; const lg = g.createLinearGradient(x, 0, x + L, 0); lg.addColorStop(0, rgb(S.cloudLit, 0)); lg.addColorStop(.5, rgb(S.cloudLit, .5)); lg.addColorStop(1, rgb(S.cloudLit, 0));
    g.strokeStyle = lg; g.lineWidth = 2 + r() * 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + L / 2, y - 6 - r() * 10, x + L, y + r() * 6); g.stroke(); }
  g.restore();
  // кучевые: сфера из «пузырей», освещённая со стороны солнца
  for (let i = 0; i < (S.clouds ?? 6); i++) {
    const cx = r() * w, cy = h * lerp(S.cloudY[0], S.cloudY[1], r()), cw = w * (.18 + r() * .3), ch = cw * (.3 + r() * .2);
    cumulus(g, cx, cy, cw, ch, S, r, Math.hypot(cx - sx, cy - sy) / w);
  }
}
export function cumulus(g, cx, cy, cw, ch, S, r, far = 1) {
  const c = canvas(cw * 1.6, ch * 2.6), q = c.getContext('2d'), ox = cw * .3, oy = ch * 1.6;
  const puffs = [];
  for (let i = 0; i < 26; i++) { const u = r(), x = ox + u * cw, top = Math.sin(u * Math.PI); const rr = ch * (.25 + top * .55) * (.6 + r() * .5); puffs.push([x, oy - rr * .5 - top * ch * .35 * r(), rr]); }
  q.fillStyle = rgb(S.cloudShade); for (const [x, y, rr] of puffs) { q.beginPath(); q.arc(x, y, rr, 0, 7); q.fill(); }
  q.fillRect(ox, oy - ch * .2, cw, ch * .2);
  q.globalCompositeOperation = 'source-atop';
  const lg = q.createLinearGradient(0, oy - ch * 1.3, 0, oy); lg.addColorStop(0, rgb(S.cloudLit, 1)); lg.addColorStop(.55, rgb(S.cloudLit, .75)); lg.addColorStop(1, rgb(S.cloudLit, 0)); q.fillStyle = lg; q.fillRect(0, 0, c.width, c.height);
  for (const [x, y, rr] of puffs) { const pg = q.createRadialGradient(x - rr * .3 * (S.sun[0] < .5 ? 1 : -1), y - rr * .45, 0, x, y, rr); pg.addColorStop(0, rgb(S.cloudLit, .55)); pg.addColorStop(1, rgb(S.cloudLit, 0)); q.fillStyle = pg; q.beginPath(); q.arc(x, y, rr, 0, 7); q.fill(); }
  q.globalCompositeOperation = 'destination-out'; const fb = q.createLinearGradient(0, oy - ch * .3, 0, oy + 4); fb.addColorStop(0, 'rgba(0,0,0,0)'); fb.addColorStop(1, 'rgba(0,0,0,.9)'); q.fillStyle = fb; q.fillRect(0, 0, c.width, c.height);
  g.save(); g.globalAlpha = S.cloudA ?? .95; g.filter = 'blur(2px)'; g.drawImage(c, cx - ox - cw / 2, cy - oy); g.restore();
}

// ---------- горы ----------
export function ridge(r, n, rough = .55) { let a = [r(), r()]; let amp = 1; for (let it = 0; it < n; it++) { const b = []; amp *= rough; for (let i = 0; i < a.length - 1; i++) b.push(a[i], (a[i] + a[i + 1]) / 2 + (r() - .5) * amp); b.push(a[a.length - 1]); a = b; } return a; }
export function paintRange(g, M, o) {
  // o: {base (м, y низа), height, col, haze, lit, seed, x0, x1, rough}
  const r = rng(o.seed), pts = ridge(r, 8, o.rough ?? .55), x0 = 0, x1 = M.w, yb = M.Y(o.base ?? 0);
  const mn = Math.min(...pts), mx = Math.max(...pts);
  const lo = o.lo ?? .35, top = i => yb - (lo + (pts[i] - mn) / (mx - mn + 1e-6) * (1 - lo)) * o.height * M.k;
  g.beginPath(); g.moveTo(x0, yb + 4000);
  for (let i = 0; i < pts.length; i++) g.lineTo(x0 + (x1 - x0) * i / (pts.length - 1), top(i));
  g.lineTo(x1, yb + 4000); g.closePath();
  const gr = g.createLinearGradient(0, yb - o.height * M.k, 0, yb); gr.addColorStop(0, rgb(o.col)); gr.addColorStop(1, rgb(o.haze)); g.fillStyle = gr; g.fill();
  // освещённые склоны: полосы эрозии
  g.save(); g.clip();
  for (let i = 1; i < pts.length - 1; i++) { if ((pts[i + 1] - pts[i - 1]) * (o.sunSide ?? 1) > 0) continue;
    const x = (x1 - x0) * i / (pts.length - 1), y = top(i); const L = (yb - y);
    g.strokeStyle = rgb(o.lit, .08 + r() * .1); g.lineWidth = 2 + r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (o.sunSide ?? 1) * -L * (.2 + r() * .3), yb); g.stroke(); }
  const hz = g.createLinearGradient(0, yb - o.height * M.k * .5, 0, yb); hz.addColorStop(0, rgb(o.haze, 0)); hz.addColorStop(1, rgb(o.haze, .85)); g.fillStyle = hz; g.fillRect(0, yb - o.height * M.k, M.w, o.height * M.k + 4000);
  g.restore();
}

// ---------- деревья мелового леса ----------
// все рисуются в пикселях: x,y — основание ствола, h — высота в px
export function araucaria(g, x, y, h, C, r) {   // высокая «зонтичная» хвойная
  const tw = h * .028; g.fillStyle = rgb(C.trunk); g.beginPath(); g.moveTo(x - tw, y); g.lineTo(x - tw * .4, y - h * .92); g.lineTo(x + tw * .4, y - h * .92); g.lineTo(x + tw, y); g.fill();
  const n = 5 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) { const k = i / (n - 1), yy = y - h * (.62 + k * .36), ww = h * (.3 - k * .2) * (.7 + r() * .5);
    tuft(g, x + (r() - .5) * ww * .3, yy, ww, h * .07, C, r); }
}
function tuft(g, x, y, w, hh, C, r) {
  g.fillStyle = rgb(C.dark); g.beginPath(); g.ellipse(x, y, w / 2, hh, 0, 0, 7); g.fill();
  for (let i = 0; i < 9; i++) { const u = (r() - .5) * w * .8; g.fillStyle = rgb(mix(C.leaf, C.dark, r() * .5)); g.beginPath(); g.ellipse(x + u, y - hh * .25 - r() * hh * .3, w * .14, hh * .55, 0, 0, 7); g.fill(); }
  g.fillStyle = rgb(C.lit, .55); g.beginPath(); g.ellipse(x + w * C.sx * .18, y - hh * .5, w * .3, hh * .35, 0, 0, 7); g.fill();
}
export function conifer(g, x, y, h, C, r) {   // секвойя-метасеквойя: узкий конус
  const tw = h * .03; g.fillStyle = rgb(C.trunk); g.fillRect(x - tw / 2, y - h * .3, tw, h * .3);
  const lv = 9;
  for (let i = 0; i < lv; i++) { const k = i / lv, yy = y - h * (.18 + k * .8), ww = h * .26 * (1 - k) + h * .02;
    g.fillStyle = rgb(mix(C.dark, C.leaf, k * .5 + r() * .2)); g.beginPath(); g.moveTo(x - ww, yy + h * .05); g.quadraticCurveTo(x, yy - h * .1, x + ww, yy + h * .05); g.quadraticCurveTo(x, yy + h * .02, x - ww, yy + h * .05); g.fill();
    g.fillStyle = rgb(C.lit, .35); g.beginPath(); g.moveTo(x + C.sx * ww, yy + h * .045); g.quadraticCurveTo(x + C.sx * ww * .3, yy - h * .06, x, yy - h * .04); g.quadraticCurveTo(x + C.sx * ww * .4, yy + h * .02, x + C.sx * ww, yy + h * .045); g.fill(); }
}
export function palm(g, x, y, h, C, r, sway = 0) {   // саговник/пальма: изогнутый ствол и веер листьев
  const bend = (r() - .5) * h * .25 + sway * h * .05, tx = x + bend, ty = y - h;
  g.strokeStyle = rgb(C.trunk); g.lineWidth = h * .045; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + bend * .2, y - h * .6, tx, ty); g.stroke();
  g.strokeStyle = rgb(shade(C.trunk, -.3), .6); g.lineWidth = h * .01; for (let i = 1; i < 12; i++) { const k = i / 12, px = lerp(x, tx, k) + bend * .2 * Math.sin(k * Math.PI) * 0, py = lerp(y, ty, k); g.beginPath(); g.moveTo(px - h * .02, py); g.lineTo(px + h * .02, py - h * .01); g.stroke(); }
  const n = 11;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * Math.PI * 1.5 + (r() - .5) * .2 + sway * .05, L = h * (.3 + r() * .14);
    frond(g, tx, ty, a, L, h * .03, C, r, a < -Math.PI / 2 ? -1 : 1); }
}
export function frond(g, x, y, a, L, wd, C, r, side = 1) {   // перистый лист: стержень с листочками, свисает под тяжестью
  const droop = .9;
  const pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([x + Math.cos(a) * L * t, y + Math.sin(a) * L * t + droop * L * t * t * .55]); }
  for (let k = 1; k < pts.length; k++) {
    const [px, py] = pts[k], [qx, qy] = pts[k - 1], ang = Math.atan2(py - qy, px - qx), lw = wd * 3.2 * Math.sin((k / 12) * Math.PI * .95 + .1);
    for (const s of [-1, 1]) { g.fillStyle = rgb(mix(C.leaf, s === 1 ? C.lit : C.dark, .35 + r() * .2)); g.beginPath(); g.moveTo(px, py);
      g.quadraticCurveTo(px + Math.cos(ang + s * 1.2) * lw * .6, py + Math.sin(ang + s * 1.2) * lw * .6, px + Math.cos(ang + s * .7) * lw, py + Math.sin(ang + s * .7) * lw + lw * .3);
      g.quadraticCurveTo(px + Math.cos(ang + s * .4) * lw * .4, py + Math.sin(ang + s * .4) * lw * .4, px, py); g.fill(); }
  }
  g.strokeStyle = rgb(shade(C.leaf, -.25)); g.lineWidth = Math.max(1, wd * .35); g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.stroke();
}
export function broadleaf(g, x, y, h, C, r) {   // цветковые деревья: округлая крона из «облаков» листвы
  g.strokeStyle = rgb(C.trunk); g.lineCap = 'round';
  for (let i = 0; i < 3; i++) { g.lineWidth = h * (.05 - i * .012); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - .5) * h * .2, y - h * .4, x + (r() - .5) * h * .35, y - h * (.55 + r() * .15)); g.stroke(); }
  const blobs = []; for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, d = r() * h * .25; blobs.push([x + Math.cos(a) * d * 1.2, y - h * .68 + Math.sin(a) * d * .7, h * (.1 + r() * .1)]); }
  blobs.sort((a, b) => a[1] - b[1]);
  for (const [bx, by, br] of blobs) { g.fillStyle = rgb(C.dark); g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
  for (const [bx, by, br] of blobs) { const lg = g.createRadialGradient(bx + C.sx * br * .4, by - br * .5, 0, bx, by, br); lg.addColorStop(0, rgb(C.lit, .9)); lg.addColorStop(.6, rgb(C.leaf, .5)); lg.addColorStop(1, rgb(C.leaf, 0)); g.fillStyle = lg; g.beginPath(); g.arc(bx, by, br, 0, 7); g.fill(); }
}
// лесная полоса на плане: деревья разных видов, низ закрыт подлеском
export function paintForest(g, M, o) {
  // o: {seed, n, hMin, hMax (м), C, ground (м y), under (цвет подлеска), mix: [ar, con, palm, broad], x0, x1 (доли), haze, hazeK}
  const r = rng(o.seed), yb = M.Y(o.ground ?? 0);
  const list = [];
  for (let i = 0; i < o.n; i++) { const u = lerp(o.x0 ?? -.05, o.x1 ?? 1.05, r()); if (o.gap && o.gap(u)) continue; list.push([u * M.w, yb + r() * M.k * (o.jit ?? 3), lerp(o.hMin, o.hMax, r()) * M.k, r()]); }
  list.sort((a, b) => a[1] - b[1]);
  const mx = o.mix || [.3, .3, .2, .2];
  for (const [x, y, h, tr] of list) {
    const kind = tr < mx[0] ? 0 : tr < mx[0] + mx[1] ? 1 : tr < mx[0] + mx[1] + mx[2] ? 2 : 3;
    [araucaria, conifer, palm, broadleaf][kind](g, x, y, h * (kind === 2 ? .45 : kind === 3 ? .6 : 1), o.C, r);
  }
  // подлесок: плотная кромка кустов и папоротников
  g.fillStyle = rgb(o.under); g.beginPath(); g.moveTo(0, yb + 3000);
  for (let x = 0; x <= M.w + 20; x += 14) g.lineTo(x, yb - (o.underH ?? 2.5) * M.k * (.5 + .5 * Math.abs(Math.sin(x * .013 + o.seed)) * (0.6 + r() * .4)));
  g.lineTo(M.w, yb + 3000); g.closePath(); g.fill();
  for (let i = 0; i < M.w / 9; i++) { const x = r() * M.w, y = yb - r() * (o.underH ?? 2.5) * M.k * .8; g.fillStyle = rgb(mix(o.under, o.C.lit, r() * .35), .7); g.beginPath(); g.ellipse(x, y, 4 + r() * 10 * M.res, 3 + r() * 6 * M.res, r() * 3, 0, 7); g.fill(); }
  if (o.haze) { const hz = g.createLinearGradient(0, yb - o.hMax * M.k, 0, yb + 10); hz.addColorStop(0, rgb(o.haze, (o.hazeK ?? .3) * .6)); hz.addColorStop(1, rgb(o.haze, o.hazeK ?? .3)); g.globalCompositeOperation = 'source-atop'; g.fillStyle = hz; g.fillRect(0, 0, M.w, M.h); g.globalCompositeOperation = 'source-over'; }
}

// ---------- луг ----------
// полоса травы на плане d: верхняя кромка — кочки и стебли; ниже — мазки травы, цветы, пятна света
export function paintMeadow(g, M, o) {
  // o: {seed, col, lit, dark, top (м над землёй, кромка), y0 (м), flowers, light: [[u, w]], fill: 'down'}
  const r = rng(o.seed), yb = M.Y(o.y0 ?? 0), k = M.k, N = noise2(o.seed);
  const edge = []; for (let x = -10; x <= M.w + 10; x += 6) edge.push([x, yb - (o.top ?? .3) * k * (.4 + .6 * N.fbm(x / (k * 1.2) + o.seed, 0.5, 3))]);
  g.beginPath(); g.moveTo(-10, M.h + 10); for (const [x, y] of edge) g.lineTo(x, y); g.lineTo(M.w + 10, M.h + 10); g.closePath();
  const gr = g.createLinearGradient(0, yb - (o.top ?? .3) * k, 0, Math.min(M.h, yb + (o.depthPx ?? 600))); gr.addColorStop(0, rgb(o.col)); gr.addColorStop(1, rgb(o.dark)); g.fillStyle = gr; g.fill();
  g.save(); g.clip();
  // крупные пятна света/тени (облака, неровности)
  for (let i = 0; i < 14; i++) { const x = r() * M.w, y = yb + r() * (o.depthPx ?? 600), rx = (2 + r() * 6) * k, ry = rx * .25; const pg = g.createRadialGradient(x, y, 0, x, y, rx);
    const c = r() < .5 ? o.lit : o.dark; pg.addColorStop(0, rgb(c, .35)); pg.addColorStop(1, rgb(c, 0)); g.fillStyle = pg; g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.beginPath(); g.arc(x, y, rx, 0, 7); g.fill(); g.restore(); }
  // мазки травы
  const bl = Math.max(3, .16 * k), n = Math.min(26000, (M.w * (o.depthPx ?? 600)) / Math.max(6, bl * bl * .25));
  for (let i = 0; i < n; i++) { const x = r() * M.w, y = yb - (o.top ?? .3) * k * .6 + r() * ((o.depthPx ?? 600) + (o.top ?? .3) * k); const sc = bl * (.6 + r() * .8);
    const c = mix(mix(o.dark, o.col, r()), o.lit, Math.pow(r(), 3) * .8); g.strokeStyle = rgb(c, .85); g.lineWidth = Math.max(1, sc * .12); g.lineCap = 'round';
    const lean = (r() - .5) * .8 + (o.wind ?? .2); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * sc * .3, y - sc * .6, x + lean * sc, y - sc); g.stroke(); }
  // цветы (ранние цветковые) и семенные метёлки
  if (o.flowers) { const cl = Math.max(4, Math.round(o.flowers / 40));
    for (let c = 0; c < cl; c++) { const cx = r() * M.w, cy = yb + Math.pow(r(), .8) * (o.depthPx ?? 600) * .9, col = ['#fff3dc', '#f3d35a', '#f2a6b0', '#e6ecfa', '#f6c26a'][Math.floor(r() * 5)], sp = (.6 + r() * 1.4) * k;
      for (let i = 0; i < 40; i++) { const a = r() * 6.28, rr = Math.pow(r(), .7) * sp, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * .3, s = Math.max(1.2, .018 * k * (.5 + r() * .7));
        g.fillStyle = rgb(col, .55 + r() * .4); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); if (s > 3) { g.fillStyle = 'rgba(120,90,20,.6)'; g.beginPath(); g.arc(x, y, s * .35, 0, 7); g.fill(); } } } }
  g.restore();
  // кромка: отдельные стебли и колоски поверх
  for (let i = 0; i < M.w / 5; i++) { const x = r() * M.w, e = edge[Math.min(edge.length - 1, Math.max(0, Math.round((x + 10) / 6)))][1], hh = (o.top ?? .3) * k * (.6 + r() * 1.1);
    g.strokeStyle = rgb(mix(o.col, o.lit, r() * .7), .9); g.lineWidth = Math.max(1, k * .012); g.beginPath(); g.moveTo(x, e + 4); g.quadraticCurveTo(x + (r() - .3) * hh * .2, e - hh * .5, x + (r() - .3) * hh * .4, e - hh); g.stroke(); }
  if (o.haze) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgb(o.haze, o.hazeK ?? .2); g.fillRect(0, 0, M.w, M.h); g.globalCompositeOperation = 'source-over'; }
}

// ---------- растения переднего и среднего плана ----------
export function fernClump(g, x, y, s, C, r, sway = 0, n = 9) {   // куст папоротника, s — px на метр высоты
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 2.4 + (r() - .5) * .25 + Math.sin(sway + i) * .04; frond(g, x + (r() - .5) * s * .1, y, a, s * (.7 + r() * .5), s * .022, C, r); }
}
export function cycad(g, x, y, s, C, r, sway = 0) {   // саговник: толстый чешуйчатый ствол и розетка жёстких перистых листьев
  const th = s * .55, tw = s * .2;
  g.fillStyle = rgb(C.trunk); g.beginPath(); g.ellipse(x, y - th / 2, tw / 2, th / 2, 0, 0, 7); g.fill();
  for (let i = 0; i < 18; i++) { const yy = y - th * (i / 18), xx = x + (i % 2 ? .2 : -.2) * tw; g.fillStyle = rgb(shade(C.trunk, (i % 3 - 1) * .15)); g.beginPath(); g.ellipse(xx, yy, tw * .22, tw * .12, 0, 0, 7); g.fill(); }
  const n = 14; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / (n - 1) - .5) * 3.0 + Math.sin(sway + i * 1.3) * .03; frond(g, x, y - th, a, s * (.6 + r() * .25), s * .018, C, r); }
}
export function horsetail(g, x, y, s, C, r, sway = 0) {   // хвощи: сегментированные стебли с мутовками
  for (let i = 0; i < 7; i++) { const bx = x + (r() - .5) * s * .4, hh = s * (.6 + r() * .6), lean = (r() - .5) * .25 + Math.sin(sway + i) * .03;
    g.strokeStyle = rgb(mix(C.leaf, C.dark, .3)); g.lineWidth = Math.max(1.5, s * .016); g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + lean * hh, y - hh); g.stroke();
    for (let k = 1; k < 9; k++) { const t = k / 9, px = bx + lean * hh * t, py = y - hh * t, wl = s * .09 * (1 - t * .6);
      g.strokeStyle = rgb(mix(C.leaf, C.lit, .3), .9); g.lineWidth = Math.max(1, s * .006); for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + sd * wl * .6, py - wl * .1, px + sd * wl, py + wl * .5); g.stroke(); }
      g.fillStyle = rgb(C.dark); g.fillRect(px - s * .01, py - 1, s * .02, 2); } }
}

// ---------- общие помощники для серий ----------
// 2D-марионетка из холста cw×ch (опорная строка подошв foot), ростом hM метров
export function Puppet(drawFn, cw = 600, ch = 1400, hM = 1.72, foot = 1345) {
  const c = canvas(cw, ch), q = c.getContext('2d'); let key = '';
  const get = p => { const k = JSON.stringify(p); if (k !== key) { key = k; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cw, ch); q.save(); drawFn(q, p); q.restore(); } return c; };
  return {
    // g — целевой контекст, st — сцена; x — центр, y — уровень подошв (м), d — глубина
    draw(g, st, x, y, d, p, L, opt = {}) {
      const [X, Y, s] = st.P(x, y, d), k = s * hM / ch * (opt.scale || 1); if (!(k > 0)) return; const img = get(p);
      const bx = X - cw / 2 * k, by = Y - foot * k;
      if (opt.contact) contact(g, X, Y, cw * .36 * k, cw * .08 * k, opt.contact);
      litSprite(g, bx, by, cw * k, ch * k, qq => { if (opt.flip) { qq.save(); qq.translate(X, 0); qq.scale(-1, 1); qq.translate(-X, 0); } if (opt.rot) { qq.translate(X, Y); qq.rotate(opt.rot); qq.translate(-X, -Y); } qq.drawImage(img, bx, by, cw * k, ch * k); if (opt.flip) qq.restore(); }, L, opt.shadow ? Object.assign({ footY: Y }, opt.shadow) : null);
      return { X, Y, s, k };
    },
    // в экранных координатах: X,Y — подошвы, px — высота фигуры в пикселях
    screen(g, X, Y, px, p, L, opt = {}) { const k = px / ch, img = get(p), bx = X - cw / 2 * k, by = Y - foot * k;
      litSprite(g, bx, by, cw * k, ch * k, qq => { if (opt.flip) { qq.translate(X, 0); qq.scale(-1, 1); qq.translate(-X, 0); } if (opt.rot) { qq.translate(X, Y); qq.rotate(opt.rot); qq.translate(-X, -Y); } qq.drawImage(img, bx, by, cw * k, ch * k); }, L); return k; }
  };
}
// снегопад: слои по глубине, детерминированный по t
export function snowfall(g, t, o = {}) {
  const r = rng(o.seed || 77), n = o.n || 260, wind = o.wind ?? .25, col = o.col || '235,242,255';
  g.save();
  for (let i = 0; i < n; i++) { const z = r(), sz = lerp(1.2, o.big || 7, z * z), sp = lerp(40, 260, z) * (o.speed || 1), x0 = r() * (W + 400) - 200, y0 = r() * (H + 200), ph = r() * 6.28;
    const y = (y0 + t * sp) % (H + 200) - 100, x = ((x0 + t * sp * wind + Math.sin(t * .8 + ph) * 30 * z) % (W + 400) + W + 400) % (W + 400) - 200;
    const a = (o.a ?? .85) * lerp(.35, 1, z);
    if (sz > 4.5) { g.filter = `blur(${(sz - 4.5) * .8}px)`; } else g.filter = 'none';
    g.fillStyle = `rgba(${col},${a})`; g.beginPath(); g.arc(x, y, sz, 0, 7); g.fill(); }
  g.restore();
}
// пар изо рта: облачка от (X,Y) в направлении dir, период per
export function breath(g, t, X, Y, s, o = {}) {
  const per = o.per || 2.6, ph = ((t + (o.off || 0)) % per) / per; if (ph > .55) return;
  const k = ph / .55; g.save();
  for (let i = 0; i < 4; i++) { const kk = clamp(k - i * .08); if (kk <= 0) continue; const x = X + (o.dx ?? .6) * s * kk * (1 + i * .3), y = Y - .15 * s * kk - i * .05 * s, rr = s * (.06 + kk * .2);
    const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, `rgba(230,238,250,${.32 * (1 - kk)})`); gr.addColorStop(1, 'rgba(230,238,250,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
  g.restore();
}
export function glowDot(g, x, y, r, col, a = 1) { if (!(r > 0)) return; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgb(col, a)); gr.addColorStop(.25, rgb(col, a * .45)); gr.addColorStop(1, rgb(col, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
// перспективная плоскость из текстуры («мод-7»): z — расстояние от камеры вдоль плоскости, y камеры — высота над плоскостью
export function Ground7(tex, ppm, x0, zLen) {
  const mips = [tex]; let c = tex; for (let i = 0; i < 4; i++) { const n = canvas(c.width / 2, c.height / 2), q = n.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, n.width, n.height); mips.push(n); c = n; }
  const U = x => (x - x0) * ppm, V = z => (zLen - z) * ppm;
  return { tex, ppm, x0, zLen, U, V,
    draw(g, cam, o = {}) {
      const yh = H / 2 + (cam.tilt || 0), y0 = Math.max(o.yTop ?? 0, Math.ceil(yh + 1)), y1 = o.yBot ?? H, step = o.step || 2;
      for (let Y = y0; Y < y1; Y += step) {
        const dz = cam.y * cam.F / (Y + step / 2 - yh), z = (cam.z || 0) + dz; if (z > zLen || z < 0) continue;
        const mpp = dz / cam.F, half = W / 2 * mpp, tpp = mpp * ppm, vpp = ppm * dz * dz / (cam.y * cam.F); let lv = 0; while (lv < mips.length - 1 && tpp > 2 ** (lv + 1)) lv++;
        const m = mips[lv], f = m.width / tex.width;
        g.drawImage(m, U(cam.x - half) * f, V(z) * f, 2 * half * ppm * f, Math.max(1, f * step * vpp), 0, Y, W, step);
      }
    } };
}
