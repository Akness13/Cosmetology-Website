// «Мама дома», серия 7+: рисованный 2D-мир — ночной зимний город, панельные девятиэтажки, крыша.
import { W, H, clamp, lerp, sst, ease, rng, canvas, mix, rgb, shade, noise2, Stage, litSprite, contact,
  Puppet, snowfall, breath, glowDot, Ground7 } from './paint2d.js';
import { drawHero, drawCreature, drawRealMom, drawCoat } from './chars.js';

export function buildMama2D(TL) {
  const OFF = TL.line_offset || 0, LN = n => TL.lines[n - 1 + OFF], EP = TL.number || 7;
  const ALIVE = !!TL.env, JUICY = !!TL.juicy; let NOW = 0;   // «живые» персонажи: моргание, дыхание, рот по громкости голоса
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const out = canvas(W, H), g = out.getContext('2d');
  const hero = Puppet(drawHero, 600, 1400, 1.5, 1352), mom = Puppet(drawRealMom, 600, 1400, 1.68, 1362), it = Puppet(drawCreature, 600, 1400, 1.82, 1355);
  if (ALIVE) for (const [P, seed] of [[hero, 1.3], [mom, 2.9]]) {
    const d0 = P.draw.bind(P), s0 = P.screen.bind(P), per = 3.1 + seed * .4;
    const live = p => { if (!p) return p; if (p.eyes !== 'shut' && ((NOW + seed * 1.7) % per) < .12) p = Object.assign({}, p, { eyes: 'shut' });
      if (JUICY) { p = Object.assign({ shine: 1 }, p); if (p.mouth === 'o') { const e = envAt(NOW); p.open = e > .75 ? 1 : e > .5 ? .7 : .4; } }
      return p; };
    const lit = L => JUICY && L ? Object.assign({}, L, { cel: 1, rimK: (L.rimK ?? .7) * 1.35, rimW: (L.rimW ?? 6) + 2, shadow: '#16284a', shadowK: Math.max(.3, L.shadowK ?? .3) }) : L;
    const sway = () => Math.sin(NOW * 1.25 + seed) * .009 + Math.sin(NOW * .53 + seed * 3) * .005;
    P.draw = (g_, st, x, y, d, p, L, opt = {}) => d0(g_, st, x, y, d, live(p), lit(L), Object.assign({}, opt, { rot: (opt.rot || 0) + sway() }));
    P.screen = (g_, X, Y, px, p, L, opt = {}) => s0(g_, X, Y, px, live(p), lit(L), Object.assign({}, opt, { rot: (opt.rot || 0) + sway() }));
  }
  const envAt = t => ALIVE ? (TL.env[Math.max(0, Math.min(TL.env.length - 1, Math.round(t * 30)))] || 0) : 0;
  const N = { zen: '#03050d', mid: '#0d1630', hor: '#2b2846', glow: '#6a4048', moon: '#f4f1e4', snow: '#cad6ea', snowSh: '#5a6a8e', snowDeep: '#26304a',
    panel: '#454a58', panel2: '#3a3f4c', seam: '#2a2e38', warm: '#ffc874', warm2: '#e0803a', tv: '#7aa0ff' };
  const LM = (o = {}) => Object.assign({ dir: [1, -1], rim: '#cfe0ff', rimK: .7, rimW: 6, amb: '#24345e', ambK: .3, bounce: '#7a8cb0', bounceK: .2, shadow: '#0a0e1c', shadowK: .4, litK: .05 }, o);
  const SHOTS = {}, cache = {}; const lazy = (n, b) => () => cache[n] || (cache[n] = b());
  // ---------- живопись ----------
  function nightSky(q, w, h, horV, o = {}) {
    const gr = q.createLinearGradient(0, 0, 0, h * horV); gr.addColorStop(0, N.zen); gr.addColorStop(.6, N.mid); gr.addColorStop(.9, N.hor); gr.addColorStop(1, N.glow);
    q.fillStyle = gr; q.fillRect(0, 0, w, h); q.fillStyle = N.glow; q.fillRect(0, h * horV, w, h);
    const r = rng(o.seed || 3);
    for (let i = 0; i < 420; i++) { const x = r() * w, y = r() * h * horV * .85, s = r() < .06 ? 1.8 : .8; q.fillStyle = `rgba(220,228,255,${.25 + r() * .6})`; q.fillRect(x, y, s, s); }
    // облака-дымка, подсвеченные городом снизу
    for (let i = 0; i < 14; i++) { const x = r() * w, y = h * horV * (.3 + r() * .55), rw = w * (.2 + r() * .4), rh = rw * .08; const cg = q.createRadialGradient(x, y, 0, x, y, rw);
      cg.addColorStop(0, `rgba(90,80,110,${.18 + r() * .15})`); cg.addColorStop(1, 'rgba(90,80,110,0)'); q.save(); q.translate(x, y); q.scale(1, rh / rw); q.translate(-x, -y); q.fillStyle = cg; q.beginPath(); q.arc(x, y, rw, 0, 7); q.fill(); q.restore(); }
    if (o.moon) { const [mx, my, mr] = o.moon; for (const [rr, a] of [[mr * 9, .12], [mr * 4, .18], [mr * 1.8, .35]]) glowDot(q, mx, my, rr, '#c8d4ff', a);
      q.fillStyle = N.moon; q.beginPath(); q.arc(mx, my, mr, 0, 7); q.fill(); q.fillStyle = 'rgba(180,180,170,.35)'; for (const [dx, dy, s] of [[-.3, -.2, .25], [.25, .15, .18], [.05, .4, .12], [-.1, .1, .1]]) { q.beginPath(); q.arc(mx + dx * mr, my + dy * mr, s * mr, 0, 7); q.fill(); } }
  }
  // окно панельного дома; kind: 0 тёмное, 1 тёплый свет, 2 синий телевизор
  function win(q, x, y, w, h, kind, r, snow = 1) {
    if (kind === 0) { const gr = q.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#26304a'); gr.addColorStop(1, '#0c111e'); q.fillStyle = gr; q.fillRect(x, y, w, h); q.fillStyle = 'rgba(160,180,230,.12)'; q.beginPath(); q.moveTo(x, y + h * .6); q.lineTo(x + w * .5, y); q.lineTo(x + w * .7, y); q.lineTo(x, y + h); q.fill(); }
    else { const c1 = kind === 1 ? (r() < .5 ? '#ffd88e' : '#ffc070') : '#8fb0ff', c2 = kind === 1 ? '#d8742e' : '#3a58b8'; const gr = q.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, c1); gr.addColorStop(1, c2); q.fillStyle = gr; q.fillRect(x, y, w, h);
      if (kind === 1) { q.fillStyle = `rgba(${r() < .5 ? '150,60,40' : '90,60,90'},.45)`; q.fillRect(x, y, w * (.15 + r() * .2), h); q.fillRect(x + w * (.75 - r() * .15), y, w * .35, h); if (r() < .18) { q.fillStyle = 'rgba(40,20,20,.55)'; q.beginPath(); q.ellipse(x + w * .5, y + h * .55, w * .12, h * .2, 0, 0, 7); q.fill(); q.fillRect(x + w * .38, y + h * .7, w * .24, h * .3); } }
      if (r() < .3) { q.fillStyle = 'rgba(40,60,30,.6)'; q.beginPath(); q.ellipse(x + w * .3, y + h * .9, w * .14, h * .12, 0, Math.PI, 0); q.fill(); } }
    q.strokeStyle = 'rgba(200,205,215,.55)'; q.lineWidth = Math.max(1, w * .05); q.strokeRect(x, y, w, h); q.beginPath(); q.moveTo(x + w * .5, y); q.lineTo(x + w * .5, y + h); q.moveTo(x, y + h * .3); q.lineTo(x + w * .5, y + h * .3); q.stroke();
    if (snow) { q.fillStyle = N.snow; q.beginPath(); q.ellipse(x + w / 2, y + h + h * .02, w * .58, h * .06, 0, Math.PI, 0); q.fill(); }
  }
  // фасад девятиэтажки: x,y — левый верх (верх парапета), w×h пикселей; возвращает окна
  function facade(q, x, y, w, h, o = {}) {
    const r = rng(o.seed || 1), fl = o.floors || 9, cols = o.cols || 8, fh = h / (fl + .25), cw = w / cols, wins = [];
    const gr = q.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, rgb(o.col || N.panel)); gr.addColorStop(1, rgb(shade(o.col || N.panel, -.25))); q.fillStyle = gr; q.fillRect(x, y, w, h);
    q.strokeStyle = rgb(N.seam, .9); q.lineWidth = Math.max(1, cw * .025);
    for (let f = 0; f <= fl; f++) { q.beginPath(); q.moveTo(x, y + fh * .25 + f * fh); q.lineTo(x + w, y + fh * .25 + f * fh); q.stroke(); }
    for (let c = 0; c <= cols; c++) { q.beginPath(); q.moveTo(x + c * cw, y + fh * .25); q.lineTo(x + c * cw, y + h); q.stroke(); }
    for (let i = 0; i < w * h / 900; i++) { q.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '160,170,200'},${r() * .08})`; q.fillRect(x + r() * w, y + r() * h, 2 + r() * 8, 1 + r() * 4); }
    for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) {
      const wx = x + c * cw + cw * .24, wy = y + fh * .25 + f * fh + fh * .22, ww = cw * .52, wh = fh * .52;
      const kind = r() < (o.lit ?? .4) ? (r() < .15 ? 2 : 1) : 0; win(q, wx, wy, ww, wh, kind, r, o.snow ?? 1); wins.push([wx, wy, ww, wh, kind, f, c]);
      if (o.balc && o.balc.includes(c)) { const by = wy + wh * .55, bw = cw * .9; q.fillStyle = rgb(shade(o.col || N.panel, -.4)); q.fillRect(x + c * cw + cw * .05, by, bw, wh * .5 + fh * .1);
        q.strokeStyle = 'rgba(25,28,36,.9)'; q.lineWidth = Math.max(1, cw * .02); for (let k = 0; k <= 8; k++) { q.beginPath(); q.moveTo(x + c * cw + cw * .05 + bw * k / 8, by); q.lineTo(x + c * cw + cw * .05 + bw * k / 8, by + wh * .5); q.stroke(); }
        q.fillStyle = N.snow; q.fillRect(x + c * cw + cw * .04, by - fh * .03, bw + cw * .02, fh * .04); }
    }
    q.fillStyle = rgb(shade(o.col || N.panel, -.3)); q.fillRect(x - w * .01, y, w * 1.02, fh * .25);
    q.fillStyle = N.snow; q.beginPath(); q.moveTo(x - w * .01, y + 2); for (let i = 0; i <= 40; i++) q.lineTo(x - w * .01 + w * 1.02 * i / 40, y - fh * (.05 + r() * .06)); q.lineTo(x + w * 1.01, y + 2); q.fill();
    return wins;
  }
  // город: ряд домов на базовой линии, с окнами, трубами ТЭЦ и телебашней
  function city(q, M, o) {
    const r = rng(o.seed), yb = M.Y(o.base ?? 0); let x = -20;
    while (x < M.w + 20) { const fl = o.fl[0] + Math.floor(r() * (o.fl[1] - o.fl[0])), w = (o.bw || 26) * M.k * (.7 + r() * .9), h = fl * 2.8 * M.k;
      const col = mix(o.col, '#000', r() * .3); q.fillStyle = rgb(col); q.fillRect(x, yb - h, w, h + 400);
      const cols = Math.max(2, Math.round(w / (3 * M.k))), cw = w / cols, fh = 2.8 * M.k;
      for (let f = 0; f < fl; f++) for (let c = 0; c < cols; c++) { if (r() > o.lit) continue; const kk = r() < .12 ? '#9ab4ff' : r() < .5 ? '#ffd078' : '#ffb060'; q.fillStyle = rgb(kk, .5 + r() * .5); q.fillRect(x + c * cw + cw * .3, yb - h + f * fh + fh * .3, Math.max(1, cw * .4), Math.max(1, fh * .4)); }
      q.fillStyle = rgb(N.snow, .7); q.fillRect(x, yb - h - 1, w, Math.max(1.5, M.k * .3));
      x += w + r() * 10 * M.k;
    }
    if (o.haze) { const hz = q.createLinearGradient(0, yb - o.hazeH * M.k, 0, yb); hz.addColorStop(0, rgb(N.glow, 0)); hz.addColorStop(1, rgb(N.glow, o.haze)); q.fillStyle = hz; q.fillRect(0, yb - o.hazeH * M.k, M.w, o.hazeH * M.k + 400); }
  }
  function chimney(q, x, yb, h, wd, t0 = 0) {   // труба ТЭЦ в полоску
    q.fillStyle = '#2a2a36'; q.beginPath(); q.moveTo(x - wd, yb); q.lineTo(x - wd * .6, yb - h); q.lineTo(x + wd * .6, yb - h); q.lineTo(x + wd, yb); q.fill();
    q.fillStyle = 'rgba(160,60,60,.55)'; for (let i = 1; i < 5; i += 2) { const y = yb - h * i / 5; q.fillRect(x - wd * .9 + wd * .4 * i / 5, y, wd * 1.8 - wd * .8 * i / 5, h * .08); }
    const r = rng(9); for (let i = 0; i < 26; i++) { const k = i / 26, px = x + k * h * 1.4 + Math.sin(i) * wd, py = yb - h - k * h * .25 - r() * wd, rr = wd * (1 + k * 4);
      const sg = q.createRadialGradient(px, py, 0, px, py, rr); sg.addColorStop(0, `rgba(160,150,170,${.28 * (1 - k)})`); sg.addColorStop(1, 'rgba(160,150,170,0)'); q.fillStyle = sg; q.fillRect(px - rr, py - rr, rr * 2, rr * 2); }
  }
  function antenna(g, X, Y, s, a = 1) {   // телеантенна «ёлочка»
    g.save(); g.globalAlpha = a; g.strokeStyle = '#151a26'; g.lineCap = 'round'; g.lineWidth = Math.max(1.5, s * .04); g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - s * 3); g.stroke();
    g.lineWidth = Math.max(1, s * .025); for (let i = 0; i < 5; i++) { const y = Y - s * (2.1 + i * .2), w = s * (.6 - i * .08); g.beginPath(); g.moveTo(X - w, y); g.lineTo(X + w, y); g.stroke(); }
    g.strokeStyle = 'rgba(200,215,240,.7)'; g.lineWidth = Math.max(1, s * .015); g.beginPath(); g.moveTo(X - s * .6, Y - s * 2.1 - 2); g.lineTo(X + s * .6, Y - s * 2.1 - 2); g.stroke();
    g.strokeStyle = 'rgba(20,24,34,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X, Y - s * 2.8); g.lineTo(X - s * 1.2, Y + s * .1); g.moveTo(X, Y - s * 2.8); g.lineTo(X + s * 1.1, Y + s * .05); g.stroke(); g.restore();
  }
  function ventBox(g, X, Y, s, seed) {   // вентшахта: кирпичный короб со снежной шапкой
    const r = rng(seed), w = s * 1.1, h = s * .9; g.fillStyle = '#4a3a36'; g.fillRect(X - w / 2, Y - h, w, h);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(X + w * .1, Y - h, w * .4, h); g.strokeStyle = 'rgba(20,14,14,.45)'; g.lineWidth = Math.max(1, s * .01); for (let y = Y - h; y < Y; y += s * .1) { g.beginPath(); g.moveTo(X - w / 2, y); g.lineTo(X + w / 2, y); g.stroke(); }
    g.fillStyle = '#20232e'; g.fillRect(X - w * .3, Y - h * .7, w * .6, h * .25);
    g.fillStyle = N.snow; g.beginPath(); g.moveTo(X - w * .58, Y - h); for (let i = 0; i <= 10; i++) g.lineTo(X - w * .58 + w * 1.16 * i / 10, Y - h - s * (.08 + r() * .08)); g.lineTo(X + w * .58, Y - h + s * .04); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(X - w * .5, Y - h - s * .1, w, s * .03);
  }
  // снег на крыше: текстура для мод-7
  function snowTex(o = {}) {
    const w = 1400, h = 2400, ppm = 100, c = canvas(w, h), q = c.getContext('2d'), r = rng(o.seed || 31), Nz = noise2(32);
    q.fillStyle = N.snow; q.fillRect(0, 0, w, h);
    const im = q.getImageData(0, 0, w, h), D = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, n = Nz.fbm(x / 140, y / 60, 4) - .5, gn = (r() - .5) * 10; D[i] += n * 60 + gn; D[i + 1] += n * 58 + gn; D[i + 2] += n * 40 + gn; }
    q.putImageData(im, 0, 0);
    // искры инея
    for (let i = 0; i < 2500; i++) { q.fillStyle = `rgba(255,255,255,${.4 + r() * .6})`; q.fillRect(r() * w, r() * h, 2, 2); }
    // заструги — полосы надува
    for (let i = 0; i < 160; i++) { const x = r() * w, y = r() * h, L = 60 + r() * 220; q.strokeStyle = `rgba(90,105,140,${.08 + r() * .1})`; q.lineWidth = 3 + r() * 8; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + L / 2, y + (r() - .5) * 30, x + L, y + (r() - .5) * 20); q.stroke(); }
    const X = x => (x + 7) * ppm, Y = z => h - z * ppm;
    const print = (x, z, a, len, wd, deep = .5) => { q.save(); q.translate(X(x), Y(z)); q.rotate(a); q.fillStyle = `rgba(110,128,170,${deep * .7})`; q.beginPath(); q.ellipse(0, 0, wd * ppm, len * ppm, 0, 0, 7); q.fill();
      q.fillStyle = 'rgba(40,52,84,.35)'; q.beginPath(); q.ellipse(wd * ppm * .25, len * ppm * .1, wd * ppm * .7, len * ppm * .85, 0, 0, 7); q.fill(); q.strokeStyle = 'rgba(255,255,255,.6)'; q.lineWidth = 2; q.beginPath(); q.ellipse(0, 0, wd * ppm, len * ppm, 0, 3.4, 5.9); q.stroke(); q.restore(); };
    // наши следы от лестницы и детские — к краю
    for (let i = 0; i < 18; i++) { print(-1.2 + (i % 2) * .25, .5 + i * .55, .1, .14, .06); print(-.4 + (i % 2) * .3, .3 + i * .6, -.05, .16, .07); }
    if (o.kid) for (let i = 0; i < 30; i++) print(o.kid[0] + (i % 2 ? .09 : -.09) + Math.sin(i * .4) * .2, o.kid[1] + i * .38, .05, .09, .04, .6);
    // обочина: сугробы у парапета
    const pg = q.createLinearGradient(0, Y(o.edge || 20) , 0, Y((o.edge || 20) - 1.2)); pg.addColorStop(0, '#f4f8ff'); pg.addColorStop(1, 'rgba(244,248,255,0)'); q.fillStyle = pg; q.fillRect(0, Y(o.edge || 20), w, 1.2 * ppm);
    return Ground7(c, ppm, -7, 24);
  }

  // ---------- SOS фонариком ----------
  // · · ·  — — —  · · · : включён ли фонарик в момент t (окно — реплика 12)
  function sosOn(t) {
    if (EP >= 8) { const L = LN(4), off = wordT(5, 'погас'); if (t >= off) return 0; const k = 1.5, seq = [[0, .2], [.45, .2], [.9, .2], [1.7, .6], [2.6, .6], [3.5, .6], [4.6, .2], [5.2, .2], [5.8, .2]];
      const p = ((t - L.start) % 7.5 + 7.5) % 7.5; for (const [a, d] of seq) if (p >= a * k * .8 && p < (a + d) * k * .8) return 1; return 0; }
    const L = LN(12), t0 = L.start + .05, words = (L.words || []).map(w => w.t);
    const seq = [[0, .16], [.32, .16], [.64, .16], [1.3, .5], [2.0, .5], [2.7, .5], [3.5, .16], [3.82, .16], [4.14, .16]];
    const span = Math.max(3.6, L.end - L.start - .2), k = span / 4.4;
    for (const [a, d] of seq) { const s = t0 + a * k, e = s + d * k; if (t >= s && t < e) return 1; }
    // до и после реплики — «зовёт» повтором каждые 5 с
    if (t < t0 || t > t0 + span) { const p = ((t % 5.2) + 5.2) % 5.2; for (const [a, d] of seq) if (p >= a * .8 && p < a * .8 + d * .8) return 1; }
    return 0;
  }

  // ======== 1. пожарная лестница: фасад в лоб, Тёма и мама лезут вверх, слева — пропасть и город ========
  function momBack(q, p = {}) {   // мама со спины, руки вверх на перекладинах (600×1400)
    const INK = '#0b0d14', ROBE = '#6a8fa8', ROBE2 = '#557a93', HAIR = '#2a1d17', ph = p.phase || 0;
    const ln = (pts, w, c) => { q.beginPath(); q.moveTo(pts[0][0], pts[0][1]); for (const [x, y] of pts.slice(1)) q.lineTo(x, y); q.lineCap = 'round'; q.lineJoin = 'round'; q.lineWidth = w + 10; q.strokeStyle = INK; q.stroke(); q.lineWidth = w; q.strokeStyle = c; q.stroke(); };
    const l1 = Math.sin(ph) * 40, l2 = -l1;
    ln([[262, 1040], [258, 1200 - l1], [258, 1345 - l1]], 16, '#d8cfc8'); ln([[338, 1040], [342, 1200 - l2], [342, 1345 - l2]], 16, '#d8cfc8');
    for (const [x, l] of [[250, l1], [352, l2]]) { q.fillStyle = '#c9a0a8'; q.beginPath(); q.ellipse(x, 1362 - l, 34, 16, 0, 0, 7); q.fill(); q.lineWidth = 7; q.strokeStyle = INK; q.stroke(); }
    const a1 = Math.sin(ph + 1.6) * 40, a2 = -a1;
    ln([[215, 490], [150, 330 - a1], [175, 160 - a1]], 26, ROBE); ln([[385, 490], [450, 330 - a2], [425, 160 - a2]], 26, ROBE);
    const robe = new Path2D(); robe.moveTo(205, 470); robe.bezierCurveTo(190, 650, 175, 860, 168, 1060); robe.lineTo(432, 1060); robe.bezierCurveTo(425, 860, 410, 650, 395, 470); robe.closePath();
    q.fillStyle = ROBE; q.fill(robe); q.save(); q.clip(robe); q.fillStyle = ROBE2; for (let y = 470; y < 1080; y += 46) q.fillRect(150, y, 300, 18); q.fillStyle = 'rgba(0,0,0,.2)'; q.fillRect(320, 440, 160, 700); q.restore();
    q.lineWidth = 11; q.strokeStyle = INK; q.stroke(robe);
    for (const [x, a] of [[175, a1], [425, a2]]) { q.beginPath(); q.arc(x, 150 - a, 26, 0, 7); q.fillStyle = '#e9e6ee'; q.fill(); q.lineWidth = 8; q.stroke(); }
    q.beginPath(); q.ellipse(300, 290, 150, 165, 0, 0, 7); q.fillStyle = HAIR; q.fill(); q.lineWidth = 12; q.stroke();
    q.beginPath(); q.arc(300, 150, 62, 0, 7); q.fill(); q.stroke();
    q.fillStyle = 'rgba(235,245,255,.9)'; for (let i = 0; i < 18; i++) { q.beginPath(); q.arc(170 + i * 15, 200 + Math.abs(Math.sin(i * 1.3)) * 30, 5, 0, 7); q.fill(); }
  }
  const momB = Puppet(momBack, 600, 1400, 1.68, 1362);
  function heroClimb(q, p) {   // Тёма со спины, руки вверх
    drawHero(q, { view: 'back', pose: 'frozen' });
    const INK = '#0b0d14', ph = p.phase || 0, a1 = Math.sin(ph) * 40, a2 = -a1;
    for (const [sx, ex, a] of [[215, 170, a1], [385, 430, a2]]) { q.beginPath(); q.moveTo(sx, 500); q.lineTo((sx + ex) / 2 + (sx < 300 ? -30 : 30), 330 - a); q.lineTo(ex, 170 - a); q.lineCap = 'round'; q.lineJoin = 'round'; q.lineWidth = 46; q.strokeStyle = INK; q.stroke(); q.lineWidth = 34; q.strokeStyle = '#4b505b'; q.stroke();
      q.beginPath(); q.arc(ex, 160 - a, 24, 0, 7); q.fillStyle = '#f1ece1'; q.fill(); q.lineWidth = 8; q.strokeStyle = INK; q.stroke(); }
  }
  const heroC = Puppet(heroClimb, 600, 1400, 1.5, 1352);
  SHOTS.ladder = (() => { const get = lazy('ladder', () => { const cam = { x: -.6, y: 0, z: 0, F: 1400, tilt: 0 }, st = Stage(cam);
      st.plane(9000, (q, M) => nightSky(q, M.w, M.h, .62, { seed: 8, moon: [M.w * .15, M.h * .18, 30 * M.res] }), { res: .5, margin: 1.5 });
      st.plane(1200, (q, M) => city(q, M, { seed: 77, base: -27, fl: [5, 20], col: '#1c2032', lit: .3, bw: 40, haze: .5, hazeH: 30 }), { res: .5, margin: 1.5 });
      st.plane(320, (q, M) => { city(q, M, { seed: 78, base: -27, fl: [8, 12], col: '#262a3e', lit: .4, bw: 28, haze: .3, hazeH: 12 }); chimney(q, M.X(-60), M.Y(-27), 110 * M.k, 4 * M.k); }, { res: .75, margin: 1.5 });
      // торцевая стена с лестницей и колонной балконов
      st.plane(4.2, (q, M) => { const x0 = M.X(-1.25), y0 = M.Y(3);
        const wins = facade(q, x0, y0, 8 * M.k, 30 * M.k, { seed: 83, floors: 9, cols: 3, lit: .5, balc: [1, 2] });
        const gr = q.createLinearGradient(x0, 0, x0 + 8 * M.k, 0); gr.addColorStop(0, 'rgba(160,180,230,.18)'); gr.addColorStop(.25, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(x0, y0, 8 * M.k, 30 * M.k);
        const lx = M.X(-.55); for (const sx of [-.26, .26]) { q.fillStyle = '#14161e'; q.fillRect(lx + sx * M.k - 6, 0, 12, M.h); q.fillStyle = 'rgba(220,232,255,.6)'; q.fillRect(lx + sx * M.k - 6, 0, 4, M.h); }
        for (let y = M.Y(3); y < M.h; y += .32 * M.k) { q.fillStyle = '#14161e'; q.fillRect(lx - .26 * M.k, y - 5, .52 * M.k, 10); q.fillStyle = 'rgba(235,242,255,.9)'; q.fillRect(lx - .26 * M.k, y - 7, .52 * M.k, 4); }
      }, { margin: 1.6 });
      return { st, cam }; });
    return (u, d, t) => { const { st, cam } = get(), cl = t - LN(1).start, up = cl * .16;
      const c = { y: .2 + up * .95, z: .9 }; st.draw(g, c);
            momB.draw(g, st, -.55, -1.1 + up, 4.0, { phase: cl * 2.6 + 1 }, LM({ dir: [-1, -.5], rimK: .9 }));
      heroC.draw(g, st, -.55, .55 + up, 3.95, { phase: cl * 2.6 }, LM({ dir: [-1, -.5], rimK: .9 }));
      const [bx, by, bs] = st.P(-.55, .55 + up + 1.4, 3.95); breath(g, t, bx - 20, by, bs, { dx: -.4, per: 1.5 });
      snowfall(g, t, { n: 220, big: 9, a: .85, wind: .4, seed: 62 });
      return { sun: [.15, .1], rays: 0, bloom: .55, grade: 'night' }; };
  })();
  // ======== 3. взгляд вниз: Та стоит на перилах восьмого и смотрит вверх ========
  SHOTS.below = (() => { const get = lazy('below', () => { const c = canvas(W, H), q = c.getContext('2d'), r = rng(95);
      // глубина: двор далеко внизу — сходящиеся стены, огни
      q.fillStyle = '#0b0e18'; q.fillRect(0, 0, W, H);
      const vx = W * .55, vy = H * .82;
      const yard = q.createRadialGradient(vx, vy, 0, vx, vy, 420); yard.addColorStop(0, '#8a96b4'); yard.addColorStop(.5, '#3a4260'); yard.addColorStop(1, 'rgba(20,24,40,0)'); q.fillStyle = yard; q.fillRect(0, 0, W, H);
      for (let i = 0; i < 6; i++) glowDot(q, vx - 160 + i * 64 + r() * 20, vy - 30 + r() * 60, 40, '#ffb860', .55);
      for (let i = 0; i < 5; i++) { q.fillStyle = ['#7a2a2a', '#2a3a5a', '#4a4a4a'][i % 3]; q.fillRect(vx - 120 + i * 50, vy + 40, 22, 12); q.fillStyle = N.snow; q.fillRect(vx - 118 + i * 50, vy + 42, 18, 6); }
      // стена слева, уходящая в точку схода, с окнами этажей
      for (let f = 0; f < 9; f++) { const k0 = Math.pow(.72, f), k1 = Math.pow(.72, f + 1); const X0 = lerp(vx, -200, k0), X1 = lerp(vx, -200, k1), Ya = lerp(vy, -400, k0), Yb = lerp(vy, -400, k1);
        q.fillStyle = f % 2 ? '#3a3f4e' : '#363b49'; q.beginPath(); q.moveTo(-400, Ya); q.lineTo(X0, Ya); q.lineTo(X1, Yb); q.lineTo(-400, Yb); q.fill();
        if (r() < .6) { q.fillStyle = r() < .7 ? 'rgba(255,190,110,.75)' : 'rgba(120,150,255,.6)'; q.beginPath(); q.moveTo(lerp(X0, -400, .25), lerp(Ya, Yb, .3)); q.lineTo(lerp(X0, -400, .05), lerp(Ya, Yb, .3)); q.lineTo(lerp(X1, -400, .05), lerp(Ya, Yb, .75)); q.lineTo(lerp(X1, -400, .25), lerp(Ya, Yb, .75)); q.fill(); } }
      return c; });
    return (u, d, t) => { const bg = get(), L = LN(3), k = ease((t - L.start) / 2.2), up = ease((t - wordT(3, 'шевел')) / .8);
      const z = lerp(1, 1.18, k); g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); g.drawImage(bg, 0, 0);
      // балкон восьмого: плита и перила, видно сверху
      const by = 1180; g.fillStyle = '#2a2e3a'; g.beginPath(); g.moveTo(80, by - 60); g.lineTo(1000, by - 60); g.lineTo(1040, by + 260); g.lineTo(40, by + 260); g.fill();
      g.fillStyle = '#3a3f4e'; g.fillRect(40, by + 230, 1000, 60); g.fillStyle = N.snow; g.fillRect(80, by - 72, 920, 18);
      glowDot(g, 540, by + 120, 420, '#ffb860', .35);   // свет из открытой двери
      g.strokeStyle = '#11141c'; g.lineWidth = 8; for (let i = 0; i <= 12; i++) { g.beginPath(); g.moveTo(80 + i * 76.6, by - 60); g.lineTo(60 + i * 81.6, by + 240); g.stroke(); }
      g.fillStyle = '#11141c'; g.fillRect(70, by - 66, 940, 14);
      it.screen(g, 600, by - 50, 860, { view: 'front', tilt: lerp(.35, 0, up), smile: 1 }, LM({ dir: [0, 1], rim: '#ffcf90', rimK: 1.1, ambK: .4 }));
      g.restore();
      // наш ботинок на перекладине у камеры
      g.save(); g.fillStyle = '#14161e'; g.fillRect(-20, 230, W + 40, 34); g.fillStyle = 'rgba(235,242,255,.85)'; g.fillRect(-20, 228, W + 40, 8);
      g.fillStyle = '#e9e6df'; g.beginPath(); g.ellipse(150, 210, 150, 66, -.15, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#0b0d14'; g.stroke(); g.fillStyle = '#2c3140'; g.fillRect(40, -40, 190, 220); g.strokeRect(40, -40, 190, 220); g.restore();
      snowfall(g, t, { n: 160, big: 10, a: .75, speed: .7, wind: .1, seed: 63 });
      return { sun: [.5, .7], rays: .2, bloom: .6, grade: 'night' }; };
  })();

  // ======== рассвет (серия 8, с реплики 11) ========
  const DAWN0 = EP >= 9 ? -100 : EP >= 8 ? LN(11).start : 1e9;
  const dawnK = t => ease(clamp((t - DAWN0) / 4.5));
  function dawn(t, horY = H * .45) { const k = dawnK(t); if (k <= 0) return 0;
    g.save(); g.globalCompositeOperation = 'screen'; const e = clamp((horY + 260) / H, .05, 1), gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(40,60,120,${.5 * k})`); gr.addColorStop(e * .6, `rgba(150,110,170,${.45 * k})`); gr.addColorStop(clamp(horY / H), `rgba(255,150,120,${.65 * k})`); gr.addColorStop(e, `rgba(255,160,130,${.12 * k})`); gr.addColorStop(1, `rgba(120,130,190,${.08 * k})`); g.fillStyle = gr; g.fillRect(0, 0, W, H); g.restore(); return k; }
  // ======== крыша ========
  const MOON = [.78, .12];
  function roofWorld(o = {}) {
    const cam = Object.assign({ x: 0, y: 1.55, z: 0, F: 1400, tilt: -230 }, o.cam);
    const st = Stage(cam);
    st.plane(9000, (q, M) => nightSky(q, M.w, M.h, M.horizon / M.h, { seed: 5, moon: [M.w * MOON[0], M.horizon * MOON[1] * 3.6, 34 * M.res] }), { res: .5, margin: 1.3 });
    st.plane(1600, (q, M) => { city(q, M, { seed: 71, base: -30, fl: [5, 22], col: '#1a1d2e', lit: .25, bw: 40, haze: .6, hazeH: 30 }); q.fillStyle = '#1a1c28'; q.fillRect(M.X(160), M.Y(-30) - 330 * M.k, 3 * M.k, 330 * M.k);
      for (let i = 0; i < 4; i++) glowDot(q, M.X(161.5), M.Y(-30) - (330 - i * 80) * M.k, 6, '#ff4040', .9); }, { res: .5 });
    st.plane(700, (q, M) => { city(q, M, { seed: 72, base: -26, fl: [9, 16], col: '#22263a', lit: .3, bw: 30, haze: .4, hazeH: 20 }); chimney(q, M.X(-120), M.Y(-26), 120 * M.k, 5 * M.k); chimney(q, M.X(-100), M.Y(-26), 105 * M.k, 4.5 * M.k); }, { res: .75 });
    st.plane(260, (q, M) => city(q, M, { seed: 73, base: -26, fl: [9, 12], col: '#2c3046', lit: .38, bw: 26, haze: .25, hazeH: 10 }));
    if (o.opp) st.plane(o.opp, (q, M) => { st.wins = facade(q, M.X(-34), M.Y(4), 68 * M.k, 30 * M.k, { seed: 81, floors: 9, cols: 12, lit: .7, balc: [2, 5, 9] }); st.winK = M; }, { mw: 1.3 });
    return { st, cam, roof: SNOW(o.kid) };
  }
  const snowCache = {}; const SNOW = kid => snowCache[kid ? 1 : 0] || (snowCache[kid ? 1 : 0] = snowTex({ kid: kid ? [1.2, 1] : null, edge: 20 }));
  // край крыши (парапет) на дальней границе мод-7: z = 20
  function parapet(st, cam, z, x0 = -10, x1 = 10) {
    const [Xa, Ya, s] = st.P(x0, 0, z), [Xb] = st.P(x1, 0, z), hgt = .45 * s;
    g.fillStyle = '#3a3f4e'; g.fillRect(Xa, Ya - hgt, Xb - Xa, hgt + 3); g.fillStyle = N.snow; g.beginPath(); g.moveTo(Xa, Ya - hgt + 2); for (let i = 0; i <= 30; i++) g.lineTo(Xa + (Xb - Xa) * i / 30, Ya - hgt - s * (.04 + .04 * Math.sin(i * 1.7))); g.lineTo(Xb, Ya - hgt + 2); g.fill();
  }
  function roofDraw(w, camMod, props) {
    const cam = Object.assign({}, w.cam, camMod);
    w.st.draw(g, cam);
    w.roof.draw(g, cam, { step: 2 });
    parapet(w.st, cam, 20);
    props && props(cam);
  }
  function roofProps(st, cam, t, o = {}) {
    const list = [[-6, 14, 'a'], [3.5, 17, 'a'], [7, 12, 'v'], [-4, 9, 'v'], [5.5, 6, 'a'], [-8.5, 17.5, 'v']];
    if (o.hut) list.push([o.hut[0], o.hut[1], 'h']);
    list.sort((a, b) => b[1] - a[1]).forEach(([x, z, k]) => { const [X, Y, s] = st.P(x, 0, z); if (Y < 0 || X < -300 || X > W + 300) return;
      if (k === 'a') { antenna(g, X, Y, s * .9); } else if (k === 'v') ventBox(g, X, Y, s * 1.1, x * 7); else hut(X, Y, s, t, o); });
  }
  function hut(X, Y, s, t, o) {   // выход на крышу: будка с железной дверью
    const w = 2.4 * s, h = 2.5 * s, jolt = o.jolt || 0;
    g.fillStyle = '#4a3c38'; g.fillRect(X - w / 2, Y - h, w, h); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(X + w * .2, Y - h, w * .3, h);
    g.strokeStyle = 'rgba(20,14,14,.4)'; g.lineWidth = Math.max(1, s * .015); for (let y = Y - h; y < Y; y += s * .12) { g.beginPath(); g.moveTo(X - w / 2, y); g.lineTo(X + w / 2, y); g.stroke(); }
    const dx = X - w * .28 + jolt * s * .02, dw = w * .42, dh = h * .78;
    if (o.open) { const ig = g.createLinearGradient(0, Y - dh, 0, Y); ig.addColorStop(0, '#6a3a20'); ig.addColorStop(1, '#ffc070'); g.fillStyle = ig; g.fillRect(dx, Y - dh, dw, dh);
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, dx + dw / 2, Y - dh * .3, dw * 1.6, '#ffb060', .35); g.restore();
      g.fillStyle = '#2c3240'; g.beginPath(); g.moveTo(dx, Y - dh); g.lineTo(dx - dw * .35, Y - dh * 1.04); g.lineTo(dx - dw * .35, Y + dh * .03); g.lineTo(dx, Y); g.closePath(); g.fill(); g.strokeStyle = '#11141c'; g.lineWidth = Math.max(1, s * .04); g.stroke(); g.strokeRect(dx, Y - dh, dw, dh);
      const lg = g.createLinearGradient(0, Y, 0, Y + dh * .5); lg.addColorStop(0, 'rgba(255,190,110,.55)'); lg.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = lg; g.beginPath(); g.moveTo(dx, Y); g.lineTo(dx + dw, Y); g.lineTo(dx + dw * 1.8, Y + dh * .5); g.lineTo(dx - dw * .6, Y + dh * .5); g.fill(); }
    else { g.fillStyle = '#2c3240'; g.fillRect(dx, Y - dh, dw, dh); g.strokeStyle = '#11141c'; g.lineWidth = Math.max(1, s * .04); g.strokeRect(dx, Y - dh, dw, dh);
    g.fillStyle = 'rgba(150,170,210,.25)'; g.fillRect(dx + dw * .08, Y - dh * .95, dw * .1, dh * .9);
    g.fillStyle = '#7a7f8a'; g.fillRect(dx + dw * .78, Y - dh * .5, dw * .1, dh * .06); }
    g.fillStyle = N.snow; g.beginPath(); g.moveTo(X - w * .56, Y - h); for (let i = 0; i <= 12; i++) g.lineTo(X - w * .56 + w * 1.12 * i / 12, Y - h - s * (.12 + .08 * Math.sin(i * 2.1))); g.lineTo(X + w * .56, Y - h + s * .05); g.fill();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(dx, Y - dh * .02, dw, s * .05);
    if (o.bulb !== undefined) { glowDot(g, X - w * .07, Y - h * .9, s * 1.4, '#ffd080', .5 * o.bulb); g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(X - w * .07, Y - h * .9, s * .06, 0, 7); g.fill(); }
    return [dx, Y - dh, dw, dh];
  }
  // 4. общий план крыши
  SHOTS.roof = (() => { const get = lazy('roof', () => roofWorld());
    return (u, d, t) => { const w = get();
      roofDraw(w, { z: u * .25, x: Math.sin(u * .3) * .1 }, cam => {
        const st = w.st; st.cam = Object.assign({ zoom: 1 }, w.cam, { z: u * .25 });
        roofProps(st, cam, t, { hut: [-5.5, 7.5], bulb: .4 });
        const look = Math.sin(u * 1.2) > 0;
        mom.draw(g, st, -.55, 0, 4.4 + u * .25, { hands: 'none', eyes: look ? 'past' : 'me', lips: 1 }, LM(), { contact: .5, shadow: { squash: .25, skew: -.6, k: .35, blur: 4 } });
        hero.draw(g, st, .35, 0, 4.2 + u * .25, { view: 'front', pose: 'frozen', eyes: 'wide', mouth: 'tight', pale: .4 }, LM(), { contact: .5, shadow: { squash: .25, skew: -.6, k: .35, blur: 4 } });
      });
      snowfall(g, t, { n: 220, big: 8, a: .8, wind: .35, seed: 64 });
      return { sun: [.78, .1], rays: .15, bloom: .5, grade: 'night' }; };
  })();
  // 5/8/13. мама и Тёма крупно: пар изо рта, город в боке
  SHOTS.roofmom = (() => { const get = lazy('roofmom', () => { const w = roofWorld({ cam: { y: 1.45, tilt: -40 } }); w.st.items.forEach(it => { if (it.c && it.d > 100) { const c2 = canvas(it.c.width, it.c.height), q = c2.getContext('2d'); q.filter = 'blur(6px)'; q.drawImage(it.c, 0, 0); it.c = c2; } }); return w; });
    return (u, d, t, li) => { const w = get(), st = w.st, n = li + 1;
      const talking = EP >= 8 ? (n === 6 && t > wordT(6, 'мы') - .05 && t < wordT(6, 'сказал') - .1 && Math.sin(t * 13) > -.1) : [5, 8, 13].includes(n) && (t - LN(n).start) > .9 && Math.sin(t * 13) > -.1;
      st.draw(g, { z: u * .08 });
      // размытые огни-боке
      const r = rng(91); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const x = r() * W, y = 700 + r() * 400, rr = 18 + r() * 40; glowDot(g, x, y, rr, r() < .7 ? '#ffb860' : '#9ab4ff', .25 + r() * .2); } g.restore();
      const pale = n === 13 && EP === 7 ? .6 : 0, eyesM = EP >= 8 ? (n === 6 ? 'past' : 'me') : n === 13 ? 'past' : 'me';
      mom.draw(g, st, -.3, -.15, 1.75, { hands: 'hug', eyes: eyesM, lips: 1, mouth: talking ? 'o' : 'line' }, LM({ dir: [1, -.6], rimK: 1 }), { flip: 1 });
      hero.draw(g, st, .38, -.15, 1.9, { view: 'front', pose: 'frozen', eyes: (EP === 7 && n === 13) || (EP >= 8 && n === 10) ? 'wide' : 'dot', mouth: EP === 7 && n === 13 ? 'o' : 'tight', pale: .5 + pale * .3 }, LM({ dir: [1, -.6], rimK: 1 }));
      const [mx, my, ms] = st.P(-.3, 1.42, 1.75), [hx, hy, hs] = st.P(.38, 1.2, 1.9);
      breath(g, t, mx + 30, my, ms, { dx: .5, per: talking ? 1.2 : 2.6 }); breath(g, t, hx + 20, hy, hs, { dx: .4, per: 1.9, off: 1 });
      snowfall(g, t, { n: 160, big: 11, a: .85, wind: .3, seed: 65 });
      return { sun: [.78, .1], rays: .1, bloom: .5, grade: 'night', dof: [.5, .15] }; };
  })();
  // 6–7. дверь на чердак заперта изнутри; пять ударов
  SHOTS.door = EP >= 8 ? ((u, d, t, li) => doorClose(u, d, t, li + 1)) : (() => { const get = lazy('door', () => roofWorld({ cam: { y: 1.4, tilt: -120 } }));
    return (u, d, t) => { const w = get(), st = w.st;
      const tk = wordT(7, 'постуч') + .25, knocks = [0, .42, .84, 1.26, 1.68].map(a => tk + a + .25);
      let jolt = 0; for (const k of knocks) if (t >= k) jolt = Math.max(jolt, Math.exp(-(t - k) * 14));
      const cam = { z: Math.min(u, 7) * .12, x: Math.sin(t * 43) * jolt * .01 };
      st.draw(g, Object.assign({}, cam, { y: 1.4 + Math.sin(t * 37) * jolt * .01 }));
      w.roof.draw(g, Object.assign({}, w.cam, cam), { step: 2 }); parapet(st, cam, 20);
      st.cam = Object.assign({ zoom: 1 }, w.cam, cam);
      roofProps(st, cam, t, { hut: [.1, 5.2], bulb: .2 + .8 * jolt, jolt: Math.sin(t * 60) * jolt * 3 });
      // снег осыпается с козырька при ударах
      for (const k of knocks) if (t > k && t < k + 1.2) { const a = t - k, [X, Y, s] = st.P(.1, 2.55, 5.2); const r = rng(Math.round(k * 100)); for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(235,242,255,${.8 * (1 - a)})`; g.beginPath(); g.arc(X + (r() - .5) * s * 2.2, Y + a * a * s * 2.2 + r() * s * .3, 2 + r() * 3, 0, 7); g.fill(); } }
      hero.draw(g, st, .95, 0, 1.75, { view: 'back', pose: 'frozen' }, LM({ dir: [1, -1], rimK: .9 }), { contact: .4 });
      snowfall(g, t, { n: 160, big: 9, a: .8, wind: .3, seed: 66 });
      return { sun: [.78, .1], rays: 0, bloom: .5 + jolt * .3, grade: 'night' }; };
  })();
  // 9. окна дома напротив гаснут одно за другим
  SHOTS.city = (() => { const get = lazy('city', () => roofWorld({ opp: 60, cam: { y: 1.5, tilt: 120 } }));
    return (u, d, t) => { const w = get(), st = w.st, t0 = LN(9).start + .6;
      st.draw(g, { z: u * 1.2 });
      // гасим: по очереди, сверху вниз змейкой
      const M = st.winK, wins = (st.wins || []).filter(q => q[4] > 0).sort((a, b) => (a[5] - b[5]) * 100 + (a[5] % 2 ? b[6] - a[6] : a[6] - b[6]));
      const n = EP >= 8 ? Math.floor((1 - clamp((t - t0) / 4.5)) * wins.length) : Math.floor(clamp((t - t0) / 3.6) * wins.length);
      const s = (60 - st.cam0.z) / (60 - u * 1.2), ox = W / 2 - M.w / 2 * s, oy = H / 2 + st.cam0.tilt - M.horizon * s;
      g.save(); g.setTransform(s, 0, 0, s, ox, oy);
      for (let i = 0; i < n; i++) { const [x, y, ww, hh] = wins[i]; const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, '#26304a'); gr.addColorStop(1, '#0c111e'); g.fillStyle = gr; g.fillRect(x + 1, y + 1, ww - 2, hh - 2); }
      if (EP === 7 && n < wins.length && n > 0) { const [x, y, ww, hh] = wins[n]; g.globalCompositeOperation = 'lighter'; glowDot(g, x + ww / 2, y + hh / 2, ww * 1.5, '#ffd080', .4 * (1 - ((t - t0) * 6 % 1))); }
      g.restore();
      // передний план: парапет нашей крыши и затылок Тёмы
      g.fillStyle = '#2a2e3c'; g.fillRect(0, 1640, W, 400); g.fillStyle = N.snow; g.beginPath(); g.moveTo(0, 1650); for (let i = 0; i <= 20; i++) g.lineTo(i * W / 20, 1625 - Math.abs(Math.sin(i * 1.3)) * 18); g.lineTo(W, 1660); g.fill();
      hero.screen(g, 230, 2580, 1500, { view: 'back', pose: 'frozen' }, LM({ dir: [1, -1], rimK: .9, rim: '#ffd8a0' }));
      dawn(t, 700);
      snowfall(g, t, { n: EP >= 8 ? 60 : 140, big: 9, a: .8, wind: .3, seed: 67 });
      return { sun: [.78, .1], rays: 0, bloom: .6, grade: 'night' }; };
  })();
  // 10. детские следы на снегу ведут к краю
  SHOTS.steps = (() => { const get = lazy('steps', () => { const w = roofWorld({ cam: { y: .75, tilt: -40, x: 1.2 } }); w.roof = SNOW(1); return w; });
    return (u, d, t) => { const w = get(), k = ease(u / d * 1.1), cam = { z: lerp(-.2, 10.5, k), y: .75 + k * .2, x: 1.2 + Math.sin(u * .5) * .05 };
      const st = w.st; st.draw(g, cam);
      w.roof.draw(g, Object.assign({}, w.cam, cam), { step: 2 });
      st.cam = Object.assign({ zoom: 1 }, w.cam, cam);
      const [Xa, Ya, s] = st.P(-10, 0, 20), [Xb] = st.P(10, 0, 20);
      g.fillStyle = '#3a3f4e'; g.fillRect(Xa, Ya - .45 * s, Xb - Xa, .45 * s + 3);
      // разрыв в парапете там, где кончаются следы
      const [Xg] = st.P(1.0, 0, 20), [Xg2] = st.P(2.2, 0, 20); g.save(); g.globalCompositeOperation = 'destination-out'; g.fillRect(Xg, Ya - .5 * s, Xg2 - Xg, .52 * s); g.restore();
      g.fillStyle = N.snow; g.fillRect(Xa, Ya - .47 * s, Xg - Xa, .06 * s); g.fillRect(Xg2, Ya - .47 * s, Xb - Xg2, .06 * s);
      snowfall(g, t, { n: 200, big: 8, a: .8, wind: .35, seed: 68 });
      return { sun: [.78, .1], rays: 0, bloom: .45, grade: 'night', dof: [.4, .18] }; };
  })();
  // 11–12. доска над пролётом; на соседней крыше мигает фонарик
  function torchAt(X, Y, s, t, on) {
    if (on) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, X, Y, s * 9, '#fff2c8', .55); glowDot(g, X, Y, s * 3, '#ffffff', .9);
      g.fillStyle = 'rgba(255,245,210,.5)'; g.fillRect(X - s * 14, Y - 1.5, s * 28, 3); g.fillRect(X - 1.5, Y - s * 6, 3, s * 12); g.restore(); }
    else { glowDot(g, X, Y, s * 1.2, '#ffe0a0', .15); }
  }
  SHOTS.plank = (() => { const get = lazy('plank', () => { const cam = { x: 0, y: 1.5, z: 0, F: 1400, tilt: -60 }, st = Stage(cam);
      st.plane(9000, (q, M) => nightSky(q, M.w, M.h, M.horizon / M.h, { seed: 6, moon: [M.w * .2, M.horizon * .35, 30 * M.res] }), { res: .5, margin: 1.3 });
      st.plane(900, (q, M) => city(q, M, { seed: 74, base: -28, fl: [6, 20], col: '#1c2032', lit: .28, bw: 40, haze: .5, hazeH: 30 }), { res: .5 });
      st.plane(300, (q, M) => city(q, M, { seed: 75, base: -28, fl: [8, 12], col: '#262a3e', lit: .35, bw: 28, haze: .3, hazeH: 12 }), { res: .75 });
      // соседний дом: крыша на той же высоте, фасад уходит вниз в темноту
      st.plane(9, (q, M) => { const y = M.Y(0); facade(q, M.X(-12), y, 24 * M.k, 27 * M.k, { seed: 82, floors: 9, cols: 8, lit: .35, balc: [1, 6] });
        q.fillStyle = '#2a2e3c'; q.fillRect(M.X(-12.3), y - .5 * M.k, 24.6 * M.k, .6 * M.k); q.fillStyle = N.snow; q.fillRect(M.X(-12.3), y - .6 * M.k, 24.6 * M.k, .15 * M.k);
        const dg = q.createLinearGradient(0, y + 4 * M.k, 0, y + 24 * M.k); dg.addColorStop(0, 'rgba(6,8,16,0)'); dg.addColorStop(1, 'rgba(6,8,16,.95)'); q.fillStyle = dg; q.fillRect(0, y, M.w, 30 * M.k);
        antenna(q, M.X(-3), y - .5 * M.k, M.k * .9); antenna(q, M.X(5), y - .5 * M.k, M.k * .8); });
      // пролёт: темнота между домами, свет из окон снизу
      st.plane(5, (q, M) => { const y = M.Y(-.05), gr = q.createLinearGradient(0, y, 0, M.h); gr.addColorStop(0, 'rgba(8,10,20,.0)'); gr.addColorStop(.1, 'rgba(8,10,20,.9)'); gr.addColorStop(1, '#05060c'); q.fillStyle = gr; q.fillRect(0, y, M.w, M.h - y); });
      return { st, cam }; });
    return (u, d, t) => { const { st, cam } = get(), c = { z: EP >= 8 && t < DAWN0 + 30 && t > DAWN0 ? 3.2 + ease(clamp(u / Math.max(d, 1))) * 2.6 : u * .2 }, zn = Math.max(2.2, c.z + .5);
      st.draw(g, c); st.cam = Object.assign({ zoom: 1 }, cam, c);
      // фонарик на соседней крыше
      const [tx, ty, ts] = st.P(1.55, .62, 9.05); if (EP >= 8) { const [X, Y, s2] = st.P(.35, .02, 9.05), q2 = s2 * 2.4; g.save(); g.translate(X, Y - q2 * .05); g.rotate(.3); g.fillStyle = '#1a1c24'; g.fillRect(-q2 * .14, -q2 * .04, q2 * .28, q2 * .08); g.fillStyle = '#9aa0aa'; g.fillRect(q2 * .1, -q2 * .055, q2 * .06, q2 * .11); g.strokeStyle = '#05060c'; g.lineWidth = 3; g.strokeRect(-q2 * .14, -q2 * .04, q2 * .28, q2 * .08); g.restore();
        g.fillStyle = '#c0392b'; g.strokeStyle = '#05060c'; g.lineWidth = 3; g.beginPath(); g.ellipse(X + q2 * .4, Y - q2 * .05, q2 * .1, q2 * .065, .4, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(X + q2 * .31, Y - q2 * .09, q2 * .035, q2 * .045, -.3, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f0e8e0'; g.fillRect(X + q2 * .45, Y - q2 * .09, q2 * .05, q2 * .08); } else torchAt(tx, ty, ts * .1, t, sosOn(t));
      if (EP === 7) { const [X, Y, s2] = st.P(1.75, -.05, 9.1); g.fillStyle = '#05060c'; g.beginPath(); g.ellipse(X, Y - s2 * .95, s2 * .17, s2 * .19, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(X - s2 * .22, Y); g.quadraticCurveTo(X - s2 * .24, Y - s2 * .7, X, Y - s2 * .78); g.quadraticCurveTo(X + s2 * .24, Y - s2 * .7, X + s2 * .22, Y); g.fill(); }
      // доска: от нашего края (z=2) к соседнему (z=9)
      const P = (x, y, z) => st.P(x, y, z); const pts = [P(-.2, 0, zn), P(.2, 0, zn), P(.2, 0, 9), P(-.2, 0, 9)];
      g.fillStyle = '#5a4634'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill();
      g.fillStyle = 'rgba(235,242,255,.85)'; const sn = [P(-.18, .02, zn), P(.1, .02, zn), P(.12, .02, 9), P(-.16, .02, 9)]; g.beginPath(); sn.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill();
      g.fillStyle = '#2c2218'; const sd = [P(-.2, 0, zn), P(-.2, -.05, zn), P(-.2, -.05, 9), P(-.2, 0, 9)]; g.beginPath(); sd.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill();
      // наш парапет на переднем плане
      const [, py] = P(0, 0, zn); if (zn <= 2.2) { g.fillStyle = '#2a2e3c'; g.fillRect(0, py, W, H - py); g.fillStyle = N.snow; g.beginPath(); g.moveTo(0, py + 4); for (let i = 0; i <= 24; i++) g.lineTo(i * W / 24, py - 10 - Math.abs(Math.sin(i * 1.9)) * 14); g.lineTo(W, py + 4); g.fill();
      const r = rng(5); for (let i = 0; i < 26; i++) { const x = W * .3 + r() * W * .4, y = py + 40 + r() * 400; g.fillStyle = 'rgba(60,70,100,.5)'; g.beginPath(); g.ellipse(x, y, 10, 22, 0, 0, 7); g.fill(); } }
      const dk = dawn(t, 600);
      snowfall(g, t, { n: EP >= 8 ? 70 : 200, big: 9, a: .8, wind: .3, seed: 69 });
      return { sun: [.2, .2], rays: 0, bloom: .65, grade: dk > .3 ? 'dusk' : 'night' }; };
  })();
  // 12. крупно: фонарик мигает SOS, за ним — маленький силуэт
  SHOTS.torch = (() => { const get = lazy('torch', () => { const cam = { x: 1.6, y: 1.0, z: 0, F: 3200, tilt: 220 }, st = Stage(cam);
      st.plane(9000, (q, M) => nightSky(q, M.w, M.h, M.horizon / M.h, { seed: 7 }), { res: .5 });
      st.plane(300, (q, M) => city(q, M, { seed: 76, base: -28, fl: [8, 14], col: '#262a3e', lit: .45, bw: 28, haze: .3, hazeH: 12 }), { res: .5, blur: 10 });
      st.plane(9, (q, M) => { const y = M.Y(0); q.fillStyle = '#2a2e3c'; q.fillRect(0, y - .5 * M.k, M.w, M.h); q.fillStyle = N.snow; q.fillRect(0, y - .6 * M.k, M.w, .14 * M.k); antenna(q, M.X(.3), y - .5 * M.k, M.k * .9); });
      return { st, cam }; });
    return (u, d, t) => { const { st, cam } = get(), c = { z: u * .15 };
      st.draw(g, c); st.cam = Object.assign({ zoom: 1 }, cam, c); const on = sosOn(t);
      // маленькая фигура за парапетом — тёмный силуэт в капюшоне
      const [X, Y, s] = st.P(1.6, -.25, 9);
      g.save(); if (EP >= 8 && t > wordT(5, 'погас')) g.globalAlpha = .25; g.fillStyle = '#06070d'; g.beginPath(); g.ellipse(X, Y - s * 1.15, s * .24, s * .27, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(X - s * .3, Y); g.quadraticCurveTo(X - s * .32, Y - s * .85, X, Y - s * .95); g.quadraticCurveTo(X + s * .32, Y - s * .85, X + s * .3, Y); g.fill(); g.restore();
      if (on) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, X - s * .18, Y - s * 1.1, s * .5, '#ffe8c0', .3); g.restore(); }
      const [tx, ty] = st.P(1.4, .55, 9.0); torchAt(tx, ty, s * .05, t, on);
      // рука с фонариком
      g.fillStyle = '#06070d'; g.beginPath(); g.ellipse(tx + s * .05, ty + s * .05, s * .07, s * .05, 0, 0, 7); g.fill();
      snowfall(g, t, { n: 120, big: 14, a: .7, wind: .2, seed: 70 });
      return { sun: [.5, .5], rays: on ? .35 : 0, bloom: on ? 1.1 : .5, grade: 'night' }; };
  })();

  // ======================= СЕРИЯ 8: держать дверь до утра =======================
  // 1/3/7. мы стоим, упёршись спинами в дверь будки
  SHOTS.hold = (() => { const get = lazy('hold', () => roofWorld({ cam: { y: 1.35, tilt: -60 } }));
    return (u, d, t, li) => { const w = get(), st = w.st, n = li + 1, cold = n === 7;
      const cam = { z: u * .06, x: -.1 };
      st.draw(g, cam); w.roof.draw(g, Object.assign({}, w.cam, cam), { step: 2 }); parapet(st, cam, 20);
      st.cam = Object.assign({ zoom: 1 }, w.cam, cam);
      roofProps(st, cam, t, { hut: [0, 3.55], bulb: .55 + .1 * Math.sin(t * 7) });
      mom.draw(g, st, -.42, 0, 3.0, { hands: cold ? 'hug' : 'none', eyes: cold ? 'me' : 'past', lips: 1 }, LM({ dir: [1, -.6], rim: '#ffe0a0', rimK: 1 }), { contact: .5, flip: cold ? 1 : 0 });
      hero.draw(g, st, .42, 0, 3.0, { view: 'front', pose: 'frozen', eyes: n === 3 ? 'wide' : 'dot', mouth: 'tight', pale: .4 + (cold ? .4 : 0) }, LM({ dir: [1, -.6], rim: '#ffe0a0', rimK: 1 }), { contact: .5 });
      const [mx, my, ms] = st.P(-.42, 1.45, 3.0), [hx, hy, hs] = st.P(.42, 1.25, 3.0);
      if (cold) { const k = Math.floor((t - LN(7).start) / .55); breath(g, t, mx + 20, my, ms, { dx: .5, per: 1.1 }); }
      else breath(g, t, mx + 20, my, ms, { dx: .5, per: 2.6 });
      breath(g, t, hx + 10, hy, hs, { dx: .4, per: 1.9, off: 1 });
      // иней по краям — к трём часам ночи
      if (cold) { g.save(); const vg = g.createRadialGradient(W / 2, H / 2, H * .25, W / 2, H / 2, H * .7); vg.addColorStop(0, 'rgba(200,215,255,0)'); vg.addColorStop(1, 'rgba(200,215,255,.3)'); g.fillStyle = vg; g.fillRect(0, 0, W, H); g.restore(); }
      snowfall(g, t, { n: 200, big: 9, a: .8, wind: .3, seed: 160 + n });
      return { sun: [.5, .3], rays: 0, bloom: .55, grade: 'night', dof: [.6, .12] }; };
  })();
  // железная дверь крупно (общая для ручки и для голоса)
  const DOORC = lazy('doorC', () => { const c = canvas(W, H), q = c.getContext('2d'), r = rng(301), Nz = noise2(302);
    q.fillStyle = '#4a3c38'; q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(20,14,14,.45)'; q.lineWidth = 4; for (let y = 0; y < H; y += 60) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); for (let x = (y / 60 % 2) * 60; x < W; x += 120) { q.beginPath(); q.moveTo(x, y); q.lineTo(x, y + 60); q.stroke(); } }
    const dx = 170, dw = 740; const gr = q.createLinearGradient(dx, 0, dx + dw, 0); gr.addColorStop(0, '#3a4252'); gr.addColorStop(.5, '#2c3240'); gr.addColorStop(1, '#1e232e'); q.fillStyle = gr; q.fillRect(dx, 0, dw, H - 60);
    const im = q.getImageData(dx, 0, dw, H - 60), D = im.data; for (let y = 0; y < H - 60; y++) for (let x = 0; x < dw; x++) { const i = (y * dw + x) * 4, n = Nz.fbm(x / 90, y / 90, 4) - .5; D[i] += n * 40 + (r() - .5) * 8; D[i + 1] += n * 34; D[i + 2] += n * 30; } q.putImageData(im, dx, 0);
    q.strokeStyle = '#0e1016'; q.lineWidth = 14; q.strokeRect(dx, -10, dw, H - 50);
    for (const y of [300, 1300]) { q.fillStyle = '#1a1e28'; q.fillRect(dx + 20, y, dw - 40, 26); for (let x = dx + 50; x < dx + dw - 30; x += 90) { q.fillStyle = '#6a7080'; q.beginPath(); q.arc(x, y + 13, 7, 0, 7); q.fill(); } }
    // иней по краям двери
    for (let i = 0; i < 900; i++) { const e = r(), x = e < .5 ? dx + r() * 60 : dx + dw - r() * 60, y = r() * H; q.fillStyle = `rgba(220,232,255,${r() * .5})`; q.fillRect(x, y, 2 + r() * 3, 2 + r() * 3); }
    q.fillStyle = '#cad6ea'; q.fillRect(0, H - 70, W, 70);
    return c; });
  function doorBase(t, light) { g.drawImage(DOORC(), 0, 0);
    // полоска света под дверью — изнутри что-то есть
    if (light > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const lg = g.createLinearGradient(0, H - 90, 0, H - 40); lg.addColorStop(0, 'rgba(255,190,110,0)'); lg.addColorStop(.6, `rgba(255,190,110,${.7 * light})`); lg.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = lg; g.fillRect(170, H - 90, 740, 50); glowDot(g, 540, H - 65, 500, '#ffb060', .25 * light); g.restore(); } }
  function lever(cx, cy, a) { g.save(); g.translate(cx, cy); g.scale(-1, 1); a = -a; g.fillStyle = '#20242e'; g.fillRect(-40, -110, 80, 220); g.strokeStyle = '#0b0d14'; g.lineWidth = 8; g.strokeRect(-40, -110, 80, 220); g.fillStyle = '#0b0d14'; g.beginPath(); g.arc(0, 60, 14, 0, 7); g.fill();
    g.rotate(a); g.fillStyle = '#8a909c'; g.beginPath(); g.roundRect(-20, -22, 300, 44, 20); g.fill(); g.lineWidth = 8; g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, -16, 270, 8);
    g.fillStyle = 'rgba(230,240,255,.8)'; for (let i = 0; i < 8; i++) g.fillRect(30 + i * 30, -24, 8, 6); g.restore(); }
  // 2. ручка поворачивается: вниз — и обратно
  SHOTS.handle = (u, d, t) => { const a0 = wordT(2, 'медлен'), a1 = wordT(2, 'вниз'), a2 = wordT(2, 'обратн');
    const down = t < a1 ? ease(clamp((t - a0) / (a1 - a0 + .3))) * .35 : t < a2 ? .35 + ease(clamp((t - a1) / .6)) * .35 : .7 * (1 - ease(clamp((t - a2) / .8)));
    const z = 1.25 + u * .03; g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2 - 120, -H / 2 + 60);
    doorBase(t, .3); lever(820, 940, down); g.restore();
    // наши спины: тень на двери слева
    snowfall(g, t, { n: 120, big: 12, a: .75, wind: .3, seed: 170 });
    return { sun: [.5, .5], rays: 0, bloom: .55, grade: 'night', dof: [.5, .1] }; };
  // 8/9. за дверью говорят моим голосом: полоска света дрожит в такт
  function doorClose(u, d, t, n) {
    const L = LN(n), speaking = n === 9 || t > wordT(8, 'голос') - .2;
    const v = speaking ? .45 + .55 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.7)) : .15;
    const z = 1.05 + (n === 9 ? (t - LN(9).start) * .03 : u * .02); g.save(); g.translate(W / 2, H); g.scale(z, z); g.translate(-W / 2, -H);
    doorBase(t, v); lever(820, 940, 0);
    // снег под дверью чуть шевелится от тёплого дыхания изнутри
    if (speaking) { const r = rng(Math.floor(t * 8)); for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(240,244,255,.7)'; g.beginPath(); g.arc(200 + r() * 680, H - 72 - r() * 20 * v, 3 + r() * 3, 0, 7); g.fill(); } }
    g.restore();
    snowfall(g, t, { n: 140, big: 12, a: .75, wind: .3, seed: 171 + n });
    return { sun: [.5, .95], rays: .25 * v, bloom: .6 + .3 * v, grade: 'night', dof: [.6, .1] };
  }
  // 11. рассвет над городом
  SHOTS.dawn = (() => { const get = lazy('dawnW', () => roofWorld({ cam: { y: 1.45, tilt: 40 } }));
    return (u, d, t) => { const w = get(), st = w.st, cam = { z: u * .15 };
      st.draw(g, cam); w.roof.draw(g, Object.assign({}, w.cam, cam), { step: 2 }); parapet(st, cam, 20); st.cam = Object.assign({ zoom: 1 }, w.cam, cam);
      const k = dawn(t, H / 2 + 40);
      // полоса зари у горизонта
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W * .7, H / 2 + 40, 900, '#ff9a70', .45 * k); g.restore();
      mom.draw(g, st, -.6, 0, 4.2, { hands: 'none', eyes: 'past', lips: 1 }, LM({ dir: [1, -.3], rim: '#ffc8a0', rimK: 1 + k }), { contact: .5 });
      hero.draw(g, st, .2, 0, 4.0, { view: 'front', pose: 'frozen', eyes: 'dot', mouth: 'line', pale: .5 }, LM({ dir: [1, -.3], rim: '#ffc8a0', rimK: 1 + k }), { contact: .5 });
      snowfall(g, t, { n: 90, big: 8, a: .7, wind: .3, seed: 172 });
      return { sun: [.7, .48], rays: .4 * k, bloom: .6, grade: k > .4 ? 'dusk' : 'night' }; };
  })();
  // 14. руки крупно: мамины пальцы — слишком тёплые
  SHOTS.hands = (() => { const get = lazy('handsBg', () => { const w = roofWorld({ cam: { y: 1.3, tilt: 0 } }); return w; });
    return (u, d, t) => { const w = get(), st = w.st; st.draw(g, { z: 0 });
      g.save(); g.filter = 'blur(14px)'; g.drawImage(out, 0, 0); g.restore(); dawn(t, H / 2);
      const k = ease(clamp((t - LN(14).start - .2) / 1.2)), INK = '#0b0d14', z = 1 + u * .02;
      g.save(); g.translate(W / 2, H * .55); g.scale(z, z);
      // рукав Тёмы снизу-справа (серое худи), рука — бледная
      g.save(); g.rotate(-.5); g.fillStyle = '#4a4f5c'; g.fillRect(80, 120, 260, 900); g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(80, 120, 260, 900); g.fillStyle = '#3c404b'; g.fillRect(80, 120, 260, 60); g.restore();
      // мамин рукав сверху-слева (полосатый халат)
      const mx = lerp(-700, -330, k); g.save(); g.rotate(.45); g.fillStyle = '#6a8fa8'; g.fillRect(mx - 900, -160, 900, 240); g.fillStyle = '#557a93'; for (let x = mx - 900; x < mx; x += 60) g.fillRect(x, -160, 22, 240); g.lineWidth = 14; g.strokeStyle = INK; g.strokeRect(mx - 900, -160, 900, 240); g.restore();
      // ладони: его — снизу, её — накрывает сверху
      const hand = (x, y, r, col, ang) => { g.save(); g.translate(x, y); g.rotate(ang); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, r, r * .8, 0, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = INK; g.stroke();
        for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(-r * .55 + i * r * .37, -r * .95, r * .16, r * .42, 0, 0, 7); g.fill(); g.stroke(); } g.restore(); };
      hand(150, 90, 130, '#e9e4dc', -.4);
      const hx = lerp(-260, -40, k), hy = lerp(-300, -70, k);
      // тёплое свечение — не по-человечески тёплое
      const pulse = .6 + .4 * Math.sin(t * 2.2);
      g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, hx, hy, 420, '#ff6a30', .7 * k * pulse); g.restore();
      hand(hx, hy, 140, '#f0c8b4', .6);
      g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, hx, hy, 220, '#ff5a20', .12 * k * pulse); g.restore();
      // снежинки на её пальцах тают и стекают каплями
      const r = rng(9); for (let i = 0; i < 8; i++) { const ph = ((t * .5 + r()) % 1); g.fillStyle = `rgba(200,225,255,${(1 - ph) * .8 * k})`; g.beginPath(); g.ellipse(hx - 100 + r() * 200, hy - 60 + r() * 80 + ph * 120, 6, 9 + ph * 6, 0, 0, 7); g.fill(); }
      g.restore();
      // пар поднимается от её руки
      g.save(); g.globalAlpha = .5 * k; breath(g, t, W / 2 - 60, H * .5, 600, { dx: 0, per: 1.6 }); g.restore();
      snowfall(g, t, { n: 70, big: 14, a: .6, wind: .2, seed: 173 });
      return { sun: [.5, .55], rays: .15, bloom: .65, grade: 'dusk', dof: [.55, .25] }; };
  })();

  // ======================= СЕРИЯ 9: проверить маму =======================
  const talkAt = (t, a, b) => t > a && t < b && (ALIVE ? envAt(t) > .3 : Math.sin(t * 13) > -.1);
  const coat = Puppet(drawCoat, 500, 1100, 1.15, 1080);
  // 1–4. на крыше, рассвет: вопрос-ловушка про кота
  SHOTS.ask = (() => { const get = lazy('ask', () => { const w = roofWorld({ cam: { y: 1.45, tilt: -40 } }); w.st.items.forEach(it => { if (it.c && it.d > 100) { const c2 = canvas(it.c.width, it.c.height), q = c2.getContext('2d'); q.filter = 'blur(6px)'; q.drawImage(it.c, 0, 0); it.c = c2; } }); return w; });
    return (u, d, t, li) => { const w = get(), st = w.st, n = li + 1;
      const momTalk = n === 2 && talkAt(t, wordT(2, 'задумал') + .25, LN(2).end);
      const heroTalk = n === 1 && talkAt(t, wordT(1, 'спросил') + .25, LN(1).end);
      const hug = n === 4 ? ease(clamp((t - LN(4).start - .2) / 1.2)) : 0, ul = t - LN(n).start;
      st.draw(g, { z: (n - 1) * .08 + ul * .02 });
      const r = rng(91); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 40; i++) { const x = r() * W, y = 700 + r() * 400, rr = 18 + r() * 40; glowDot(g, x, y, rr, r() < .7 ? '#ffb860' : '#9ab4ff', .2 + r() * .15); } g.restore();
      dawn(t, H * .5); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W * .8, H * .48, 800, '#ff9a70', .3); g.restore();
      const L = LM({ dir: [1, -.4], rim: '#ffc8a0', rimK: 1.3 });
      mom.draw(g, st, lerp(-.3, -.1, hug), -.15, 1.75, { hands: hug > .3 ? 'hug' : 'none', eyes: 'me', lips: .25, mouth: momTalk ? 'o' : 'line' }, L, { flip: 1 });
      hero.draw(g, st, lerp(.38, .28, hug), -.15, 1.9, { view: 'front', pose: 'frozen', eyes: n === 2 ? 'wide' : 'dot', mouth: heroTalk ? 'o' : n === 3 ? 'line' : 'tight', pale: .35 }, L);
      const [mx, my, ms] = st.P(-.3, 1.42, 1.75), [hx, hy, hs] = st.P(.38, 1.2, 1.9);
      breath(g, t, mx + 30, my, ms, { dx: .5, per: momTalk ? 1.2 : 2.6 }); breath(g, t, hx + 20, hy, hs, { dx: .4, per: heroTalk ? 1.2 : 1.9, off: 1 });
      snowfall(g, t, { n: 70, big: 10, a: .7, wind: .3, seed: 180 });
      return { sun: [.8, .45], rays: .25, bloom: .6, grade: 'dusk', dof: [.5, .15] }; };
  })();
  // 5. дверь будки открыта, изнутри — тёплый свет; мама ждёт у порога
  SHOTS.hutopen = (() => { const get = lazy('hutopen', () => roofWorld({ cam: { y: 1.35, tilt: -60 } }));
    return (u, d, t) => { const w = get(), st = w.st, cam = { z: u * .12, x: -.1 };
      st.draw(g, cam); w.roof.draw(g, Object.assign({}, w.cam, cam), { step: 2 }); parapet(st, cam, 20);
      st.cam = Object.assign({ zoom: 1 }, w.cam, cam); dawn(t, H * .45);
      roofProps(st, cam, t, { hut: [0, 5.2], bulb: .2, open: 1 });
      mom.draw(g, st, -.75, 0, 5.0, { hands: 'none', eyes: 'me', lips: .25 }, LM({ dir: [1, -.6], rim: '#ffc890', rimK: 1.4 }), { contact: .5 });
      hero.draw(g, st, .25, 0, 2.2 + u * .25, { view: 'back', pose: 'walk', phase: t * 6 }, LM({ dir: [1, -.6], rim: '#ffc890', rimK: 1 }), { contact: .5 });
      snowfall(g, t, { n: 60, big: 8, a: .6, wind: .3, seed: 181 });
      return { sun: [.5, .55], rays: .25, bloom: .6, grade: 'dusk' }; };
  })();
  // ---------- интерьеры: подъезд, прихожая, дверь, глазок, кухня ----------
  const PAD = '#5a3428', PAD2 = '#4a2a20', STUD = '#c8a060';
  function paddedDoor(q, x, y, w, h, o = {}) {   // дверь, обитая дерматином: стёганые ромбы и гвоздики
    const gr = q.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, PAD); gr.addColorStop(1, PAD2); q.fillStyle = gr; q.fillRect(x, y, w, h);
    q.save(); q.beginPath(); q.rect(x + w * .06, y + h * .04, w * .88, h * .92); q.clip(); const st = w * .22;
    q.strokeStyle = 'rgba(20,8,4,.55)'; q.lineWidth = Math.max(2, w * .008); for (let k = -h; k < w + h; k += st) { q.beginPath(); q.moveTo(x + k, y); q.lineTo(x + k + h, y + h); q.stroke(); q.beginPath(); q.moveTo(x + k, y); q.lineTo(x + k - h, y + h); q.stroke(); }
    for (let i = -10; i < 20; i++) for (let j = -2; j < 30; j++) { const px = x + i * st + (j % 2) * st / 2, py = y + j * st / 2; if (px < x || px > x + w || py < y || py > y + h) continue; q.fillStyle = STUD; q.beginPath(); q.arc(px, py, Math.max(2, w * .009), 0, 7); q.fill(); }
    q.fillStyle = 'rgba(255,220,180,.06)'; q.fillRect(x, y, w * .3, h); q.restore();
    q.strokeStyle = '#1a0c08'; q.lineWidth = Math.max(3, w * .015); q.strokeRect(x + w * .06, y + h * .04, w * .88, h * .92);
  }
  // подъезд: площадка девятого этажа, наша дверь открыта
  const STAIRS = lazy('stairsBg', () => { const c = canvas(W, H), q = c.getContext('2d'), r = rng(401);
    const wall = q.createLinearGradient(0, 0, W, H); wall.addColorStop(0, '#bfb6a0'); wall.addColorStop(1, '#d6ccb4'); q.fillStyle = wall; q.fillRect(0, 0, W, H);
    q.fillStyle = '#3d6662'; q.fillRect(0, 1120, W, H); q.fillStyle = '#2a4644'; q.fillRect(0, 1110, W, 14);
    for (let i = 0; i < 2500; i++) { q.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .06})`; q.fillRect(r() * W, r() * H, 2 + r() * 6, 1 + r() * 3); }
    q.strokeStyle = 'rgba(20,30,30,.45)'; q.lineWidth = 4; for (let i = 0; i < 6; i++) { q.beginPath(); let x = 80 + r() * 400, y = 1250 + r() * 300; q.moveTo(x, y); for (let k = 0; k < 6; k++) { x += 20 + r() * 30; y += (r() - .5) * 40; q.lineTo(x, y); } q.stroke(); }
    // окно на пролёте: рассвет и иней
    const wx = 70, wy = 170, ww = 330, wh = 430, sk = q.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#3a4a7a'); sk.addColorStop(.6, '#c88a9a'); sk.addColorStop(1, '#ffb88a'); q.fillStyle = sk; q.fillRect(wx, wy, ww, wh);
    q.fillStyle = '#1a1d2e'; for (let i = 0; i < 5; i++) q.fillRect(wx + i * 70, wy + wh - 60 - r() * 120, 60, 200); q.fillStyle = 'rgba(255,210,140,.8)'; for (let i = 0; i < 18; i++) q.fillRect(wx + r() * ww, wy + wh - r() * 150, 6, 8);
    q.strokeStyle = '#e8e4dc'; q.lineWidth = 18; q.strokeRect(wx, wy, ww, wh); q.lineWidth = 12; q.beginPath(); q.moveTo(wx + ww / 2, wy); q.lineTo(wx + ww / 2, wy + wh); q.moveTo(wx, wy + wh * .35); q.lineTo(wx + ww, wy + wh * .35); q.stroke();
    for (let i = 0; i < 400; i++) { const e = r(), x = e < .5 ? wx + r() * 60 : wx + ww - r() * 60, y = wy + r() * wh; q.fillStyle = `rgba(235,242,255,${r() * .5})`; q.fillRect(x, y, 3, 3); }
    q.fillStyle = '#d8d2c6'; q.fillRect(wx - 20, wy + wh, ww + 40, 22);
    // лестница вниз влево и перила
    for (let k = 0; k < 9; k++) { const x0 = 560 - k * 75, y0 = 1500 + k * 52; q.fillStyle = k % 2 ? '#7a6a5a' : '#857462'; q.fillRect(-20, y0, x0 + 20, 52); q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(-20, y0 + 40, x0 + 20, 12); }
    q.strokeStyle = '#1a1a1a'; q.lineWidth = 6; for (let x = 10; x < 600; x += 46) { const yt = 1160 + (600 - x) * .66, yb = 1500 + (560 - x) / 75 * 52 + 10; q.beginPath(); q.moveTo(x, yt); q.lineTo(x, Math.max(yt + 40, yb)); q.stroke(); }
    q.strokeStyle = '#5a3a20'; q.lineWidth = 26; q.lineCap = 'round'; q.beginPath(); q.moveTo(640, 1160); q.lineTo(-40, 1610); q.stroke(); q.strokeStyle = 'rgba(255,220,170,.35)'; q.lineWidth = 6; q.beginPath(); q.moveTo(640, 1152); q.lineTo(-40, 1602); q.stroke();
    // площадка: плитка
    q.fillStyle = '#8a4a3a'; q.fillRect(560, 1500, W, H); q.strokeStyle = 'rgba(30,10,5,.4)'; q.lineWidth = 3; for (let x = 560; x < W; x += 60) { q.beginPath(); q.moveTo(x, 1500); q.lineTo(x + 40, H); q.stroke(); } for (let y = 1500; y < H; y += 45) { q.beginPath(); q.moveTo(560, y); q.lineTo(W, y); q.stroke(); }
    // щиток и лампочка
    q.fillStyle = '#6a7070'; q.fillRect(410, 640, 150, 230); q.strokeStyle = '#2a2e2e'; q.lineWidth = 6; q.strokeRect(410, 640, 150, 230); q.fillStyle = '#2a2e2e'; q.fillRect(470, 740, 30, 14);
    // наша дверь: открыта внутрь, оттуда тёплый свет
    q.fillStyle = '#3a2a20'; q.fillRect(630, 600, 370, 910); const ig = q.createLinearGradient(0, 620, 0, 1500); ig.addColorStop(0, '#8a5a3a'); ig.addColorStop(1, '#ffc888'); q.fillStyle = ig; q.fillRect(650, 620, 330, 880);
    q.fillStyle = 'rgba(80,50,30,.6)'; q.fillRect(700, 700, 120, 800); q.fillStyle = 'rgba(255,240,210,.5)'; q.fillRect(860, 680, 90, 260);
    paddedDoor(q, 940, 600, 120, 910); q.fillStyle = '#d8c8a0'; q.fillRect(780, 560, 70, 34); q.fillStyle = '#2a2010'; q.font = '600 26px Osw, sans-serif'; q.textAlign = 'center'; q.fillText('36', 815, 586);
    return c; });
  SHOTS.stairs = (u, d, t) => { const z = 1 + u * .012; g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2); g.drawImage(STAIRS(), 0, 0);
    const fl = .85 + .15 * (Math.sin(t * 23) > .9 ? -1 : 1); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 560, 450, 420, '#ffd890', .25 * fl); glowDot(g, 815, 1300, 520, '#ffb060', .35); g.restore();
    g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(560, 450, 16, 0, 7); g.fill(); g.strokeStyle = '#2a2a2a'; g.lineWidth = 4; for (let a = 0; a < 6; a++) { g.beginPath(); g.arc(560, 450, 26, a, a + .4); g.stroke(); }
    const L = LM({ dir: [1, -.3], rim: '#ffc890', rimK: 1.2, amb: '#6a6050', ambK: .35 });
    mom.screen(g, 800, 1505, 900, { hands: 'none', eyes: 'me', lips: .25 }, L);
    hero.screen(g, 340, 1760, 1150, { view: 'back', pose: 'walk', phase: t * 5 }, L);
    g.restore();
    const r = rng(402); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 30; i++) { const ph = (t * .05 + r()) % 1; g.fillStyle = `rgba(255,220,170,${.4 * Math.sin(ph * 3.14)})`; g.fillRect(700 + r() * 280, 1450 - ph * 600, 3, 3); } g.restore();
    return { sun: [.75, .65], rays: .2, bloom: .55, grade: 'warm', dof: [.6, .1] }; };
  // прихожая: пальто на крючке, пакет, приоткрытый шкаф; в конце — дверь на кухню
  const HALL = lazy('hallBg', () => { const c = canvas(W, H), q = c.getContext('2d'), r = rng(411);
    const vx = 540, vy = 900, bx0 = 340, bx1 = 740, by0 = 560, by1 = 1260;
    const poly = (pts, f) => { q.beginPath(); pts.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.closePath(); q.fillStyle = f; q.fill(); };
    poly([[0, 0], [W, 0], [bx1, by0], [bx0, by0]], '#cfc4b0');
    poly([[0, 0], [bx0, by0], [bx0, by1], [0, H]], '#8a6a52'); poly([[W, 0], [bx1, by0], [bx1, by1], [W, H]], '#7a5c46');
    q.strokeStyle = 'rgba(60,40,28,.35)'; q.lineWidth = 3; for (let k = 0; k <= 16; k++) { const y0 = k / 16 * H, ya = lerp(by0, by1, k / 16); q.beginPath(); q.moveTo(0, y0); q.lineTo(bx0, ya); q.stroke(); q.beginPath(); q.moveTo(W, y0); q.lineTo(bx1, ya); q.stroke(); }
    q.fillStyle = 'rgba(230,200,160,.18)'; for (let i = 0; i < 260; i++) { const k = r(), side = r() < .5, yy = r(); const x = side ? lerp(0, bx0, k) : lerp(W, bx1, k), y = lerp(yy * H, lerp(by0, by1, yy), k); q.beginPath(); q.arc(x, y, 6 * (1 - k * .7), 0, 7); q.fill(); }
    poly([[0, H], [bx0, by1], [bx1, by1], [W, H]], '#5a3c26');
    q.strokeStyle = 'rgba(20,10,4,.4)'; q.lineWidth = 3; for (let k = -6; k <= 6; k++) { q.beginPath(); q.moveTo(vx + k * 70, by1); q.lineTo(vx + k * 260, H); q.stroke(); } for (let k = 1; k < 10; k++) { const y = lerp(by1, H, Math.pow(k / 10, 1.6)); q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); }
    poly([[bx0, by0], [bx1, by0], [bx1, by1], [bx0, by1]], '#b8ac96');
    const kg = q.createLinearGradient(0, 640, 0, by1); kg.addColorStop(0, '#fff2dc'); kg.addColorStop(1, '#ffcf98'); q.fillStyle = kg; q.fillRect(455, 640, 170, 620);
    q.fillStyle = '#bcd4ff'; q.fillRect(520, 700, 90, 140); q.fillStyle = 'rgba(120,90,60,.35)'; q.fillRect(460, 900, 50, 360);
    q.strokeStyle = '#3a2a1c'; q.lineWidth = 10; q.strokeRect(455, 640, 170, 620);
    // шкаф на правой стене, дверца приоткрыта — щель
    poly([[790, 470], [1010, 300], [1010, 1720], [790, 1330]], '#4a3020'); q.strokeStyle = '#1a0c06'; q.lineWidth = 8; q.stroke();
    q.strokeStyle = '#070302'; q.lineWidth = 16; q.beginPath(); q.moveTo(902, 385); q.lineTo(902, 1525); q.stroke();
    q.fillStyle = '#c8a060'; q.fillRect(870, 900, 14, 60); q.fillRect(920, 900, 14, 60);
    // крючки на левой стене
    q.fillStyle = '#3a2a1c'; q.fillRect(90, 520, 230, 30);
    return c; });
  SHOTS.hall = (u, d, t, li) => { const n = li + 1, z = 1 + u * .015; g.save(); g.translate(W / 2, H * .55); g.scale(z, z); g.translate(-W / 2, -H * .55);
    g.drawImage(HALL(), 0, 0); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 540, 1000, 700, '#ffd8a0', .3); g.restore();
    coat.screen(g, 200, 1500, 980, { hanging: 1 }, LM({ dir: [1, -.2], rim: '#ffd8a0', rimK: .6, amb: '#5a4030', ambK: .4 }));
    // капли с пальто и лужа
    g.fillStyle = 'rgba(40,50,70,.45)'; g.beginPath(); g.ellipse(200, 1620, 150, 26, 0, 0, 7); g.fill();
    const r = rng(412); for (let i = 0; i < 7; i++) { const ph = (t * .8 + r()) % 1, x = 110 + r() * 180; g.fillStyle = `rgba(190,215,255,${.8 * (1 - ph * .5)})`; g.beginPath(); g.ellipse(x, 1490 + ph * 120, 5, 9, 0, 0, 7); g.fill(); }
    // пакет из магазина
    g.fillStyle = '#e8e4da'; g.beginPath(); g.moveTo(330, 1750); g.lineTo(560, 1750); g.lineTo(540, 1540); g.lineTo(350, 1540); g.closePath(); g.fill(); g.lineWidth = 9; g.strokeStyle = '#0b0d14'; g.stroke();
    g.beginPath(); g.ellipse(395, 1530, 30, 46, 0, Math.PI, 0); g.stroke(); g.beginPath(); g.ellipse(495, 1530, 30, 46, 0, Math.PI, 0); g.stroke();
    g.fillStyle = '#c8823a'; g.beginPath(); g.ellipse(420, 1545, 60, 30, -.2, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#f4f4f4'; g.fillRect(480, 1470, 50, 90); g.strokeRect(480, 1470, 50, 90); g.fillStyle = '#3a7ad8'; g.fillRect(480, 1500, 50, 22);
    // мама в проёме кухни (реплика 8): говорит, потом уходит вправо
    if (n === 8) { const go = ease(clamp((t - wordT(8, 'ушла')) / 1.2)), talk = talkAt(t, wordT(8, 'сказал') + .3, wordT(8, 'ушла') - .2);
      g.save(); g.globalAlpha = 1 - go; mom.screen(g, 540 + go * 140, 1262, 640, { hands: 'none', eyes: 'me', lips: .25, mouth: talk ? 'o' : 'line' }, LM({ dir: [0, -1], rim: '#fff0d0', rimK: 2, rimW: 9, litK: -.2, amb: '#3a2a20', ambK: .6 })); g.restore(); }
    hero.screen(g, 770, 2420, 1650, { view: 'back', pose: 'frozen' }, LM({ dir: [0, -1], rim: '#ffd8a0', rimK: 1 }));
    g.restore();
    return { sun: [.5, .45], rays: .2, bloom: .55, grade: 'warm', dof: [.55, .12] }; };
  // входная дверь изнутри: пять ударов, холод под дверью
  const KN9 = EP === 9 ? [0, .42, .84, 1.26, 1.68].map(a => wordT(9, 'постуч') + .55 + a) : [];
  const DOORIN = lazy('doorIn', () => { const c = canvas(W, H), q = c.getContext('2d');
    q.fillStyle = '#8a6a52'; q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(60,40,28,.35)'; q.lineWidth = 3; for (let x = 0; x < W; x += 54) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, H); q.stroke(); }
    q.fillStyle = '#3a2a1c'; q.fillRect(150, 90, 780, 1790); paddedDoor(q, 190, 130, 700, 1750);
    q.fillStyle = '#5a3c26'; q.fillRect(0, 1880, W, 60);
    return c; });
  function doorIn(t, frostK) { let j = 0; for (const k of KN9) if (t >= k) j = Math.max(j, Math.exp(-(t - k) * 16));
    g.save(); g.translate(Math.sin(t * 61) * j * 6, 0); g.drawImage(DOORIN(), 0, 0);
    // глазок, замок, цепочка
    g.fillStyle = '#c8a060'; g.beginPath(); g.arc(540, 560, 30, 0, 7); g.fill(); g.fillStyle = '#e8f0ff'; g.beginPath(); g.arc(540, 560, 14, 0, 7); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 540, 560, 60, '#cfe0ff', .5); g.restore();
    g.fillStyle = '#b89050'; g.fillRect(760, 1000, 60, 130); g.fillStyle = '#2a2010'; g.beginPath(); g.arc(790, 1090, 12, 0, 7); g.fill(); g.fillStyle = '#d8c090'; g.fillRect(700, 1030, 110, 26);
    g.strokeStyle = '#b8b0a0'; g.lineWidth = 7; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(880 - i * 26, 760 + Math.sin(i / 8 * 3.14) * 40, 14, 8, 0, 0, 7); g.stroke(); }
    g.restore();
    // холод снизу: синяя полоса и иней, растущий от порога
    g.save(); g.globalCompositeOperation = 'lighter'; const cg = g.createLinearGradient(0, H - 60, 0, H - 30); cg.addColorStop(0, 'rgba(120,160,255,0)'); cg.addColorStop(.6, `rgba(150,190,255,${.6 * frostK})`); cg.addColorStop(1, 'rgba(120,160,255,0)'); g.fillStyle = cg; g.fillRect(190, H - 60, 700, 30); g.restore();
    return j; }
  SHOTS.entry = (u, d, t) => { const z = 1.02 + u * .015; g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
    const j = doorIn(t, .3 + .7 * clamp(u / 4)); g.restore();
    g.save(); g.fillStyle = 'rgba(5,6,10,.55)'; g.beginPath(); g.ellipse(-60, H * .6, 260, 900, 0, 0, 7); g.fill(); g.restore();
    return { sun: [.5, .3], rays: 0, bloom: .5 + j * .3, grade: 'night', dof: [.5, .12] }; };
  // глазок: рыбий глаз, за дверью — мама, синие губы, иней
  const PC = canvas(W, H), pq = PC.getContext('2d');
  SHOTS.peep = (u, d, t, li) => { const n = li + 1, talk = li === -OFF && OFF ? talkAt(t, TL.lines[0].start, TL.lines[0].end) : n === 11 && talkAt(t, wordT(11, 'прошептал') + .3, LN(11).end);
    pq.setTransform(1, 0, 0, 1, 0, 0); pq.globalCompositeOperation = 'source-over'; pq.filter = 'none';
    pq.drawImage(STAIRS(), -300, -200, W * 1.4, H * 1.4); pq.fillStyle = 'rgba(30,50,90,.45)'; pq.fillRect(0, 0, W, H);
    const L = LM({ dir: [0, -1], rim: '#bcd4ff', rimK: 1.2, amb: '#40507a', ambK: .5, litK: -.1 });
    mom.screen(pq, 540, 2050, 1650, { hands: 'none', eyes: 'me', lips: 1, mouth: talk ? 'o' : 'line' }, L);
    const rr = rng(431); for (let i = 0; i < 160; i++) { pq.fillStyle = `rgba(235,245,255,${.3 + rr() * .5})`; pq.beginPath(); pq.arc(260 + rr() * 560, 380 + rr() * 1200, 2 + rr() * 4, 0, 7); pq.fill(); }
    breath(pq, t, 590, 1060, 800, { dx: .25, per: talk ? 1.1 : 1.8 });
    // в кадр: круг глазка
    g.fillStyle = '#050305'; g.fillRect(0, 0, W, H);
    const cx = 540, cy = 860, R = 500, zz = 1.08 + u * .01;
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip();
    g.save(); g.translate(cx, cy); g.scale(zz, zz); g.translate(-cx, -cy); g.drawImage(PC, 0, 0); g.restore();
    for (let k = 1; k <= 3; k++) { g.save(); g.beginPath(); g.arc(cx, cy, R * (1 - k * .06), 0, 7); g.arc(cx, cy, R, 0, 7, true); g.clip(); g.translate(cx, cy); g.scale(zz * (1 - k * .05), zz * (1 - k * .05)); g.translate(-cx, -cy); g.globalAlpha = .6; g.drawImage(PC, 0, 0); g.restore(); }
    const vg = g.createRadialGradient(cx, cy, R * .55, cx, cy, R); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.85)'); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.restore();
    g.strokeStyle = 'rgba(200,220,255,.25)'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, R - 3, 3.6, 5.2); g.stroke();
    return { sun: [.5, .45], rays: 0, bloom: .5, grade: 'night' }; };
  // кухня: чайник свистит; мама зовёт — а тень на стене наклонила голову слишком сильно
  const KITCHEN = lazy('kitchenBg', () => { const c = canvas(W, H), q = c.getContext('2d'), r = rng(441);
    q.fillStyle = '#b8b2a6'; q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(80,90,100,.35)'; q.lineWidth = 3; for (let x = 0; x < W; x += 90) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, 1300); q.stroke(); } for (let y = 0; y < 1300; y += 90) { q.beginPath(); q.moveTo(0, y); q.lineTo(W, y); q.stroke(); }
    q.fillStyle = '#5a88b8'; q.fillRect(0, 1080, W, 30);
    q.fillStyle = '#c8bca8'; q.fillRect(0, 1300, W, H);
    // окно: рассвет, дом напротив
    const wx = 640, wy = 160, ww = 380, wh = 620, sk = q.createLinearGradient(0, wy, 0, wy + wh); sk.addColorStop(0, '#4a5a90'); sk.addColorStop(.55, '#e8a0a0'); sk.addColorStop(1, '#ffc890'); q.fillStyle = sk; q.fillRect(wx, wy, ww, wh);
    q.fillStyle = '#2a2e44'; q.fillRect(wx + 40, wy + 260, 300, wh); q.fillStyle = 'rgba(255,210,140,.85)'; for (let i = 0; i < 30; i++) q.fillRect(wx + 60 + (i % 6) * 48, wy + 290 + Math.floor(i / 6) * 60, 22, 30);
    q.strokeStyle = '#f4f2ee'; q.lineWidth = 20; q.strokeRect(wx, wy, ww, wh); q.lineWidth = 12; q.beginPath(); q.moveTo(wx + ww / 2, wy); q.lineTo(wx + ww / 2, wy + wh); q.stroke();
    for (let i = 0; i < 500; i++) { const e = r(), x = e < .5 ? wx + r() * 70 : wx + ww - r() * 70, y = wy + r() * wh; q.fillStyle = `rgba(240,246,255,${r() * .55})`; q.fillRect(x, y, 3, 3); }
    q.fillStyle = '#f4f2ee'; q.fillRect(wx - 30, wy + wh, ww + 60, 26);
    // шкафчик и плита
    q.fillStyle = '#d8d0c0'; q.fillRect(30, 140, 440, 360); q.strokeStyle = '#5a5040'; q.lineWidth = 8; q.strokeRect(30, 140, 440, 360); q.beginPath(); q.moveTo(250, 140); q.lineTo(250, 500); q.stroke();
    q.fillStyle = '#f2f0ea'; q.fillRect(60, 1180, 420, 700); q.strokeStyle = '#3a3a3a'; q.lineWidth = 8; q.strokeRect(60, 1180, 420, 700); q.fillStyle = '#2a2a2a'; q.fillRect(60, 1180, 420, 40);
    q.fillStyle = '#1a1a1a'; q.fillRect(110, 1400, 320, 300); q.fillStyle = 'rgba(255,255,255,.2)'; q.fillRect(130, 1420, 60, 260);
    for (const [x, y] of [[150, 1196], [380, 1196]]) { q.fillStyle = '#3a3a3a'; q.beginPath(); q.ellipse(x, y, 70, 14, 0, 0, 7); q.fill(); }
    return c; });
  const SHADOW = lazy('creatShadow', () => { const c = canvas(600, 1400), q = c.getContext('2d'); drawCreature(q, { view: 'front', tilt: .75, smile: 1 }); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#000'; q.fillRect(0, 0, 600, 1400); return c; });
  const KET = EP === 9 ? wordT(12, 'засвист') : 1e9, CALL = EP === 9 ? wordT(12, 'позвал') + .2 : 1e9;
  SHOTS.kitchen = (u, d, t) => { const z = 1 + u * .02; g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-W / 2, -H / 2);
    g.drawImage(KITCHEN(), 0, 0); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 830, 600, 700, '#ffc890', .15); g.restore();
    // пламя конфорки и чайник
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 380, 1190, 90, '#4a7aff', .7 + .2 * Math.sin(t * 17)); g.restore();
    g.fillStyle = '#d8442a'; g.beginPath(); g.ellipse(380, 1110, 110, 80, 0, Math.PI, 0); g.lineTo(490, 1180); g.lineTo(270, 1180); g.closePath(); g.fill(); g.lineWidth = 10; g.strokeStyle = '#0b0d14'; g.stroke();
    g.beginPath(); g.moveTo(275, 1140); g.lineTo(200, 1070); g.lineTo(215, 1060); g.lineTo(285, 1120); g.fill(); g.stroke(); g.beginPath(); g.arc(380, 1035, 60, Math.PI, 0); g.lineWidth = 12; g.stroke(); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(320, 1080, 30, 70);
    if (t > KET) { const r = rng(Math.floor(t * 10)); g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 14; i++) { const ph = ((t * 2.5 + i / 14) % 1); glowDot(g, 200 - ph * 260 + (r() - .5) * 30, 1060 - ph * 380 - ph * ph * 200, 30 + ph * 90, '#e8f0ff', .35 * (1 - ph)); } g.restore(); }
    // тень на стене: не её — голова наклонена слишком сильно
    g.save(); g.globalAlpha = .38; g.filter = 'blur(10px)'; g.drawImage(SHADOW(), 330, 330, 420, 980); g.restore();
    const talk = talkAt(t, CALL, CALL + 1.6);
    if (JUICY) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 380, 1150, 260, '#4a7aff', .25 + .1 * Math.sin(t * 19)); glowDot(g, 840, 560, 520, '#ffb070', .22); g.restore(); }
    mom.screen(g, 700, 1830, 1350, { hands: 'none', eyes: 'me', lips: .25, mouth: talk ? 'o' : 'line' }, LM({ dir: [1, -.5], rim: '#ffd8a0', rimK: 1.2, amb: '#8a7a6a', ambK: .35 }));
    g.restore();
    if (JUICY) { // передний план не в фокусе: косяк двери слева и чашка на столе снизу — глубина кадра
      g.save(); g.filter = 'blur(14px)'; g.fillStyle = '#1a120e'; g.fillRect(-40, -40, 150, H + 80); g.fillStyle = '#3a2a20'; g.fillRect(90, -40, 26, H + 80);
      g.fillStyle = '#2a1c16'; g.beginPath(); g.ellipse(W / 2, H + 120, W * .75, 240, 0, 0, 7); g.fill();
      g.fillStyle = '#d8d0c4'; g.beginPath(); g.roundRect(780, 1700, 200, 230, 30); g.fill(); g.fillStyle = '#b04030'; g.fillRect(780, 1760, 200, 40); g.restore(); }
    return { sun: [.75, .3], rays: .15, bloom: JUICY ? .5 : .35, grade: 'warm', dof: [.55, .12] }; };

  // ======== холодный старт и «Ранее» (версия с доработками) ========
  SHOTS.cold = (u, d, t, li) => EP >= 10 ? SHOTS.hallmom(u, d, t, li) : SHOTS.peep(u, d, t, li);
  SHOTS.recap = (u, d, t, li) => { const fx = EP >= 10 ? SHOTS.peep(u, d, t, li) : SHOTS.ask(u, d, t, li);
    g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsl(0,0%,50%)'; g.globalAlpha = .75; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = '#a07850'; g.globalAlpha = .35; g.fillRect(0, 0, W, H); g.restore();
    return Object.assign({}, fx, { grade: 'night', rays: 0 }); };
  // ======== серия 10: открыл дверь маме с крыши ========
  const KEY10 = EP === 10 ? [wordT(1, 'ключ') + .35, wordT(1, 'оборот') + .25] : [];
  const OPEN10 = EP === 10 ? LN(2).start : 1e9, BLINK10 = EP === 10 ? wordT(8, 'мигнул') + .3 : 1e9, OFF10 = EP === 10 ? wordT(9, 'погасл') : 1e9, STEP10 = EP === 10 ? wordT(9, 'шаг') : 1e9;
  const LANDING = lazy('landing10', () => { const c = canvas(W, H), q = c.getContext('2d'), r = rng(1001);
    // стены прихожей вокруг проёма
    q.fillStyle = '#7a5c46'; q.fillRect(0, 0, W, H); q.strokeStyle = 'rgba(60,40,28,.35)'; q.lineWidth = 3; for (let x = 0; x < W; x += 54) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, H); q.stroke(); }
    q.fillStyle = 'rgba(230,200,160,.14)'; for (let i = 0; i < 300; i++) { q.beginPath(); q.arc(r() * W, r() * H, 5, 0, 7); q.fill(); }
    // проём: тёмная лестничная клетка, синий холод
    const X0 = 250, X1 = 830, Y0 = 260, Y1 = 1760; const bg = q.createLinearGradient(0, Y0, 0, Y1); bg.addColorStop(0, '#0a1020'); bg.addColorStop(.6, '#1a2a48'); bg.addColorStop(1, '#2a3a5a');
    q.fillStyle = bg; q.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
    q.fillStyle = '#18233a'; q.fillRect(X0, 1480, X1 - X0, Y1 - 1480); q.strokeStyle = 'rgba(0,0,0,.4)'; q.lineWidth = 3; for (let x = X0; x < X1; x += 60) { q.beginPath(); q.moveTo(x, 1480); q.lineTo(x + 20, Y1); q.stroke(); }
    q.fillStyle = '#2e3a50'; q.fillRect(X0 + 30, 520, 120, 180); q.strokeStyle = '#121a28'; q.lineWidth = 5; q.strokeRect(X0 + 30, 520, 120, 180);   // щиток напротив
    q.strokeStyle = '#121822'; q.lineWidth = 6; for (let x = X1 - 200; x < X1; x += 40) { q.beginPath(); q.moveTo(x, 1180); q.lineTo(x, 1480); q.stroke(); } q.lineWidth = 18; q.strokeStyle = '#2a1a10'; q.beginPath(); q.moveTo(X1 - 220, 1180); q.lineTo(X1 + 20, 1140); q.stroke();
    // коробка двери
    q.fillStyle = '#3a2a1c'; q.fillRect(X0 - 50, Y0 - 50, 50, Y1 - Y0 + 50); q.fillRect(X1, Y0 - 50, 50, Y1 - Y0 + 50); q.fillRect(X0 - 50, Y0 - 50, X1 - X0 + 100, 50);
    // порог
    q.fillStyle = '#5a3c26'; q.fillRect(X0 - 50, Y1, X1 - X0 + 100, 40); q.fillStyle = '#4a321e'; q.fillRect(0, Y1 + 40, W, H);
    q.strokeStyle = 'rgba(20,10,4,.4)'; for (let k = -8; k <= 8; k++) { q.beginPath(); q.moveTo(540 + k * 70, Y1 + 40); q.lineTo(540 + k * 160, H); q.stroke(); }
    // открытая дверь — внутрь, вдоль правой стены
    q.save(); q.beginPath(); q.moveTo(X1 + 50, Y0 - 50); q.lineTo(W + 10, Y0 - 230); q.lineTo(W + 10, Y1 + 260); q.lineTo(X1 + 50, Y1 + 40); q.closePath(); q.fillStyle = '#6a2a24'; q.fill(); q.strokeStyle = '#1a0806'; q.lineWidth = 8; q.stroke(); q.clip();
    q.strokeStyle = 'rgba(30,8,6,.6)'; q.lineWidth = 4; for (let k = 0; k < 9; k++) { q.beginPath(); q.moveTo(X1 + 50, Y0 + k * 180); q.lineTo(W + 10, Y0 - 160 + k * 230); q.stroke(); } q.restore();
    return c; });
  function frostCreep(k, t) { if (k <= 0) return; const r = rng(1010); g.save();
    for (let i = 0; i < 160; i++) { const a = r(), len = r(); if (len > k) continue; const x = 250 + a * 580 + (r() - .5) * 200 * len, y = 1760 + len * 160 + r() * 20;
      g.strokeStyle = `rgba(225,238,255,${.55 * (1 - len / Math.max(k, .01) * .5)})`; g.lineWidth = 2 + r() * 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 60, y + 20 + r() * 50); g.stroke(); }
    const fg = g.createLinearGradient(0, 1760, 0, 1760 + 200 * k); fg.addColorStop(0, 'rgba(200,225,255,.35)'); fg.addColorStop(1, 'rgba(200,225,255,0)'); g.fillStyle = fg; g.fillRect(200, 1760, 680, 200 * k); g.restore(); }
  function torchHandX(X, Y, s, on) {   // ладонь с маленьким фонариком
    g.save(); g.translate(X, Y); g.scale(s, s);
    g.fillStyle = '#c8d4ec'; g.beginPath(); g.ellipse(0, 0, 70, 46, -.2, 0, 7); g.fill(); g.lineWidth = 8; g.strokeStyle = '#0b0d14'; g.stroke();
    g.fillStyle = '#d8442a'; g.beginPath(); g.roundRect(-46, -28, 92, 30, 8); g.fill(); g.stroke(); g.fillStyle = '#c8ccd8'; g.fillRect(36, -30, 16, 34); g.strokeRect(36, -30, 16, 34);
    g.fillStyle = 'rgba(235,245,255,.8)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(-60 + i * 15, 30 + Math.sin(i * 2) * 8, 3, 0, 7); g.fill(); }
    g.restore();
    if (on > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, X + 50 * s, Y - 14 * s, 260 * s, '#fff2c0', .8 * on); glowDot(g, X + 50 * s, Y - 14 * s, 900 * s, '#ffd890', .25 * on); g.restore(); } }
  SHOTS.threshold = (u, d, t, li) => { const n = li + 1, z = 1 + u * .012; g.save(); g.translate(W / 2, H * .5); g.scale(z, z); g.translate(-W / 2, -H * .5);
    g.drawImage(LANDING(), 0, 0);
    const fl = Math.sin(t * 29) > .93 ? .4 : 1; g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 540, 300, 360, '#9ab8ff', .28 * fl); g.restore();
    const talk = n === 3 && talkAt(t, wordT(3, 'позови') - .1, LN(3).end) || n === 7 && false;
    const L = LM({ dir: [0, -1], rim: '#bcd4ff', rimK: 1.4, rimW: 8, amb: '#40507a', ambK: .5, litK: -.05 });
    mom.screen(g, 540, 1770, 1250, { hands: 'none', eyes: 'me', lips: 1, mouth: talk ? 'o' : 'line' }, L);
    const rr = rng(1020); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(235,245,255,${.3 + rr() * .5})`; g.beginPath(); g.arc(380 + rr() * 320, 500 + rr() * 900, 2 + rr() * 3, 0, 7); g.fill(); }
    breath(g, t, 560, 820, 700, { dx: .2, per: talk ? 1.1 : 1.9 });
    // фонарик в ладони (реплики 7–8): три коротких вспышки
    if (n >= 7) { const up = ease(clamp((t - wordT(7, 'разжал')) / .5)); let on = 0; if (n === 8) for (let k = 0; k < 3; k++) { const a = BLINK10 + k * .42; if (t > a && t < a + .2) on = 1; }
      torchHandX(640, 1080 - up * 120, 1.4, on); if (on) { g.save(); g.fillStyle = 'rgba(255,240,200,.12)'; g.fillRect(0, 0, W, H); g.restore(); } }
    frostCreep(clamp((t - OPEN10) / 9) * 1, t);
    snowfall(g, t, { n: 50, big: 5, a: .5, wind: -.2, seed: 1030 });
    hero.screen(g, 250, 2500, 1700, { view: 'back', pose: 'frozen' }, LM({ dir: [0, -1], rim: '#bcd4ff', rimK: 1.2 }));
    g.restore();
    // распахивание двери (реплика 2): белая вспышка холода
    if (n === 2) { const k = clamp((t - OPEN10 - .2) / .6); if (k < 1) { g.save(); g.fillStyle = `rgba(200,220,255,${.5 * (1 - k)})`; g.fillRect(0, 0, W, H); g.restore(); } }
    return { sun: [.5, .16], rays: .2, bloom: .55, grade: 'night', dof: [.5, .1] }; };
  SHOTS.hallmom = (u, d, t, li) => { const n = li + 1, z = 1 + u * .015, dark = clamp((t - OFF10) / .25), cold = li === -OFF && OFF;
    const stepK = ease(clamp((t - STEP10) / .7));
    g.save(); g.translate(W / 2, H * .55); g.scale(z, z); g.translate(-W / 2, -H * .55);
    g.drawImage(HALL(), 0, 0); coat.screen(g, 200, 1500, 980, { hanging: 1 }, LM({ dir: [1, -.2], rim: '#ffd8a0', rimK: .6, amb: '#5a4030', ambK: .4 }));
    // лампа под потолком и световое пятно на полу — без тени
    const lampOn = 1 - dark, fl = cold ? .55 : 1;
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(540, 0); g.lineTo(540, 230); g.stroke(); g.fillStyle = '#5a4a3a'; g.beginPath(); g.moveTo(470, 280); g.lineTo(610, 280); g.lineTo(570, 230); g.lineTo(510, 230); g.closePath(); g.fill();
    g.fillStyle = lampOn > .5 ? '#fff4d0' : '#3a3428'; g.beginPath(); g.arc(540, 292, 22, 0, 7); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, 540, 300, 500, '#ffd890', .35 * lampOn * fl);
    const pg = g.createRadialGradient(560, 1560, 20, 560, 1560, 380); pg.addColorStop(0, `rgba(255,220,150,${.4 * lampOn * fl})`); pg.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = pg; g.save(); g.translate(560, 1560); g.scale(1, .25); g.translate(-560, -1560); g.fillRect(100, 1100, 920, 920); g.restore();
    g.restore();
    const my = 1560 + stepK * 120, mh = 1000 + stepK * 180;
    mom.screen(g, 560, my, mh, { hands: 'none', eyes: 'me', lips: .25, mouth: (n === 6 && talkAt(t, wordT(6, 'не') - .1, LN(6).end)) || (cold && talkAt(t, TL.lines[0].start, TL.lines[0].end)) ? 'o' : 'line' }, LM({ dir: [0, -1], rim: '#fff0d0', rimK: 1.6, rimW: 8, amb: '#5a4030', ambK: .45, litK: .08 }));
    g.restore();
    // темнота: холодный старт приглушён, после «погасла» — почти чёрно, светятся только глаза
    const dk = cold ? .45 : dark * .88; if (dk > 0) { g.save(); g.fillStyle = `rgba(4,5,10,${dk})`; g.fillRect(0, 0, W, H); g.restore(); }
    if (dark > 0) { const ey = H * .55 + (my - mh * .79 - H * .55) * z; g.save(); g.globalCompositeOperation = 'lighter'; for (const ex of [-1, 1]) glowDot(g, 560 + ex * mh * .043 * z, ey, 40, '#ffe8b0', .9 * dark); g.restore(); }
    hero.screen(g, 900, 2450, 1650, { view: 'back', pose: 'frozen' }, LM({ dir: [0, -1], rim: '#ffd8a0', rimK: 1 - dark * .8 }));
    return { sun: [.5, .16], rays: .25 * (1 - dark), bloom: .6, grade: dark > .5 ? 'night' : 'warm', dof: [.55, .12] }; };
  SHOTS.choicebg = EP >= 10 ? ((u, d, t) => SHOTS.threshold(u * .2, d, t, 7)) : EP >= 9 ? ((u, d, t) => SHOTS.entry(u * .2, d, t)) : (u, d, t) => SHOTS.plank(u * .3, d, EP >= 8 ? Math.max(t, DAWN0 + 9) : t);


  // виртуальная камера: смена плана на каждой фразе (line.cams[k] = [центр x, центр y, зум]) и «удар» зумом на слове (line.punch)
  const out2 = canvas(W, H), g2 = out2.getContext('2d');
  function camFor(t, L) { if (!L || !L.cams || t < L.start - .3) return null; const ws = L.words || [], st = [L.start - .3];
    ws.forEach((w, i) => { if (i && /[.!?…]»?$/.test(ws[i - 1].w)) st.push(w.t - .06); });
    let k = 0; st.forEach((a, i) => { if (t >= a) k = i; }); const c = L.cams[Math.min(k, L.cams.length - 1)];
    let z = c[2] * (1 + (t - st[k]) * .012);
    let shk = 0;
    for (const [sub, pz] of L.punch || []) { const w = ws.find(w => w.w.toLowerCase().includes(sub)); if (w && w.t >= st[k] && t >= w.t) { const q = clamp((t - w.t) / .16);
      z *= JUICY ? lerp(1, pz, q < 1 ? ease(q) * 1.08 : 1 + .08 * Math.exp(-(t - w.t - .16) * 14) * Math.cos((t - w.t) * 40)) : lerp(1, pz, ease(q)); if (JUICY) shk = Math.max(shk, Math.exp(-(t - w.t) * 7)); } }
    return [c[0], c[1], z, shk]; }
  return { list: Object.keys(SHOTS), has: n => n in SHOTS,
    draw(name, info) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      NOW = info.t; const cur = EP >= 8 && info.cur !== undefined ? info.cur : info.li;
      const fx = SHOTS[name](info.u, info.dur, info.t, cur - OFF) || {};
      if (JUICY) fx.juice = 1;
      const cam = camFor(info.t, TL.lines[cur]) || (JUICY ? [.5, .5, 1, 0] : null); if (!cam || (cam[2] < 1.001 && !JUICY)) return { canvas: out, fx };
      const [cx, cy, z] = cam, sw = W / z, sh = H / z, shk = cam[3] || 0;
      const sx = clamp(cx * W - sw / 2 + Math.sin(info.t * 83) * shk * 14 / z, 0, W - sw), sy = clamp(cy * H - sh / 2 + Math.cos(info.t * 71) * shk * 10 / z, 0, H - sh);
      g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = 'source-over'; g2.globalAlpha = 1; g2.filter = JUICY ? 'saturate(1.22) contrast(1.07)' : 'none'; g2.imageSmoothingQuality = 'high'; g2.drawImage(out, sx, sy, sw, sh, 0, 0, W, H); g2.filter = 'none';
      if (fx.sun) fx.sun = [(fx.sun[0] * W - sx) / sw, (fx.sun[1] * H - sy) / sh];
      return { canvas: out2, fx }; } };
}
