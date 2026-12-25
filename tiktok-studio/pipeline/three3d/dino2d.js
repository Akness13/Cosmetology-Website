// «Застрял в мире динозавров», серия 2+: рисованный 2D-мир (без 3D-геометрии).
// Каждый кадр — многоплановая сцена (paint2d.Stage): запечённые живописные планы + живые персонажи и частицы.
import { W, H, clamp, lerp, sst, ease, rng, canvas, mix, rgb, shade, noise2, Stage, litSprite, contact,
  paintSky, paintRange, paintForest, paintMeadow, fernClump, cycad, horsetail, frond, palm, glowDot } from './paint2d.js';
import { drawTema, drawOldTema } from './dchars.js';
import { drawTrike } from './dtrike.js';
import { aliveKit } from './alive2d.js';

export function buildDino2D(TL) {
  const K = aliveKit(TL), OFF = K.OFF, LN = n => TL.lines[n - 1 + OFF], EP = TL.number || 2;
  const wordsT = (n, sub) => (LN(n).words || []).filter(w => w.w.toLowerCase().includes(sub)).map(w => w.t);
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const out = canvas(W, H), g = out.getContext('2d');

  // ---------- палитры времени суток ----------
  const TOD = {
    morn: { sky: { zen: '#5f95c8', mid: '#a9cbd9', hor: '#f7e0b4', sunCol: '#ffd68a', cloudLit: '#fff0d6', cloudShade: '#9fb0c6', clouds: 5, cloudY: [.12, .4], cirrus: .45, glow: 1.15 },
      mtn: ['#7f9ab8', '#c9d2cc'], mtn2: ['#94aec4', '#dcdccc'], haze: '#e9e2c8', far: { trunk: '#5d6f70', dark: '#55716c', leaf: '#6d8a7c', lit: '#c9d3b0', sx: -1 },
      mid: { trunk: '#3b3a2a', dark: '#2f4a32', leaf: '#47693c', lit: '#c9c27a', sx: -1 }, near: { trunk: '#2a2418', dark: '#1d2e1c', leaf: '#33512c', lit: '#d8c070', sx: -1 },
      grass: { col: '#a3ad58', lit: '#efdc8c', dark: '#5a6e2c' }, plant: { trunk: '#5a4630', dark: '#2c4a22', leaf: '#4f7f34', lit: '#c8d870' },
      sun: [.14, .55], rim: '#ffe0a0', amb: '#8aa6c0', bounce: '#6a7a30', dir: [-1, -.4] },
    day: { sky: { zen: '#3a78c4', mid: '#86b9df', hor: '#dcecec', sunCol: '#fff4d8', cloudLit: '#ffffff', cloudShade: '#a8b8cc', clouds: 7, cloudY: [.1, .42], cirrus: .3, glow: .7 },
      mtn: ['#6f8fb0', '#bdd0d6'], mtn2: ['#8aa6c0', '#d4e0e0'], haze: '#d9e6e2', far: { trunk: '#55686a', dark: '#4f6e68', leaf: '#678a78', lit: '#c4d8b8', sx: 1 },
      mid: { trunk: '#3b3a2a', dark: '#284a30', leaf: '#3f6e3a', lit: '#bcd27a', sx: 1 }, near: { trunk: '#2a2418', dark: '#1a3020', leaf: '#2f5a2c', lit: '#c8dc78', sx: 1 },
      grass: { col: '#9db454', lit: '#e4ec92', dark: '#4e6a2a' }, plant: { trunk: '#5a4630', dark: '#25461f', leaf: '#4a8034', lit: '#cfe27a' },
      sun: [.86, .12], rim: '#fff6d8', amb: '#8ab0d8', bounce: '#7a8a3a', dir: [1, -1.2] },
    eve: { sky: { zen: '#40669e', mid: '#9fb8cf', hor: '#f2d6a8', sunCol: '#ffc878', cloudLit: '#fff0d0', cloudShade: '#a7aabf', clouds: 6, cloudY: [.1, .38], cirrus: .45, glow: .95 },
      mtn: ['#7a8cad', '#cfcfc4'], mtn2: ['#90a2bc', '#ded8c8'], haze: '#eadcc0', far: { trunk: '#5f6868', dark: '#566c66', leaf: '#6f8676', lit: '#dcd0a0', sx: 1 },
      mid: { trunk: '#3b3424', dark: '#2c4630', leaf: '#45683a', lit: '#e0c878', sx: 1 }, near: { trunk: '#2a2418', dark: '#1c2e1e', leaf: '#33532c', lit: '#e8c870', sx: 1 },
      grass: { col: '#a8a858', lit: '#f0d890', dark: '#56682c' }, plant: { trunk: '#5a4630', dark: '#2a4622', leaf: '#527c36', lit: '#e0d070' },
      sun: [.8, .45], rim: '#ffe0a8', amb: '#8aa0c8', bounce: '#7a7a3a', dir: [1, -.6] },
    dusk: { sky: { zen: '#26305c', mid: '#b55f72', hor: '#ffaa5a', sunCol: '#ff9a48', cloudLit: '#ffb27a', cloudShade: '#5a4466', clouds: 6, cloudY: [.12, .4], cirrus: .6, glow: 1.4 },
      mtn: ['#4a3a62', '#b06a6a'], mtn2: ['#5d4870', '#c97a6a'], haze: '#d78a6a', far: { trunk: '#2a2030', dark: '#2f2640', leaf: '#3e3450', lit: '#d07a60', sx: 1 },
      mid: { trunk: '#1c1620', dark: '#1e1a2a', leaf: '#2a2636', lit: '#e08850', sx: 1 }, near: { trunk: '#120e12', dark: '#120f18', leaf: '#1c1a24', lit: '#f09048', sx: 1 },
      grass: { col: '#6a5a4a', lit: '#e8a060', dark: '#2a2228' }, plant: { trunk: '#1c1620', dark: '#16141c', leaf: '#262230', lit: '#e88a50' },
      sun: [.7, .86], rim: '#ffb070', amb: '#7a6a9a', bounce: '#5a3a30', dir: [1, -.2] },
  };

  // ---------- общие сборки планов ----------
  function skyPlane(st, P, o = {}) {
    { const m = o.margin || 1.35, ch = H * m * .5, V0 = ch / 2 + (st.cam0.tilt || 0) * .5, f = P.sun[1] + (o.sunY || 0);
      st.sun = [((P.sun[0] - .5) * W * (o.mw || m) + W / 2) / W, (H / 2 + (st.cam0.tilt || 0) - (1 - f) * V0 / .5) / H]; }
    st.plane(9000, (q, M) => paintSky(q, M.w, M.h, Object.assign({ horV: M.horizon / M.h, seed: o.seed || 3 }, P.sky, { sun: [P.sun[0], (P.sun[1] + (o.sunY || 0)) * (M.horizon / M.h)] })), { res: .5, margin: o.margin || 1.35, mw: o.mw });
    st.plane(3200, (q, M) => { paintRange(q, M, { seed: (o.seed || 3) + 1, height: 1150, col: P.mtn2[0], haze: P.mtn2[1], lit: '#fff4e0', sunSide: P.dir[0] > 0 ? 1 : -1, lo: .25 }); }, { res: .5, margin: o.margin || 1.35, mw: o.mw });
    st.plane(2200, (q, M) => { paintRange(q, M, { seed: (o.seed || 3) + 2, height: 560, col: P.mtn[0], haze: P.mtn[1], lit: '#fff4e0', sunSide: P.dir[0] > 0 ? 1 : -1, lo: .1, rough: .6 }); }, { res: .5, margin: o.margin || 1.35, mw: o.mw });
  }
  function haze(st, d, P, a, hgt = 40) {   // слой дымки у горизонта
    st.plane(d, (q, M) => { const y = M.Y(0), h = hgt * M.k; const gr = q.createLinearGradient(0, y - h, 0, y + h * .3); gr.addColorStop(0, rgb(P.haze, 0)); gr.addColorStop(.7, rgb(P.haze, a)); gr.addColorStop(1, rgb(P.haze, a * .6)); q.fillStyle = gr; q.fillRect(0, y - h, M.w, h * 1.3); }, { res: .5 });
  }
  function lightRays(q, x, y, ang0, ang1, len, col, a, n = 9, seed = 1) {   // объёмные лучи сквозь кроны
    const r = rng(seed); q.save(); q.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const a0 = lerp(ang0, ang1, r()), w = .015 + r() * .04, L = len * (.6 + r() * .5);
      const gr = q.createLinearGradient(x, y, x + Math.cos(a0) * L, y + Math.sin(a0) * L); gr.addColorStop(0, rgb(col, a * (.4 + r() * .6))); gr.addColorStop(1, rgb(col, 0));
      q.fillStyle = gr; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a0 - w) * L, y + Math.sin(a0 - w) * L); q.lineTo(x + Math.cos(a0 + w) * L, y + Math.sin(a0 + w) * L); q.closePath(); q.fill(); }
    q.restore();
  }
  // пылинки/пыльца в свету — детерминированные частицы
  function motes(q, t, n, box, col, seed = 7, size = 3) {
    const r = rng(seed); q.save(); q.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const x0 = r(), y0 = r(), sp = .3 + r(), ph = r() * 6.28, s = size * (.4 + r());
      const x = box[0] + ((x0 + t * .012 * sp) % 1) * box[2] + Math.sin(t * .7 * sp + ph) * 14, y = box[1] + ((y0 - t * .008 * sp + 10) % 1) * box[3] + Math.cos(t * .5 + ph) * 10;
      const tw = .5 + .5 * Math.sin(t * 2 * sp + ph); const gr = q.createRadialGradient(x, y, 0, x, y, s * 2.5); gr.addColorStop(0, rgb(col, .55 * tw)); gr.addColorStop(1, rgb(col, 0)); q.fillStyle = gr; q.fillRect(x - s * 3, y - s * 3, s * 6, s * 6); }
    q.restore();
  }
  function dragonfly(q, x, y, s, t, a = 1) {
    q.save(); q.translate(x, y); q.globalAlpha = a; const fl = Math.sin(t * 90) * .5 + .5;
    q.fillStyle = `rgba(210,230,255,${.25 + fl * .25})`; for (const sx of [-1, 1]) for (const k of [0, 1]) { q.beginPath(); q.ellipse(sx * s * 1.1, -s * .1 + k * s * .4, s * 1.1, s * .22, sx * (.15 + k * .1) + fl * .2 * sx, 0, 7); q.fill(); }
    q.fillStyle = '#1e4a5a'; q.fillRect(-s * .12, -s * .4, s * .24, s * 2.4); q.beginPath(); q.arc(0, -s * .5, s * .22, 0, 7); q.fill(); q.restore();
  }

  // ---------- персонажи ----------
  const temaC = canvas(600, 1400), temaG = temaC.getContext('2d'); let temaKey = '';
  function temaSprite(p) { p = K.liveP(p, p.old ? 2.9 : 1.3); const k = JSON.stringify(p); if (k !== temaKey) { temaKey = k; temaG.setTransform(1, 0, 0, 1, 0, 0); temaG.clearRect(0, 0, 600, 1400); drawTema(temaG, p); } return temaC; }
  const oldC = canvas(600, 1400), oldG = oldC.getContext('2d'); let oldKey = '';
  function oldSprite(p) { p = K.liveP(p, 2.9); const k = JSON.stringify(p); if (k !== oldKey) { oldKey = k; oldG.setTransform(1, 0, 0, 1, 0, 0); oldG.clearRect(0, 0, 600, 1400); drawOldTema(oldG, p); } return oldC; }
  const FOOT = 1337;   // строка подошв в холсте Тёмы (600×1400 ≙ 0.72×1.68 м)
  function tema(st, x, y, d, p, L, opt = {}) {   // x — центр, y — уровень подошв (м)
    const [X, Y, s] = st.P(x, y, d), k = s * 1.68 / 1400, c = temaSprite(p);
    const bx = X - 300 * k, by = Y - FOOT * k;
    if (opt.contact !== false) contact(g, X, Y, 210 * k, 50 * k, .45);
    litSprite(g, bx, by, 600 * k, 1400 * k, q => q.drawImage(c, bx, by, 600 * k, 1400 * k), K.lit(L), opt.shadow ? Object.assign({ footY: Y }, opt.shadow) : null);
  }
  const TWA = [-4.8, -.4, 4.4, 4.7], TWC = [-2.0, -.2, 2.2, 2.0];
  function trike(st, x, d, p, L, opt = {}) {
    const [X, Y, s] = st.P(x, opt.y || 0, d), Wn = p.calf ? TWC : TWA, f = p.flip ? -1 : 1;
    const bx = X + Math.min(Wn[0] * f, Wn[2] * f) * s, by = Y - Wn[3] * s, bw = (Wn[2] - Wn[0]) * s, bh = (Wn[3] - Wn[1]) * s;
    if (opt.contact !== false) contact(g, X + .3 * f * s, Y + .05 * s, (p.calf ? 1.6 : 3.4) * s, (p.calf ? .35 : .7) * s, .4);
    litSprite(g, bx, by, bw, bh, q => { q.save(); q.transform(f * s, 0, 0, -s, X, Y); drawTrike(q, p); q.restore(); }, L, opt.shadow ? Object.assign({ footY: Y }, opt.shadow) : null);
    return { X, Y, s };
  }
  const L_ = (P, o = {}) => Object.assign({ dir: P.dir, rim: P.rim, rimK: .85, amb: P.amb, ambK: .14, bounce: P.bounce, bounceK: .28, shadow: '#1d2a44', shadowK: .26 }, o);
  const TOM = 2 * Math.PI / 1.6, TV = .84 * TOM / Math.PI;

  const SHOTS = {};
  const cache = {};
  const lazy = (name, build) => () => cache[name] || (cache[name] = build());

  // ========== 1. утро на краю леса: Тёма сидит в папоротниках, пишет папе ==========
  function morningPlace(st, o = {}) {
    const P = TOD.morn;
    skyPlane(st, P, { seed: 11, mw: o.mw });
    st.plane(900, (q, M) => paintForest(q, M, { seed: 21, n: 160, hMin: 18, hMax: 34, C: P.far, under: P.far.dark, underH: 4, mix: [.4, .35, .1, .15], haze: P.haze, hazeK: .55 }), { res: .5, mw: o.mw });
    haze(st, 700, P, .55, 30);
    st.plane(260, (q, M) => paintForest(q, M, { seed: 22, n: 70, hMin: 20, hMax: 36, C: P.mid, under: P.mid.dark, underH: 5, mix: [.45, .25, .15, .15], haze: P.haze, hazeK: .32, gap: u => u > .3 && u < .62 }), { res: .75, mw: o.mw });
    haze(st, 200, P, .45, 14);
    for (const [d, sd, top] of [[150, 31, .5], [70, 32, .45], [36, 33, .4], [18, 34, .35], [9, 35, .3], [4.5, 36, .3]])
      st.plane(d, (q, M) => paintMeadow(q, M, Object.assign({ seed: sd, top, flowers: d < 40 ? 900 : 300, depthPx: M.h - M.Y(0), haze: P.haze, hazeK: clamp(d / 300) * .6, wind: .3 }, P.grass)), { mw: o.mw, blur: d < 5 ? 1.2 : 0 });
    // слева — опушка: высокие араукарии, сквозь кроны бьют лучи
    st.plane(30, (q, M) => { paintForest(q, M, { seed: 42, n: 14, hMin: 26, hMax: 40, C: P.near, under: P.near.dark, underH: 3, mix: [.6, .2, .1, .1], x0: -.1, x1: .32, jit: 1 });
      lightRays(q, M.X(-9), M.Y(24), .5, 1.15, M.h * .9, '#ffe2a0', .22, 14, 5); }, { mw: o.mw });
    // кусты папоротника и саговники за героем
    st.plane(5.5, (q, M) => { const r = rng(51); for (let i = 0; i < 14; i++) { const x = M.X(-3.5 + i * .55 + r() * .3), y = M.Y(0) + r() * 30; (i % 4 === 1 ? cycad : fernClump)(q, x, y, M.k * (.7 + r() * .5), P.plant, r); } }, { mw: o.mw, blur: 1.5 });
  }
  SHOTS.type = (() => {
    const get = lazy('type', () => { const st = Stage({ x: 0, y: 1.25, z: 0, F: 1400, tilt: -60 }); morningPlace(st);
      // за спиной — саговник и папоротники; спереди — размытые листья, скрывают ноги
      st.plane(3.2, (q, M) => { const r = rng(62), P = TOD.morn; fernClump(q, M.sx(90), M.Y(0), M.k * .9, P.plant, r, 0, 12); fernClump(q, M.sx(930), M.Y(0), M.k * 1.0, P.plant, r, 0, 11); horsetail(q, M.sx(1040), M.Y(0), M.k * 1.2, P.plant, r); }, { blur: 2.5 });
      st.plane(1.15, (q, M) => { const r = rng(61), P = TOD.morn, b = M.sy(2000), C = { trunk: '#3a2c1c', leaf: '#3a5a26', dark: '#1a2c12', lit: '#a8b860' };
        fernClump(q, M.sx(140), b, M.k * .62, C, r, 0, 12); fernClump(q, M.sx(560), b + 40, M.k * .5, C, r, 0, 12); fernClump(q, M.sx(960), b, M.k * .66, C, r, 0, 12);
        frond(q, M.sx(-60), M.sy(1500), -.35, M.k * .55, M.k * .02, C, r); }, { blur: 7 });
      return st; });
    return (u, d, t) => { const st = get(), P = TOD.morn;
      st.draw(g, { z: u * .05, x: Math.sin(u * .4) * .02 }, [{ d: 1.6, fn: () => tema(st, .06, 0, 1.6, { view: 'front', eyes: 'dot', mouth: u > 3.2 ? 'tight' : 'line', phone: 1, dirt: 1 }, L_(P, { rimK: 1.1 })) }]);
      motes(g, t, 60, [0, 200, W, 1300], '#ffe8b0', 3, 3);
      return { sun: st.sun, rays: .9, bloom: .55, grade: 'warm' }; };
  })();

  // ========== 7. телефон выключен — Тёма уходит в луг ==========
  SHOTS.off = (() => {
    const get = lazy('off', () => { const st = Stage({ x: 0, y: 1.45, z: 0, F: 1400, tilt: -160 }); morningPlace(st); return st; });
    return (u, d, t) => { const st = get(), P = TOD.morn; const k = ease((u - .9) / 3.4), dd = lerp(2.6, 7.5, k), x = lerp(.15, .9, k);
      const view = u < .9 ? 'front' : 'back', pose = u < .9 ? 'stand' : 'walk';
      st.draw(g, { z: u * .1 }, [{ d: dd, fn: () => tema(st, x, 0, dd, { view, pose, phase: t * 5, eyes: 'dot', mouth: 'tight' }, L_(P, { rimK: 1 }), { shadow: { squash: .22, skew: .9, k: .3, blur: 5 } }) }]);
      motes(g, t, 50, [0, 200, W, 1300], '#ffe8b0', 4, 3);
      return { sun: st.sun, rays: .9, bloom: .5, grade: 'warm' }; };
  })();

  // ========== 8–10. полдень, луг, стадо ==========
  function meadowPlace(st, o = {}) {
    const P = TOD.day;
    skyPlane(st, P, { seed: 13, mw: o.mw });
    st.plane(1000, (q, M) => paintForest(q, M, { seed: 71, n: 220, hMin: 18, hMax: 34, C: P.far, under: P.far.dark, underH: 5, mix: [.4, .3, .1, .2], haze: P.haze, hazeK: .5 }), { res: .5, mw: o.mw, blur: o.farBlur });
    haze(st, 800, P, .5, 34);
    st.plane(220, (q, M) => paintForest(q, M, { seed: 72, n: 120, hMin: 20, hMax: 38, C: P.mid, under: P.mid.dark, underH: 5, mix: [.4, .25, .2, .15], haze: P.haze, hazeK: .25, gap: u => u > .55 && u < .7 }), { res: .75, mw: o.mw, blur: o.farBlur });
    haze(st, 180, P, .3, 10);
    for (const [d, sd, top] of (o.bands || [[140, 81, .5], [80, 82, .5], [48, 83, .45], [30, 84, .4], [18, 85, .35], [10, 86, .3], [5, 87, .3]]))
      st.plane(d, (q, M) => { paintMeadow(q, M, Object.assign({ seed: sd, top, flowers: d < 50 ? 1200 : 300, depthPx: M.h - M.Y(0), haze: P.haze, hazeK: clamp(d / 260) * .5, wind: .25 }, P.grass));
        if (d < 60 && d > 6) { const r = rng(sd * 3); for (let i = 0; i < 5; i++) { const x = M.X(st.cam0.x + (r() - .5) * 1080 * (o.mw || 1.25) / M.k), y = M.Y(0) + 20 + r() * 60; (i % 2 ? horsetail : fernClump)(q, x, y, M.k * (.7 + r() * .6), P.plant, r); } } },
        { mw: o.mw, blur: o.blurAt ? o.blurAt(d) : 0 });
  }
  const T8 = () => LN(8).start;
  const HERD = [[-7, 30, 0], [-1, 37, 1], [-14, 34, 2], [5, 44, 0], [-20, 41, 1], [-9, 46, 2]], CALVES = [[-3.5, 31.5, 0], [-16.5, 36, 0], [2, 40, 0]];
  function herd(st, t, P, list, opt = {}) {
    const dt = t - T8() + (opt.off || 0);
    HERD.forEach(([x, d, s], i) => { if (opt.skip && opt.skip.includes('a' + i)) return; list.push({ d, fn: () => {
      const X = x + dt * TV; dustAt(st, X - 2.5, d + .5, t, i); trike(st, X, d, { ph: dt * TOM + i * 1.3, seed: s, blink: ((t + i) % 4) < .15 ? 1 : 0, head: Math.sin(t * .7 + i) * .12, tail: Math.sin(t * 1.3 + i) }, L_(P, { rimW: 4, blur: opt.blur ? opt.blur(d) : 0 }), { shadow: { squash: .12, skew: -1.2, k: .25, blur: 3 } }); } }); });
    CALVES.forEach(([x, d], i) => { if (opt.skip && opt.skip.includes('c' + i)) return; list.push({ d, fn: () => {
      trike(st, x + dt * TV, d, { calf: 1, ph: dt * TOM * 1.25 + i, blink: ((t * 1.3 + i) % 3) < .12 ? 1 : 0, head: Math.sin(t * 1.3 + i) * .18 }, L_(P, { rimW: 3, blur: opt.blur ? opt.blur(d) : 0 }), { shadow: { squash: .12, skew: -1.2, k: .25, blur: 3 } }); } }); });
  }
  function dustAt(st, x, d, t, seed) {   // пыль из-под ног
    const r = rng(seed * 13 + 1); g.save();
    for (let i = 0; i < 7; i++) { const age = ((t * .5 + r()) % 1), px = x - age * 3 - r() * 2, py = .3 + age * 1.6 + r() * .4; const [X, Y, s] = st.P(px, py, d); const rr = s * (.8 + age * 1.6);
      const gr = g.createRadialGradient(X, Y, 0, X, Y, rr); gr.addColorStop(0, `rgba(222,200,150,${.22 * (1 - age)})`); gr.addColorStop(1, 'rgba(222,200,150,0)'); g.fillStyle = gr; g.fillRect(X - rr, Y - rr, rr * 2, rr * 2); }
    g.restore();
  }
  SHOTS.herd = (() => {
    const get = lazy('herd', () => { const st = Stage({ x: -2, y: 1.7, z: 0, F: 1400, tilt: -250 }); meadowPlace(st);
      // передний план: папоротник, за которым прячется Тёма
      st.plane(1.6, (q, M) => { const r = rng(91), P = TOD.day; const b = Math.min(M.Y(0), M.sy(1990)); fernClump(q, M.sx(330), b, M.k * .6, P.plant, r, 0, 12); fernClump(q, M.sx(620), b + 20, M.k * .5, P.plant, r, 0, 10); cycad(q, M.sx(980), b, M.k * .55, P.plant, r); }, { blur: 3 });
      return st; });
    return (u, d, t) => { const st = get(), P = TOD.day, list = [];
      herd(st, t, P, list, { blur: dd => dd > 40 ? 1 : 0 });
      list.push({ d: 2.2, fn: () => tema(st, -1.55, -.5, 2.2, { view: 'back' }, L_(P, { rimK: .9 })) });
      const sx = Math.sin(t * 37) * .004, sy = Math.sin(t * 29 + 1) * .004;
      st.draw(g, { z: u * .12, x: -2 + sx, y: 1.7 + sy }, list);
      motes(g, t, 30, [0, 500, W, 900], '#fff4c8', 9, 2.5);
      dragonfly(g, 760 + Math.sin(t * .9) * 120, 980 + Math.sin(t * 2.1) * 40, 9, t, .9);
      return { sun: st.sun, rays: .35, bloom: .45, grade: 'day' }; };
  })();
  // 9. детёныш крупно: камера едет рядом (параллакс), сзади — ноги матери
  SHOTS.calves = (() => {
    const t0 = () => LN(9).start - .12, cx0 = () => CALVES[0][0] + (t0() - T8()) * TV;
    const get = lazy('calves', () => { const st = Stage({ x: cx0() + .4, y: 1.0, z: 0, F: 1400, tilt: 150 });
      meadowPlace(st, { mw: 2.4, farBlur: 3, bands: [[140, 81, .5], [60, 83, .45], [26, 84, .4], [14, 85, .35], [8, 86, .3]], blurAt: d => d > 7 ? 2.5 + (d > 30 ? 2 : 0) : 0 });
      return st; });
    return (u, d, t) => { const st = get(), P = TOD.day, dt = t - T8(), cx = CALVES[0][0] + dt * TV;
      const list = [];
      list.push({ d: 10, fn: () => trike(st, cx + 2.2, 10, { ph: dt * TOM + 2, seed: 1, head: -.1 + Math.sin(t * .7) * .08, tail: Math.sin(t * 1.3) }, L_(P, { rimW: 5, blur: 2 }), { shadow: { squash: .12, skew: -1.2, k: .2, blur: 4 } }) });
      list.push({ d: 24, fn: () => trike(st, cx - 6 + dt * .0, 24, { ph: dt * TOM + 4, seed: 2 }, L_(P, { rimW: 3, blur: 3 })) });
      list.push({ d: 5.6, fn: () => trike(st, cx, 5.6, { calf: 1, ph: dt * TOM * 1.25, blink: ((t * 1.3) % 3) < .12 ? 1 : 0, head: Math.sin(t * 1.3) * .18 }, L_(P, { rimW: 7 }), { shadow: { squash: .1, skew: -1.4, k: .3, blur: 6 } }) });
      st.draw(g, { x: cx + .4 + Math.sin(t * 1.9) * .015, y: 1.0 + Math.abs(Math.sin(t * 3.9)) * .01, z: u * .08 }, list);
      motes(g, t, 26, [0, 400, W, 1000], '#fff4c8', 12, 3);
      return { sun: st.sun, rays: .25, bloom: .4, grade: 'day' }; };
  })();
  // 10. взрослый поднимает голову и фыркает в сторону Тёмы
  SHOTS.guard = (() => {
    const get = lazy('guard', () => { const st = Stage({ x: 0, y: 1.25, z: 0, F: 1400, tilt: 40 }); meadowPlace(st, { blurAt: d => d > 30 ? 1.5 : 0 });
      st.plane(1.5, (q, M) => { const r = rng(93), P = TOD.day; const b = Math.min(M.Y(0), M.sy(1990)); fernClump(q, M.sx(120), b, M.k * .55, P.plant, r, 0, 12); horsetail(q, M.sx(1000), b, M.k * .6, P.plant, r); }, { blur: 4 });
      return st; });
    return (u, d, t) => { const st = get(), P = TOD.day;
      const tu = LN(10).start + .4, tw = wordT(10, 'бьют'), up = ease((t - tu) / .8), sn = t > tw ? Math.exp(-(t - tw) * 2.5) : 0;
      const list = []; herd(st, t, P, list, { off: 6, skip: ['a0', 'a1', 'c0'], blur: dd => dd > 30 ? 1.2 : 0 });
      let head = null;
      list.push({ d: 13, fn: () => { head = trike(st, 2.6, 13, { walk: 0, ph: 0, seed: 0, head: lerp(-.5, .6, up) + sn * .1, jaw: sn * .6, snort: sn, flip: 1, look: -1, blink: 0, tail: Math.sin(t * 2) * .5 }, L_(P, { rimW: 6 }), { shadow: { squash: .12, skew: -1.2, k: .3, blur: 4 } });
        // пар и пыль из ноздрей
        if (sn > .02) { const hx = 2.6 - 4.1, hy = 1.6 + lerp(-.5, .6, up) * 1.1; for (let i = 0; i < 8; i++) { const a = (t - tw) * (1 + i * .15), [X, Y, s] = st.P(hx - a * (1 + i * .2), hy - .2 + i * .05 + a * .2, 13);
          const rr = s * (.2 + a * .9); const gr = g.createRadialGradient(X, Y, 0, X, Y, rr); gr.addColorStop(0, `rgba(235,225,200,${.35 * sn})`); gr.addColorStop(1, 'rgba(235,225,200,0)'); g.fillStyle = gr; g.fillRect(X - rr, Y - rr, rr * 2, rr * 2); } } } });
      list.push({ d: 2.1, fn: () => tema(st, -.95, -.55, 2.1, { view: 'back' }, L_(P, { rimK: .9 })) });
      const sh = sn * .03; st.draw(g, { x: Math.sin(t * 37) * sh, y: 1.25 + Math.sin(t * 29 + 1) * sh, z: u * .25 }, list);
      motes(g, t, 26, [0, 400, W, 1000], '#fff4c8', 14, 2.5);
      return { sun: st.sun, rays: .3, bloom: .45, grade: 'day' }; };
  })();

  // ========== 11–13. река и мокрый песок ==========
  // кадр через реку: стадо пьёт у дальнего берега (d≈40), Тёма — на ближнем песке
  const FB = 27;   // глубина кромки дальнего берега
  const shoreY = X => 1288 + 34 * Math.sin(X * .0042 + 1.1) + 14 * Math.sin(X * .013 + 2) - (X - 540) * .05;   // ближняя кромка воды на экране (камера cam0)
  function riverPlace(st, P, o = {}) {
    skyPlane(st, P, { seed: o.seed || 17, sunY: o.sunY });
    st.plane(480, (q, M) => paintForest(q, M, { seed: 100, n: 200, hMin: 18, hMax: 32, C: P.far, under: P.far.dark, underH: 5, mix: [.4, .3, .1, .2], haze: P.haze, hazeK: .45 }), { res: .5 });
    haze(st, 400, P, .35, 20);
    const bank = (q, M) => { paintForest(q, M, { seed: 101, n: 60, hMin: 14, hMax: 30, C: P.mid, under: P.mid.dark, underH: 5, mix: [.35, .25, .25, .15], haze: P.haze, hazeK: .2, y0: 0 });
      paintMeadow(q, M, Object.assign({ seed: 102, top: .5, y0: 0, depthPx: 60 * M.res, flowers: 200, haze: P.haze, hazeK: .15 }, P.grass));
      // глинистый склон к воде
      const y0 = M.Y(0) + 10, y1 = M.Y(-.35); const gr = q.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, rgb(o.mud || '#8a7050')); gr.addColorStop(1, rgb(o.mud2 || '#5a4632'));
      q.fillStyle = gr; q.beginPath(); q.moveTo(0, y1); for (let x = 0; x <= M.w; x += 20) q.lineTo(x, y0 + Math.sin(x * .02) * 3); q.lineTo(M.w, y1); q.closePath(); q.fill(); };
    st.plane(FB + .5, bank);
    // вода: отражения неба и берега, рябь, солнечная дорожка
    st.plane(FB, (q, M) => {
      const yb = M.Y(-.3), bot = M.sy(1400);
      const wg = q.createLinearGradient(0, yb, 0, bot); wg.addColorStop(0, rgb(mix(P.sky.hor, P.sky.mid, .5))); wg.addColorStop(.35, rgb(mix(P.sky.mid, o.deep || '#3a6a78', .5))); wg.addColorStop(1, rgb(mix(P.sky.zen, o.deep || '#1c3c48', .6)));
      q.fillStyle = wg; q.fillRect(0, yb, M.w, M.h - yb);
      const rc = canvas(M.w, M.h), rq = rc.getContext('2d'); bank(rq, M);
      q.save(); q.globalAlpha = .6; q.filter = 'blur(2px)';
      for (let y = 0; y < 520 * M.res; y += 3) { const dx = Math.sin(y * .11) * 5 * (1 + y / 160); q.drawImage(rc, 0, yb - y - 3, M.w, 3, dx, yb + y * 1.04, M.w, 3.3); }
      q.restore();
      const r = rng(103); q.save(); q.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 1100; i++) { const y = yb + Math.pow(r(), 1.4) * (bot - yb + 300), f = (y - yb) / 300, w = (6 + r() * 50) * (1 + f), x = r() * M.w; q.strokeStyle = rgb(P.sky.cloudLit, .04 + r() * .1); q.lineWidth = 1 + f; q.beginPath(); q.moveTo(x, y); q.lineTo(x + w, y); q.stroke(); }
      if (o.sunPath) { const sx = M.sx(st.sun[0] * W); for (let i = 0; i < 260; i++) { const y = yb + Math.pow(r(), 1.2) * (bot - yb), f = (y - yb) / 400, x = sx + (r() - .5) * (40 + f * 300), w = (10 + r() * 60) * (1 + f);
        q.strokeStyle = rgb(P.sky.sunCol, .15 + r() * .35); q.lineWidth = 1.5 + f * 2; q.beginPath(); q.moveTo(x - w / 2, y); q.lineTo(x + w / 2, y); q.stroke(); } }
      q.restore();
      // тёмная полоса у дальнего берега (тень от склона)
      const sg = q.createLinearGradient(0, yb, 0, yb + 30 * M.res); sg.addColorStop(0, 'rgba(20,30,20,.45)'); sg.addColorStop(1, 'rgba(20,30,20,0)'); q.fillStyle = sg; q.fillRect(0, yb, M.w, 30 * M.res);
    });
    // ближний песчаный берег
    st.plane(3.6, (q, M) => {
      const N = noise2(7), edge = []; for (let X = -200; X <= W + 200; X += 8) edge.push([M.sx(X), M.sy(shoreY(X))]);
      q.beginPath(); q.moveTo(edge[0][0], M.h); for (const [x, y] of edge) q.lineTo(x, y); q.lineTo(edge[edge.length - 1][0], M.h); q.closePath();
      const e0 = M.sy(1240); const sg = q.createLinearGradient(0, e0, 0, M.h); sg.addColorStop(0, rgb(o.wet || '#8a7354')); sg.addColorStop(.12, rgb(o.sandFar || '#b89a6c')); sg.addColorStop(1, rgb(o.sand || '#d6bc8a')); q.fillStyle = sg; q.fill();
      q.save(); q.clip();
      const r = rng(111);
      for (let i = 0; i < 9000; i++) { const x = r() * M.w, y = e0 + Math.pow(r(), .8) * (M.h - e0), sz = 1 + (y - e0) / 220; q.fillStyle = rgb(r() < .5 ? '#f4e6c6' : '#8a7050', .2 + r() * .3); q.fillRect(x, y, sz * (1 + r() * 2), sz * .7); }
      q.strokeStyle = 'rgba(110,86,54,.22)'; for (let i = 0; i < 60; i++) { const y = e0 + 40 + Math.pow(r(), .9) * (M.h - e0), sz = 1 + (y - e0) / 200; q.lineWidth = sz * 2; q.beginPath(); const x0 = r() * M.w; q.moveTo(x0, y); for (let k = 1; k < 9; k++) q.lineTo(x0 + k * 26 * sz, y + Math.sin(k * 1.4 + i) * 3 * sz); q.stroke(); }
      for (let i = 0; i < 26; i++) { const x = r() * M.w, y = e0 + 60 + r() * (M.h - e0), sz = (6 + r() * 16) * (1 + (y - e0) / 300); q.fillStyle = ['#6f6656', '#8c8472', '#5a5040'][i % 3]; q.beginPath(); q.ellipse(x, y, sz, sz * .55, 0, Math.PI, 0); q.fill(); q.fillStyle = 'rgba(255,240,210,.35)'; q.beginPath(); q.ellipse(x - sz * .2, y - sz * .3, sz * .45, sz * .15, 0, 0, 7); q.fill(); }
      // влажная полоса и пена у кромки
      q.lineJoin = 'round'; for (const [w, a, c] of [[70, .45, o.wet || '#7a6448'], [18, .35, P.sky.mid], [4, .6, '#fffaf0']]) { q.strokeStyle = rgb(c, a); q.lineWidth = w; q.beginPath(); edge.forEach(([x, y], i) => i ? q.lineTo(x, y + w * .3) : q.moveTo(x, y + w * .3)); q.stroke(); }
      q.restore();
    });
  }
  // отражение: объект, перевёрнутый относительно линии земли, в области воды
  function waterClip(st) { const [, Yf] = st.P(0, -.3, FB), z = st.cam.zoom || 1, dz = (st.cam0.z - (st.cam.z || 0));
    g.beginPath(); g.moveTo(-50, Yf); g.lineTo(W + 50, Yf); for (let X = W + 50; X >= -50; X -= 20) { const [, Y] = st.P(st.cam0.x + (X - W / 2) / (st.cam0.F / 3.6), 0, 3.6); g.lineTo(X, shoreY(X) + (Y - (H / 2 + st.cam0.tilt + st.cam0.y * st.cam0.F / 3.6))); } g.closePath(); }
  function reflect(st, yLine, drawFn, a = .4) {
    g.save(); waterClip(st); g.clip(); g.translate(0, yLine * 2); g.scale(1, -1); g.globalAlpha = a; drawFn(); g.restore();
  }
  function ripples(st, x, d, t) {
    for (let i = 0; i < 3; i++) { const a = ((t * .6 + i / 3) % 1); const [X, Y, s] = st.P(x, 0, d); g.strokeStyle = `rgba(255,250,230,${.35 * (1 - a)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(X, Y, s * (.1 + a * .6), s * (.1 + a * .6) * .18, 0, 0, 7); g.stroke(); }
  }
  function sparkles(t, n, box, seed) {   // солнечные блики на воде
    const r = rng(seed); g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) { const x = box[0] + r() * box[2], y = box[1] + Math.pow(r(), 1.5) * box[3], ph = r() * 6.28, sp = 2 + r() * 4; const k = Math.max(0, Math.sin(t * sp + ph)); if (k < .6) continue;
      const s = (2 + r() * 4) * (1 + (y - box[1]) / 400) * (k - .6) * 2.5; g.fillStyle = `rgba(255,248,220,${(k - .6) * 2})`; g.fillRect(x - s * 2, y - .7, s * 4, 1.4); g.fillRect(x - .7, y - s * .6, 1.4, s * 1.2); }
    g.restore();
  }
  const DRINK = [[-6.5, FB - .8, 0], [-.6, FB - 1.4, 1], [5, FB - .6, 2], [10.5, FB - 1.1, 0]];
  function herdDrinking(st, t, P, list, L) {
    DRINK.forEach(([x, dd, s], i) => list.push({ d: dd, fn: () => { const sip = Math.sin(t * 1.7 + i) * .08, p = { walk: 0, ph: 0, seed: s, head: -1 + sip, blink: 0, flip: i % 2, tail: Math.sin(t + i) * .4 };
      const [, Y] = st.P(x, -.2, dd); reflect(st, Y, () => trike(st, x, dd, p, null, { contact: false, y: -.2 }), .45);
      trike(st, x, dd, p, L, { y: -.2 }); } }));
    list.push({ d: FB - 1.8, fn: () => { const p = { calf: 1, walk: 0, ph: 0, head: -1 + Math.sin(t * 2.3) * .1, flip: 1 }; const [, Y] = st.P(2.2, -.15, FB - 1.8); reflect(st, Y, () => trike(st, 2.2, FB - 1.8, p, null, { contact: false, y: -.15 }), .45); trike(st, 2.2, FB - 1.8, p, L, { y: -.15 }); } });
  }
  SHOTS.river = (() => {
    const get = lazy('river', () => { const st = Stage({ x: 0, y: 1.15, z: 0, F: 1400, tilt: -150 }); riverPlace(st, TOD.eve);
      st.plane(1.2, (q, M) => { const r = rng(121), P = TOD.eve, b = M.sy(2010); fernClump(q, M.sx(1060), b, M.k * .55, P.plant, r, 0, 11); fernClump(q, M.sx(20), b + 30, M.k * .4, P.plant, r, 0, 9); }, { blur: 6 });
      return st; });
    return (u, d, t) => { const st = get(), P = TOD.eve, list = [];
      herdDrinking(st, t, P, list, L_(P, { rimW: 3 }));
      const tx = -.34, td = 2.4;
      list.push({ d: td, fn: () => { tema(st, tx, 0, td, { pose: 'crouch', eyes: 'shut', mouth: 'o', dirt: 1 }, L_(P, { rimK: 1 })); ripples(st, tx, td - .3, t); } });
      st.draw(g, { z: u * .12, x: u * .02 }, list);
      sparkles(t, 160, [0, 830, W, 420], 21);
      dragonfly(g, 760 + Math.sin(t * 1.1) * 160, 1000 + Math.sin(t * 2.7) * 30, 8, t, .85);
      return { sun: st.sun, rays: .25, bloom: .45, grade: 'eve' }; };
  })();

  // ---------- мокрый песок сверху: общая текстура для «sand» и «print» ----------
  const PPM = 220;   // пикселей на метр
  const SANDW = 8, SANDL = 16;   // x ∈ [−4, 4], z ∈ [0, 16]
  const WATERX = -1.7;   // x < WATERX — вода
  const SHOE = []; for (let i = 0; i < 9; i++) SHOE.push([.55 + (i % 2 ? .16 : -.16), 2.2 + i * .78]);
  const PR = SHOE[3];   // «тот самый» отпечаток
  const sandTex = (() => { let C = null; return () => C || (C = paintSand()); })();
  function paintSand() {
    const w = SANDW * PPM, h = SANDL * PPM, c = canvas(w, h), q = c.getContext('2d'), r = rng(201), N = noise2(202);
    const X = x => (x + SANDW / 2) * PPM, Y = z => h - z * PPM;   // z растёт вверх по текстуре
    // песок: тёплый, темнее к воде
    const gr = q.createLinearGradient(X(WATERX), 0, X(SANDW / 2), 0); gr.addColorStop(0, '#8a7252'); gr.addColorStop(.12, '#a98d66'); gr.addColorStop(.35, '#c9ad80'); gr.addColorStop(1, '#dcc496');
    q.fillStyle = gr; q.fillRect(0, 0, w, h);
    const im = q.getImageData(0, 0, w, h), D = im.data;
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) { const i = (y * w + x) * 4, n = N.fbm(x / 90, y / 90, 4) - .5, gn = (r() - .5) * 26; D[i] += n * 40 + gn; D[i + 1] += n * 34 + gn; D[i + 2] += n * 24 + gn * .8; }
    q.putImageData(im, 0, 0);
    // знаки ряби — короткие мягкие гребешки параллельно кромке воды
    for (let k = 0; k < 2600; k++) { const xm = WATERX + .2 + Math.pow(r(), .7) * 5.4, x0 = X(xm), y0 = r() * h, L = 30 + r() * 70, a = .08 + .14 * (1 - (xm - WATERX) / 6);
      q.strokeStyle = `rgba(92,70,44,${a})`; q.lineWidth = 3; q.beginPath(); q.moveTo(x0, y0); q.quadraticCurveTo(x0 + 6, y0 + L / 2, x0, y0 + L); q.stroke();
      q.strokeStyle = `rgba(255,240,210,${a * .9})`; q.lineWidth = 2; q.beginPath(); q.moveTo(x0 + 4, y0); q.quadraticCurveTo(x0 + 10, y0 + L / 2, x0 + 4, y0 + L); q.stroke(); }
    // камешки, ракушки, обломки листьев
    for (let i = 0; i < 260; i++) { const x = X(WATERX + .1 + r() * 5.6), y = r() * h, s = 3 + r() * 10; q.fillStyle = ['#6f6656', '#8c8472', '#b8ae98', '#5a5040'][Math.floor(r() * 4)]; q.beginPath(); q.ellipse(x, y, s, s * .7, r() * 3, 0, 7); q.fill(); q.fillStyle = 'rgba(255,245,225,.45)'; q.beginPath(); q.ellipse(x - s * .25, y - s * .25, s * .4, s * .25, 0, 0, 7); q.fill(); q.fillStyle = 'rgba(40,30,20,.3)'; q.beginPath(); q.ellipse(x + s * .2, y + s * .5, s * .9, s * .3, 0, 0, 7); q.fill(); }
    for (let i = 0; i < 40; i++) { const x = X(WATERX + .5 + r() * 5), y = r() * h; frond(q, x, y, r() * 6.28, 50 + r() * 60, 3, { leaf: '#6a6a3a', dark: '#4a4628', lit: '#9a9454' }, r); }
    // следы трицератопсов: цепочки к воде (трёхпалые, с водой внутри)
    const tPrint = (x, z, a, s) => { const cx = X(x), cy = Y(z); q.save(); q.translate(cx, cy); q.rotate(a); q.scale(s, s);
      const sh = () => { q.beginPath(); q.ellipse(0, 10, 70, 58, 0, 0, 7); for (let i = 0; i < 3; i++) { const b = -.7 + i * .7; q.moveTo(Math.sin(b) * 78 + 20, -Math.cos(b) * 70); q.ellipse(Math.sin(b) * 78, -Math.cos(b) * 70, 20, 26, b, 0, 7); } };
      sh(); q.fillStyle = 'rgba(70,52,34,.75)'; q.fill();
      q.save(); sh(); q.clip(); q.fillStyle = 'rgba(150,175,190,.55)'; q.beginPath(); q.ellipse(6, 18, 56, 44, 0, 0, 7); q.fill(); q.fillStyle = 'rgba(255,255,255,.35)'; q.beginPath(); q.ellipse(-14, 4, 26, 10, -.3, 0, 7); q.fill(); q.restore();
      q.strokeStyle = 'rgba(255,238,205,.5)'; q.lineWidth = 7; q.beginPath(); q.ellipse(0, 10, 76, 64, 0, 3.5, 6.1); q.stroke();
      q.strokeStyle = 'rgba(60,44,28,.5)'; q.lineWidth = 6; q.beginPath(); q.ellipse(0, 10, 76, 64, 0, .3, 2.9); q.stroke(); q.restore(); };
    for (let k = 0; k < 5; k++) for (let i = 0; i < 14; i++) { const z = .6 + k * 3.4 + i * .85 + (k % 2) * .4, x = WATERX + .6 + (i % 2 ? .5 : 0) + Math.sin(i * .5 + k) * .25 + (k === 2 ? 2.2 : 0); if (Math.hypot(x - PR[0], z - PR[1]) < 1.3) continue; tPrint(x, z, (r() - .5) * .3 - .2, 1.05 + (k % 2) * .15); }
    // цепочка кроссовок «ёлочкой» — вдоль берега
    for (const [x, z] of SHOE) shoePrint(q, X(x), Y(z), (x > .55 ? .06 : -.06), 1);
    // вода: прозрачная кромка, пена, глубина
    const wx = X(WATERX), wg = q.createLinearGradient(wx + 40, 0, 0, 0); wg.addColorStop(0, 'rgba(120,150,150,0)'); wg.addColorStop(.12, 'rgba(110,145,150,.55)'); wg.addColorStop(.5, 'rgba(60,100,112,.9)'); wg.addColorStop(1, 'rgba(36,70,86,1)');
    q.fillStyle = wg; q.beginPath(); q.moveTo(0, 0); for (let y = 0; y <= h; y += 20) q.lineTo(wx + 40 + Math.sin(y * .013) * 22 + Math.sin(y * .041) * 8, y); q.lineTo(0, h); q.closePath(); q.fill();
    return { c, X, Y, w, h };
  }
  function shoePrint(q, cx, cy, rot, s, fresh = 1) {   // отпечаток подошвы 42-го: протектор «ёлочкой», влажный край
    q.save(); q.translate(cx, cy); q.rotate(rot); q.scale(s * PPM * .29 / 600, s * PPM * .29 / 600);
    const sole = new Path2D(); sole.moveTo(0, -300); sole.bezierCurveTo(95, -300, 110, -120, 92, 0); sole.bezierCurveTo(80, 90, 60, 130, 62, 200); sole.bezierCurveTo(64, 290, -64, 300, -66, 200); sole.bezierCurveTo(-68, 120, -98, 40, -96, -60); sole.bezierCurveTo(-94, -240, -70, -300, 0, -300);
    q.save(); q.filter = 'blur(6px)'; q.fillStyle = 'rgba(40,28,16,.5)'; q.translate(14, 18); q.fill(sole); q.restore(); q.fillStyle = 'rgba(62,46,28,.85)'; q.fill(sole);
    q.save(); q.clip(sole);
    q.fillStyle = 'rgba(140,170,185,.35)'; q.fillRect(-120, -320, 240, 640);
    q.strokeStyle = 'rgba(214,196,160,.75)'; q.lineWidth = 11; for (let y = -290; y < 300; y += 28) { q.beginPath(); q.moveTo(-110, y + 20); q.lineTo(0, y); q.lineTo(110, y + 20); q.stroke(); }
    q.strokeStyle = 'rgba(70,52,34,.5)'; q.lineWidth = 4; for (let y = -280; y < 300; y += 28) { q.beginPath(); q.moveTo(-110, y + 28); q.lineTo(0, y + 8); q.lineTo(110, y + 28); q.stroke(); }
    q.fillStyle = 'rgba(66,50,32,.55)'; q.beginPath(); q.ellipse(0, 210, 46, 60, 0, 0, 7); q.fill();
    const sh = q.createLinearGradient(-100, 0, 100, 0); sh.addColorStop(0, 'rgba(30,20,10,.45)'); sh.addColorStop(.3, 'rgba(0,0,0,0)'); q.fillStyle = sh; q.fillRect(-120, -320, 240, 640);
    q.restore();
    q.strokeStyle = 'rgba(255,244,220,.6)'; q.lineWidth = 9; q.save(); q.clip(new Path2D('M0 -400 L400 -400 L400 400 L0 400 Z')); q.stroke(sole); q.restore();
    q.strokeStyle = 'rgba(90,70,46,.6)'; q.lineWidth = 6; q.stroke(sole);
    q.restore();
  }
  // мод-7: перспективная земля из текстуры (строка экрана → глубина)
  let MIPS = null;
  function mips() { if (MIPS) return MIPS; const T = sandTex(); MIPS = [T.c]; let c = T.c; for (let i = 0; i < 4; i++) { const n = canvas(c.width / 2, c.height / 2), q = n.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, n.width, n.height); MIPS.push(n); c = n; } return MIPS; }
  function ground7(cam, yTop) {
    const T = sandTex(), M = mips(); const yh = H / 2 + cam.tilt;
    for (let Y = Math.max(yTop, Math.ceil(yh + 2)); Y < H; Y += 2) {
      const z = cam.y * cam.F / (Y + 1 - yh) + cam.z; if (z > SANDL - .2 || z < 0) continue;
      const mpp = z / cam.F, half = W / 2 * mpp;   // метров на пиксель экрана
      const tpp = mpp * PPM; let lv = 0; while (lv < M.length - 1 && tpp > 2 ** (lv + 1)) lv++;
      const c = M[lv], f = c.width / T.w;
      g.drawImage(c, T.X(cam.x - half) * f, T.Y(z) * f, (2 * half * PPM) * f, Math.max(1, f * 2), 0, Y, W, 2);
    }
  }
  // 12. мокрый песок: низкая камера скользит вдоль цепочки — и находит чужой след
  SHOTS.sand = (() => {
    const get = lazy('sand', () => { const st = Stage({ x: 0, y: .6, z: 0, F: 1400, tilt: -330 }); const P = TOD.eve;
      skyPlane(st, P, { seed: 19 });
      st.plane(480, (q, M) => paintForest(q, M, { seed: 131, n: 200, hMin: 18, hMax: 32, C: P.far, under: P.far.dark, underH: 5, mix: [.4, .3, .1, .2], haze: P.haze, hazeK: .5 }), { res: .5 });
      st.plane(60, (q, M) => { const yb = M.Y(0), r = rng(133);   // река слева и дальний берег
        paintForest(q, M, { seed: 132, n: 50, hMin: 14, hMax: 30, C: P.mid, under: P.mid.dark, underH: 5, haze: P.haze, hazeK: .3, x0: -.1, x1: .55 });
        const wg = q.createLinearGradient(0, yb, 0, yb + 200); wg.addColorStop(0, rgb(mix(P.sky.hor, P.sky.mid, .3))); wg.addColorStop(1, '#4a7a86'); q.fillStyle = wg; q.fillRect(0, yb, M.w * .52, 400);
        q.fillStyle = rgb('#cdb48a'); q.beginPath(); q.moveTo(M.w * .45, yb); q.lineTo(M.w, yb - 4); q.lineTo(M.w, yb + 400); q.lineTo(M.w * .45, yb + 400); q.fill();
        paintForest(q, M, { seed: 134, n: 40, hMin: 10, hMax: 26, C: P.near, under: P.near.dark, underH: 4, haze: P.haze, hazeK: .15, x0: .62, x1: 1.1 }); });
      return st; });
    return (u, d, t) => { const st = get(), k = ease(u / d * 1.05), z0 = lerp(-1.6, PR[1] - 1.45, k), x = lerp(-.5, PR[0] - .05, k);
      const cam = { x, y: .6 - k * .12, z: 0, F: 1400, tilt: -330 + k * 60 };
      st.draw(g, { x: 0, y: .6, tilt: cam.tilt, z: 0 });
      const camG = { x, y: cam.y, z: z0, F: 1400, tilt: cam.tilt };
      ground7(camG, 0);
      // набегающая волна у кромки — живая
      lapping(camG, t);
      sparkles(t, 90, [0, H / 2 + cam.tilt, W * .45, 200], 31);
      return { sun: st.sun, rays: .2, bloom: .45, grade: 'eve', dof: [.55, .25] }; };
  })();
  function lapping(cam, t) {   // пена прибоя у кромки воды (мод-7)
    const yh = H / 2 + cam.tilt; g.save(); g.globalCompositeOperation = 'lighter';
    for (let Y = Math.ceil(yh + 4); Y < H; Y += 3) { const z = cam.y * cam.F / (Y - yh) + cam.z; if (z < 0 || z > SANDL) continue; const s = cam.F / (z - cam.z);
      const wx = WATERX + .18 + Math.sin(z * 2.2 + t * 1.6) * .05 + Math.max(0, Math.sin(t * 1.1 + z * .3)) * .12; const X = W / 2 + (wx - cam.x) * s;
      g.fillStyle = `rgba(255,252,240,${.25 + .2 * Math.sin(z * 5 + t * 3)})`; g.fillRect(X - s * .03, Y, s * .06, 3); }
    g.restore();
  }
  // 13. крупно сверху: отпечаток кроссовка рядом с кроссовками Тёмы
  SHOTS.print = (() => {
    return (u, d, t) => { const T = sandTex(); const z = 1.18 - u * .03;   // масштаб: экран = z м по ширине… (вид сверху)
      const ppm = W / (.82 - u * .03), cx = T.X(PR[0] - .045), cy = T.Y(PR[1] - .2);
      g.save(); g.translate(W / 2, H / 2); g.rotate(-Math.PI / 2 * 0); g.scale(ppm / PPM, ppm / PPM); g.translate(-cx, -cy);
      g.drawImage(T.c, 0, 0);
      g.restore();
      // кроссовки Тёмы — сверху
      const fx = W / 2 - .12 * ppm, fy = H / 2 + .46 * ppm;
      feetTop(fx, fy, ppm, t);
      // свет: блики влажного песка
      sparkles(t, 50, [0, 0, W, H], 41);
      return { sun: [.95, -.1], rays: 0, bloom: .35, grade: 'eve' }; };
  })();
  function feetTop(x, y, ppm, t) {
    const s = ppm / 1000;
    for (const sd of [-1, 1]) { g.save(); g.translate(x + sd * 70 * s, y + 20 * s); g.rotate(sd * .07);
      // тень
      g.save(); g.filter = `blur(${10 * s}px)`; g.fillStyle = 'rgba(30,20,10,.45)'; g.beginPath(); g.ellipse(14 * s, 16 * s, 58 * s, 150 * s, 0, 0, 7); g.fill(); g.restore();
      g.beginPath(); g.ellipse(0, 0, 52 * s, 145 * s, 0, 0, 7); g.fillStyle = '#ece6da'; g.fill(); g.lineWidth = 9 * s; g.strokeStyle = '#15110c'; g.stroke();
      g.beginPath(); g.ellipse(0, -38 * s, 40 * s, 92 * s, 0, 0, 7); const sg = g.createLinearGradient(-40 * s, 0, 40 * s, 0); sg.addColorStop(0, '#e2593c'); sg.addColorStop(1, '#a8372a'); g.fillStyle = sg; g.fill(); g.stroke();
      g.strokeStyle = '#f4f0e8'; g.lineWidth = 6 * s; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-22 * s, (-62 + k * 22) * s); g.lineTo(22 * s, (-62 + k * 22) * s); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-20 * s, -90 * s, 10 * s, 30 * s, 0, 0, 7); g.fill();
      // джинсы, уходящие к камере
      const jg = g.createLinearGradient(0, 110 * s, 0, 420 * s); jg.addColorStop(0, '#3c5a8a'); jg.addColorStop(1, '#2a3f66'); g.fillStyle = jg; g.beginPath(); g.moveTo(-50 * s, 110 * s); g.lineTo(50 * s, 110 * s); g.lineTo(80 * s, 520 * s); g.lineTo(-80 * s, 520 * s); g.closePath(); g.fill(); g.lineWidth = 8 * s; g.strokeStyle = '#15110c'; g.stroke();
      g.restore(); }
  }

  // ========== выбор: закат над рекой ==========

  // ======================= СЕРИЯ 3: ночное болото, глаза в воде, пещера =======================
  const NIGHT = { zen: '#040816', skyMid: '#0e2040', hor: '#24465a', moon: '#e8f0ff', far: { trunk: '#0a1418', dark: '#0c1a20', leaf: '#12262c', lit: '#4a6a80', sx: -1 },
    mid: { trunk: '#060c0e', dark: '#08120f', leaf: '#0c1a16', lit: '#3a5a6a', sx: -1 }, plant: { trunk: '#0a1210', dark: '#060c0a', leaf: '#0e1c16', lit: '#4a7a7a' },
    water: '#0a1a28', mud: '#2a2a2c', mudLit: '#7a8898', rim: '#a8c4ff', amb: '#24406a', bounce: '#1a2a3a', dir: [-1, -.8] };
  const LN_ = (o = {}) => Object.assign({ dir: NIGHT.dir, rim: NIGHT.rim, rimK: .8, rimW: 5, amb: NIGHT.amb, ambK: .35, bounce: NIGHT.bounce, bounceK: .2, shadow: '#02050c', shadowK: .45, litK: .0 }, o);
  function nightSkyPlane(st, o = {}) {
    st.plane(9000, (q, M) => { const hv = M.horizon; const gr = q.createLinearGradient(0, 0, 0, hv); gr.addColorStop(0, NIGHT.zen); gr.addColorStop(.6, NIGHT.skyMid); gr.addColorStop(1, NIGHT.hor); q.fillStyle = gr; q.fillRect(0, 0, M.w, M.h);
      const r = rng(o.seed || 61); for (let i = 0; i < 1400; i++) { const x = r() * M.w, y = Math.pow(r(), 1.3) * hv * .95, s = r() < .05 ? 2 : 1; q.fillStyle = `rgba(220,230,255,${.2 + r() * .7})`; q.fillRect(x, y, s, s); }
      // млечный путь — полоса
      q.save(); q.translate(M.w * .3, 0); q.rotate(.35); for (let i = 0; i < 900; i++) { const x = (r() - .5) * 120 * M.res, y = r() * M.h; q.fillStyle = `rgba(200,215,255,${r() * .35})`; q.fillRect(x, y, 1, 1); } const mg = q.createLinearGradient(-90 * M.res, 0, 90 * M.res, 0); mg.addColorStop(0, 'rgba(120,140,200,0)'); mg.addColorStop(.5, 'rgba(120,140,200,.12)'); mg.addColorStop(1, 'rgba(120,140,200,0)'); q.fillStyle = mg; q.fillRect(-90 * M.res, 0, 180 * M.res, M.h); q.restore();
      const mx = M.w * (o.moon ? o.moon[0] : .78), my = hv * (o.moon ? o.moon[1] : .3), mr = 26 * M.res * 2; for (const [rr, a] of [[mr * 10, .1], [mr * 4, .16], [mr * 1.8, .3]]) { const mg2 = q.createRadialGradient(mx, my, 0, mx, my, rr); mg2.addColorStop(0, `rgba(200,215,255,${a})`); mg2.addColorStop(1, 'rgba(200,215,255,0)'); q.fillStyle = mg2; q.fillRect(0, 0, M.w, M.h); }
      q.fillStyle = NIGHT.moon; q.beginPath(); q.arc(mx, my, mr, 0, 7); q.fill(); q.fillStyle = 'rgba(160,170,190,.4)'; for (const [dx, dy, ss] of [[-.3, -.2, .25], [.25, .15, .18], [.05, .4, .12]]) { q.beginPath(); q.arc(mx + dx * mr, my + dy * mr, ss * mr, 0, 7); q.fill(); }
      q.fillStyle = NIGHT.hor; q.fillRect(0, hv, M.w, M.h); }, { res: .5, margin: 1.35 });
    st.plane(2600, (q, M) => paintRange(q, M, { seed: 64, height: 500, col: '#0c1828', haze: '#1c3048', lit: '#6a88b0', sunSide: -1, lo: .1, rough: .6 }), { res: .5, margin: 1.35 });
    // вулкан вдалеке с багровым отсветом
    st.plane(2000, (q, M) => { const x = M.X(-700), y = M.Y(0); q.fillStyle = '#0a121e'; q.beginPath(); q.moveTo(x - 520 * M.k, y); q.lineTo(x - 60 * M.k, y - 230 * M.k); q.lineTo(x + 60 * M.k, y - 230 * M.k); q.lineTo(x + 520 * M.k, y); q.fill();
      const vg = q.createRadialGradient(x, y - 230 * M.k, 0, x, y - 230 * M.k, 160 * M.k); vg.addColorStop(0, 'rgba(255,90,40,.5)'); vg.addColorStop(1, 'rgba(255,90,40,0)'); q.fillStyle = vg; q.fillRect(x - 200 * M.k, y - 400 * M.k, 400 * M.k, 400 * M.k); }, { res: .5, margin: 1.35 });
  }
  // болото: дальний лес-силуэт, вода с отражением луны, гряда-тропа вдаль
  function swampPlace(st, o = {}) {
    nightSkyPlane(st, o);
    st.plane(500, (q, M) => paintForest(q, M, { seed: 301, n: 160, hMin: 16, hMax: 30, C: NIGHT.far, under: NIGHT.far.dark, underH: 4, mix: [.4, .3, .1, .2], haze: '#1c3a4a', hazeK: .45 }), { res: .5 });
    st.plane(120, (q, M) => paintForest(q, M, { seed: 302, n: 50, hMin: 14, hMax: 26, C: NIGHT.mid, under: NIGHT.mid.dark, underH: 4, mix: [.3, .3, .2, .2], haze: '#16303e', hazeK: .25, gap: u => u > .38 && u < .62 }), { res: .75 });
    // вода до горизонта
    st.plane(110, (q, M) => { const yb = M.Y(0); const wg = q.createLinearGradient(0, yb, 0, M.h); wg.addColorStop(0, '#2a4a5c'); wg.addColorStop(.3, '#0e2232'); wg.addColorStop(1, '#040a12'); q.fillStyle = wg; q.fillRect(0, yb, M.w, M.h - yb);
      const r = rng(303), mx = M.w * (o.moon ? o.moon[0] : .78); q.save(); q.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 360; i++) { const y = yb + Math.pow(r(), 1.5) * (M.h - yb), f = (y - yb) / 300, x = mx + (r() - .5) * (30 + f * 260), w = (8 + r() * 50) * (1 + f); q.strokeStyle = `rgba(200,220,255,${.08 + r() * .3})`; q.lineWidth = 1 + f; q.beginPath(); q.moveTo(x - w / 2, y); q.lineTo(x + w / 2, y); q.stroke(); }
      for (let i = 0; i < 700; i++) { const y = yb + Math.pow(r(), 1.4) * (M.h - yb), f = (y - yb) / 300, w = (6 + r() * 40) * (1 + f), x = r() * M.w; q.strokeStyle = `rgba(120,160,200,${.03 + r() * .06})`; q.lineWidth = 1 + f; q.beginPath(); q.moveTo(x, y); q.lineTo(x + w, y); q.stroke(); }
      q.restore();
      // кочки и хвощи в воде
      for (let i = 0; i < 30; i++) { const x = r() * M.w, y = yb + Math.pow(r(), 1.2) * (M.h - yb) * .5, k = M.k * (.4 + (y - yb) / (M.h - yb) * 3); horsetail(q, x, y, k * 1.2, NIGHT.plant, r); } });
    st.plane(1.6, (q, M) => {
      // папоротники-силуэты на переднем плане
      const r2 = rng(306); for (let i = 0; i < 7; i++) { const x = i < 4 ? M.sx(-60 + i * 90) : M.sx(W - 260 + (i - 4) * 110); fernClump(q, x, M.sy(H + 60), M.k * (1.0 + r2() * .4), NIGHT.plant, r2); } }, { blur: 0 });
  }
  // гряда-тропа: рисуется вживую по текущей камере
  const ridgeX = z => Math.sin(z * .12) * 1.2;
  function drawRidge(st) { const c = st.cam, L = [], R = []; for (let z = 110; z >= c.z + .35; z /= 1.04) { const half = .55 + .1 * Math.sin(z * 1.7); L.push(st.P(ridgeX(z) - half, 0, z)); R.push(st.P(ridgeX(z) + half, 0, z)); }
    g.beginPath(); L.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = R.length - 1; i >= 0; i--) g.lineTo(R[i][0], R[i][1]); g.lineTo(R[R.length - 1][0], H + 50); g.lineTo(L[L.length - 1][0], H + 50); g.closePath();
    const yh = L[0][1], mg = g.createLinearGradient(0, yh, 0, H); mg.addColorStop(0, '#3a4450'); mg.addColorStop(.25, '#2a2e34'); mg.addColorStop(1, '#14161a'); g.fillStyle = mg; g.fill();
    g.save(); g.clip(); const r = rng(305); for (let i = 0; i < 260; i++) { const y = yh + Math.pow(r(), 1.6) * (H - yh), x = r() * W, f = (y - yh) / 200; g.fillStyle = `rgba(150,170,200,${r() * .15})`; g.beginPath(); g.ellipse(x, y, 3 * (1 + f), 1.2 * (1 + f), 0, 0, 7); g.fill(); } g.restore();
    g.strokeStyle = 'rgba(170,200,255,.35)'; g.lineWidth = 3; g.beginPath(); R.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
  // светлячки: n, гаснут все разом к моменту off
  function fireflies(t, n, box, seed, off = 1e9) { const k = t < off ? 1 : Math.max(0, 1 - (t - off) * 4); if (k <= 0) return; g.save(); g.globalAlpha = k; motes(g, t, n, box, '#d8ff8a', seed, 3.2); g.restore(); }
  // глаза в воде: пары красноватых отблесков; появляются по одной паре
  const EYES = (() => { const r = rng(311), a = []; for (let i = 0; i < 9; i++) a.push({ x: (r() - .5) * 6 + (i % 2 ? 2.0 : -2.0), d: 4 + r() * 12, gap: .14 + r() * .05 }); return a.sort((p, q) => q.d - p.d); })();
  function eyesAt(st, t, nOn, beamX = null) {
    g.save(); g.globalCompositeOperation = 'lighter';
    EYES.slice(0, nOn).forEach((e, i) => { const [X, Y, sc] = st.P(e.x, .06, e.d), blink = Math.sin(t * .7 + i * 2.3) > .96 ? .1 : 1, inBeam = beamX === null ? 1 : clamp(1.4 - Math.abs(X - beamX) / 420);
      for (const sx of [-1, 1]) { const ex = X + sx * e.gap * sc / 2; glowDot(g, ex, Y, Math.max(14, sc * .2), '#ff4a1a', .75 * blink * inBeam); glowDot(g, ex, Y, Math.max(4, sc * .05), '#ffe8c0', 1 * blink * inBeam); }
      // отражение в воде
      for (const sx of [-1, 1]) glowDot(g, X + sx * e.gap * sc / 2, Y + sc * .06, Math.max(8, sc * .1), '#ff4a1a', .25 * blink * inBeam); });
    g.restore();
  }
  // ======== 1. закат: стадо уснуло, Тёма уходит ========
  SHOTS.dusk = (() => { const get = lazy('dusk3', () => { const st = Stage({ x: 0, y: 1.15, z: 0, F: 1400, tilt: -150 }); riverPlace(st, TOD.dusk, { seed: 23, sunPath: 1 }); return st; });
    return (u, d, t) => { const st = get(), P = TOD.dusk, list = [];
      for (const [x, dd, f, calf] of [[-6, 22, 1, 0], [-2.5, 26, 0, 0], [-4.2, 19, 0, 1], [2.5, 30, 1, 0], [5, 24, 0, 0]]) list.push({ d: dd, fn: () => trike(st, x, dd, { flip: f, calf, phase: 0 }, L_(P, { rimW: 3, rimK: 1.2 })) });
      const tx = .3 + u * .08, td = 3.2 + u * .25;
      list.push({ d: td, fn: () => tema(st, tx, 0, td, { view: 'back', pose: 'walk', phase: t * TOM }, L_(P, { rimK: 1.3 }), { shadow: { squash: .3, skew: .6, k: .35, blur: 4 } }) });
      st.draw(g, { z: u * .05 }, list);
      sparkles(t, 120, [0, 830, W, 420], 61);
      motes(g, t, 30, [0, 600, W, 800], '#d8ff8a', 62, 2.5);
      return { sun: st.sun, rays: .7, bloom: .6, grade: 'dusk' }; };
  })();
  // ======== 2/4. ночное болото и светлячки — «второе небо» ========
  SHOTS.swamp = (() => { const get = lazy('swamp', () => { const st = Stage({ x: 0, y: 1.6, z: 0, F: 1400, tilt: -40 }); swampPlace(st); return st; });
    return (u, d, t, li) => { const st = get(), n = li + 1, list = [], off = n === 4 ? wordT(4, 'погасл') : 1e9;
      const td = 4.2 + u * .5;
      list.push({ d: 100, fn: () => drawRidge(st) });
      list.push({ d: td, fn: () => tema(st, ridgeX(td), 0, td, { view: 'back', pose: 'walk', phase: t * TOM }, LN_({ rimK: 1 }), { shadow: { squash: .3, skew: .6, k: .3, blur: 4 } }) });
      st.draw(g, { z: u * .2 }, list);
      fireflies(t, 220, [0, 500, W, 1300], 71, off); fireflies(t, 80, [0, 900, W, 900], 72, off);
      // отражения светлячков в воде
      if (t < off + .3) { g.save(); g.globalAlpha = .35 * (t < off ? 1 : Math.max(0, 1 - (t - off) * 4)); g.translate(0, 2 * 1080); g.scale(1, -1); motes(g, t, 80, [0, 780, W, 300], '#d8ff8a', 73, 2.5); g.restore(); }
      return { sun: [.78, .15], rays: 0, bloom: t < off ? .9 : .4, grade: 'night' }; };
  })();
  // ======== 3/8. след кроссовка в лунной грязи (сверху) ========
  const MUD = lazy('mud3', () => { const w = W, h = H * 2.2, c = canvas(w, h), q = c.getContext('2d'), r = rng(321), Nz = noise2(322);
    q.fillStyle = '#26282c'; q.fillRect(0, 0, w, h);
    const im = q.getImageData(0, 0, w, h), D = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, n = Nz.fbm(x / 160, y / 160, 4) - .5, gn = (r() - .5) * 14; D[i] += n * 60 + gn; D[i + 1] += n * 62 + gn; D[i + 2] += n * 70 + gn; } q.putImageData(im, 0, 0);
    // вода по краям — узкая гряда
    for (const side of [0, 1]) { const gr = q.createLinearGradient(side ? w : 0, 0, side ? w - 300 : 300, 0); gr.addColorStop(0, '#04101c'); gr.addColorStop(.6, 'rgba(6,20,34,.85)'); gr.addColorStop(1, 'rgba(6,20,34,0)'); q.fillStyle = gr; q.fillRect(side ? w - 300 : 0, 0, 300, h); }
    for (let i = 0; i < 600; i++) { const side = r() < .5, x = side ? r() * 180 : w - r() * 180, y = r() * h; q.strokeStyle = `rgba(150,180,220,${r() * .2})`; q.lineWidth = 2; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 20 + r() * 40, y); q.stroke(); }
    // отпечатки кроссовка: протектор
    const shoe = (x, y, a, left) => { q.save(); q.translate(x, y); q.rotate(a); if (left) q.scale(-1, 1);
      const path = new Path2D(); path.moveTo(0, -95); path.bezierCurveTo(42, -95, 46, -30, 38, 10); path.bezierCurveTo(32, 50, 36, 90, 10, 100); path.bezierCurveTo(-24, 104, -32, 60, -30, 20); path.bezierCurveTo(-34, -20, -44, -95, 0, -95);
      q.fillStyle = 'rgba(8,10,14,.75)'; q.fill(path); q.save(); q.clip(path); q.strokeStyle = 'rgba(110,130,160,.55)'; q.lineWidth = 6; for (let k = -90; k < 100; k += 16) { q.beginPath(); q.moveTo(-40, k); q.lineTo(40, k + 6); q.stroke(); } q.restore();
      q.strokeStyle = 'rgba(190,210,240,.6)'; q.lineWidth = 4; q.stroke(path); q.restore(); };
    for (let i = 0; i < 12; i++) shoe(w / 2 + (i % 2 ? 70 : -70) + Math.sin(i * .5) * 40, h - 200 - i * 340, Math.sin(i * .5) * .12, i % 2);
    return c; });
  SHOTS.mud = (u, d, t, li) => { const n = li + 1, c = MUD(), k = u / Math.max(d, 1), y = (n === 3 ? 0 : .35) * c.height * .4 + k * 420;
    g.drawImage(c, 0, -(c.height - H) + y);
    // лунный свет: холодное пятно и тени
    g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, W * .65, H * .35, 1000, '#bcd4ff', .6); g.restore();
    if (n === 8) { const [X0] = [0]; g.save(); g.globalCompositeOperation = 'lighter'; for (const [x, y2] of [[90, 500], [1000, 1200], [60, 1500]]) { glowDot(g, x - 14, y2, 16, '#ff5a2a', .4 + .2 * Math.sin(t * 2 + x)); glowDot(g, x + 14, y2, 16, '#ff5a2a', .4 + .2 * Math.sin(t * 2 + x)); } g.restore(); }
    fireflies(t, n === 3 ? 60 : 0, [0, 0, W, H], 74);
    return { sun: [.65, .2], rays: 0, bloom: .5, grade: 'night', dof: [.5, .3] }; };
  // ======== 5/6. фонарик над водой — глаза загораются по одной паре ========
  SHOTS.eyes = (() => { const get = lazy('eyes', () => { const st = Stage({ x: 0, y: 1.5, z: 0, F: 1400, tilt: 80 }); swampPlace(st, { moon: [.15, .25] }); return st; });
    return (u, d, t, li) => { const st = get(), n = li + 1;
      const on = n === 5 ? t > wordT(5, 'включ') + .2 : true;
      st.draw(g, { z: u * .1 }, [{ d: 100, fn: () => drawRidge(st) }]); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: u * .1 });
      // темнее: без фонаря — почти ничего не видно
      g.fillStyle = 'rgba(2,4,10,.55)'; g.fillRect(0, 0, W, H);
      let nOn = 0; if (on) { const ts = [wordT(5, 'глаз'), ...wordsT(5, 'пар'), wordT(5, 'ещё')].filter(x => x > 0).sort((a, b) => a - b); nOn = n === 5 ? [2, 3, 5, 9].reduce((a, c, i) => t > (ts[i] || 1e9) ? c : a, 0) : 9; }
      const sweep = W * .5 + Math.sin(t * .6) * 260;
      if (on) { // луч фонаря из нижнего левого угла
        g.save(); g.globalCompositeOperation = 'lighter'; const ox = 120, oy = H + 40; const ang = Math.atan2(1050 - oy, sweep - ox); const gr = g.createRadialGradient(ox, oy, 0, ox, oy, 1500); gr.addColorStop(0, 'rgba(255,248,215,.55)'); gr.addColorStop(1, 'rgba(255,248,215,0)'); g.fillStyle = gr;
        g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(ang - .2) * 1700, oy + Math.sin(ang - .2) * 1700); g.lineTo(ox + Math.cos(ang + .2) * 1700, oy + Math.sin(ang + .2) * 1700); g.closePath(); g.fill(); g.restore(); }
      eyesAt(st, t, nOn, on ? sweep : null);
      // рука с фонарём
      g.save(); g.translate(150, H - 60); g.rotate(-.75); g.fillStyle = '#3a3a40'; g.beginPath(); g.roundRect(-30, -60, 60, 160, 12); g.fill(); g.lineWidth = 10; g.strokeStyle = '#0b0d14'; g.stroke(); g.restore();
      g.fillStyle = '#2a7a80'; g.beginPath(); g.ellipse(100, H - 10, 120, 90, -.5, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#0b0d14'; g.stroke();
      return { sun: [.15, .2], rays: 0, bloom: .7, grade: 'night' }; };
  })();
  // ======== 7. Тёма крупно: замер посреди гряды ========
  SHOTS.freeze = (() => { const get = lazy('freeze', () => { const st = Stage({ x: 0, y: 1.3, z: 0, F: 1400, tilt: 120 }); swampPlace(st); st.items.forEach(it => { if (it.c && it.d > 3) { const c2 = canvas(it.c.width, it.c.height), q = c2.getContext('2d'); q.filter = 'blur(5px)'; q.drawImage(it.c, 0, 0); it.c = c2; } }); return st; });
    return (u, d, t) => { const st = get(), list = [];
      list.push({ d: 100, fn: () => drawRidge(st) });
      list.push({ d: 1.5, fn: () => tema(st, 0, -.05, 1.5, { view: 'front', pose: 'stand', eyes: 'wide', mouth: 'tight', torch: 1 }, LN_({ rimK: 1.1, litK: .25 }), { contact: false }) });
      st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: u * .04 }); list.push({ d: 3.5, fn: () => eyesAt(st, t, 9) });
      st.draw(g, { z: u * .04 }, list);
      g.fillStyle = 'rgba(2,4,10,.25)'; g.fillRect(0, 0, W, H);
      // свет фонаря снизу на лицо
      g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, W * .62, H * .72, 700, '#fff0c0', .55); g.restore();
      return { sun: [.8, .2], rays: 0, bloom: .6, grade: 'night', dof: [.42, .15] }; };
  })();
  // ======== 9. в темноте по гряде, без фонаря ========
  SHOTS.walk = (() => { const get = lazy('walk3', () => { const st = Stage({ x: 0, y: 1.8, z: 0, F: 1400, tilt: -80 }); swampPlace(st, { moon: [.6, .2] }); return st; });
    return (u, d, t) => { const st = get(), list = [], td = 5.5 + u * .35;
      list.push({ d: 100, fn: () => drawRidge(st) });
      list.push({ d: td, fn: () => tema(st, ridgeX(td), 0, td, { view: 'back', pose: 'walk', phase: t * TOM * .8 }, LN_({ rimK: .9 }), { shadow: { squash: .3, skew: .6, k: .3, blur: 4 } }) });
      st.draw(g, { z: u * .3 }, list); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: u * .3 });
      g.fillStyle = 'rgba(2,4,10,.45)'; g.fillRect(0, 0, W, H);
      eyesAt(st, t, 5);
      return { sun: [.6, .2], rays: 0, bloom: .5, grade: 'night' }; };
  })();
  // ======== 10/14. рассвет: скала, пещера, кострище ещё дымится ========
  function caveRock(q, M, o) {
    const r = rng(331), Nz = noise2(332), X0 = M.X(-6), X1 = M.X(9), yb = M.Y(0), top = M.Y(11);
    q.beginPath(); q.moveTo(X0 - 200, yb + 40); for (let x = X0 - 200; x <= X1 + 200; x += 10) { const u = (x - X0) / (X1 - X0); q.lineTo(x, top + (1 - Math.sin(clamp(u) * Math.PI)) * 300 * M.k / 30 + Nz(x / 120, 1) * 60 * M.k / 30 + (u < 0 || u > 1 ? 900 : 0)); } q.lineTo(X1 + 200, yb + 40); q.closePath();
    const gr = q.createLinearGradient(X0, 0, X1, 0); gr.addColorStop(0, '#6a6070'); gr.addColorStop(.5, '#4a4452'); gr.addColorStop(1, '#2a2632'); q.fillStyle = gr; q.fill();
    q.save(); q.clip(); for (let i = 0; i < 60; i++) { const x = X0 + r() * (X1 - X0), y = top + r() * (yb - top); q.strokeStyle = `rgba(20,16,26,${.2 + r() * .3})`; q.lineWidth = 2 + r() * 4; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - .5) * 80, y + 40 + r() * 120); q.stroke(); }
    // слои породы
    for (let k = 0; k < 8; k++) { q.strokeStyle = 'rgba(160,140,150,.15)'; q.lineWidth = 3; q.beginPath(); for (let x = X0; x < X1; x += 20) { const y = top + 60 + k * (yb - top) / 9 + Math.sin(x * .01 + k) * 10; x === X0 ? q.moveTo(x, y) : q.lineTo(x, y); } q.stroke(); }
    // вход в пещеру
    const cx = M.X(.4), cw = 2.4 * M.k, ch = 2.8 * M.k; const cg = q.createRadialGradient(cx, yb - ch * .4, 0, cx, yb - ch * .4, cw); cg.addColorStop(0, '#000'); cg.addColorStop(.7, '#05040a'); cg.addColorStop(1, '#16121c');
    q.fillStyle = cg; q.beginPath(); q.moveTo(cx - cw / 2, yb); q.bezierCurveTo(cx - cw * .6, yb - ch * .8, cx - cw * .2, yb - ch, cx + cw * .1, yb - ch * .98); q.bezierCurveTo(cx + cw * .5, yb - ch * .9, cx + cw * .6, yb - ch * .5, cx + cw / 2, yb); q.closePath(); q.fill();
    // лианы и папоротники по краю скалы
    for (let i = 0; i < 18; i++) { const x = X0 + r() * (X1 - X0); q.strokeStyle = 'rgba(30,50,30,.8)'; q.lineWidth = 3; q.beginPath(); q.moveTo(x, top + 20); q.quadraticCurveTo(x + 10, top + 120 + r() * 100, x - 5, top + 200 + r() * 200); q.stroke(); }
    q.restore();
  }
  const DAWNP = Object.assign({}, TOD.morn, { grass: { col: '#5a6a5a', lit: '#d8b088', dark: '#2a3430' }, plant: { trunk: '#3a3028', dark: '#1a2620', leaf: '#2c4430', lit: '#c8a080' }, sky: Object.assign({}, TOD.morn.sky, { zen: '#2a3a6a', mid: '#8a8aa8', hor: '#f0b090', sunCol: '#ffb880', glow: .9 }), sun: [.85, .92] });
  SHOTS.cave = (() => { const get = lazy('cave', () => { const st = Stage({ x: 0, y: 1.4, z: 0, F: 1400, tilt: -40 }); const P = DAWNP;
      skyPlane(st, P, { seed: 41 }); st.plane(400, (q, M) => paintForest(q, M, { seed: 341, n: 120, hMin: 16, hMax: 28, C: P.far, under: P.far.dark, underH: 4, mix: [.4, .3, .1, .2], haze: P.haze, hazeK: .5 }), { res: .5 }); haze(st, 300, P, .5, 20);
      st.plane(16, (q, M) => { caveRock(q, M); }); 
      for (const [dd, sd] of [[12, 351], [7, 352]]) st.plane(dd, (q, M) => paintMeadow(q, M, Object.assign({ seed: sd, top: .3, flowers: 80, depthPx: M.h - M.Y(0), haze: P.haze, hazeK: .1, wind: .2 }, P.grass)));
      st.plane(1.4, (q, M) => { const r = rng(355); for (let i = 0; i < 5; i++) fernClump(q, i < 3 ? M.sx(-40 + i * 120) : M.sx(W - 200 + (i - 3) * 140), M.sy(H + 40), M.k * (.8 + r() * .3), P.plant, r); }, { blur: 5 });
      return st; });
    return (u, d, t, li) => { const st = get(), n = li + 1, P = DAWNP, list = [];
      // кострище: камни по кругу, угли тлеют, дым
      list.push({ d: 2.6, fn: () => { const [X, Y, sc] = st.P(.5, 0, 2.6); if (!(sc > 0)) return; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.fillStyle = '#4a4450'; g.beginPath(); g.ellipse(X + Math.cos(a) * sc * .45, Y + Math.sin(a) * sc * .1, sc * .09, sc * .06, 0, 0, 7); g.fill(); }
        g.fillStyle = '#16100e'; g.beginPath(); g.ellipse(X, Y, sc * .35, sc * .07, 0, 0, 7); g.fill(); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) glowDot(g, X + (i - 2.5) * sc * .08, Y - sc * .01, sc * .05, '#ff6a20', .5 + .4 * Math.sin(t * 3 + i * 1.7)); glowDot(g, X, Y, sc * .6, '#ff7a30', .18); g.restore();
        const r = rng(9); for (let i = 0; i < 16; i++) { const ph = (t * .2 + r()) % 1; g.globalAlpha = (1 - ph) * .25; glowDot(g, X + Math.sin(ph * 6 + i) * sc * .2 + ph * sc * .5, Y - ph * sc * 3, sc * (.15 + ph * .5), '#c8c0c8', 1); } g.globalAlpha = 1; } });
      if (n === 10 && EP < 4) list.push({ d: 4.5, fn: () => tema(st, -1.1, 0, 4.5, { view: 'back', pose: 'stand' }, L_(P, { rimK: 1.1 }), { shadow: { squash: .3, skew: .8, k: .35, blur: 4 } }) });
      if (EP >= 4 && n === 1) { const lit = t > wordT(1, 'поджёг') + .4, go = ease(clamp((t - wordT(1, 'поджёг') - .5) / 2.3)), dd = lerp(4.2, 12, go), xx = lerp(-.9, .3, go);
        list.push({ d: dd, fn: () => { tema(st, xx, 0, dd, { view: 'back', pose: go > 0 && go < 1 ? 'walk' : 'stand', phase: t * 7, torch: 'branch' }, L_(P, { rimK: 1.1 }), { shadow: { squash: .3, skew: .8, k: .35, blur: 4 } });
          if (lit) { const [X, Y, s2] = st.P(xx, 0, dd), k = s2 * 1.68 / 1400; flame(g, X - 300 * k + 584 * k, Y - FOOT * k + 708 * k, 220 * k, t, 0); } } }); }
      st.draw(g, { z: n === 14 ? 4 + u * .35 : u * .25 }, list); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: n === 14 ? 4 + u * .35 : u * .25 });
      if (n === 14) { // выдох из темноты: облачко пара у входа
        const [X, Y, sc] = st.P(.4, 1.3, 16), ph = clamp((t - wordT(14, 'выдох')) / 2.2); if (ph > 0 && ph < 1) { g.globalAlpha = Math.sin(ph * Math.PI) * .35; glowDot(g, X + ph * sc * 1.2, Y - ph * sc * .2, sc * (.4 + ph * .8), '#d8dce8', 1); g.globalAlpha = 1; } }
      return { sun: st.sun, rays: .55, bloom: .55, grade: 'eve' }; };
  })();
  // ======== 11/12. стена: сотни палочек-дней и буква «Т» ========
  const WALL = lazy('wall3', () => { const w = W * 2, h = H * 1.8, c = canvas(w, h), q = c.getContext('2d'), r = rng(361), Nz = noise2(362);
    q.fillStyle = '#5a5260'; q.fillRect(0, 0, w, h); const im = q.getImageData(0, 0, w, h), D = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, n = Nz.fbm(x / 140, y / 140, 5) - .5, gn = (r() - .5) * 16; D[i] += n * 70 + gn; D[i + 1] += n * 64 + gn; D[i + 2] += n * 70 + gn; } q.putImageData(im, 0, 0);
    for (let i = 0; i < 40; i++) { q.strokeStyle = 'rgba(20,16,24,.4)'; q.lineWidth = 2 + r() * 4; const x = r() * w, y = r() * h; q.beginPath(); q.moveTo(x, y); q.lineTo(x + (r() - .5) * 200, y + r() * 200); q.stroke(); }
    // палочки: группы по 5 (четыре + перечёркнутая), 330 штук
    const scratch = (x1, y1, x2, y2) => { q.strokeStyle = 'rgba(20,16,22,.85)'; q.lineWidth = 7; q.beginPath(); q.moveTo(x1, y1); q.lineTo(x2, y2); q.stroke(); q.strokeStyle = 'rgba(200,190,200,.55)'; q.lineWidth = 2.5; q.beginPath(); q.moveTo(x1 + 3, y1 + 1); q.lineTo(x2 + 3, y2 + 1); q.stroke(); };
    let cnt = 0; for (let row = 0; row < 11 && cnt < 330; row++) for (let gI = 0; gI < 8 && cnt < 330; gI++) { const x0 = 200 + gI * 230 + (r() - .5) * 20, y0 = 160 + row * 150 + (r() - .5) * 16;
      for (let k = 0; k < 4; k++) scratch(x0 + k * 30 + (r() - .5) * 4, y0, x0 + k * 30 + (r() - .5) * 8, y0 + 100); scratch(x0 - 14, y0 + 80, x0 + 112, y0 + 20); cnt += 5; }
    // буква «Т» внизу — крупная, глубоко выцарапана
    const tx = w * .45, ty = h * .8; q.lineCap = 'round'; for (const [a, b, c2, d2] of [[tx - 140, ty - 160, tx + 140, ty - 170], [tx, ty - 165, tx + 6, ty + 60]]) { q.strokeStyle = 'rgba(14,10,16,.95)'; q.lineWidth = 26; q.beginPath(); q.moveTo(a, b); q.lineTo(c2, d2); q.stroke(); q.strokeStyle = 'rgba(220,210,220,.6)'; q.lineWidth = 7; q.beginPath(); q.moveTo(a + 8, b + 4); q.lineTo(c2 + 8, d2 + 4); q.stroke(); }
    return { c, w, h, tx, ty }; });
  SHOTS.tally = (u, d, t, li) => { const n = li + 1, Wl = WALL(), L = LN(n);
    let sc, cx, cy; if (n === 11) { const k = clamp((t - L.start) / (L.end - L.start)); sc = 1.0 + k * .12; cx = lerp(Wl.w * .3, Wl.w * .62, k); cy = lerp(Wl.h * .26, Wl.h * .38, k); }
    else { const k = ease(clamp((t - wordT(12, 'букв')) / 1.6)); sc = lerp(1.0, 1.6, k); cx = lerp(Wl.w * .55, Wl.tx, k); cy = lerp(Wl.h * .55, Wl.ty - 60, k); }
    g.save(); g.translate(W / 2, H / 2); g.scale(sc, sc); g.translate(-cx, -cy); g.drawImage(Wl.c, 0, 0); g.restore();
    // пятно утреннего света из входа + свет фонаря
    g.save(); g.globalCompositeOperation = 'multiply'; const vg = g.createRadialGradient(W * .5, H * .45, H * .2, W * .5, H * .45, H * .8); vg.addColorStop(0, 'rgba(255,255,255,1)'); vg.addColorStop(1, 'rgba(20,20,40,1)'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, W * .55 + Math.sin(t * .8) * 120, H * .45, 700, '#ffd8a0', .7); g.restore();
    motes(g, t, 40, [0, 0, W, H], '#ffe0b0', 81, 2);
    return { sun: [.9, .1], rays: .3, bloom: .5, grade: 'eve', dof: [.45, .35] }; };

  // ======================= СЕРИЯ 4: в пещере =======================
  // пламя ветки: x,y — у руки; s — высота; lean — наклон (−1..1, сквозняк)
  function flame(q, x, y, s, t, lean = 0) {
    q.save(); q.globalCompositeOperation = 'lighter'; glowDot(q, x, y - s * .4, s * 3.2, '#ff8a30', .35); glowDot(q, x, y - s * .4, s * 1.1, '#ffb050', .5);
    for (let i = 0; i < 3; i++) { const k = 1 - i * .28, fl = 1 + .12 * Math.sin(t * 17 + i * 2) + .08 * Math.sin(t * 29 + i), tipX = x + (lean * s * 1.1 + Math.sin(t * 9 + i) * s * .08) * k, tipY = y - s * k * fl * (1 - Math.abs(lean) * .55);
      q.fillStyle = ['rgba(255,110,30,.75)', 'rgba(255,180,60,.85)', 'rgba(255,245,200,.95)'][i]; q.beginPath(); q.moveTo(x - s * .22 * k, y); q.quadraticCurveTo(x - s * .25 * k + (tipX - x) * .3, y - s * .45 * k, tipX, tipY); q.quadraticCurveTo(x + s * .25 * k + (tipX - x) * .5, y - s * .4 * k, x + s * .22 * k, y); q.closePath(); q.fill(); }
    const r = rng(Math.floor(t * 6)); for (let i = 0; i < 6; i++) { const ph = ((t * 1.5 + i / 6) % 1); glowDot(q, x + lean * ph * s * 2 + (r() - .5) * s * .3, y - s * (.6 + ph * 1.8) * (1 - Math.abs(lean) * .5), s * .05, '#ffc060', .8 * (1 - ph)); }
    q.restore();
  }
  // каменная стена пещеры (запекаем один раз): тёмные слои, натёки, щели
  const ROCK = lazy('rock4', () => { const w = Math.round(W * 1.4), h = Math.round(H * 1.3), c = canvas(w, h), q = c.getContext('2d'), r = rng(401), Nz = noise2(402);
    q.fillStyle = '#3a3036'; q.fillRect(0, 0, w, h); const im = q.getImageData(0, 0, w, h), D = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, n = Nz.fbm(x / 220, y / 160, 5) - .5, st = Math.sin(y / 38 + Nz.fbm(x / 400, y / 400, 2) * 6) * .5, gn = (r() - .5) * 14; D[i] += n * 80 + st * 18 + gn; D[i + 1] += n * 70 + st * 14 + gn; D[i + 2] += n * 72 + st * 16 + gn; }
    q.putImageData(im, 0, 0);
    for (let i = 0; i < 70; i++) { q.strokeStyle = `rgba(14,10,14,${.3 + r() * .4})`; q.lineWidth = 2 + r() * 6; const x = r() * w, y = r() * h; q.beginPath(); q.moveTo(x, y); for (let k = 0; k < 5; k++) q.lineTo(x + (r() - .5) * 160, y + k * 40 + r() * 40); q.stroke(); }
    // сталактиты сверху
    for (let i = 0; i < 26; i++) { const x = r() * w, L2 = 80 + r() * 260, wd = 18 + r() * 40; const gr = q.createLinearGradient(x - wd, 0, x + wd, 0); gr.addColorStop(0, '#2a2228'); gr.addColorStop(.5, '#6a5a60'); gr.addColorStop(1, '#1e181c'); q.fillStyle = gr; q.beginPath(); q.moveTo(x - wd, 0); q.quadraticCurveTo(x - wd * .3, L2 * .7, x, L2); q.quadraticCurveTo(x + wd * .3, L2 * .7, x + wd, 0); q.fill(); }
    return { c, w, h }; });
  // тёмный туннель уходит вглубь (центр экрана), пол — песок и камни
  function caveInterior(t, zoom = 1, cx = W / 2) { const Rk = ROCK();
    g.save(); g.translate(W / 2, H / 2); g.scale(zoom, zoom); g.translate(-W / 2, -H / 2); g.drawImage(Rk.c, -(Rk.w - W) / 2 + (W / 2 - cx) * .3, -(Rk.h - H) / 2);
    const tg = g.createRadialGradient(cx, H * .46, 20, cx, H * .46, 520); tg.addColorStop(0, '#000'); tg.addColorStop(.55, 'rgba(0,0,0,.92)'); tg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = tg; g.beginPath(); g.ellipse(cx, H * .46, 520, 640, 0, 0, 7); g.fill();
    const fg = g.createLinearGradient(0, H * .62, 0, H); fg.addColorStop(0, '#2a2226'); fg.addColorStop(1, '#5a4a40'); g.fillStyle = fg; g.beginPath(); g.moveTo(-50, H); g.lineTo(-50, H * .78); g.quadraticCurveTo(cx, H * .58, W + 50, H * .78); g.lineTo(W + 50, H); g.fill();
    const r = rng(411); for (let i = 0; i < 40; i++) { const x = r() * W, y = H * .72 + r() * H * .28, s2 = (y - H * .6) / H * 90; g.fillStyle = `rgba(${40 + r() * 30},${32 + r() * 24},${30 + r() * 20},1)`; g.beginPath(); g.ellipse(x, y, s2, s2 * .45, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,190,120,.12)'; g.beginPath(); g.ellipse(x - s2 * .2, y - s2 * .15, s2 * .5, s2 * .2, 0, 0, 7); g.fill(); }
    g.restore(); }
  // освещение огнём: всё за пределами круга тонет во тьме
  function fireLight(x, y, R, t, k = 1, e = 0) { const fl = 1 + .06 * Math.sin(t * 13) + .04 * Math.sin(t * 31);
    g.save(); g.globalCompositeOperation = 'multiply'; const lg = g.createRadialGradient(x, y, R * .1, x, y, R * fl); lg.addColorStop(0, 'rgb(255,226,180)'); lg.addColorStop(.45, 'rgb(190,120,70)'); lg.addColorStop(1, `rgb(${Math.round(18 / k + e * 110)},${Math.round(12 / k + e * 80)},${Math.round(16 / k + e * 70)})`); g.fillStyle = lg; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, x, y, R * .8, '#ff9a40', .6); g.restore(); }
  const temaScreen = (X, Y, px, p, L) => { const k = px / 1400 * (1400 / 1.68 / 1400) * 1.68, c = p.old ? oldSprite(p) : temaSprite(p), kk = px / 1400; litSprite(g, X - 300 * kk, Y - FOOT * kk, 600 * kk, 1400 * kk, q => q.drawImage(c, X - 300 * kk, Y - FOOT * kk, 600 * kk, 1400 * kk), K.lit(L)); return kk; };
  const LC = (o = {}) => Object.assign({ dir: [0, -1], rim: '#ffb060', rimK: 1.1, rimW: 7, amb: '#3a2a30', ambK: .3, bounce: '#5a3020', bounceK: .3, shadow: '#140c10', shadowK: .4, litK: .2 }, o);
  // 2–4. внутри: Тёма с горящей веткой; пещера «выдыхает» — пламя ложится набок
  SHOTS.inside = (u, d, t, li) => { const n = li + 1, ex = EP >= 4 ? wordT(3, 'выдохнул') : 1e9;
    const gust = clamp((t - ex) / .5) * (1 - clamp((t - ex - 3.2) / 1.5)), lean = -gust * .9;
    caveInterior(t, 1.05 + u * .01, W * .52);
    // тёплый воздух из глубины: полосы пыли летят к камере
    if (gust > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const r = rng(421); for (let i = 0; i < 60; i++) { const ph = ((t - ex) * .8 + r()) % 1, a = r() * 6.28, rr = ph * ph * 900; g.fillStyle = `rgba(255,220,170,${.5 * gust * ph})`; g.fillRect(W * .52 + Math.cos(a) * rr, H * .46 + Math.sin(a) * rr * .8, 2 + ph * 4, 2 + ph * 4); } g.restore(); }
    const X = W * .5, Y = H * 1.02, px = 1500, kk = temaScreen(X, Y, px, { view: 'front', pose: 'stand', torch: 'branch', eyes: n === 3 && gust > .2 ? 'wide' : 'dot', mouth: n === 4 && t < wordT(4, 'вспомнил') ? 'o' : 'line' }, LC());
    const hx = X - 300 * kk + 584 * kk, hy = Y - FOOT * kk + 598 * kk;
    fireLight(hx, hy, 900 + Math.sin(t * 7) * 20, t, 1);
    flame(g, hx, hy, 190, t, lean);
    return { sun: [hx / W, hy / H], rays: 0, bloom: .7, grade: 'eve', dof: [.6, .1] }; };
  // 5–6. лагерь в глубине: лежанка из папоротника, ржавая банка, выгоревший рюкзак
  const CAMP = lazy('camp4', () => { const c = canvas(W, H), q = c.getContext('2d'), r = rng(431);
    // лежанка
    const P = { trunk: '#5a4630', dark: '#3a4a2a', leaf: '#6a7a40', lit: '#c8b878' };
    q.fillStyle = '#2a2018'; q.beginPath(); q.ellipse(380, 1430, 360, 90, -.05, 0, 7); q.fill();
    for (let i = 0; i < 26; i++) { const x = 80 + r() * 600, y = 1400 + r() * 60; frond(q, x, y, -1.57 + (r() - .5) * 2.4, 150 + r() * 110, 6, P, r); }
    // банка
    q.save(); q.translate(760, 1500); q.rotate(.12); const bg = q.createLinearGradient(-50, 0, 50, 0); bg.addColorStop(0, '#5a3020'); bg.addColorStop(.4, '#a0603a'); bg.addColorStop(1, '#3a2014'); q.fillStyle = bg; q.fillRect(-50, -120, 100, 120); q.fillStyle = '#7a4a2a'; q.beginPath(); q.ellipse(0, -120, 50, 14, 0, 0, 7); q.fill(); q.fillStyle = 'rgba(30,14,8,.6)'; for (let i = 0; i < 14; i++) { q.beginPath(); q.arc((r() - .5) * 80, -r() * 110, 4 + r() * 8, 0, 7); q.fill(); } q.restore();
    return c; });
  function backpack(q, x, y, s, fade) {   // оранжевый рюкзак; fade 0..1 — выгорание
    const col = rgb(mix('#e8742a', '#e8d8b8', fade)), dk = rgb(mix('#a04a18', '#b8a688', fade));
    q.save(); q.translate(x, y); q.scale(s, s); q.lineJoin = 'round';
    q.fillStyle = col; q.beginPath(); q.moveTo(-120, 0); q.quadraticCurveTo(-140, -260, -90, -320); q.quadraticCurveTo(0, -370, 90, -320); q.quadraticCurveTo(140, -260, 120, 0); q.closePath(); q.fill(); q.lineWidth = 10; q.strokeStyle = '#140c08'; q.stroke();
    q.fillStyle = dk; q.beginPath(); q.moveTo(-90, -20); q.lineTo(-95, -150); q.quadraticCurveTo(0, -175, 95, -150); q.lineTo(90, -20); q.closePath(); q.fill(); q.stroke();
    q.strokeStyle = '#140c08'; q.lineWidth = 7; q.beginPath(); q.moveTo(-80, -250); q.quadraticCurveTo(0, -280, 80, -250); q.stroke();
    q.fillStyle = '#d8d0c0'; q.fillRect(-14, -262, 28, 16);
    q.strokeStyle = dk; q.lineWidth = 22; q.beginPath(); q.moveTo(-40, -340); q.quadraticCurveTo(0, -400, 40, -340); q.stroke();
    q.fillStyle = 'rgba(255,255,255,.12)'; q.beginPath(); q.ellipse(-60, -230, 30, 70, .2, 0, 7); q.fill();
    // заплатки и потёртости
    q.fillStyle = rgb(mix('#5a7a9a', '#c8c8c0', fade * .7)); q.fillRect(30, -120, 60, 50); q.strokeStyle = '#140c08'; q.lineWidth = 5; q.setLineDash([10, 8]); q.strokeRect(30, -120, 60, 50); q.setLineDash([]);
    q.restore(); }
  SHOTS.camp = (u, d, t, li) => { const n = li + 1, k = n === 6 ? ease(clamp((t - LN(6).start) / 2.5)) : 0, z = lerp(1.0, 1.7, k);
    g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-lerp(W / 2, 560, k), -lerp(H / 2, 1330, k));
    caveInterior(t, 1.1, W * .35); g.drawImage(CAMP(), 0, 0);
    backpack(g, 560, 1520, 1.0, .85);
    // огонь — Тёма держит ветку слева за кадром
    g.restore();
    fireLight(lerp(140, -100, k), lerp(1150, 1250, k), 1500 + k * 400, t, 1, .25);
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, -40, 1150, 500, '#ff8a30', .3 + .05 * Math.sin(t * 13)); g.restore();
    // рука Тёмы с веткой у края кадра
    if (n === 5) { g.save(); g.fillStyle = '#3a2418'; g.strokeStyle = '#0b0d14'; g.lineWidth = 8; g.beginPath(); g.moveTo(-40, 1400); g.lineTo(130, 1150); g.lineTo(150, 1165); g.lineTo(-10, 1420); g.closePath(); g.fill(); g.stroke(); g.restore(); flame(g, 140, 1150, 140, t, 0); }
    motes(g, t, 30, [0, 600, W, 1000], '#ffd0a0', 433, 2);
    return { sun: [.05, .6], rays: 0, bloom: .6, grade: 'eve', dof: [.55, .15] }; };
  // 7–10. тетрадь: рукописные страницы при свете огня
  const BOOK_PAGES = [
    ['День 1', 'Мне 15. И я единственный', 'человек на Земле.', '', 'Телефон: 5%. Не включать.', 'Стадо трицератопсов —', 'не трогают. Рекс — к реке', 'не подходить.'],
    ['День 112', 'Сегодня опять видел своё', 'отражение и не узнал.', 'Нашёл пещеру. Тут тепло.', '', 'Папа так и не ответил.', 'Пишу ему всё равно.', 'Каждую ночь.'],
    ['День 340', 'Сегодня он войдёт в пещеру.', 'Я помню этот день.', '', 'Не пугайся, Тёма.', 'Я тебя ждал.', '', '         — Т.'],
  ];
  function page(q, x, y, w, h, lines, o = {}) {
    q.save(); q.translate(x, y); q.rotate(o.rot || 0);
    q.fillStyle = rgb(mix('#f2e6c8', '#c8b088', o.age || 0)); q.fillRect(0, 0, w, h);
    q.strokeStyle = 'rgba(90,120,170,.35)'; q.lineWidth = 2; for (let yy = h * .12; yy < h; yy += h * .075) { q.beginPath(); q.moveTo(0, yy); q.lineTo(w, yy); q.stroke(); }
    q.strokeStyle = 'rgba(200,80,80,.45)'; q.beginPath(); q.moveTo(w * .1, 0); q.lineTo(w * .1, h); q.stroke();
    const r = rng(o.seed || 1); for (let i = 0; i < 30; i++) { q.fillStyle = `rgba(110,80,40,${r() * .12})`; q.beginPath(); q.arc(r() * w, r() * h, 10 + r() * 60, 0, 7); q.fill(); }
    q.fillStyle = 'rgba(30,30,60,.92)'; q.textBaseline = 'alphabetic';
    const show = o.reveal ?? 1; let chars = 0, total = lines.join('').length;
    lines.forEach((ln, i) => { const fs = i === 0 ? h * .07 : h * .05; q.font = `600 ${fs}px Hand, cursive`; const lim = Math.max(0, Math.round(show * total) - chars); q.fillText(ln.slice(0, lim), w * .13, h * .105 + i * h * .075 + (i ? h * .02 : 0)); chars += ln.length; });
    if (o.circle) { q.strokeStyle = 'rgba(200,40,40,.85)'; q.lineWidth = 6; q.beginPath(); q.ellipse(w * .45, h * .18, w * .38, h * .06, -.04, 0, 6.28 * o.circle); q.stroke(); }
    q.restore(); }
  SHOTS.book = (u, d, t, li) => { const n = li + 1;
    g.fillStyle = '#120c0c'; g.fillRect(0, 0, W, H);
    // какую страницу показываем
    let pg = 0, flip = 0; if (n === 10) { const a = wordT(10, 'листал'), b = wordT(10, 'последней'); flip = clamp((t - a) / (b - a)); pg = flip < .5 ? 1 : 2; }
    const z = n === 9 ? 1.12 + (t - LN(9).start) * .03 : 1.0 + u * .004, cxp = n === 9 ? 560 : 540;
    g.save(); g.translate(W / 2, H * .5); g.scale(z, z); g.translate(-cxp, -H * .5);
    // тетрадь: обложка и разворот
    g.fillStyle = '#2a4a6a'; g.fillRect(70, 380, 940, 1180); g.strokeStyle = '#0b0d14'; g.lineWidth = 10; g.strokeRect(70, 380, 940, 1180);
    const age = pg === 2 ? .55 : pg === 1 ? .35 : .15, first = n === 7 ? clamp((t - wordT(7, 'открыл')) / .9) : 1;
    page(g, 110, 410, 860, 1120, BOOK_PAGES[pg], { age, seed: 441 + pg, rot: -.01, reveal: n === 8 ? clamp((t - LN(8).start) / (LN(8).end - LN(8).start - .3)) : n === 7 ? 0 : pg === 2 ? clamp((t - wordT(10, 'последней')) / 4) : 1 });
    // перелистывание: полупрозрачные мелькающие страницы
    if (n === 10 && flip > 0 && flip < 1) { for (let i = 0; i < 4; i++) { const ph = (flip * 9 + i / 4) % 1; g.save(); g.translate(110, 410); g.transform(Math.cos(ph * Math.PI), 0, 0, 1, 0, 0); g.globalAlpha = .9 * Math.sin(ph * Math.PI); g.fillStyle = '#e8dcbc'; g.fillRect(0, 0, 860, 1120); g.restore(); } }
    // обложка закрывается/открывается (реплика 7)
    if (first < 1) { g.save(); g.translate(70, 380); g.transform(Math.cos(first * Math.PI), 0, 0, 1, 0, 0); g.fillStyle = '#2a4a6a'; g.fillRect(0, 0, 940, 1180); g.strokeStyle = '#0b0d14'; g.lineWidth = 10; g.strokeRect(0, 0, 940, 1180);
      if (first < .5) { g.fillStyle = 'rgba(240,230,210,.9)'; g.fillRect(260, 220, 420, 140); g.fillStyle = '#20204a'; g.font = '600 84px Hand, cursive'; g.fillText('Дневник', 330, 320); } g.restore(); }
    g.restore();
    // пальцы на краю, свет огня
    fireLight(W * .3, H * .75, 1700, t, 1, .45);
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W * .05, H * .95, 600, '#ff8a30', .25 + .04 * Math.sin(t * 11)); g.restore();
    if (n === 9) { g.save(); g.globalCompositeOperation = 'multiply'; const vg = g.createRadialGradient(W / 2, H * .45, 200, W / 2, H * .45, 900); vg.addColorStop(0, '#fff'); vg.addColorStop(1, '#3a2a2a'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore(); }
    return { sun: [.1, .9], rays: 0, bloom: .45, grade: 'eve', dof: [.5, .2] }; };
  // 11–13. вход в пещеру против света: силуэт бородатого человека
  SHOTS.sil = (u, d, t, li) => { const n = li + 1, step = n === 12 ? ease(clamp((t - wordT(12, 'шагнул')) / 1.5)) : n === 13 ? 1 : 0, cover = n === 11 ? ease(clamp((t - wordT(11, 'закрыла')) / 1.0)) : 1;
    caveInterior(t, 1.0, W / 2);
    // вход: яркий утренний свет вместо темноты в центре
    const ex = W / 2, ey = H * .5; g.save(); const lg = g.createRadialGradient(ex, ey, 40, ex, ey, 560); lg.addColorStop(0, '#fff6e0'); lg.addColorStop(.5, '#ffd8a0'); lg.addColorStop(1, 'rgba(255,190,120,0)'); g.fillStyle = lg; g.beginPath(); g.ellipse(ex, ey, 430, 600, 0, 0, 7); g.fill(); g.restore();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, ex, ey, 900, '#ffc888', .35); g.restore();
    // силуэт: высокий, бородатый, в капюшоне — растёт по мере шага
    const sc = lerp(.85, 1.25, step) * (n === 13 ? 1 + (t - LN(13).start) * .01 : 1), sy = ey + 520 * sc, alpha = cover;
    g.save(); g.globalAlpha = alpha; g.translate(ex + Math.sin(t * .7) * 4, sy); g.scale(sc, sc);
    g.fillStyle = '#0c0808'; g.beginPath();
    g.moveTo(-70, 0); g.lineTo(-60, -380); g.quadraticCurveTo(-130, -420, -150, -640); g.quadraticCurveTo(-140, -760, -70, -800);
    g.quadraticCurveTo(-90, -930, 0, -960); g.quadraticCurveTo(90, -930, 75, -800); g.quadraticCurveTo(140, -760, 150, -640); g.quadraticCurveTo(130, -420, 60, -380); g.lineTo(70, 0); g.lineTo(18, 0); g.lineTo(0, -300); g.lineTo(-18, 0); g.closePath(); g.fill();
    // борода
    g.beginPath(); g.moveTo(-60, -830); g.quadraticCurveTo(-70, -720, 0, -690); g.quadraticCurveTo(70, -720, 60, -830); g.fill();
    // кромка света
    g.strokeStyle = 'rgba(255,220,170,.7)'; g.lineWidth = 5; g.beginPath(); g.moveTo(-150, -640); g.quadraticCurveTo(-140, -760, -70, -800); g.quadraticCurveTo(-90, -930, 0, -960); g.stroke();
    // волосы-бахрома худи
    g.restore();
    // пыль в луче от входа
    motes(g, t, 50, [ex - 400, ey - 500, 800, 1100], '#ffe8c0', 451, 2);
    // Тёма спиной у камеры, свет ветки снизу слева
    temaScreen(W * .2, H + 330, 1500, { view: 'back', pose: 'stand', torch: 'branch' }, LC({ dir: [1, -.6], rim: '#ffe0b0', rimK: 1.5 }));
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W * .02, H * .78, 500, '#ff8a30', .3); g.restore();
    return { sun: [.5, .5], rays: .7 * cover, bloom: .7, grade: 'eve' }; };
  SHOTS.cavego = (u, d, t, li) => SHOTS.cave(u, d, t, li);
  // ======================= СЕРИЯ 5: взрослый я =======================
  // костёр в центре: слева стоит Тёма, справа сидит взрослый Тёма; свет снизу, тени по стенам
  const FIRE_X = W * .5, FIRE_Y = H * .82;
  function campfire(t, x, y, s) { g.save(); g.fillStyle = '#2a1a12'; for (let i = 0; i < 5; i++) { g.save(); g.translate(x, y); g.rotate(-1.2 + i * .6); g.fillRect(-s * .9, -s * .07, s * 1.8, s * .14); g.restore(); }
    g.fillStyle = '#4a4040'; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28; g.beginPath(); g.ellipse(x + Math.cos(a) * s, y + Math.sin(a) * s * .3 + s * .05, s * .18, s * .12, 0, 0, 7); g.fill(); } g.restore();
    flame(g, x, y, s * 1.4, t, Math.sin(t * .7) * .1); flame(g, x - s * .3, y + 4, s * .9, t + 1.3, -.1); flame(g, x + s * .32, y + 4, s * .8, t + 2.1, .12); }
  const TOSS5 = EP === 5 ? wordT(2, 'подброс') : 1e9;
  SHOTS.fire = (u, d, t, li) => { const n = li + 1, talkOld = n === 2 && K.talkAt(t, wordT(2, 'мне') - .1, LN(2).end), talkMe = (n === 1 && K.talkAt(t, wordT(1, 'кто') - .1, LN(1).end)) || (n === 4 && K.talkAt(t, LN(4).start, wordT(4, 'спросил') - .1));
    const app = n === 1 ? ease(clamp((t - LN(1).start - .3) / 2.2)) : 1;
    caveInterior(t, 1.05 + u * .008, W * .5);
    const seated = n >= 2 && !(n === 2 && t < wordT(2, 'сел') + .2); temaScreen(W * .74, seated ? H * .95 : H * .99, 1700, { pose: seated ? 'sit' : 'stand', old: 1, eyes: 'dot', mouth: talkOld ? 'o' : 'line' }, LC({ dir: [-1, -.4], rim: '#ffb060', rimK: 1.4 }));
    temaScreen(lerp(W * .1, W * .27, app), H * .97 + (1 - app) * 40, lerp(1250, 1350, app), { view: 'front', pose: app < 1 ? 'walk' : 'stand', phase: t * 5, eyes: n === 3 ? 'wide' : 'dot', mouth: talkMe ? 'o' : 'line', torch: 'branch' }, LC({ dir: [1, -.4], rim: '#ffc070', rimK: 1.4 }));
    campfire(t, FIRE_X, FIRE_Y, 120);
    // ветка летит в огонь, искры
    const tk = clamp((t - TOSS5) / .6); if (n === 2 && tk > 0 && tk < 1) { const x = lerp(W * .66, FIRE_X, tk), y = lerp(H * .72, FIRE_Y, tk) - Math.sin(tk * 3.14) * 160; g.save(); g.translate(x, y); g.rotate(tk * 4); g.fillStyle = '#5a3a22'; g.fillRect(-60, -8, 120, 16); g.restore(); }
    const sp = n === 2 ? clamp(1 - (t - TOSS5 - .6) / 1.5) : 0; if (sp > 0 && t > TOSS5 + .6) { g.save(); g.globalCompositeOperation = 'lighter'; const r = rng(Math.floor(t * 20)); for (let i = 0; i < 30; i++) glowDot(g, FIRE_X + (r() - .5) * 200, FIRE_Y - r() * 500 * (1 - sp * .5), 6, '#ffb040', .9 * sp); g.restore(); }
    fireLight(FIRE_X, FIRE_Y - 80, 1150 + Math.sin(t * 7) * 30, t, 1, .12);
    // тени на стене от огня
    g.save(); g.globalAlpha = .2; g.fillStyle = '#000'; g.beginPath(); g.ellipse(W * .85 + Math.sin(t * 7) * 8, H * .35, 160, 380, .1, 0, 7); g.fill(); g.restore();
    motes(g, t, 40, [W * .2, H * .3, W * .6, H * .5], '#ffc080', 501, 2);
    return { sun: [.5, .78], rays: 0, bloom: .7, grade: 'eve', dof: [.5, .12] }; };
  SHOTS.oldclose = (u, d, t, li) => { const n = li + 1, cold = li === -OFF && OFF;
    const talk = cold ? K.talkAt(t, wordT(-1, 'не') - .1, TL.lines[0].end) : n === 5 ? K.talkAt(t, LN(5).start, LN(5).end) : n === 8 ? K.talkAt(t, wordT(8, 'отдай') - .1, LN(8).end) : false;
    caveInterior(t, 1.25, W * .3);
    const look = n === 8 && t < wordT(8, 'потом') ? 'look' : 'dot';
    temaScreen(W * .5, H * 1.5, 2900, { pose: 'stand', old: 1, eyes: look, mouth: talk ? 'o' : 'line' }, LC({ dir: [0, 1], rim: '#ffb060', rimK: 1.5, litK: .3 }));
    fireLight(W * .45, H * .82, 1500 + Math.sin(t * 7) * 30, t, 1, .18);
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W * .5, H * 1.05, 700, '#ff8a30', .3 + .05 * Math.sin(t * 13)); g.restore();
    if (n === 8 && t > wordT(8, 'телефон') && t < wordT(8, 'потом')) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W * .2, H * .9, 500, '#8ab8ff', .3); g.restore(); }
    motes(g, t, 30, [0, H * .2, W, H * .6], '#ffc080', 502, 2);
    return { sun: [.5, 1.1], rays: 0, bloom: .6, grade: 'eve', dof: [.5, .1] }; };
  // телефон вибрирует в руке
  const BUZZ5 = EP === 5 ? wordT(6, 'завибрир') : 1e9;
  SHOTS.buzz = (u, d, t, li) => { const j = t > BUZZ5 ? Math.max(0, Math.sin((t - BUZZ5) * 60)) * Math.exp(-((t - BUZZ5) % 1.2) * 3) : 0;
    caveInterior(t, 1.3, W * .6); g.save(); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 0, W, H); g.restore();
    const on = t > BUZZ5 ? 1 : .15, X = W * .5 + j * 12, Y = H * .55;
    g.save(); g.translate(X, Y); g.rotate(-.08 + j * .03);
    g.fillStyle = '#c99a7a'; g.beginPath(); g.ellipse(-30, 330, 260, 200, 0, 0, 7); g.fill(); g.strokeStyle = '#0b0d14'; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#16161c'; g.beginPath(); g.roundRect(-190, -380, 380, 720, 50); g.fill(); g.stroke();
    const sc = g.createLinearGradient(0, -340, 0, 300); sc.addColorStop(0, `rgba(40,70,140,${on})`); sc.addColorStop(1, `rgba(20,30,70,${on})`); g.fillStyle = sc; g.beginPath(); g.roundRect(-165, -350, 330, 660, 34); g.fill();
    if (on > .5) { g.fillStyle = '#fff'; g.font = '600 70px Osw'; g.textAlign = 'center'; g.fillText('04:31', 0, -220); g.font = '600 30px Osw'; g.fillStyle = '#ff6a5a'; g.fillText('5%', 0, -160);
      g.fillStyle = 'rgba(255,255,255,.92)'; g.beginPath(); g.roundRect(-140, -60, 280, 120, 24); g.fill(); g.fillStyle = '#16161c'; g.font = '600 34px Osw'; g.fillText('Папа', 0, -12); g.font = '600 26px Osw'; g.fillStyle = '#555'; g.fillText('1 новое сообщение', 0, 32); }
    g.fillStyle = '#c99a7a'; g.beginPath(); g.ellipse(200, 120, 70, 150, -.3, 0, 7); g.fill(); g.strokeStyle = '#0b0d14'; g.lineWidth = 9; g.stroke();
    g.restore();
    if (on > .5) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, X, Y, 700, '#8ab8ff', .35); g.restore(); }
    fireLight(W * .1, H * .9, 1500, t, 1, .3);
    return { sun: [.5, .5], rays: 0, bloom: .7, grade: 'eve', dof: [.5, .1] }; };
  SHOTS.cold = (u, d, t, li) => SHOTS.oldclose(u, d, t, li);
  SHOTS.recap = (u, d, t, li) => { const fx = SHOTS.book(u, d, t, 10);
    g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsl(0,0%,50%)'; g.globalAlpha = .75; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = '#a07850'; g.globalAlpha = .35; g.fillRect(0, 0, W, H); g.restore();
    return Object.assign({}, fx, { grade: 'past' }); };
  if (EP >= 5) SHOTS.choicebg = (u, d, t) => SHOTS.fire(u * .2, d, t, 5);
  else if (EP >= 4) SHOTS.choicebg = (u, d, t) => SHOTS.sil(u * .3, d, LN(13).end, 12);
  else if (EP >= 3) SHOTS.choicebg = (u, d, t) => SHOTS.cave(u * .5, d, t, 9);
  else if (EP < 3) SHOTS.choicebg = (() => {
    const get = lazy('choicebg', () => { const st = Stage({ x: 0, y: 1.15, z: 0, F: 1400, tilt: -150 }); riverPlace(st, TOD.dusk, { seed: 23, sand: '#7a5048', sandFar: '#8a5a4a', wet: '#3a2a30', mud: '#3a2a2a', mud2: '#2a1e20', deep: '#2a2040', sunPath: 1 }); return st; });
    return (u, d, t) => { const st = get(), P = TOD.dusk, list = [];
      herdDrinking(st, t, P, list, L_(P, { rimW: 3, rimK: 1.2 }));
      list.push({ d: 2.5, fn: () => tema(st, -.42, 0, 2.5, { view: 'back' }, L_(P, { rimK: 1.3 }), { shadow: { squash: .3, skew: .6, k: .35, blur: 4 } }) });
      st.draw(g, { z: u * .05 }, list);
      sparkles(t, 160, [0, 830, W, 420], 51);
      motes(g, t, 40, [0, 500, W, 900], '#ffd890', 52, 2);   // светлячки
      return { sun: st.sun, rays: .8, bloom: .6, grade: 'dusk' }; };
  })();

  return {
    list: Object.keys(SHOTS), has: n => n in SHOTS,
    draw(name, info) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none';
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      K.setNow(info.t); const cur = EP >= 3 && info.cur !== undefined ? info.cur : info.li;
      const fx = SHOTS[name](info.u, info.dur, info.t, cur - OFF) || {};
      return K.ALIVE || K.JUICY ? K.finish(out, fx, info.t, cur) : { canvas: out, fx };
    }
  };
}
