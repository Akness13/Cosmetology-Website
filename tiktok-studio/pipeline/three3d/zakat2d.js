// «Идти за закатом», серия 5+: рисованный 2D-мир — снежная равнина в вечных сумерках,
// низкое неподвижное солнце впереди, ночь за спиной, колонна с фонарями.
import { W, H, clamp, lerp, sst, ease, rng, canvas, mix, rgb, shade, noise2, Stage, litSprite, contact,
  Puppet, snowfall, breath, glowDot, paintRange, ridge } from './paint2d.js';
import { drawLeva, drawMisha, drawElder, drawWalker, drawSled, lantern } from './zchars.js';

export function buildZakat2D(TL) {
  const LN = n => TL.lines[n - 1];
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const out = canvas(W, H), g = out.getContext('2d');
  const leva = Puppet(drawLeva, 600, 1400, 1.6, 1345), vera = Puppet(drawElder, 600, 1400, 1.82, 1350), misha = Puppet(drawMisha, 600, 1400, 1.2, 1345);
  const walker = Puppet(drawWalker, 400, 1000, 1.75, 965), sled = Puppet(drawSled, 1200, 500, 1.08, 462);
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
      const talk = n === 5 && t > LN(5).start + .1 && Math.sin(t * 13) > -.2;
      list.push({ d: 3.6, fn: () => { vera.draw(g, st, .75, 0, 3.6, { lamp: 1, eyes: n === 5 ? 'dot' : 'down', mouth: talk ? 'o' : 'line' }, LZ(), { contact: .4, shadow: { squash: .4, skew: -1.4, k: .4, blur: 4 } });
        const [X, Y, s] = st.P(.75 + .17, .62, 3.6); lanternGlow(X, Y, s * .25, t, 1.3); } });
      list.push({ d: 3.2, fn: () => leva.draw(g, st, -.75, 0, 3.2, { view: 'side', pose: 'stand', frost: 1, scarf: .7, mouth: n === 1 && Math.sin(t * 12) > 0 && t < LN(1).end ? 'o' : 'line' }, LZ(), { contact: .4, shadow: { squash: .4, skew: -1.4, k: .4, blur: 4 } }) });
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
  // ======== выбор: Лёва между колонной (к закату) и местом люка ========
  SHOTS.choicebg = (() => { const get = lazy('choicebg', () => plainWorld({ x: 4, y: 1.8, z: 0, F: 1400, tilt: -120 }, { sunU: .7 }));
    return (u, d, t) => { const st = get(), list = []; column(st, t, list, LZ({ rimW: 3 }));
      list.push({ d: 3.2, fn: () => leva.draw(g, st, 2.6, 0, 3.2, { view: 'back', pose: 'stand' }, LZ(), { shadow: { squash: .5, skew: -1.4, k: .4, blur: 4 } }) });
      st.draw(g, { z: u * .1 }, list);
      snowfall(g, t, { n: 60, big: 5, a: .5, wind: .8, speed: .5, seed: 86, col: '255,225,205' });
      return { sun: [.7, .3], rays: .5, bloom: .7, grade: 'dusk' }; };
  })();

  return { list: Object.keys(SHOTS), has: n => n in SHOTS,
    draw(name, info) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      const fx = SHOTS[name](info.u, info.dur, info.t, info.li) || {}; return { canvas: out, fx }; } };
}
