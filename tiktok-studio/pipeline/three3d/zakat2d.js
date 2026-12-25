// «Идти за закатом», серия 5+: рисованный 2D-мир — снежная равнина в вечных сумерках,
// низкое неподвижное солнце впереди, ночь за спиной, колонна с фонарями.
import { W, H, clamp, lerp, sst, ease, rng, canvas, mix, rgb, shade, noise2, Stage, litSprite, contact,
  Puppet, snowfall, breath, glowDot, paintRange, ridge } from './paint2d.js';
import { drawLeva, drawMisha, drawElder, drawWalker, drawSled, lantern, drawStranger, drawMom } from './zchars.js';
import { aliveKit } from './alive2d.js';

export function buildZakat2D(TL) {
  const K = aliveKit(TL), OFF = K.OFF, LN = n => TL.lines[n - 1 + OFF], EP = TL.number || 5;
  const wordsT = (n, sub) => (LN(n).words || []).filter(w => w.w.toLowerCase().includes(sub)).map(w => w.t);
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const out = canvas(W, H), g = out.getContext('2d');
  const leva = Puppet(drawLeva, 600, 1400, 1.6, 1345), vera = Puppet(drawElder, 600, 1400, 1.82, 1350), misha = Puppet(drawMisha, 600, 1400, 1.2, 1345);
  const momP = Puppet(drawMom, 600, 1400, 1.7, 1345); K.animate(leva, 1.3); K.animate(momP, 2.9);
  const walker = Puppet(drawWalker, 400, 1000, 1.75, 965), sled = Puppet(drawSled, 1200, 500, 1.08, 462), stranger = Puppet(drawStranger, 600, 1400, 1.85, 1350);
  const Z = { zen: '#0d1230', mid: '#3a2f5c', hor: '#ff9a52', sun: '#ffb466', sunCore: '#fff0c8', snowLit: '#e2aa98', snow: '#9a9ac8', snowSh: '#3a3f78', snowDeep: '#1e2250', haze: '#e88a6a', night: '#04050e' };
  const LZ = (o = {}) => Object.assign({ dir: [1, -.15], rim: '#ffb070', rimK: 1.1, rimW: 7, amb: '#3a3f78', ambK: .3, bounce: '#8a7ab0', bounceK: .2, shadow: '#14183a', shadowK: .4, litK: .1 }, o);
  const SHOTS = {}, cache = {}; const lazy = (n, b) => () => cache[n] || (cache[n] = b());

  // ---------- живопись ----------
  function duskSky(q, w, h, horV, sunU, o = {}) {   // sunU — доля ширины, где солнце; слева от него — ночь
    const sy = h * horV;
    const gr = q.createLinearGradient(0, 0, 0, sy); gr.addColorStop(0, Z.zen); gr.addColorStop(.55, Z.mid); gr.addColorStop(.85, '#b85a5a'); gr.addColorStop(1, Z.hor);
    q.fillStyle = gr; q.fillRect(0, 0, w, sy + 2);
    // ночь наползает с противоположной стороны
    const nx = q.createLinearGradient(w * sunU, 0, w * (sunU > .5 ? sunU - 1.3 : sunU + 1.3), 0); nx.addColorStop(0, 'rgba(4,5,14,0)'); nx.addColorStop(.5, 'rgba(4,5,14,.35)'); nx.addColorStop(1, 'rgba(4,5,14,.85)'); q.fillStyle = nx; q.fillRect(0, 0, w, sy);
    const r = rng(o.seed || 3); for (let i = 0; i < 500; i++) { const x = r() * w, y = r() * sy * .8, far = Math.abs(x / w - sunU); if (r() > far * 1.3) continue; q.fillStyle = `rgba(230,236,255,${.3 + r() * .6})`; q.fillRect(x, y, r() < .05 ? 2 : 1, r() < .05 ? 2 : 1); }
    // солнце: огромный приплюснутый диск у горизонта, с полосами
    const sx = w * sunU; for (const [rr, a] of [[w * .9, .3], [w * .4, .4], [w * .15, .6]]) glowDot(q, sx, sy, rr, Z.sun, a * (o.glow ?? 1));
    if (o.disk !== false) { q.save(); q.beginPath(); q.rect(0, 0, w, sy); q.clip(); const R = (o.sunR || 90); const dg = q.createRadialGradient(sx, sy, 0, sx, sy, R); dg.addColorStop(0, Z.sunCore); dg.addColorStop(.7, '#ffcf8a'); dg.addColorStop(1, '#ff8a4a'); q.fillStyle = dg; q.beginPath(); q.ellipse(sx, sy + R * .35, R * 1.08, R * .9, 0, 0, 7); q.fill();
      q.fillStyle = 'rgba(180,70,60,.35)'; for (let i = 0; i < 4; i++) q.fillRect(sx - R * 1.2, sy - R * .4 + i * R * .2, R * 2.4, R * .05); q.restore(); }
    // слоистые облака, подсвеченные снизу
    for (let i = 0; i < 16; i++) { const x = r() * w, y = sy * (.35 + r() * .55), rw = w * (.15 + r() * .35), lit = Math.max(0, 1 - Math.abs(x / w - sunU) * 1.4);
      q.save(); q.translate(x, y); q.scale(1, .07 + r() * .05); const cg = q.createRadialGradient(0, 0, 0, 0, 0, rw); cg.addColorStop(0, rgb(mix('#4a3a6a', '#ffb07a', lit), .55)); cg.addColorStop(1, rgb('#4a3a6a', 0)); q.fillStyle = cg; q.beginPath(); q.arc(0, 0, rw, 0, 7); q.fill(); q.restore(); }
  }
  // снежная равнина на плане d: верхняя кромка — пологие заструги, освещение со стороны солнца
  function snowField(q, M, o) {
    const r = rng(o.seed), Nz = noise2(o.seed), yb = M.Y(o.y0 ?? 0), sunX = o.sunX ?? M.w * .8;
    q.beginPath(); q.moveTo(-10, M.h + 10); for (let x = -10; x <= M.w + 10; x += 8) q.lineTo(x, yb - (o.top ?? .3) * M.k * Nz.fbm(x / (M.k * 3) + o.seed, .5, 3)); q.lineTo(M.w + 10, M.h + 10); q.closePath();
    const gr = q.createLinearGradient(0, yb, 0, M.h); gr.addColorStop(0, rgb(mix(Z.snowLit, Z.haze, o.hz ?? .3))); gr.addColorStop(.15, rgb(mix(Z.snow, Z.snowLit, .4))); gr.addColorStop(1, rgb(Z.snowSh)); q.fillStyle = gr; q.fill();
    q.save(); q.clip();
    // тёплая дорожка от солнца по насту
    const sg = q.createRadialGradient(sunX, yb, 0, sunX, yb, M.w * .8); sg.addColorStop(0, 'rgba(255,170,110,.32)'); sg.addColorStop(1, 'rgba(255,190,130,0)'); q.save(); q.translate(sunX, yb); q.scale(1, .35); q.translate(-sunX, -yb); q.fillStyle = sg; q.fillRect(0, yb - M.w, M.w, M.w * 2); q.restore();
    // заструги: длинные мягкие гребни с тенью к зрителю и светом к солнцу
    for (let i = 0; i < (o.n || 260); i++) { const y = yb + Math.pow(r(), 1.3) * (M.h - yb), s = 1 + (y - yb) / 120, x = r() * M.w, L = (40 + r() * 160) * s;
      q.strokeStyle = rgb(Z.snowSh, .18 + r() * .15); q.lineWidth = 2 * s; q.beginPath(); q.moveTo(x, y); q.quadraticCurveTo(x + L / 2, y - 4 * s, x + L, y + 2 * s); q.stroke();
      q.strokeStyle = rgb(Z.snowLit, .35); q.lineWidth = 1.2 * s; q.beginPath(); q.moveTo(x + 2, y - 2 * s); q.quadraticCurveTo(x + L / 2, y - 6 * s, x + L, y); q.stroke(); }
    for (let i = 0; i < 2000; i++) { const y = yb + r() * (M.h - yb), x = r() * M.w; q.fillStyle = `rgba(255,${220 + r() * 35},${200 + r() * 55},${.3 + r() * .5})`; q.fillRect(x, y, 1.5, 1.5); }
    q.restore();
  }
  function farRange(st, d, o) { st.plane(d, (q, M) => paintRange(q, M, { seed: o.seed, height: o.h, col: o.col, haze: o.haze || Z.haze, lit: '#ffd0a0', sunSide: 1, lo: .15, rough: .58 }), { res: .5, mw: o.mw }); }
  function plainWorld(cam, o = {}) {
    const st = Stage(cam);
    st.plane(9000, (q, M) => duskSky(q, M.w, M.h, M.horizon / M.h, o.sunU ?? .78, { seed: o.seed || 4, sunR: (o.sunR || 70) * M.res * 2 }), { res: .5, margin: 1.35, mw: o.mw });
    farRange(st, 4000, { seed: 11, h: 700, col: '#5a4a7a', haze: '#d8807a', mw: o.mw });
    farRange(st, 1800, { seed: 12, h: 260, col: '#3e3a6a', haze: '#b0707a', mw: o.mw });
    for (const [d, sd] of (o.bands || [[600, 21], [180, 22], [60, 23], [20, 24], [7, 25]])) st.plane(d, (q, M) => snowField(q, M, { seed: sd, top: d > 100 ? 3 : d > 30 ? 1.2 : .5, hz: clamp(d / 600) * .8, sunX: M.w * (o.sunU ?? .78) }), { mw: o.mw, blur: o.blurAt ? o.blurAt(d) : 0 });
    return st;
  }
  function lanternGlow(X, Y, s, t, k = 1, seed = 0) { const fl = .9 + .1 * Math.sin(t * 11 + seed * 3) * Math.sin(t * 7.3 + seed); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, X, Y, s * 2.6 * fl, '#ffb050', .45 * k); glowDot(g, X, Y, s * .5, '#fff0c0', .9 * k); g.restore(); }
  // колонна: люди и сани, стоят цепочкой от (x0,d0) к (x1,d1)
  const COL = []; { const r = rng(7); for (let i = 0; i < 22; i++) { const k = i / 21; COL.push({ x: lerp(-3, 26, k) + (r() - .5) * 1.4, d: lerp(9, 70, k * k * .7 + k * .3), seed: Math.floor(r() * 5), sled: r() < .25, lamp: r() < .7 }); } }
  function column(st, t, list, L, o = {}) {
    COL.forEach((p, i) => { if (o.skip && o.skip(p, i)) return; list.push({ d: p.d, fn: () => {
      if (p.sled) sled.draw(g, st, p.x + 1.6, 0, p.d + .3, { seed: p.seed }, L, { scale: 1 });
      const r = walker.draw(g, st, p.x, 0, p.d, { seed: p.seed, phase: 0, lamp: p.lamp ? 1 : 0 }, L, { flip: o.flip ? 1 : 0, shadow: { squash: .45, skew: -1.5, k: .35, blur: 3 } });
      if (p.lamp) { const [X, Y, s] = st.P(p.x + (o.flip ? -.3 : .3), .95, p.d); lanternGlow(X, Y, s * .35, t, 1, i); } } }); });
  }

  // ======== 1/5. Лёва и Вера — двое на снегу, колонна за ними ========
  SHOTS.vera = (() => { const get = lazy('vera', () => plainWorld({ x: 0, y: 1.35, z: 0, F: 1400, tilt: -60 }, { blurAt: d => d > 15 && d < 200 ? 2 : 0 }));
    return (u, d, t, li) => { const st = get(), n = li + 1, list = [];
      column(st, t, list, LZ({ rimW: 3 }), { skip: p => p.d < 12 });
      const talk = EP === 5 && n === 5 && t > LN(5).start + .1 && Math.sin(t * 13) > -.2;
      list.push({ d: 3.6, fn: () => { vera.draw(g, st, .75, 0, 3.6, { lamp: 1, eyes: EP === 5 && n === 5 ? 'dot' : 'down', mouth: talk ? 'o' : 'line' }, LZ(), { contact: .4, shadow: { squash: .4, skew: -1.4, k: .4, blur: 4 } });
        const [X, Y, s] = st.P(.75 + .17, .62, 3.6); lanternGlow(X, Y, s * .25, t, 1.3); } });
      list.push({ d: 3.2, fn: () => leva.draw(g, st, -.75, 0, 3.2, { view: 'side', pose: 'stand', frost: 1, scarf: .7, mouth: EP === 5 && n === 1 && Math.sin(t * 12) > 0 && t < LN(1).end ? 'o' : 'line' }, LZ(), { contact: .4, shadow: { squash: .4, skew: -1.4, k: .4, blur: 4 } }) });
      st.draw(g, { z: u * .12, x: Math.sin(u * .3) * .05 }, list);
      const [bx, by, bs] = st.P(-.45, 1.38, 3.2); breath(g, t, bx, by, bs, { dx: .7, per: 2.2 });
      snowfall(g, t, { n: 70, big: 5, a: .5, wind: .8, speed: .5, seed: 81, col: '255,225,205' });
      return { sun: [.84, .36], rays: .45, bloom: .65, grade: 'dusk' }; };
  })();
  // ======== 2. колонна замолчала ========
  SHOTS.column = (() => { const get = lazy('column', () => plainWorld({ x: 3, y: 2.2, z: 0, F: 1400, tilt: -160 }, { sunU: .66 }));
    return (u, d, t) => { const st = get(), list = []; column(st, t, list, LZ({ rimW: 4 }));
      list.push({ d: 4.5, fn: () => leva.draw(g, st, 2.0, 0, 4.5, { view: 'back', pose: 'stand' }, LZ(), { shadow: { squash: .5, skew: -1.4, k: .4, blur: 4 } }) });
      st.draw(g, { z: u * .3 }, list);
      snowfall(g, t, { n: 60, big: 4, a: .45, wind: .9, speed: .4, seed: 82, col: '255,225,205' });
      return { sun: [.66, .38], rays: .6, bloom: .65, grade: 'dusk' }; };
  })();
  // ======== 3/4/8/13. Вера крупно в свете фонаря ========
  SHOTS.veraclose = (() => { const get = lazy('veraclose', () => { const st = plainWorld({ x: 0, y: 1.55, z: 0, F: 1400, tilt: 60 }, { blurAt: d => d > 4 ? 6 : 0 }); return st; });
    return (u, d, t, li) => { const st = get(), n = li + 1, list = [];
      column(st, t, list, LZ({ rimW: 3, blur: 3 }), { skip: p => p.d < 14 });
      const speaking = { 3: [wordT(3, 'спросил') + .3, 9], 8: [LN(8).start, wordT(8, 'сказал') - .1], 13: [wordT(13, 'решай') - .05, 9] }[n];
      const talk = speaking && t > speaking[0] && t < Math.min(speaking[1], LN(n).end) && Math.sin(t * 13) > -.2;
      const eyes = n === 4 ? 'dot' : n === 8 ? 'down' : 'dot';
      list.push({ d: 1.45, fn: () => { vera.draw(g, st, .02, -.15, 1.45, { lamp: 1, eyes, mouth: talk ? 'o' : 'line', headX: n === 4 ? Math.round(Math.sin(t * 3) * 3) * 2 : 0 }, LZ({ rimK: 1.2, litK: .18 }));
        const [X, Y, s] = st.P(.18, .5, 1.45); lanternGlow(X, Y, s * .2, t, 1.6); } });
      st.draw(g, { z: u * .06 }, list);
      // тёплый свет фонаря снизу на лицо
      const [fx, fy, fs] = st.P(.02, 1.45, 1.45); g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, fx, fy + fs * .4, fs * .9, '#ffb060', .5); g.restore();
      breath(g, t, fx - 20, fy + fs * .08, fs, { dx: -.5, per: talk ? 1.3 : 2.4 });
      snowfall(g, t, { n: 70, big: 12, a: .55, wind: .7, speed: .5, seed: 83, col: '255,225,205' });
      return { sun: [.84, .42], rays: .2, bloom: .6, grade: 'dusk', dof: [.3, .1] }; };
  })();
  // ======== 6. «Когда солнце остановилось…» — старая картина-воспоминание ========
  SHOTS.past = (() => { const get = lazy('past', () => { const st = plainWorld({ x: 0, y: 2.4, z: 0, F: 1400, tilt: -120 }, { sunU: .5, sunR: 60 });
      // люк в снегу и свет из-под земли
      st.plane(24, (q, M) => { const [X, Y] = [M.X(6), M.Y(0) + 30]; const hg = q.createRadialGradient(X, Y, 0, X, Y, 9 * M.k); hg.addColorStop(0, 'rgba(255,200,120,.9)'); hg.addColorStop(.25, 'rgba(255,170,90,.35)'); hg.addColorStop(1, 'rgba(255,170,90,0)'); q.fillStyle = hg; q.fillRect(X - 9 * M.k, Y - 9 * M.k, 18 * M.k, 18 * M.k);
        q.fillStyle = '#2a2020'; q.beginPath(); q.ellipse(X, Y, 1.6 * M.k, .35 * M.k, 0, 0, 7); q.fill(); q.fillStyle = '#ffd08a'; q.beginPath(); q.ellipse(X, Y, 1.3 * M.k, .26 * M.k, 0, 0, 7); q.fill(); });
      return st; });
    return (u, d, t) => { const st = get(), list = [], k = u / d;
      // одни уходят к закату (влево-вдаль), другие спускаются в люк (вправо)
      for (let i = 0; i < 12; i++) { const dd = 14 + i * 2.2, x = -2 - i * 1.3 - k * 2; list.push({ d: dd, fn: () => walker.draw(g, st, x, 0, dd, { seed: i % 5, phase: t * 5 + i, lamp: i % 3 ? 0 : 1 }, LZ({ rimW: 3 }), { flip: 1 }) }); }
      for (let i = 0; i < 7; i++) { const dd = 16 + i * 1.4, x = 3 + i * .5 + k * 1.2, sink = clamp((x - 5.4) / .8); list.push({ d: dd, fn: () => { if (sink >= 1) return; walker.draw(g, st, x, -sink * 1.6, dd, { seed: (i + 2) % 5, phase: t * 5 + i }, LZ({ rimW: 3 })); } }); }
      st.draw(g, { z: u * .4 }, list);
      return { sun: [.5, .4], rays: .7, bloom: .7, grade: 'past' }; };
  })();
  // ======== правило: фон для карточки ========
  SHOTS.rulebg = (() => { const get = lazy('rulebg', () => plainWorld({ x: 8, y: 1.7, z: 0, F: 1400, tilt: -40 }, { sunU: .7 }));
    return (u, d, t) => { const st = get(), list = []; column(st, t, list, LZ({ rimW: 3 })); st.draw(g, { z: u * .1 }, list); return { sun: [.7, .45], rays: .4, bloom: .7, grade: 'dusk' }; };
  })();
  // ======== 9. «Но я видел Мишу» — Лёва крупно, в небе — воспоминание: Миша в тепле ========
  SHOTS.sunset = (() => { const get = lazy('sunset', () => plainWorld({ x: 0, y: 1.45, z: 0, F: 1400, tilt: 120 }, { sunU: .82, blurAt: d => d > 3 ? 5 : 0 }));
    return (u, d, t) => { const st = get(), list = [], k = ease((t - LN(9).start - .3) / 1.4);
      list.push({ d: 1.35, fn: () => leva.draw(g, st, -.05, .3, 1.35, { view: 'front', pose: 'stand', frost: 1, eyes: 'dot', mouth: 'line', scarf: .5 }, LZ({ rimK: 1.3, litK: .2 })) });
      st.draw(g, { z: u * .05 }, list);
      // воспоминание: тёплое пятно, в нём спящий Миша, пар от хлеба
      g.save(); g.globalAlpha = .55 * k; const mx = 600, my = 470; const wg = g.createRadialGradient(mx, my, 0, mx, my, 330); wg.addColorStop(0, 'rgba(255,190,110,.85)'); wg.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = wg; g.fillRect(mx - 340, my - 340, 680, 680);
      g.translate(mx, my); g.rotate(-1.45); misha.screen(g, 0, 330, 640, { view: 'front', eyes: 'shut', mouth: 'line' }, null); g.restore();
      const [fx, fy, fs] = st.P(-.05, 1.2, 1.35); breath(g, t, fx + 10, fy, fs, { dx: .5, per: 2.4 });
      snowfall(g, t, { n: 70, big: 12, a: .5, wind: .7, speed: .5, seed: 84, col: '255,225,205' });
      return { sun: [.82, .5], rays: .35, bloom: .7, grade: 'dusk' }; };
  })();
  // ======== 10–11. карта с тремя люками ========
  const MAPC = (() => { let c = null; return () => c || (c = paintMap()); })();
  function paintMap() {
    const w = 1300, h = 1000, c = canvas(w, h), q = c.getContext('2d'), r = rng(91), Nz = noise2(92);
    q.fillStyle = '#d9c8a2'; q.fillRect(0, 0, w, h);
    const im = q.getImageData(0, 0, w, h), D = im.data; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, n = Nz.fbm(x / 120, y / 120, 4) - .5; D[i] += n * 50; D[i + 1] += n * 46; D[i + 2] += n * 36; } q.putImageData(im, 0, 0);
    q.strokeStyle = 'rgba(120,90,50,.35)'; q.lineWidth = 3; q.beginPath(); q.moveTo(w / 2, 0); q.lineTo(w / 2, h); q.moveTo(0, h / 2); q.lineTo(w, h / 2); q.stroke();   // сгибы
    const eg = q.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .7); eg.addColorStop(0, 'rgba(90,60,30,0)'); eg.addColorStop(1, 'rgba(90,60,30,.55)'); q.fillStyle = eg; q.fillRect(0, 0, w, h);
    q.strokeStyle = 'rgba(60,50,40,.35)'; q.lineWidth = 1.5; for (let k = 0; k < 9; k++) { q.beginPath(); for (let x = 0; x <= w; x += 20) { const y = 120 + k * 90 + Math.sin(x * .006 + k) * 40 + Nz(x / 200, k) * 30; x ? q.lineTo(x, y) : q.moveTo(x, y); } q.stroke(); }   // горизонтали
    q.fillStyle = 'rgba(70,55,40,.75)'; for (let i = 0; i < 7; i++) { const x = 760 + i * 55, y = 300 + Math.sin(i) * 30; q.beginPath(); q.moveTo(x - 40, y + 40); q.lineTo(x, y - 30); q.lineTo(x + 40, y + 40); q.fill(); }   // хребет
    q.font = 'italic 600 40px Corm, serif'; q.fillStyle = 'rgba(50,35,25,.85)'; q.fillText('ПЕРЕВАЛ', 820, 410);
    // маршрут колонны к закату
    const route = [[90, 840], [300, 720], [520, 640], [700, 520], [880, 380], [1080, 250], [1250, 140]];
    q.setLineDash([22, 16]); q.strokeStyle = 'rgba(120,40,30,.8)'; q.lineWidth = 7; q.beginPath(); route.forEach(([x, y], i) => i ? q.lineTo(x, y) : q.moveTo(x, y)); q.stroke(); q.setLineDash([]);
    q.font = '600 34px Osw, sans-serif'; q.fillStyle = 'rgba(120,40,30,.9)'; q.fillText('→ К ЗАКАТУ', 1000, 110);
    const X = (x, y, s = 1) => { q.strokeStyle = 'rgba(170,30,25,.95)'; q.lineWidth = 12 * s; q.lineCap = 'round'; q.beginPath(); q.moveTo(x - 26 * s, y - 26 * s); q.lineTo(x + 26 * s, y + 26 * s); q.moveTo(x + 26 * s, y - 26 * s); q.lineTo(x - 26 * s, y + 26 * s); q.stroke(); };
    X(300, 720); X(960, 330); X(1180, 190);
    q.font = 'italic 600 30px Corm, serif'; q.fillStyle = 'rgba(50,35,25,.85)'; q.fillText('люк', 330, 690); q.fillText('люк', 990, 305); q.fillText('люк', 1205, 170);
    q.fillStyle = 'rgba(30,30,30,.8)'; q.beginPath(); q.arc(300, 760, 9, 0, 7); q.fill(); q.font = '600 26px Osw, sans-serif'; q.fillText('МЫ', 240, 800);
    for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(90,60,30,${r() * .2})`; q.beginPath(); q.arc(r() * w, r() * h, 4 + r() * 30, 0, 7); q.fill(); }   // пятна
    return { c, w, h };
  }
  SHOTS.map = (() => {
    return (u, d, t, li) => { const n = li + 1, M = MAPC();
      // фон: снег и колени в сумерках, размыто
      const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#3a3060'); bg.addColorStop(1, '#1a1c3a'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
      glowDot(g, 900, 300, 700, '#ff9a52', .35);
      const z2 = n === 11 ? ease((t - LN(11).start) / 1.5) : 0;
      const sc = lerp(.95, 1.0, u / d) + z2 * .9, cx = lerp(650, 960, z2), cy = lerp(500, 330, z2);
      g.save(); g.translate(W / 2, H / 2 - 40); g.rotate(-.06); g.scale(sc, sc); g.translate(-cx, -cy);
      g.fillStyle = 'rgba(0,0,0,.45)'; g.filter = 'blur(20px)'; g.fillRect(30, 40, M.w, M.h); g.filter = 'none';
      g.drawImage(M.c, 0, 0);
      // палец в варежке указывает на следующий люк
      if (n === 11) { const k = ease((t - LN(11).start - .4) / .8); g.save(); g.translate(lerp(1300, 1000, k), lerp(600, 370, k)); g.rotate(-.7);
        g.fillStyle = '#6a4a3a'; g.beginPath(); g.ellipse(0, 0, 70, 120, 0, 0, 7); g.fill(); g.lineWidth = 10; g.strokeStyle = '#15110c'; g.stroke(); g.beginPath(); g.ellipse(-40, -110, 26, 50, -.3, 0, 7); g.fill(); g.stroke(); g.restore(); }
      g.restore();
      // варежки по краям, тёплый свет фонаря
      g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, 260, 1500, 900, '#ffb060', .6); g.restore();
      for (const [x, y, a] of [[60, 1420, .4], [1020, 1480, -.4]]) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#7a3a2a'; g.beginPath(); g.ellipse(0, 0, 120, 170, 0, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#15110c'; g.stroke(); g.fillStyle = '#e8e0d0'; g.fillRect(-120, 120, 240, 70); g.strokeRect(-120, 120, 240, 70); g.restore(); }
      lanternGlow(170, 1720, 60, t, 1.2);
      snowfall(g, t, { n: 60, big: 14, a: .5, wind: .7, speed: .4, seed: 85, col: '255,225,205' });
      return { sun: [.8, .15], rays: 0, bloom: .55, grade: 'dusk' }; };
  })();
  // ======== 12. позади — ночь доедает горизонт ========
  SHOTS.night = (() => { const get = lazy('night', () => { const st = plainWorld({ x: 0, y: 1.6, z: 0, F: 1400, tilt: -200 }, { sunU: -.6 });
      // следы колонны, уходящие назад в темноту
      st.plane(6, (q, M) => { const r = rng(5); for (let i = 0; i < 160; i++) { const k = r(), dz = lerp(1, 200, Math.pow(k, 2)), s = st.cam0.F / dz, X = M.w / 2 + (-1 + Math.sin(dz * .05) * 2 + (r() - .5) * .8) * s, Y = M.horizon + 1.6 * s * M.res; q.fillStyle = 'rgba(30,34,80,.45)'; q.beginPath(); q.ellipse(X, Y, s * .12, s * .03, 0, 0, 7); q.fill(); } });
      return st; });
    return (u, d, t) => { const st = get();
      st.draw(g, { z: u * .2 });
      // стена темноты с изморозью по горизонту, наползает
      const k = u / d, yh = H / 2 + st.cam0.tilt; const ng = g.createLinearGradient(0, 0, 0, yh + 120); ng.addColorStop(0, 'rgba(2,3,10,1)'); ng.addColorStop(lerp(.55, .8, k), 'rgba(2,3,10,.92)'); ng.addColorStop(1, 'rgba(2,3,10,0)'); g.fillStyle = ng; g.fillRect(0, 0, W, yh + 120);
      const r = rng(6); for (let i = 0; i < 300; i++) { const x = r() * W, y = r() * yh * .9; g.fillStyle = `rgba(220,230,255,${(.3 + r() * .6) * (.6 + .4 * Math.sin(t * 2 + i))})`; g.fillRect(x, y, r() < .05 ? 2 : 1, r() < .05 ? 2 : 1); }
      // туманный фронт мороза у горизонта
      for (let i = 0; i < 18; i++) { const x = r() * W, y = yh + (r() - .7) * 60, rr = 120 + r() * 200; g.save(); g.translate(x + Math.sin(t * .3 + i) * 20, y); g.scale(1, .25); const fg = g.createRadialGradient(0, 0, 0, 0, 0, rr); fg.addColorStop(0, 'rgba(120,140,200,.25)'); fg.addColorStop(1, 'rgba(120,140,200,0)'); g.fillStyle = fg; g.beginPath(); g.arc(0, 0, rr, 0, 7); g.fill(); g.restore(); }
      // иней по краям кадра — растёт
      frost(t, .35 + k * .35);
      return { sun: [.5, -.5], rays: 0, bloom: .4, grade: 'night' }; };
  })();
  function frost(t, k) {   // кристаллы инея из углов кадра
    const r = rng(17); g.save(); g.strokeStyle = 'rgba(210,225,255,.5)'; g.lineCap = 'round';
    const branch = (x, y, a, L, dep) => { if (dep <= 0 || L < 4) return; const x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; g.lineWidth = dep * .7; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
      branch(x2, y2, a + .5 + (r() - .5) * .3, L * .62, dep - 1); branch(x2, y2, a - .5 + (r() - .5) * .3, L * .62, dep - 1); branch(x2, y2, a + (r() - .5) * .2, L * .75, dep - 1); };
    for (const [x, y, a0] of [[0, 0, .78], [W, 0, 2.36], [0, H, -.78], [W, H, -2.36]]) for (let i = 0; i < 6; i++) branch(x, y, a0 + (r() - .5) * 1.2, 160 * k * (.6 + r() * .6), 6);
    const vg = g.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .75); vg.addColorStop(0, 'rgba(200,215,255,0)'); vg.addColorStop(1, `rgba(200,215,255,${.25 * k})`); g.fillStyle = vg; g.fillRect(0, 0, W, H);
    g.restore();
  }

  // ======================= СЕРИЯ 6: люк у третьего креста =======================
  // время ударов: серия 6, реплика 6 — Лёва стучит; реплика 9 — три ответных удара снизу
  const KN = (() => { if (EP !== 6) return { mine: [], theirs: [] };
    const a = wordsT(6, 'постуч'), e = wordsT(6, 'ещё'), b = wordT(6, 'пока'), L6 = LN(6);
    const mine = [a[0] + .1, ...(a[1] ? [a[1] + .1] : []), ...e.map(x => x + .05)];
    for (let x = b + .1; x < L6.end + .2; x += .26) mine.push(x);
    const u = wordT(9, 'удар'), theirs = [u + .35, u + .8, u + 1.25];
    return { mine, theirs }; })();
  const jolt = (t, arr, dec = 16) => { let j = 0; for (const k of arr) if (t >= k) j = Math.max(j, Math.exp(-(t - k) * dec)); return j; };
  // люк в земле: x, d — центр, R — радиус (м); o.clear — сколько снега сметено (0..1), o.lift — щель (0..1), o.glow
  function drawHatch(st, x, d, R, t, o = {}) {
    const c = st.cam, [X, Y, s] = st.P(x, 0, d), rx = R * s, ry = rx * c.y / (d - c.z), jy = (o.jolt || 0) * -10;
    // проталина вокруг: тёплый подтаявший снег
    g.save(); g.translate(X, Y); g.scale(1, ry / rx);
    const mg = g.createRadialGradient(0, 0, rx * .9, 0, 0, rx * 2.1); mg.addColorStop(0, 'rgba(40,36,70,.55)'); mg.addColorStop(1, 'rgba(40,36,70,0)'); g.fillStyle = mg; g.beginPath(); g.arc(0, 0, rx * 2.1, 0, 7); g.fill();
    // обод
    g.fillStyle = '#1a1820'; g.beginPath(); g.arc(0, 0, rx * 1.08, 0, 7); g.fill();
    g.restore();
    // свет из щели
    const lift = o.lift || 0;
    if (lift > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const gl = (o.glow ?? 1) * (.85 + .15 * Math.sin(t * 9) * Math.sin(t * 5.3));
      glowDot(g, X, Y - ry * .9, rx * 1.8, '#ffb060', .3 * gl * lift * 4); glowDot(g, X, Y - ry * .6, rx * .9, '#ffe0a0', .5 * gl);
      // пар столбом вверх
      const r = rng(31); for (let i = 0; i < 14; i++) { const ph = (t * .35 + r()) % 1, sx = X + (r() - .5) * rx * 1.4 + Math.sin(t + i) * 20, sy = Y - ry - ph * rx * 3.2; g.globalAlpha = (1 - ph) * .07 * gl; glowDot(g, sx, sy, rx * (.15 + ph * .35), '#ffd8b0', 1); }
      g.restore(); }
    // крышка: при подъёме дальний край уходит вверх — сверху видна светящаяся щель
    const gap = lift * ry * 1.1;
    g.save(); g.translate(X, Y + jy);
    if (lift > 0) { const hg = g.createRadialGradient(0, -ry * .5, 0, 0, -ry * .5, rx); hg.addColorStop(0, '#fff4d0'); hg.addColorStop(.6, '#ffc870'); hg.addColorStop(1, '#ff9a40'); g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0, rx * .99, ry * .99, 0, 0, 7); g.fill(); }
    g.translate(0, gap * .55); g.scale(1, (ry - gap * .45) / rx);
    const pg = g.createLinearGradient(-rx, -rx, rx, rx); pg.addColorStop(0, '#4a4650'); pg.addColorStop(.5, '#2e2c36'); pg.addColorStop(1, '#1c1b22'); g.fillStyle = pg; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill();
    if (lift > 0) { g.strokeStyle = 'rgba(255,200,120,.9)'; g.lineWidth = rx * .035; g.beginPath(); g.arc(0, 0, rx * .99, Math.PI * 1.05, Math.PI * 1.95); g.stroke(); }
    g.lineWidth = rx * .04; g.strokeStyle = '#0e0d12'; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.stroke();
    g.strokeStyle = 'rgba(160,150,170,.25)'; g.lineWidth = rx * .025; for (let k = 1; k <= 3; k++) { g.beginPath(); g.arc(0, 0, rx * k * .24, 0, 7); g.stroke(); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; g.fillStyle = '#5a5662'; g.beginPath(); g.arc(Math.cos(a) * rx * .86, Math.sin(a) * rx * .86, rx * .03, 0, 7); g.fill(); }
    // цифра «3» краской
    g.save(); g.scale(1, 1); g.fillStyle = 'rgba(200,70,50,.85)'; g.font = `900 ${rx * .9}px Osw, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${rx * .7}px Osw, sans-serif`; g.fillText('3', 0, rx * .05); g.restore();
    // подсветка закатом по кромке
    g.strokeStyle = 'rgba(255,170,120,.35)'; g.lineWidth = rx * .03; g.beginPath(); g.arc(0, 0, rx * .97, -2.2, -.4); g.stroke();
    g.restore();
    // снег на крышке: остаётся там, где не смели
    const cl = o.clear ?? 1; if (cl < 1) { const r = rng(41); g.save(); g.translate(X, Y + jy); g.scale(1, ry / rx);
      for (let i = 0; i < 70; i++) { const a = r() * 6.283, rr = Math.sqrt(r()) * rx * 1.05, px = Math.cos(a) * rr, py = Math.sin(a) * rr; if ((px / rx + 1) / 2 < cl * 1.15 - .1) continue; g.fillStyle = rgb(mix(Z.snow, Z.snowLit, r() * .7), .95); g.beginPath(); g.arc(px, py, rx * (.12 + r() * .18), 0, 7); g.fill(); }
      g.restore(); }
    // снег подпрыгивает при ударах снизу
    if (o.jolt > .05) { const r = rng(Math.floor(t * 3)); for (let i = 0; i < 26; i++) { const a = r() * 6.283, rr = rx * (.6 + r() * .6); g.fillStyle = `rgba(235,225,240,${o.jolt})`; g.beginPath(); g.arc(X + Math.cos(a) * rr, Y + Math.sin(a) * rr * ry / rx - o.jolt * 40 * r(), 3 + r() * 4, 0, 7); g.fill(); } }
    return { X, Y, rx, ry, gap };
  }
  function cross(st, x, d, L) {   // деревянный крест-веха, полузанесённый
    const [X, Y, s] = st.P(x, 0, d), h = 1.6 * s, w = .07 * s;
    g.fillStyle = '#2a1e1a'; g.fillRect(X - w / 2, Y - h, w, h); g.fillRect(X - h * .28, Y - h * .78, h * .56, w * .9);
    g.fillStyle = 'rgba(255,170,110,.5)'; g.fillRect(X + w * .1, Y - h, w * .35, h); g.fillRect(X - h * .28, Y - h * .78, h * .56, w * .3);
    g.fillStyle = rgb(Z.snowLit, .9); g.beginPath(); g.ellipse(X, Y - h, w * .9, w * .35, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(X, Y, w * 4, w * 1.2, 0, Math.PI, 0); g.fill();
    g.save(); g.globalAlpha = .35; g.fillStyle = Z.snowSh; g.beginPath(); g.moveTo(X, Y); g.lineTo(X - h * 1.6, Y + h * .08); g.lineTo(X - h * 1.6, Y + h * .12); g.closePath(); g.fill(); g.restore();
  }
  // ======== 3. колонна уходит за перевал, фонари гаснут один за другим ========
  SHOTS.away = (() => { const get = lazy('away', () => plainWorld({ x: 0, y: 1.6, z: 0, F: 1400, tilt: -120 }, { sunU: .55 }));
    return (u, d, t) => { const st = get(), list = [], L3 = LN(3);
      const N = 16, ta = L3.start + .4, tb = L3.end - .2;
      list.push({ d: 3.2, fn: () => leva.draw(g, st, -.9, 0, 3.2, { view: 'back', pose: 'stand' }, LZ(), { shadow: { squash: .5, skew: -1.4, k: .4, blur: 4 } }) });
      st.draw(g, { z: u * .1 }, list);
      for (let i = 0; i < N; i++) { const k = i / (N - 1), dd = lerp(26, 420, k * k), x = lerp(-1, 30, k) + Math.sin(i * 1.7) * 1.5, y = lerp(0, 40, Math.pow(k, 1.8));
        const off = ta + (1 - k) * (tb - ta) * 0;   // гаснут от дальних к ближним
        const tk = lerp(ta, tb, i === 0 ? 1 : 1 - k), on = t < tk ? 1 : Math.max(0, 1 - (t - tk) * 5);
        const [X, Y, s] = st.P(x, y, dd); g.fillStyle = 'rgba(14,12,30,.85)'; g.fillRect(X - s * .12, Y - s * 1.7, s * .24, s * 1.7);
        if (on > 0) lanternGlow(X + s * .2, Y - s * .9, Math.max(8, s * .35), t, on, i); }
      const [bx, by, bs] = st.P(-.9, 1.4, 3.2); breath(g, t, bx, by, bs, { dx: .3, per: 2.4 });
      snowfall(g, t, { n: 60, big: 5, a: .5, wind: .8, speed: .5, seed: 87, col: '255,225,205' });
      return { sun: [.55, .38], rays: .5, bloom: .7, grade: 'dusk' }; };
  })();
  // ======== 4. один у креста, закат уползает ========
  SHOTS.alone = (() => { const get = lazy('alone', () => plainWorld({ x: 0, y: 2.6, z: 0, F: 1400, tilt: -60 }, { sunU: .8, sunR: 60 }));
    return (u, d, t) => { const st = get(), list = [];
      list.push({ d: 14, fn: () => { cross(st, 1.2, 14.2); leva.draw(g, st, .2, 0, 14, { view: 'side', pose: 'stand', scarf: .8 }, LZ({ rimW: 4 }), { shadow: { squash: .45, skew: -1.6, k: .4, blur: 3 } }); } });
      st.draw(g, { z: u * .35, y: 2.6 - u * .03 }, list);
      snowfall(g, t, { n: 50, big: 4, a: .45, wind: 1, speed: .5, seed: 88, col: '255,225,205' });
      return { sun: [.8, .42], rays: .65, bloom: .7, grade: 'dusk' }; };
  })();
  // мир люка: камера смотрит вниз на снег у креста
  const HW = lazy('hatchW', () => plainWorld({ x: 0, y: 1.25, z: 0, F: 1400, tilt: -120 }, { sunU: .9, bands: [[600, 21], [60, 23], [14, 24], [4, 25], [2, 26]] }));
  function snowOnHatchScene(st, t) { const [X, Y] = st.P(1.3, 0, 3.4); }
  // ======== 5. люк под сугробом ========
  SHOTS.hatch = (() => { return (u, d, t) => { const st = HW(), L5 = LN(5), k = ease((t - L5.start - .2) / 2.4);
      st.draw(g, { z: u * .06 });
      st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: u * .06 });
      const h = drawHatch(st, 0, 2.6, .62, t, { clear: k });
      // варежка сметает снег
      if (k < 1) { const a = t * 6, mx = h.X + lerp(-h.rx * 1.2, h.rx * 1.1, k) + Math.sin(a) * 30, my = h.Y + Math.cos(a) * 18; g.save(); g.translate(mx, my + 120); g.rotate(-.3); g.fillStyle = '#7a3a2a'; g.beginPath(); g.ellipse(0, 0, 110, 150, 0, 0, 7); g.fill(); g.lineWidth = 12; g.strokeStyle = '#15110c'; g.stroke(); g.fillStyle = '#e8e0d0'; g.fillRect(-110, 110, 220, 120); g.strokeRect(-110, 110, 220, 120); g.restore(); }
      snowfall(g, t, { n: 70, big: 8, a: .55, wind: .9, speed: .5, seed: 89, col: '255,225,205' });
      return { sun: [.95, -.1], rays: 0, bloom: .6, grade: 'dusk' }; };
  })();
  // ======== 6/9. стук: кулак в варежке; потом — удары снизу ========
  SHOTS.knock = (() => { return (u, d, t, li) => { const st = HW(), n = li + 1;
      const jm = jolt(t, KN.mine, 18), jt = jolt(t, KN.theirs, 10);
      st.draw(g, { z: .35, x: Math.sin(t * 50) * jt * .01 });
      st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: .35 });
      const h = drawHatch(st, 0, 2.6, .62, t, { clear: 1, jolt: jt });
      // кулак: замах и удар
      if (n === 6 || (n === 9 && t < KN.theirs[0] - .3)) {
        let ph = 1; for (const k of KN.mine) { const dt = t - k; if (dt > -.22 && dt < .2) ph = Math.min(ph, dt < 0 ? -dt / .22 : dt / .2); }
        if (n === 9) ph = 1 - .3 * Math.sin(t * 2);
        const fx = h.X + 40, fy = h.Y - 40 - ph * 260;
        g.save(); g.translate(fx, fy); g.rotate(.25); g.fillStyle = '#5a2a20'; g.fillRect(-90, 60, 180, 900); g.lineWidth = 12; g.strokeStyle = '#15110c'; g.strokeRect(-90, 60, 180, 900);
        g.fillStyle = '#7a3a2a'; g.beginPath(); g.ellipse(0, 0, 120, 110, 0, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.ellipse(-95, -10, 36, 55, -.4, 0, 7); g.fill(); g.stroke();
        g.fillStyle = '#e8e0d0'; g.fillRect(-100, 80, 200, 80); g.strokeRect(-100, 80, 200, 80); g.restore();
        if (jm > .3) { g.save(); g.globalAlpha = jm * .7; const r = rng(Math.floor(t * 9)); for (let i = 0; i < 14; i++) { g.fillStyle = '#e8e4f0'; g.beginPath(); g.arc(h.X + 40 + (r() - .5) * 260, h.Y - 40 - r() * 90 * jm, 3 + r() * 4, 0, 7); g.fill(); } g.restore(); }
      }
      // с каждым ответным ударом снизу — полоска тёплого света по кромке
      if (jt > .05) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, h.X, h.Y, h.rx * 1.6, '#ffb060', jt * .35); g.restore(); }
      snowfall(g, t, { n: 70, big: 8, a: .55, wind: .9, speed: .5, seed: 90, col: '255,225,205' });
      return { sun: [.95, -.1], rays: 0, bloom: .6, grade: 'dusk' }; };
  })();
  // ======== 8/12. Лёва крупно ========
  SHOTS.levaclose = (() => { const get = lazy('levaclose', () => plainWorld({ x: 0, y: 1.45, z: 0, F: 1400, tilt: 120 }, { sunU: .92, blurAt: d => d > 3 ? 5 : 0 }));
    return (u, d, t, li) => { const st = get(), n = li + 1, warm = EP >= 7 ? n !== 13 : n >= 10, list = [];
      list.push({ d: 1.35, fn: () => leva.draw(g, st, -.05, .3, 1.35, { view: 'front', pose: 'stand', frost: 1, eyes: EP >= 7 ? (n === 6 ? 'shut' : n === 8 ? 'wide' : 'dot') : warm ? 'wide' : 'dot', mouth: EP >= 7 ? (n === 8 ? 'o' : 'line') : warm && Math.sin(t * 3) > .6 ? 'o' : 'line', scarf: .4 }, LZ({ rimK: 1.3, litK: warm ? .3 : .15 })) });
      st.draw(g, { z: u * .05 }, list);
      if (warm) { g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, W / 2, H + 100, 1100, '#ffb060', .8); g.restore(); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W / 2, H + 200, 900, '#ff9a40', .25); g.restore(); }
      else frost(t, .4 + u / d * .2);
      const [fx, fy, fs] = st.P(-.05, 1.2, 1.35); breath(g, t, fx + 10, fy, fs, { dx: .5, per: 2.4 });
      snowfall(g, t, { n: 70, big: 12, a: .5, wind: .7, speed: .5, seed: 91, col: '255,225,205' });
      return { sun: [.92, .5], rays: .25, bloom: .7, grade: warm ? 'dusk' : 'night' }; };
  })();
  // ======== 10/11/13. люк приоткрыт на ладонь: тепло, хлеб, голос ========
  function hatchOpen(u, d, t, n) {
    const st = HW(), k = n === 10 ? ease((t - LN(10).start - .2) / 1.2) : 1;
    st.draw(g, { z: .2 + u * .04 });
    st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: .2 + u * .04 });
    // на 13-й реплике свет перекрывает чья-то большая тень
    const dim = n === 13 ? .45 + .55 * (1 - ease((t - LN(13).start - .4) / 1.5)) : 1;
    const h = drawHatch(st, 0, 2.6, .62, t, { clear: 1, lift: .22 * k, glow: dim });
    // маленькие пальцы в щели (реплика 11)
    if (n === 11 || n === 13) { const a = n === 11 ? ease((t - LN(11).start - .6) / .8) : 1 - ease((t - LN(13).start - .6) / .6);
      if (a > 0) for (let i = 0; i < 4; i++) { const x = h.X - h.rx * .3 + i * h.rx * .17, y = h.Y - h.ry * .78; g.fillStyle = `rgba(232,208,188,${a})`; g.strokeStyle = `rgba(20,14,10,${a})`; g.lineWidth = 6; g.beginPath(); g.ellipse(x, y - h.rx * .06 * a, h.rx * .055, h.rx * .11 * a, 0, 0, 7); g.fill(); g.stroke(); } }
    // Лёва на коленях слева, лицо в тёплом свете
    const [X, Y, s] = st.P(-.62, 0, 2.3); contact(g, X, Y, s * .35, s * .08, .45); leva.screen(g, X, Y, s * 1.6, { view: 'side', pose: 'stand', frost: 1, eyes: 'wide', mouth: 'line' }, LZ({ dir: [1, -.6], rim: '#ffc070', rimK: 1.4, rimW: 9 }));
    g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, h.X, h.Y - 80, 700, '#ffb060', .7 * dim); g.restore();
    snowfall(g, t, { n: 70, big: 8, a: .55, wind: .9, speed: .5, seed: 92, col: '255,225,205' });
    return { sun: [.5, .55], rays: .35 * dim, bloom: .8, grade: 'dusk' };
  }
  SHOTS.hatchopen = (u, d, t, li) => hatchOpen(u, d, t, li + 1);

  // ======================= СЕРИЯ 7: мамина песня =======================
  // 1–3. Лёва лежит у щели и поёт: крупно, лицо снизу в тёплом свете, на переднем плане — кромка люка
  const singing = t => EP >= 7 && t > wordT(1, 'запел') && t < LN(3).end + .2;
  SHOTS.sing = (() => { const get = lazy('sing', () => plainWorld({ x: 0, y: .7, z: 0, F: 1400, tilt: 60 }, { sunU: .9, blurAt: d => d > 2 ? 7 : 0 }));
    return (u, d, t, li) => { const st = get(), n = li + 1, list = [];
      const s = singing(t), crack = n === 3 ? 1 : 0, sh = crack ? Math.sin(t * 31) * 2 : 0;
      // рот: открывается на слогах, лёгкое «вибрато»
      const open = s && Math.sin(t * 7.5) + Math.sin(t * 3.1) * .6 > -.2;
      list.push({ d: 1.25, fn: () => leva.draw(g, st, -.02, -.42, 1.25, { view: 'front', pose: 'stand', frost: 1, eyes: s ? 'shut' : 'dot', mouth: open ? 'o' : 'line', scarf: .4 }, LZ({ rimK: 1.4, litK: .3, rim: '#ffc070' })) });
      st.draw(g, { z: u * .04, x: sh * .002 }, list);
      // кромка люка у камеры: железо, а под ним — горящая щель
      const ey = H - 110; g.save(); g.fillStyle = '#1c1a22'; g.beginPath(); g.ellipse(W / 2, ey + 420, W * 1.1, 470, 0, Math.PI, 0); g.fill();
      g.globalCompositeOperation = 'lighter'; const fl = .85 + .15 * Math.sin(t * 9) * Math.sin(t * 5.3);
      const sg = g.createLinearGradient(0, ey - 40, 0, ey + 30); sg.addColorStop(0, 'rgba(255,200,120,0)'); sg.addColorStop(.5, `rgba(255,214,150,${.95 * fl})`); sg.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = sg; g.beginPath(); g.ellipse(W / 2, ey + 420, W * 1.1, 470, 0, Math.PI * 1.06, Math.PI * 1.94); g.lineTo(W / 2, ey + 420); g.closePath(); g.save(); g.clip(); g.fillRect(0, ey - 60, W, 120); g.restore();
      glowDot(g, W / 2, ey, 900, '#ffb060', .35 * fl); g.restore();
      g.save(); g.fillStyle = '#121016'; g.beginPath(); g.ellipse(W / 2, ey + 445, W * 1.1, 470, 0, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(255,190,120,.8)'; g.lineWidth = 5; g.beginPath(); g.ellipse(W / 2, ey + 445, W * 1.1, 470, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); g.restore();
      // свет снизу на лице
      g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, W / 2, ey - 80, 900, '#ffb060', .8); g.restore();
      const [fx, fy, fs] = st.P(-.02, .78, 1.25); if (s) breath(g, t, fx + 20, fy, fs, { dx: .1, per: 1.4 }); else breath(g, t, fx + 20, fy, fs, { dx: .3, per: 2.4 });
      frost(t, .45 + crack * .2);
      snowfall(g, t, { n: 70, big: 12, a: .5, wind: .7, speed: .5, seed: 93, col: '255,225,205' });
      return { sun: [.5, .9], rays: .15, bloom: .7, grade: 'dusk', dof: [.45, .12] }; };
  })();
  // 4/5/7. люк приоткрыт; голос снизу — свет дышит в такт; окрик — рывок
  const shout7 = EP === 7 ? wordT(7, 'крикнул') + .45 : 1e9;
  SHOTS.hatch7 = (u, d, t, li) => { const n = li + 1, st = HW();
    const voice = n === 5 && t > wordT(5, 'подхватил') ? .5 + .5 * Math.abs(Math.sin(t * 4.2) * Math.sin(t * 2.3 + 1)) : 0;
    const jt = jolt(t, [shout7], 7), dim = n === 4 ? .55 : 1;
    st.draw(g, { z: .2 + u * .04, x: Math.sin(t * 50) * jt * .01 }); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: .2 + u * .04 });
    const h = drawHatch(st, 0, 2.6, .62, t, { clear: 1, lift: .22 + jt * .05, glow: dim + voice * .8 + jt, jolt: jt * .6 });
    if (voice > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const r = rng(77); for (let i = 0; i < 16; i++) { const ph = (t * .25 + r()) % 1; glowDot(g, h.X + (r() - .5) * h.rx * 2 + Math.sin(t * 1.3 + i) * 30, h.Y - ph * 700, 10 + 20 * (1 - ph), '#ffe0a0', .5 * (1 - ph) * voice); } g.restore(); }
    const [X, Y, s] = st.P(-.62, 0, 2.3); contact(g, X, Y, s * .35, s * .08, .45); leva.screen(g, X, Y, s * 1.6, { view: 'side', pose: 'stand', frost: 1, eyes: 'wide', mouth: 'line' }, LZ({ dir: [1, -.6], rim: '#ffc070', rimK: 1.4, rimW: 9 }));
    g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, h.X, h.Y - 80, 700, '#ffb060', (.7 + voice * .3) * dim); g.restore();
    snowfall(g, t, { n: 70, big: 8, a: .55, wind: .9, speed: .5, seed: 94, col: '255,225,205' });
    return { sun: [.5, .55], rays: (.35 + voice * .3 + jt * .5) * dim, bloom: .8 + jt * .4, grade: 'dusk' }; };
  // открытый люк: крышка встала, из шахты — столб тёплого света, наверху лестницы видны перекладины
  function openHatch(st, x, d, R, t, k, o = {}) {
    const [X, Y, s] = st.P(x, 0, d), rx = R * s, ry = rx * st.cam.y / Math.max(.3, d - st.cam.z);
    // крышка поднимается за отверстием
    const lidH = lerp(ry, rx * .95, k), ly = Y - ry * .9 - lidH * .9 * k;
    g.save(); g.translate(X, ly); const pg = g.createLinearGradient(-rx, 0, rx, 0); pg.addColorStop(0, '#4a4650'); pg.addColorStop(1, '#1c1b22'); g.fillStyle = pg; g.beginPath(); g.ellipse(0, 0, rx, lidH, 0, 0, 7); g.fill(); g.lineWidth = rx * .04; g.strokeStyle = '#0e0d12'; g.stroke();
    g.fillStyle = 'rgba(200,70,50,.8)'; g.font = `900 ${lidH * .7}px Osw, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (k > .5) g.fillText('3', 0, lidH * .05);
    g.strokeStyle = 'rgba(255,190,120,.6)'; g.lineWidth = rx * .03; g.beginPath(); g.ellipse(0, 0, rx * .98, lidH * .98, 0, Math.PI * .1, Math.PI * .9); g.stroke(); g.restore();
    // отверстие
    g.save(); g.translate(X, Y); g.fillStyle = '#1a1820'; g.beginPath(); g.ellipse(0, 0, rx * 1.1, ry * 1.1, 0, 0, 7); g.fill();
    const hg = g.createRadialGradient(0, ry * .2, 0, 0, 0, rx); hg.addColorStop(0, '#fff8e0'); hg.addColorStop(.5, '#ffd080'); hg.addColorStop(1, '#ff9a40'); g.fillStyle = hg; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(90,50,20,.6)'; g.lineWidth = rx * .05; for (const sx of [-.35, .35]) { g.beginPath(); g.moveTo(sx * rx, -ry * .8); g.lineTo(sx * rx * .8, ry * .9); g.stroke(); }
    for (let i = 0; i < 4; i++) { const yy = -ry * .6 + i * ry * .45; g.beginPath(); g.moveTo(-rx * .33, yy); g.lineTo(rx * .33, yy); g.stroke(); }
    g.restore();
    // столб света и пар
    const pl = (o.pulse ?? 1) * k; g.save(); g.globalCompositeOperation = 'lighter';
    const cg = g.createLinearGradient(0, Y, 0, Y - H); cg.addColorStop(0, `rgba(255,210,140,${.32 * pl})`); cg.addColorStop(1, 'rgba(255,210,140,0)'); g.fillStyle = cg; g.beginPath(); g.moveTo(X - rx, Y); g.lineTo(X - rx * 1.6, Y - H); g.lineTo(X + rx * 1.6, Y - H); g.lineTo(X + rx, Y); g.closePath(); g.fill();
    glowDot(g, X, Y - ry, rx * 3, '#ffb060', .4 * pl); const r = rng(33); for (let i = 0; i < 18; i++) { const ph = (t * .3 + r()) % 1; glowDot(g, X + (r() - .5) * rx * 1.6 + Math.sin(t + i) * 25, Y - ph * 900, rx * (.2 + ph * .4), '#ffd8b0', .08 * (1 - ph) * pl); }
    // снежинки, вспыхивающие в луче
    for (let i = 0; i < 40; i++) { const yy = ((r() * H + t * (60 + r() * 80)) % H), xx = X + (r() - .5) * rx * 2.6; g.fillStyle = `rgba(255,236,200,${.7 * pl})`; g.fillRect(xx, Y - yy, 3, 3); }
    g.restore();
    return { X, Y, rx, ry };
  }
  // 9/12. люк распахнут
  const OPEN9 = EP === 7 ? wordT(9, 'распахн') : 0;
  SHOTS.hatchfull = (u, d, t, li) => { const n = li + 1, st = HW(), k = ease(clamp((t - OPEN9) / .7)), jt = jolt(t, [OPEN9 + .3], 8);
    const pulse = n === 12 && t > wordT(12, 'мама') ? .85 + .15 * Math.abs(Math.sin(t * 4.4) * Math.sin(t * 2.1)) : 1;
    st.draw(g, { z: .1 + u * .05, x: Math.sin(t * 47) * jt * .012 }); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: .1 + u * .05 });
    const h = k > 0 ? openHatch(st, 0, 2.6, .62, t, k, { pulse }) : drawHatch(st, 0, 2.6, .62, t, { clear: 1, lift: .22 });
    const [X, Y, s] = st.P(-.66, 0, 2.3); contact(g, X, Y, s * .35, s * .08, .45); leva.screen(g, X, Y, s * 1.6, { view: 'side', pose: 'stand', frost: 1, eyes: 'wide', mouth: n === 12 ? 'o' : 'line' }, LZ({ dir: [1, -.6], rim: '#ffd090', rimK: 1.6 + k, rimW: 10 }));
    g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, h.X, h.Y - 100, 900, '#ffb060', .5 + .5 * k); g.restore();
    snowfall(g, t, { n: 80, big: 8, a: .55, wind: .9, speed: .5, seed: 95, col: '255,225,205' });
    return { sun: [.5, .5], rays: .5 + .5 * k, bloom: .8 + .4 * k * pulse, grade: 'dusk' }; };
  // 10–11. человек в белом поднимается из люка; Лёва — спиной к нам на переднем плане
  const SW = lazy('strangerW', () => plainWorld({ x: 0, y: 1.1, z: 0, F: 1400, tilt: -30 }, { sunU: .88, blurAt: d => d > 30 && d < 700 ? 2 : 0 }));
  SHOTS.stranger = (u, d, t, li) => { const n = li + 1, st = SW(), rise = n === 10 ? ease(clamp((t - LN(10).start - .2) / 2.2)) : 1;
    st.draw(g, { z: u * .04 }); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: u * .04 });
    const h = openHatch(st, .15, 3.3, .62, t, 1, { pulse: .7 });
    // человек: ноги ниже кромки люка спрятаны
    g.save(); g.beginPath(); g.rect(0, 0, W, h.Y + h.ry * .2); g.clip();
    stranger.draw(g, st, .15, -1.75 * (1 - rise), 3.45, { arm: 'lamp', lamp: 1 }, LZ({ dir: [0, -1], rim: '#ffd8a0', rimK: 1.6, rimW: 9, litK: .2 }));
    const [lx, ly, ls] = st.P(.15 + .3, .55 - 1.75 * (1 - rise), 3.45); lanternGlow(lx, ly, ls * .3, t, 1); g.restore();
    // Лёва у камеры, спиной
    leva.draw(g, st, -.55, 0, 1.6, { view: 'back', pose: 'stand' }, LZ({ dir: [0, -1], rim: '#ffc070', rimK: 1.5, rimW: 9 }), { contact: .4 });
    const [bx, by, bs] = st.P(-.45, 1.38, 1.6); breath(g, t, bx, by, bs, { dx: .4, per: 2.2 });
    snowfall(g, t, { n: 70, big: 9, a: .5, wind: .8, speed: .5, seed: 96, col: '255,225,205' });
    return { sun: [.52, .5], rays: .6, bloom: .85, grade: 'dusk' }; };
  // ======================= СЕРИЯ 8: остаться наверху и увести маму =======================
  const RISE8 = EP === 8 ? wordT(2, 'поднял') : 1e9, CLOSE8 = EP === 8 ? wordT(5, 'закрыл') : 1e9;
  const warmUp = (X, Y, R, a) => { g.save(); g.globalCompositeOperation = 'soft-light'; glowDot(g, X, Y, R, '#ffb060', a); g.restore(); };
  SHOTS.momrise = (u, d, t, li) => { const st = SW(), rise = ease(clamp((t - RISE8 + .2) / 2.0));
    st.draw(g, { z: u * .04 }); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: u * .04 });
    stranger.draw(g, st, 1.05, 0, 3.9, { arm: 'lamp', lamp: 1 }, LZ({ dir: [-1, -1], rim: '#ffd8a0', rimK: 1.2, rimW: 7, litK: .1 }), { contact: .4 });
    const h = openHatch(st, .15, 3.3, .62, t, 1, { pulse: 1 });
    g.save(); g.beginPath(); g.rect(0, 0, W, h.Y + h.ry * .2); g.clip();
    momP.draw(g, st, .15, -1.7 * (1 - rise), 3.45, { pose: 'stand', mouth: rise > .9 ? 'smile' : 'line' }, LZ({ dir: [0, -1], rim: '#ffd8a0', rimK: 1.8, rimW: 10, litK: .25 }));
    g.restore();
    const [mx, my, ms] = st.P(.15, 1.4 - 1.7 * (1 - rise), 3.45); g.save(); g.globalCompositeOperation = 'lighter'; const r = rng(808);
    for (let i = 0; i < 16; i++) { const ph = (t * .3 + r()) % 1; glowDot(g, mx + (r() - .5) * ms * .7 + Math.sin(t + i) * 20, my - ph * ms * 1.1, ms * (.08 + ph * .2), '#ffe6c8', .16 * (1 - ph) * rise); } g.restore();
    leva.draw(g, st, -.55, 0, 1.6, { view: 'back', pose: 'stand' }, LZ({ dir: [0, -1], rim: '#ffc070', rimK: 1.5, rimW: 9 }), { contact: .4 });
    snowfall(g, t, { n: 70, big: 9, a: .5, wind: .8, speed: .5, seed: 801, col: '255,225,205' });
    return { sun: [.52, .5], rays: .65, bloom: .95, grade: 'dusk' }; };
  const HUGW = lazy('hug8', () => plainWorld({ x: 0, y: 1.45, z: 0, F: 1400, tilt: 120 }, { sunU: .92, blurAt: d => d > 3 ? 5 : 0 }));
  SHOTS.momhug = (u, d, t) => { const st = HUGW(), list = [], sq = 1 + .02 * Math.sin(t * 2.2);
    list.push({ d: 1.5, fn: () => momP.draw(g, st, .2, .2, 1.5, { pose: 'stand', eyes: 'shut', mouth: 'smile' }, LZ({ rimK: 1.3, litK: .3 })) });
    list.push({ d: 1.3, fn: () => leva.draw(g, st, -.18, .25, 1.3, { view: 'side', pose: 'stand', frost: 1, eyes: 'shut', mouth: 'line', scarf: .3 }, LZ({ rimK: 1.3, litK: .3 }), { scale: sq }) });
    st.draw(g, { z: u * .05 }, list);
    warmUp(W / 2, H + 100, 1100, .8); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W / 2, H + 200, 900, '#ff9a40', .25); g.restore();
    const r = rng(Math.floor(t * 8)), crk = clamp(1 - Math.abs(t - wordT(3, 'захруст') - .2) * 3);
    if (crk > 0) { g.save(); for (let i = 0; i < 24; i++) { g.fillStyle = `rgba(240,248,255,${crk})`; g.beginPath(); g.arc(380 + r() * 300, 900 + r() * 500 - crk * 60 * r(), 3 + r() * 4, 0, 7); g.fill(); } g.restore(); }
    snowfall(g, t, { n: 70, big: 12, a: .5, wind: .7, speed: .5, seed: 802, col: '255,225,205' });
    return { sun: [.92, .5], rays: .3, bloom: .75, grade: 'dusk' }; };
  SHOTS.stranger8 = (u, d, t, li) => { const n = li + 1, st = SW(), cl = ease(clamp((t - CLOSE8) / 1.4)), talk = n === 4 && K.talkAt(t, wordT(4, 'сказал') + .3, LN(4).end);
    st.draw(g, { z: u * .04 }); st.cam = Object.assign({ zoom: 1 }, st.cam0, { z: u * .04 });
    let h;
    if (cl < 1) { h = openHatch(st, .15, 3.3, .62, t, 1 - cl * .9, { pulse: .7 * (1 - cl) });
      g.save(); g.beginPath(); g.rect(0, 0, W, h.Y + h.ry * .2); g.clip();
      stranger.draw(g, st, .15, -1.75 * cl, 3.45, { arm: 'lamp', lamp: 1 }, LZ({ dir: [0, -1], rim: '#ffd8a0', rimK: 1.6, rimW: 9, litK: .2 }));
      const [lx, ly, ls] = st.P(.45, .55 - 1.75 * cl, 3.45); lanternGlow(lx, ly, ls * .3, t, 1 - cl); g.restore(); }
    else h = drawHatch(st, .15, 3.3, .62, t, { clear: 1 });
    momP.draw(g, st, .75, 0, 2.2, { pose: 'stand', mouth: 'line', frost: 1 }, LZ({ dir: [0, -1], rim: '#ffc070', rimK: 1.3 + (1 - cl) * .4, rimW: 8 }), { contact: .4 });
    leva.draw(g, st, -.55, 0, 1.6, { view: 'back', pose: 'stand' }, LZ({ dir: [0, -1], rim: '#ffc070', rimK: 1.5 * (1 - cl * .6), rimW: 9 }), { contact: .4 });
    if (cl > 0) { g.save(); g.fillStyle = `rgba(10,12,40,${.35 * cl})`; g.fillRect(0, 0, W, H); g.restore(); }
    snowfall(g, t, { n: 70, big: 9, a: .5, wind: .8, speed: .5, seed: 803, col: '255,225,205' });
    return { sun: [.52, .5], rays: .6 * (1 - cl), bloom: .85 - cl * .3, grade: cl > .5 ? 'night' : 'dusk' }; };
  // идут к закату — к камере: лица в тёплом свете, за спиной — ночь и цепочка следов
  const WALKW = lazy('walk8', () => { const st = plainWorld({ x: 0, y: 1.5, z: 0, F: 1400, tilt: -90 }, { sunU: -.6 });
    st.plane(6, (q, M) => { const r = rng(808); for (let i = 0; i < 140; i++) { const k = r(), dz = lerp(5, 160, Math.pow(k, 2)), s = st.cam0.F / dz; for (const sx of [-.35, .35]) { const X = M.w / 2 + (sx + Math.sin(dz * .07) * .5) * s, Y = M.horizon + 1.5 * s * M.res; q.fillStyle = 'rgba(30,34,80,.5)'; q.beginPath(); q.ellipse(X, Y, s * .06 * M.res, s * .025 * M.res, 0, 0, 7); q.fill(); } } });
    return st; });
  SHOTS.walk2 = (u, d, t, li) => { const n = li + 1, st = WALKW(), list = [], sing = n === 7 && t > wordT(7, 'пела') - .2;
    const LW = LZ({ dir: [0, 1], rim: '#ffb070', rimK: 1.4, rimW: 8, litK: .35, amb: '#2a2f60' });
    list.push({ d: 700, fn: () => { const yh = H / 2 + st.cam0.tilt + 60, ng = g.createLinearGradient(0, 0, 0, yh); ng.addColorStop(0, 'rgba(3,4,14,.95)'); ng.addColorStop(.75, 'rgba(10,12,40,.8)'); ng.addColorStop(1, 'rgba(20,20,60,.35)'); g.fillStyle = ng; g.fillRect(0, 0, W, yh); } });
    list.push({ d: 2.75, fn: () => momP.draw(g, st, .36, Math.abs(Math.sin(t * 2.6)) * .03, 2.75, { pose: 'stand', mouth: sing && Math.sin(t * 6) > 0 ? 'o' : 'smile', frost: 1 }, LW, { contact: .4 }) });
    list.push({ d: 2.6, fn: () => leva.draw(g, st, -.32, 0, 2.6, { view: 'front', pose: 'walk', phase: t * 5.2, frost: 1, scarf: .6, mouth: 'line' }, LW, { contact: .4 }) });
    st.draw(g, { z: -u * .25 }, list);
    // сцепленные руки — тёплая точка между ними
    const [hx, hy, hs] = st.P(.02, .72, 2.65); g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, hx, hy, hs * .3, '#ffc080', .35); g.restore();
    warmUp(W / 2, H * .9, 1200, .6);
    snowfall(g, t, { n: 90, big: 8, a: .55, wind: -.5, speed: .6, seed: 804, col: '255,225,205' });
    frost(t, .3);
    return { sun: [.5, 1.2], rays: 0, bloom: .7, grade: 'dusk' }; };
  SHOTS.momclose = (u, d, t) => { const st = HUGW(), list = [];
    list.push({ d: 1.35, fn: () => momP.draw(g, st, -.02, .25, 1.35, { pose: 'stand', mouth: 'smile', frost: 1 }, LZ({ rimK: 1.3, litK: .2 })) });
    st.draw(g, { z: u * .05 }, list);
    const [fx, fy, fs] = st.P(-.02, 1.38, 1.35); breath(g, t, fx + 10, fy, fs, { dx: .5, per: 2.6 });
    frost(t, .55 + u / d * .2);
    snowfall(g, t, { n: 80, big: 12, a: .55, wind: .7, speed: .5, seed: 805, col: '255,225,205' });
    return { sun: [.92, .5], rays: .2, bloom: .6, grade: 'night' }; };
  // огни впереди: их слишком много, и они приближаются
  const LIGHTW = lazy('lights8', () => plainWorld({ x: 0, y: 1.6, z: 0, F: 1400, tilt: -110 }, { sunU: .5, sunR: 40 }));
  const LT0 = EP === 8 ? wordT(9, 'зажгл') : 0;
  SHOTS.lights = (u, d, t) => { const st = LIGHTW(), list = [];
    list.push({ d: 3.0, fn: () => leva.draw(g, st, -.5, 0, 3.0, { view: 'back', pose: 'stand' }, LZ({ dir: [0, -1], rim: '#ffd8a0', rimK: 1.6, rimW: 8 }), { contact: .4 }) });
    list.push({ d: 3.3, fn: () => momP.draw(g, st, .4, 0, 3.3, { view: 'back' }, LZ({ dir: [0, -1], rim: '#ffd8a0', rimK: 1.6, rimW: 8 }), { contact: .4 }) });
    st.draw(g, { z: u * .06 }, list);
    // ночь давит сверху
    const yh = H / 2 + st.cam0.tilt; const ng = g.createLinearGradient(0, 0, 0, yh); ng.addColorStop(0, 'rgba(2,3,10,.9)'); ng.addColorStop(1, 'rgba(2,3,10,.2)'); g.fillStyle = ng; g.fillRect(0, 0, W, yh);
    const r = rng(806), N = 46, on = clamp((t - LT0) / 2.5), near = clamp((t - LT0 - 1.5) / 6);
    for (let i = 0; i < N; i++) { const k = i / (N - 1), ta = r() * .8; if (on < ta * .6 + .05) continue;
      const dd = lerp(400, 40, near * (.6 + r() * .4)) * (1 + r() * .5), x = (r() - .5) * dd * .9, y = r() * 2;
      const [X, Y, s] = st.P(x, y + 1, dd); lanternGlow(X, Y - Math.sin(t * 3 + i) * 2, Math.max(16, s * .45), t, 1.2, i); }
    if (on > 0) { g.save(); g.globalCompositeOperation = 'lighter'; glowDot(g, W / 2, H / 2 + st.cam0.tilt + 20, 700, '#ff9a50', .25 * on); g.restore(); }
    snowfall(g, t, { n: 70, big: 6, a: .45, wind: .7, speed: .5, seed: 807, col: '255,225,205' });
    return { sun: [.5, .45], rays: .4, bloom: .9, grade: 'night' }; };
  SHOTS.cold = (u, d, t, li) => SHOTS.stranger(u, d, t, li);
  SHOTS.recap = (u, d, t, li) => { const fx = SHOTS.hatchfull(u, d, t, 8);
    g.save(); g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsl(0,0%,50%)'; g.globalAlpha = .75; g.fillRect(0, 0, W, H); g.restore();
    g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = '#a07850'; g.globalAlpha = .35; g.fillRect(0, 0, W, H); g.restore();
    return Object.assign({}, fx, { grade: 'night', rays: 0 }); };
  // ======== выбор: Лёва между колонной (к закату) и местом люка ========
  SHOTS.choicebg = EP >= 8 ? ((u, d, t) => SHOTS.lights(u * .2, d, t)) : EP >= 7 ? ((u, d, t) => SHOTS.hatchfull(u * .3, d, Math.max(t, OPEN9 + 3), 8)) : EP >= 6 ? ((u, d, t) => hatchOpen(u, d, t, 10)) : (() => { const get = lazy('choicebg', () => plainWorld({ x: 4, y: 1.8, z: 0, F: 1400, tilt: -120 }, { sunU: .7 }));
    return (u, d, t) => { const st = get(), list = []; column(st, t, list, LZ({ rimW: 3 }));
      list.push({ d: 3.2, fn: () => leva.draw(g, st, 2.6, 0, 3.2, { view: 'back', pose: 'stand' }, LZ(), { shadow: { squash: .5, skew: -1.4, k: .4, blur: 4 } }) });
      st.draw(g, { z: u * .1 }, list);
      snowfall(g, t, { n: 60, big: 5, a: .5, wind: .8, speed: .5, seed: 86, col: '255,225,205' });
      return { sun: [.7, .3], rays: .5, bloom: .7, grade: 'dusk' }; };
  })();

  return { list: Object.keys(SHOTS), has: n => n in SHOTS,
    draw(name, info) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      K.setNow(info.t); const cur = EP >= 6 && info.cur !== undefined ? info.cur : info.li;
      const fx = SHOTS[name](info.u, info.dur, info.t, cur - OFF) || {}; return K.ALIVE || K.JUICY ? K.finish(out, fx, info.t, cur) : { canvas: out, fx }; } };
}
