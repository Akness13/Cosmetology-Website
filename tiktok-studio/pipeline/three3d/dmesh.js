// Объёмные динозавры: тело — «протяжка» сечений вдоль изогнутого позвоночника (пересчитывается каждый кадр:
// хвост качается, туловище кланяется), ноги — иерархия суставов с циклом шага, голова с открывающейся челюстью.
// Ось x — вперёд (к морде), y — вверх. Длины в метрах.

// мультяшный стиль: ступенчатый свет + тушевой контур (оболочка, выдавленная по нормалям, задние грани)
let GRAD = null;
export function toonGrad(THREE) { if (GRAD) return GRAD; GRAD = new THREE.DataTexture(new Uint8Array([70, 150, 215, 255]), 4, 1, THREE.RedFormat); GRAD.minFilter = GRAD.magFilter = THREE.NearestFilter; GRAD.needsUpdate = true; return GRAD; }
export function inkMat(THREE, thick = .03, color = 0x120c0a) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = vec3(position) + normalize(normal) * ${thick.toFixed(4)};`); };
  m.customProgramCacheKey = () => 'ink' + thick; return m;
}
export function inkify(THREE, root, thick = .03) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.noInk && !o.userData.isInk) list.push(o); });
  list.forEach(o => { const k = new THREE.Mesh(o.geometry, inkMat(THREE, thick * (o.userData.inkK || 1))); k.userData.isInk = true; k.frustumCulled = false; k.castShadow = false; o.add(k); });
}
export function skinTextures(THREE) {
  const mk = (draw) => { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); draw(g); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const cells = []; for (let i = 0; i < 2600; i++) cells.push([rnd() * 1024, rnd() * 512, 5 + rnd() * 9]);
  const bump = mk(g => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 512);
    for (const [x, y, r] of cells) for (const dx of [-1024, 0, 1024]) { const gr = g.createRadialGradient(x + dx, y, 0, x + dx, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.7, '#aaa'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x + dx, y, r, 0, 7); g.fill(); } });
  const map = mk(g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 1024, 512);
    for (const [x, y, r] of cells) { g.fillStyle = `rgba(${rnd() < .5 ? '60,50,30' : '255,250,230'},${.08 + rnd() * .12})`; g.beginPath(); g.arc(x, y, r * .9, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,30,15,.25)'; g.lineWidth = 1.5; for (const [x, y, r] of cells) { g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } });
  return { map, bump };
}

// протяжка: spine(i) -> {c: Vector3, r: [rTop, rBot, rSide], yo: смещение центра вниз}, N сечений × M точек
function Sweep(THREE, N, M, mat, uRep = 6) {
  const pos = new Float32Array((N * M + 2) * 3), col = new Float32Array((N * M + 2) * 3), uv = new Float32Array((N * M + 2) * 2), idx = [];
  for (let i = 0; i < N - 1; i++) for (let k = 0; k < M; k++) { const a = i * M + k, b = i * M + (k + 1) % M, c2 = (i + 1) * M + k, d = (i + 1) * M + (k + 1) % M; idx.push(a, b, c2, b, d, c2); }
  const c0 = N * M, c1 = N * M + 1;
  for (let k = 0; k < M; k++) { idx.push(c0, (k + 1) % M, k); idx.push(c1, (N - 1) * M + k, (N - 1) * M + (k + 1) % M); }
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) { uv[(i * M + k) * 2] = i / (N - 1) * uRep; uv[(i * M + k) * 2 + 1] = k / M * 2; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  const T = new THREE.Vector3(), S = new THREE.Vector3(), U = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3();
  const cTop = new THREE.Color(), cBot = new THREE.Color(), cc = new THREE.Color();
  // sec(i) -> { c, rt, rb, rs, pw (степень суперэллипса), top, bot (цвета), stripe }
  mesh.userData.update = (sec) => {
    const S_ = []; for (let i = 0; i < N; i++) S_.push(sec(i));
    for (let i = 0; i < N; i++) {
      const s = S_[i], a = S_[Math.max(0, i - 1)].c, b = S_[Math.min(N - 1, i + 1)].c;
      T.subVectors(b, a).normalize(); S.crossVectors(T, UP).normalize(); U.crossVectors(S, T).normalize();
      cTop.set(s.top); cBot.set(s.bot);
      for (let k = 0; k < M; k++) {
        const ang = k / M * Math.PI * 2, ca = Math.cos(ang), sa = Math.sin(ang);
        const pw = s.pw || 2, e = 2 / pw;
        const cy = Math.sign(ca) * Math.pow(Math.abs(ca), e), sy = Math.sign(sa) * Math.pow(Math.abs(sa), e);
        const ry = ca > 0 ? s.rt : s.rb;
        P.copy(s.c).addScaledVector(U, cy * ry).addScaledVector(S, sy * s.rs);
        const j = (i * M + k) * 3; pos[j] = P.x; pos[j + 1] = P.y; pos[j + 2] = P.z;
        const h = (ca + 1) / 2;   // 1 — спина, 0 — брюхо
        cc.lerpColors(cBot, cTop, smooth(.18, .55, h)); if (s.stripe && h > .55) cc.multiplyScalar(1 - s.stripe * (h - .55) * 1.6);
        col[j] = cc.r; col[j + 1] = cc.g; col[j + 2] = cc.b;
      }
    }
    const f = S_[0].c, l = S_[N - 1].c; pos.set([f.x, f.y, f.z], c0 * 3); pos.set([l.x, l.y, l.z], c1 * 3);
    col.set([col[0], col[1], col[2]], c0 * 3); col.set([col[(N - 1) * M * 3], col[(N - 1) * M * 3 + 1], col[(N - 1) * M * 3 + 2]], c1 * 3);
    geo.attributes.position.needsUpdate = true; geo.attributes.color.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  };
  return mesh;
}
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
// кусочно-линейная интерполяция таблицы [[s, v], ...]
const tab = (T, s) => { if (s <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (s <= T[i][0]) { const k = (s - T[i - 1][0]) / (T[i][0] - T[i - 1][0]); const kk = k * k * (3 - 2 * k); return lerp(T[i - 1][1], T[i][1], kk); } return T[T.length - 1][1]; };

function taper(THREE, r0, r1, len, mat, seg = 12) { const g = new THREE.CylinderGeometry(r1, r0, len, seg, 3); g.translate(0, -len / 2, 0); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; return m; }
function ellip(THREE, rx, ry, rz, mat) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), mat); m.scale.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; return m; }

// ================================================================ ТИРАННОЗАВР (~12 м)
export function makeRex(THREE, tex) {
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const gm = toonGrad(THREE);
  const skin = new THREE.MeshToonMaterial({ vertexColors: true, map: tex.map, gradientMap: gm });
  const limbMat = new THREE.MeshToonMaterial({ color: 0x627634, map: tex.map, gradientMap: gm });
  const darkMat = new THREE.MeshToonMaterial({ color: 0x4a5028, map: tex.map, gradientMap: gm });
  const clawMat = new THREE.MeshToonMaterial({ color: 0x2a241c, gradientMap: gm });
  const toothMat = new THREE.MeshToonMaterial({ color: 0xf4ecd6, gradientMap: gm });
  const N = 70, M = 28, trunk = Sweep(THREE, N, M, skin, 9); body.add(trunk);
  // позвоночник от кончика хвоста (s=0) до шеи (s=1); x вдоль, y высота
  const SP = [[0, -7.4, 2.0], [.15, -5.6, 2.55], [.33, -3.3, 3.25], [.5, -1.2, 3.75], [.6, 0, 3.85], [.72, 1.3, 3.7], [.84, 2.5, 3.55], [.92, 3.2, 3.85], [1, 3.75, 4.35]];
  const RT = [[0, .05], [.2, .25], [.45, .62], [.6, .82], [.74, .9], [.86, .68], [1, .5]];
  const RB = [[0, .05], [.2, .3], [.45, .7], [.6, 1.0], [.74, 1.35], [.86, 1.05], [.92, .62], [1, .48]];
  const RS = [[0, .05], [.2, .26], [.45, .6], [.6, .78], [.74, .9], [.86, .72], [1, .45]];
  const sp = (s, k) => tab(SP.map(r => [r[0], r[k]]), s);
  const head = new THREE.Group(); body.add(head);
  // --- голова: черепная коробка + верхняя челюсть одной протяжкой, нижняя — отдельно на шарнире
  const skull = Sweep(THREE, 30, 24, skin, 3), jawG = new THREE.Group(), jaw = Sweep(THREE, 24, 20, skin, 3); head.add(skull, jawG); jawG.add(jaw); jawG.position.set(.05, -.18, 0);
  const HX = [[0, 0], [1, 1.5]];
  skull.userData.update(i => { const s = i / 29, x = s * 1.5;
    return { c: new THREE.Vector3(x, tab([[0, .12], [.35, .08], [1, -.02]], s), 0), rt: tab([[0, .42], [.3, .46], [.75, .3], [1, .12]], s), rb: tab([[0, .3], [.3, .24], [1, .12]], s), rs: tab([[0, .4], [.25, .44], [.6, .3], [1, .14]], s), pw: 2.6, top: 0x5a6e2c, bot: 0xcdb880, stripe: 0 }; });
  jaw.userData.update(i => { const s = i / 23, x = .05 + s * 1.38;
    return { c: new THREE.Vector3(x, tab([[0, -.08], [1, -.02]], s), 0), rt: .06, rb: tab([[0, .26], [.4, .18], [1, .08]], s), rs: tab([[0, .36], [.5, .26], [1, .13]], s), pw: 2.4, top: 0x667a34, bot: 0xd8c590, stripe: 0 }; });
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.2, .3, .5), new THREE.MeshToonMaterial({ color: 0x7a2020, gradientMap: gm })); mouth.userData.noInk = true; mouth.position.set(.75, -.2, 0); head.add(mouth);
  const tooth = new THREE.ConeGeometry(.035, .14, 6);
  for (let i = 0; i < 11; i++) for (const z of [-1, 1]) {
    const s = .2 + i / 10 * .72, x = s * 1.5, w = tab([[0, .4], [.25, .44], [.6, .3], [1, .14]], s) * .86;
    const tu = new THREE.Mesh(tooth, toothMat); tu.position.set(x, tab([[0, .12], [.35, .08], [1, -.02]], s) - tab([[0, .3], [.3, .24], [1, .12]], s) + .02, z * w); tu.rotation.x = Math.PI; head.add(tu);
    if (i < 10) { const tl = new THREE.Mesh(tooth, toothMat); const xs = .25 + i / 9 * .62; tl.position.set(.05 + xs * 1.38, .02, z * tab([[0, .36], [.5, .26], [1, .13]], xs) * .85); tl.scale.setScalar(.85); jawG.add(tl); }
  }
  const eyeTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); const gr = g.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#ffd060'); gr.addColorStop(.7, '#d08a20'); gr.addColorStop(1, '#5a3a10'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.fillStyle = '#0a0806'; g.beginPath(); g.ellipse(64, 64, 9, 40, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(50, 44, 8, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const eyeMat = new THREE.MeshStandardMaterial({ map: eyeTex, roughness: .15, emissive: 0xffaa33, emissiveMap: eyeTex, emissiveIntensity: .35 });
  const eyes = [];
  for (const z of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.075, 20, 14), eyeMat); eye.position.set(.42, .22, z * .37); eye.rotation.y = z > 0 ? -Math.PI / 2 + .5 : Math.PI / 2 - .5; head.add(eye); eyes.push(eye);
    const brow = ellip(THREE, .2, .07, .1, darkMat); brow.position.set(.42, .33, z * .33); brow.rotation.z = -.15; head.add(brow);
    const nos = ellip(THREE, .05, .03, .03, clawMat); nos.position.set(1.38, .06, z * .1); head.add(nos);
    for (let k = 0; k < 4; k++) { const bump = ellip(THREE, .09, .05, .06, darkMat); bump.position.set(.75 + k * .15, .28 - k * .05, z * (.14 - k * .015)); head.add(bump); }
  }
  // --- ноги
  function leg(z) {
    const hip = new THREE.Group(); hip.position.set(.2, 3.55, z * .62); body.add(hip);
    const thighM = ellip(THREE, .62, 1.05, .42, limbMat); thighM.position.set(.05, -.55, 0); hip.add(thighM);
    const knee = new THREE.Group(); knee.position.set(0, -1.35, 0); hip.add(knee);
    const shin = taper(THREE, .3, .17, 1.35, limbMat); knee.add(shin);
    const ankle = new THREE.Group(); ankle.position.set(0, -1.35, 0); knee.add(ankle);
    const meta = taper(THREE, .17, .13, .85, limbMat); ankle.add(meta);
    const foot = new THREE.Group(); foot.position.set(0, -.85, 0); ankle.add(foot);
    for (const [dz, l] of [[-.13, .48], [0, .6], [.13, .48]]) { const toe = taper(THREE, .1, .06, l, limbMat, 8); toe.rotation.set(dz * 1.2, 0, Math.PI / 2 + .08); toe.position.set(0, -.04, dz); foot.add(toe);
      const claw = new THREE.Mesh(new THREE.ConeGeometry(.05, .16, 8), clawMat); claw.rotation.z = -Math.PI / 2 - .4; claw.position.set(l + .03, -.07, dz + dz * l * .5); foot.add(claw); }
    const tip = new THREE.Object3D(); tip.position.set(.6, -.1, 0); foot.add(tip);
    return { hip, knee, ankle, foot, tip };
  }
  const L = [leg(-1), leg(1)];
  // --- ручки
  for (const z of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(2.55, 3.1, z * .55); body.add(sh); const up = taper(THREE, .09, .07, .55, limbMat, 8); up.rotation.z = .6; sh.add(up);
    const el = new THREE.Group(); el.position.set(.31, -.45, 0); sh.add(el); const lo = taper(THREE, .07, .05, .45, limbMat, 8); lo.rotation.z = 1.4; el.add(lo);
    for (const dz of [-.03, .03]) { const c = new THREE.Mesh(new THREE.ConeGeometry(.025, .12, 6), clawMat); c.position.set(.45, -.12, dz); c.rotation.z = -1.9; el.add(c); } }

  root.traverse(o => { if (o.isMesh && o.geometry.type === 'ConeGeometry') o.userData.noInk = true; });
  trunk.userData.inkK = 1.4; skull.userData.inkK = .8; jaw.userData.inkK = .8;
  inkify(THREE, root, .025);
  const tmp = new THREE.Vector3();
  // p: phase (рад, шаг), sway (хвост), bow (наклон тела, рад), neck (наклон головы вниз), yaw (поворот головы), jaw 0..1, crouch 0..1, breathe
  function update(t, p = {}) {
    const ph = p.phase || 0, bow = p.bow || 0, sway = p.sway ?? .3, crouch = p.crouch || 0;
    const hipP = new THREE.Vector3(0, 3.8, 0);
    const rot = (v) => { const d = v.clone().sub(hipP); const c = Math.cos(-bow), s = Math.sin(-bow); return new THREE.Vector3(hipP.x + d.x * c - d.y * s, hipP.y + d.x * s + d.y * c, d.z); };
    const br = 1 + .02 * Math.sin(t * 1.6);
    trunk.userData.update(i => {
      const s = i / (N - 1); const tailK = Math.pow(Math.max(0, .55 - s) / .55, 1.6);
      const c = new THREE.Vector3(sp(s, 1), sp(s, 2) + Math.sin(ph * 2) * .04, Math.sin(t * 1.3 + s * 3) * sway * tailK * 1.2 + Math.sin(ph) * .15 * tailK);
      const rr = s > .55 && s < .9 ? br : 1;
      return { c: rot(c), rt: tab(RT, s), rb: tab(RB, s) * rr, rs: tab(RS, s) * rr, pw: 2.1, top: 0x5a6e2c, bot: 0xd8c590, stripe: .5 * Math.pow(.5 + .5 * Math.sin(s * 70), 3) * (s < .92 ? 1 : 0) };
    });
    // голова на конце шеи
    const nk = rot(new THREE.Vector3(sp(1, 1), sp(1, 2), 0)); head.position.copy(nk).add(new THREE.Vector3(-.25, -.05, 0));
    head.rotation.set(0, p.yaw || 0, 0); head.rotateZ(-(bow + (p.neck || 0)) + Math.sin(ph * 2) * .03 - .12);
    jawG.rotation.z = -(p.jaw || 0) * .55;
    const hipsRot = -bow;
    L.forEach((l, k) => {
      const f = ph + k * Math.PI, sw = Math.sin(f), lift = Math.max(0, Math.cos(f));
      l.hip.position.set(rot(new THREE.Vector3(.2, 3.55, 0)).x, rot(new THREE.Vector3(.2, 3.55, 0)).y, l.hip.position.z);
      l.hip.rotation.z = .18 + sw * .42 * (p.walk ?? 1) + bow + crouch * .5;
      l.knee.rotation.z = -.62 - lift * .45 * (p.walk ?? 1) - crouch * .9;
      l.ankle.rotation.z = .58 + lift * .25 * (p.walk ?? 1) + crouch * .55;
      l.foot.rotation.z = -(l.hip.rotation.z + l.knee.rotation.z + l.ankle.rotation.z) + lift * .35 * (p.walk ?? 1);
    });
    // опустить/поднять так, чтобы нижняя ступня стояла на земле
    body.position.y = 0; root.updateMatrixWorld(true);
    let minY = 1e9; L.forEach(l => { l.tip.getWorldPosition(tmp); minY = Math.min(minY, root.worldToLocal(tmp.clone()).y); l.foot.getWorldPosition(tmp); minY = Math.min(minY, root.worldToLocal(tmp.clone()).y - .1); });
    body.position.y = -minY; root.updateMatrixWorld(true);
  }
  function headWorld(v = new THREE.Vector3()) { return head.localToWorld(v.set(1.45, 0, 0)); }
  return { root, update, headWorld, head };
}

// ================================================================ ЭДМОНТОЗАВР (~10 м, стадо)
export function makeEdmonto(THREE, tex, hue = 0) {
  const root = new THREE.Group();
  const top = new THREE.Color(0x5f7a4a).offsetHSL(hue, 0, 0), bot = new THREE.Color(0xe2d3a8);
  const gm = toonGrad(THREE);
  const skin = new THREE.MeshToonMaterial({ vertexColors: true, map: tex.map, gradientMap: gm });
  const lm = new THREE.MeshToonMaterial({ color: top.clone().lerp(bot, .3), map: tex.map, gradientMap: gm });
  const trunk = Sweep(THREE, 44, 20, skin, 6); root.add(trunk);
  const SP = [[0, -5.6, 1.9], [.3, -2.8, 2.6], [.5, -.6, 3.0], [.68, 1.2, 2.7], [.84, 2.6, 2.6], [.93, 3.4, 3.0], [1, 3.8, 3.2]];
  const sp = (s, k) => tab(SP.map(r => [r[0], r[k]]), s);
  trunk.userData.update(i => { const s = i / 43;
    return { c: new THREE.Vector3(sp(s, 1), sp(s, 2), 0), rt: tab([[0, .04], [.3, .4], [.5, .75], [.7, .6], [.86, .32], [1, .3]], s), rb: tab([[0, .04], [.3, .45], [.55, 1.0], [.7, .75], [.86, .35], [1, .3]], s), rs: tab([[0, .04], [.3, .35], [.55, .7], [.7, .55], [.86, .28], [1, .26]], s), pw: 2, top: top.getHex(), bot: bot.getHex(), stripe: .25 * (.5 + .5 * Math.sin(s * 50)) }; });
  const head = Sweep(THREE, 16, 16, skin, 2); root.add(head);
  head.userData.update(i => { const s = i / 15; return { c: new THREE.Vector3(3.6 + s * 1.2, 3.2 - s * .35, 0), rt: tab([[0, .32], [1, .1]], s), rb: tab([[0, .3], [1, .1]], s), rs: tab([[0, .26], [.6, .2], [1, .24]], s), pw: 2.4, top: top.getHex(), bot: bot.getHex() }; });
  const legs = [];
  for (const [x, z, h, r, back] of [[-.4, -.5, 2.7, .3, 1], [-.4, .5, 2.7, .3, 1], [1.5, -.42, 2.2, .14, 0], [1.5, .42, 2.2, .14, 0]]) {
    const hip = new THREE.Group(); hip.position.set(x, h + .2, z); root.add(hip);
    if (back) { const th = ellip(THREE, .45, .8, .3, lm); th.position.y = -.5; hip.add(th); }
    const up = taper(THREE, r, r * .7, h * .5, lm); hip.add(up);
    const kn = new THREE.Group(); kn.position.y = -h * .5; hip.add(kn); const lo = taper(THREE, r * .7, r * .5, h * .55, lm); kn.add(lo);
    legs.push({ hip, kn, back });
  }
  function update(t, ph) {
    legs.forEach((l, k) => { const f = ph + (k % 2) * Math.PI + (l.back ? 0 : Math.PI / 2); l.hip.rotation.z = Math.sin(f) * .35; l.kn.rotation.z = -Math.max(0, Math.cos(f)) * .5 * (l.back ? 1 : -1); });
    root.children[0].position.y = Math.sin(ph * 2) * .04;
  }
  update(0, 0); inkify(THREE, root, .04);
  return { root, update };
}
