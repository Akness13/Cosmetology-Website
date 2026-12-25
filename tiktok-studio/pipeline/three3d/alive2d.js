// Общий «живой» слой для 2D-сериалов: моргание, покачивание, рот по громкости голоса, блики в глазах,
// cel-тени, виртуальная камера (cams/punch) с тряской и сочный цвет. Включается флагами env/juicy в сценарии.
import { W, H, clamp, lerp, ease, canvas } from './paint2d.js';
export function aliveKit(TL) {
  const OFF = TL.line_offset || 0, ALIVE = !!TL.env, JUICY = !!TL.juicy; let NOW = 0;
  const envAt = t => ALIVE ? (TL.env[Math.max(0, Math.min(TL.env.length - 1, Math.round(t * 30)))] || 0) : 0;
  const talkAt = (t, a, b) => t > a && t < b && (ALIVE ? envAt(t) > .3 : Math.sin(t * 13) > -.1);
  function animate(P, seed, shut = 'shut') { if (!ALIVE) return P;
    const d0 = P.draw.bind(P), s0 = P.screen.bind(P), per = 3.1 + seed * .4;
    const live = p => { if (!p || p.view === 'back') return p; if (p.eyes !== shut && ((NOW + seed * 1.7) % per) < .12) p = Object.assign({}, p, { eyes: shut });
      if (JUICY) p = Object.assign({ shine: 1 }, p); return p; };
    const lit = L => JUICY && L ? Object.assign({}, L, { cel: 1, rimK: (L.rimK ?? .7) * 1.35, rimW: (L.rimW ?? 6) + 2, shadowK: Math.max(.3, L.shadowK ?? .3) }) : L;
    const sway = () => Math.sin(NOW * 1.25 + seed) * .009 + Math.sin(NOW * .53 + seed * 3) * .005;
    P.draw = (g_, st, x, y, d, p, L, opt = {}) => d0(g_, st, x, y, d, live(p), lit(L), Object.assign({}, opt, { rot: (opt.rot || 0) + sway() }));
    P.screen = (g_, X, Y, px, p, L, opt = {}) => s0(g_, X, Y, px, live(p), lit(L), Object.assign({}, opt, { rot: (opt.rot || 0) + sway() }));
    return P; }
  function camFor(t, L) { if (!L || !L.cams || t < L.start - .3) return null; const ws = L.words || [], st = [L.start - .3];
    ws.forEach((w, i) => { if (i && /[.!?…]»?$/.test(ws[i - 1].w)) st.push(w.t - .06); });
    let k = 0; st.forEach((a, i) => { if (t >= a) k = i; }); const c = L.cams[Math.min(k, L.cams.length - 1)];
    let z = c[2] * (1 + (t - st[k]) * .012), shk = 0;
    for (const [sub, pz] of L.punch || []) { const w = ws.find(w => w.w.toLowerCase().includes(sub)); if (w && w.t >= st[k] && t >= w.t) { const q = clamp((t - w.t) / .16);
      z *= JUICY ? lerp(1, pz, q < 1 ? ease(q) * 1.08 : 1 + .08 * Math.exp(-(t - w.t - .16) * 14) * Math.cos((t - w.t) * 40)) : lerp(1, pz, ease(q)); if (JUICY) shk = Math.max(shk, Math.exp(-(t - w.t) * 7)); } }
    return [c[0], c[1], z, shk]; }
  const out2 = canvas(W, H), g2 = out2.getContext('2d');
  function finish(out, fx, t, cur) { if (JUICY) fx.juice = 1;
    const cam = camFor(t, TL.lines[cur]) || (JUICY ? [.5, .5, 1, 0] : null); if (!cam || (cam[2] < 1.001 && !JUICY)) return { canvas: out, fx };
    const [cx, cy, z] = cam, sw = W / z, sh = H / z, shk = cam[3] || 0;
    const sx = clamp(cx * W - sw / 2 + Math.sin(t * 83) * shk * 14 / z, 0, W - sw), sy = clamp(cy * H - sh / 2 + Math.cos(t * 71) * shk * 10 / z, 0, H - sh);
    g2.setTransform(1, 0, 0, 1, 0, 0); g2.globalCompositeOperation = 'source-over'; g2.globalAlpha = 1; g2.filter = JUICY ? 'saturate(1.22) contrast(1.07)' : 'none'; g2.imageSmoothingQuality = 'high'; g2.drawImage(out, sx, sy, sw, sh, 0, 0, W, H); g2.filter = 'none';
    if (fx.sun) fx.sun = [(fx.sun[0] * W - sx) / sw, (fx.sun[1] * H - sy) / sh];
    return { canvas: out2, fx }; }
  const liveP = (p, seed, shut = 'shut') => { if (!ALIVE || !p || p.view === 'back') return p; const per = 3.1 + seed * .4;
    if (p.eyes !== shut && ((NOW + seed * 1.7) % per) < .12) p = Object.assign({}, p, { eyes: shut }); if (JUICY) p = Object.assign({ shine: 1 }, p); return p; };
  const lit = L => JUICY && L ? Object.assign({}, L, { cel: 1, rimK: (L.rimK ?? .7) * 1.35, rimW: (L.rimW ?? 6) + 2, shadowK: Math.max(.3, L.shadowK ?? .3) }) : L;
  return { OFF, ALIVE, JUICY, envAt, talkAt, animate, finish, liveP, lit, now: () => NOW, setNow: t => { NOW = t; } };
}
