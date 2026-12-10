// «Идти за закатом»: бесконечная равнина на границе дня и ночи, колонна, кадры серии 1.
// Оси: колонна идёт в −z (в ночь), солнце позади, со стороны +z, почти на горизонте. y — вверх, метры.
import { drawLeva, drawMisha, drawElder, drawWalker, drawSled } from './zchars.js';

export function buildZakat(THREE, TL) {
  const scene = new THREE.Scene();
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const rnd = (() => { let s = 11; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const V = 0.64;                                  // скорость колонны, м/с (2.3 км/ч)
  const SUN = new THREE.Vector3(0.22, 0.11, 1).normalize();
  const FOG = new THREE.FogExp2(0x2c1c24, 0.0045);
  scene.fog = FOG;

  function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw && draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g }; return t; }

  // ---------- небо ----------
  const skyU = { sunDir: { value: SUN }, heat: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir; uniform float heat;
      float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        vec3 d = normalize(vD); float h = d.y, sd = dot(d, sunDir);
        float side = smoothstep(-0.75, 0.85, sd);
        vec3 night = mix(vec3(.03,.04,.11), vec3(.006,.008,.03), clamp(h*2.5,0.,1.));
        vec3 dusk = mix(vec3(1.0,.42,.16), vec3(.32,.11,.28), clamp(h*2.6,0.,1.));
        vec3 col = mix(night, dusk, side*side);
        col += vec3(1.,.45,.2) * exp(-abs(h)*16.) * smoothstep(-.4,1.,sd) * .45 * heat;
        col += vec3(1.,.5,.22) * pow(max(sd,0.),14.) * .35 * heat;
        col += vec3(1.,.85,.6) * smoothstep(.9994,.9997,sd) * 2.2 * heat + vec3(1.,.6,.3) * pow(max(sd,0.),900.) * 1.2 * heat;
        float st = hash(floor(d*520.)); float tw = step(.9965, st) * (st-.9965)*280.;
        col += vec3(.85,.9,1.) * tw * (1.-side) * clamp(h*6.,0.,1.);
        col = mix(col, vec3(.09,.06,.08), smoothstep(0.,-.08,h));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);

  // ---------- земля ----------
  const clay = cv(1024, 1024, (g, w, h) => {
    g.fillStyle = '#7a5640'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '40,25,15' : '170,130,95'},${rnd() * .08})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, 2 + rnd() * 18, 0, 7); g.fill(); }
    // сеть трещин: от узлов сетки ломаные к соседям
    const N = 9, pts = [];
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) pts.push([x / N * w + (x % N ? (rnd() - .5) * 70 : 0), y / N * h + (y % N ? (rnd() - .5) * 70 : 0)]);
    const P = (x, y) => pts[y * (N + 1) + x];
    g.strokeStyle = 'rgba(28,16,10,.85)'; g.lineCap = 'round';
    const crack = (a, b) => { g.lineWidth = 3 + rnd() * 4; g.beginPath(); g.moveTo(...a); const m = [(a[0] + b[0]) / 2 + (rnd() - .5) * 30, (a[1] + b[1]) / 2 + (rnd() - .5) * 30]; g.lineTo(...m); g.lineTo(...b); g.stroke(); };
    for (let y = 0; y <= N; y++) for (let x = 0; x <= N; x++) { if (x < N) crack(P(x, y), P(x + 1, y)); if (y < N) crack(P(x, y), P(x, y + 1)); }
    g.strokeStyle = 'rgba(230,180,130,.25)'; g.lineWidth = 2;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = P(x, y); g.beginPath(); g.moveTo(a[0] + 6, a[1] + 8); g.lineTo(a[0] + 40, a[1] + 10); g.stroke(); }
  });
  clay.wrapS = clay.wrapT = THREE.RepeatWrapping; clay.repeat.set(500, 500);
  const gGeo = new THREE.PlaneGeometry(3000, 3000, 1, 300); gGeo.rotateX(-Math.PI / 2);
  const colAttr = []; const pos = gGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i); let c;
    if (z > 0) { const k = clamp(z / 120); c = [1, lerp(1, .8, k), lerp(1, .62, k)]; }
    else { const k = clamp(-z / 90); c = [lerp(1, .52, k), lerp(1, .62, k), lerp(1, .9, k)]; }
    colAttr.push(...c);
  }
  gGeo.setAttribute('color', new THREE.Float32BufferAttribute(colAttr, 3));
  const ground = new THREE.Mesh(gGeo, new THREE.MeshStandardMaterial({ map: clay, vertexColors: true, roughness: .95 }));
  ground.receiveShadow = true; scene.add(ground);

  // камни и лёд
  const land = new THREE.Group(); scene.add(land); land.add(ground);
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ roughness: .9, flatShading: true }), 520);
  rocks.castShadow = rocks.receiveShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  for (let i = 0; i < rocks.count; i++) {
    let x, z; do { x = (rnd() - .5) * 360; z = 240 - rnd() * 700; } while (Math.abs(x) < 6 && z < 30 && z > -500);
    const s = .25 + Math.pow(rnd(), 3) * 3.2;
    q.setFromEuler(e.set(rnd() * 3, rnd() * 3, rnd() * 3)); m4.compose(new THREE.Vector3(x, s * .25, z), q, new THREE.Vector3(s, s * (.45 + rnd() * .4), s * (.8 + rnd() * .4)));
    rocks.setMatrixAt(i, m4);
    const ice = clamp(-(z + 40) / 120); rocks.setColorAt(i, col.setRGB(lerp(.36, .75, ice), lerp(.24, .82, ice), lerp(.18, .95, ice)));
  }
  land.add(rocks);
  const ice = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 10).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdfe9ff, roughness: .35, metalness: .1 }), 420);
  for (let i = 0; i < ice.count; i++) {
    const z = -30 - Math.pow(rnd(), .7) * 450, x = (rnd() - .5) * 300 * (1 + -z / 400);
    const s = (.5 + rnd() * 3) * (1 + -z / 150);
    m4.compose(new THREE.Vector3(x, .02 + rnd() * .01, z), q.identity(), new THREE.Vector3(s, 1, s * (.5 + rnd())));
    ice.setMatrixAt(i, m4);
  }
  ice.receiveShadow = true; land.add(ice);
  // старые столбы ЛЭП вдоль колонны — масштаб и длинные тени
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x3a2a20, roughness: .9 });
  const tops = [];
  for (let k = 0; k < 26; k++) {
    const z = 120 - k * 34, x = 9 + (rnd() - .5) * .6, tilt = (rnd() - .5) * .14;
    const pole = new THREE.Group(); pole.position.set(x, 0, z); pole.rotation.set(tilt, 0, (rnd() - .5) * .12); land.add(pole);
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(.09, .13, 8, 6), poleMat); p1.position.y = 4; p1.castShadow = true; pole.add(p1);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(1.8, .12, .12), poleMat); bar.position.y = 7.5; bar.castShadow = true; pole.add(bar);
    pole.updateMatrixWorld(); tops.push([-0.8, 0.8].map(o => new THREE.Vector3(o, 7.6, 0).applyMatrix4(pole.matrixWorld)));
  }
  const wireMat = new THREE.LineBasicMaterial({ color: 0x1a1210 });
  for (let k = 0; k + 1 < tops.length; k++) for (let j = 0; j < 2; j++) {
    if (k % 7 === 3 && j === 1) continue;   // оборванный провод
    const a = tops[k][j], b = tops[k + 1][j], pts = [];
    for (let i = 0; i <= 12; i++) { const s = i / 12; pts.push(new THREE.Vector3().lerpVectors(a, b, s).add(new THREE.Vector3(0, -Math.sin(s * Math.PI) * 1.3, 0))); }
    land.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wireMat));
  }

  // ---------- свет ----------
  const hemi = new THREE.HemisphereLight(0x8a6a9a, 0x3a2418, .55); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffa060, 3.2); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -32; sc.right = 32; sc.top = 32; sc.bottom = -32; sc.near = 1; sc.far = 260; sun.shadow.bias = -0.0006; sun.shadow.normalBias = .02;
  scene.add(sun, sun.target);
  const nightRim = new THREE.DirectionalLight(0x5a78c8, .6); nightRim.position.set(-.3, .5, -1); scene.add(nightRim);
  function sunAt(x, z) { sun.target.position.set(x, 0, z - 8); sun.position.copy(sun.target.position).addScaledVector(SUN, 120); }

  // огонь в ночи
  const FIRE = new THREE.Vector3(-58, 0, -150);
  const glowTex = cv(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.25, 'rgba(255,160,60,.7)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const fireGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fireGlow.position.copy(FIRE).setY(1.2); fireGlow.scale.set(9, 9, 1); land.add(fireGlow);
  const fireCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  fireCore.position.copy(FIRE).setY(.9); fireCore.scale.set(2.4, 3.2, 1); land.add(fireCore);
  const fireLight = new THREE.PointLight(0xff8a30, 60, 40, 1.6); fireLight.position.copy(FIRE).setY(1.5); land.add(fireLight);
  function fireAnim(t, k = 1) { const f = .8 + .2 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1) + .1 * Math.sin(t * 31); fireGlow.material.opacity = k * f; fireCore.material.opacity = k * f; fireLight.intensity = 60 * k * f; fireGlow.scale.setScalar(9 * (k > 1 ? k : 1)); }

  // ---------- космос: остановившаяся Земля ----------
  const space = new THREE.Group(); scene.add(space); space.visible = false;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(6, 96, 64), new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: new THREE.Vector3(1, .15, .35).normalize() } },
    vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vP = position; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 vN; varying vec3 vP; uniform vec3 sunDir;
      float h(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      float n(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*n(p); p*=2.03; a*=.5; } return s; }
      void main(){
        vec3 p = normalize(vP); float c = fbm(p*2.2+3.);
        vec3 land = mix(vec3(.55,.38,.22), vec3(.75,.6,.38), fbm(p*7.));
        vec3 ocean = vec3(.06,.18,.36);
        vec3 base = c > .52 ? land : ocean;
        float ice = smoothstep(.78,.9,abs(p.y)); base = mix(base, vec3(.92,.95,1.), ice);
        float d = dot(normalize(vN), sunDir);
        vec3 day = base*(.25+1.1*max(d,0.));
        vec3 nightC = base*.04 + vec3(.0,.01,.03);
        vec3 col = mix(nightC, day, smoothstep(-.06,.12,d));
        col += vec3(1.,.45,.15)*exp(-abs(d)*6.)*.12;
        float fr = pow(1.-abs(dot(normalize(vN), vec3(0,0,1))),3.);
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  space.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(6.35, 64, 32), new THREE.MeshBasicMaterial({ color: 0x6aa8ff, transparent: true, opacity: .12, side: THREE.BackSide, blending: THREE.AdditiveBlending, fog: false }));
  space.add(atm);
  const starGeo = new THREE.BufferGeometry(), sp = [];
  for (let i = 0; i < 2500; i++) { const v = new THREE.Vector3(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(300); sp.push(v.x, v.y, v.z); }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  space.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdde6ff, size: .9, sizeAttenuation: true, fog: false })));
  const sunBall = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunBall.position.set(120, 18, 42); sunBall.scale.set(60, 60, 1); space.add(sunBall);

  // ---------- вырезки ----------
  const SHY = Math.atan2(SUN.x, SUN.z);   // поворот «теневых» копий лицом к солнцу (плоский профиль иначе не отбрасывает тень)
  function cutMat(tex) {
    return new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .03, roughness: 1, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .32 });
  }
  function shadowOf(tex, w, h) {
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }));
    m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 });
    return m;
  }
  const cuts = [];
  function cutout(cw, ch, w, h, drawFn) {
    const tex = cv(cw, ch);
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, cutMat(tex)); m.renderOrder = 2;
    m.userData.shadow = shadowOf(tex, w, h); scene.add(m, m.userData.shadow);
    let key = null;
    m.userData.draw = (p) => { const k = JSON.stringify(p); if (k === key) return; key = k; const { c, g } = tex.userData; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); drawFn(g, p); tex.needsUpdate = true; };
    cuts.push(m); return m;
  }
  const leva = cutout(600, 1400, .75, 1.75, drawLeva);
  const misha = cutout(600, 1400, .58, 1.35, drawMisha);
  const elder = cutout(600, 1400, .8, 1.86, drawElder);
  const bigSled = cutout(1200, 500, 2.6, 1.08, drawSled);

  // колонна: заранее нарисованные кадры шага (5 вариантов × 8 фаз) и сани
  const WPH = 8, wTex = [];
  for (let s = 0; s < 5; s++) for (let f = 0; f < WPH; f++) for (const pull of [0, 1]) wTex.push(cv(400, 1000, g => drawWalker(g, { seed: s, phase: f / WPH * Math.PI * 2, pull, rim: 'left' })));
  const wMats = wTex.map(cutMat), wDepth = wTex.map(t => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 }));
  const sTex = [0, 1, 2, 3].map(s => cv(1200, 500, g => drawSled(g, { seed: s, sleepers: s % 2, rim: 'left' })));
  const sMats = sTex.map(cutMat), sDepth = sTex.map(t => new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: .5 }));
  const wGeo = new THREE.PlaneGeometry(.7, 1.75); wGeo.translate(0, .875, 0);
  const sGeo = new THREE.PlaneGeometry(2.6, 1.08); sGeo.translate(0, .54, 0);
  const crowd = [];   // {m, sh, kind, seed, lane, off}
  for (let k = 0; k < 230; k++) {
    const isSled = k % 6 === 5, seed = Math.floor(rnd() * 5), lane = k % 9 === 4 ? -2.4 : (rnd() - .5) * .8;
    const mat = isSled ? sMats[k % 4] : wMats[0];
    const m = new THREE.Mesh(isSled ? sGeo : wGeo, mat); m.renderOrder = 1;
    const sh = new THREE.Mesh(isSled ? sGeo : wGeo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }));
    sh.castShadow = true; sh.customDepthMaterial = isSled ? sDepth[k % 4] : wDepth[0];
    scene.add(m, sh);
    crowd.push({ m, sh, isSled, seed, lane, sk: k % 4, off: k * 1.75 + rnd() * .6, ph0: rnd() * 6.28, pull: !isSled && (k + 1) % 6 === 5 });
  }
  // tailZ — где хвост колонны (самый последний человек); колонна уходит в −z
  function placeCrowd(cam, tailZ, t, maxN = 230, laneX = 0) {
    crowd.forEach((w, k) => {
      const vis = k < maxN; w.m.visible = w.sh.visible = vis; if (!vis) return;
      const z = tailZ - w.off, x = laneX + w.lane;
      w.m.position.set(x, 0, z); w.sh.position.set(x, 0, z);
      w.m.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), 0); w.sh.rotation.set(0, SHY, 0);
      if (!w.isSled) {
        const f = ((Math.floor((t * 5 + w.ph0) / (Math.PI * 2) * WPH) % WPH) + WPH) % WPH, i = (w.seed * WPH + f) * 2 + (w.pull ? 1 : 0);
        w.m.material = wMats[i]; w.sh.customDepthMaterial = wDepth[i];
      }
    });
  }
  function hideAll() { cuts.forEach(c => { c.visible = c.userData.shadow.visible = false; }); crowd.forEach(w => { w.m.visible = w.sh.visible = false; }); }

  // ---------- утилиты кадра ----------
  const LN = n => TL.lines[n - 1];
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const lineK = (n, t) => { const L = LN(n); return clamp((t - L.start) / Math.max(.1, L.end - L.start)); };
  const PHQ = ph => { const q = Math.PI / 4; return +((((Math.round(ph / q) * q) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)).toFixed(3); };
  function put(m, x, y, z, cam, ry = null) { m.visible = true; m.position.set(x, y, z); m.userData.face = ry === null; m.userData.tilt = 0; m.rotation.set(0, ry ?? 0, 0); const s = m.userData.shadow; s.visible = true; s.position.copy(m.position); s.rotation.set(0, SHY, 0); }
  function cam(c, p, look, fov = 42, roll = 0) { c.fov = fov; c.far = 4000; c.near = .05; c.updateProjectionMatrix(); c.up.set(0, 1, 0); c.position.set(...p); c.lookAt(...look); if (roll) c.rotateZ(roll); }
  function shake(t, a) { return [Math.sin(t * 37) * a, Math.sin(t * 29 + 1) * a]; }
  function hitAmt(t, n) { const L = LN(n); if (!L.shake) return 0; const t0 = L.shakeWord ? wordT(n, L.shakeWord) : L.start; return t >= t0 ? Math.exp(-(t - t0) * 3) * L.shake / 1000 : 0; }

  function state(t) {
    hideAll(); space.visible = false; land.visible = true; sky.visible = true; scene.fog = FOG; scene.background = null;
    skyU.heat.value = 1; sun.intensity = 3.2; hemi.intensity = .55; nightRim.intensity = .6; renderer_exposure = 1;
    fireAnim(t, 1);
  }
  let renderer_exposure = 1;

  // ---------- кадры ----------
  const SHOTS = {};
  // 1. хук: брат сидит на земле, Лёва на колене рядом; позади раскалённый горизонт
  SHOTS.hook = (c, t, u, n) => {
    const [sx, sy] = shake(t, hitAmt(t, 1) * 2);
    cam(c, [.05 + sx, 1.0 + sy, -4.0 + u * .22], [0, 1.55, 4], 44);
    leva.userData.draw({ view: 'front', pose: 'kneel', eyes: 'wide', mouth: 'tight', rim: 'back' });
    misha.userData.draw({ pose: 'hurt', eyes: 'tear', rim: 'back' });
    put(leva, -.38, 0, 0, c); put(misha, .42, 0, .15, c);
    sunAt(0, 0); skyU.heat.value = 1.25;
    return { focus: 4.3, aperture: .0025, bloom: .35 };
  };
  // 2. Земля из космоса: перестала вращаться
  SHOTS.earth = (c, t, u) => {
    land.visible = false; sky.visible = false; scene.fog = null; scene.background = new THREE.Color(0x01020a);
    space.visible = true; space.position.set(0, 500, 0);
    const a = -.5 + u * .04;
    cam(c, [Math.sin(a) * 48, 500 + 5 + u * .1, Math.cos(a) * 48], [0, 500, 0], 30);
    sun.intensity = 0; hemi.intensity = 0; nightRim.intensity = 0;
    return { focus: 19, aperture: 0, bloom: .7 };
  };
  // 3–4. позади — день, впереди — ночь
  SHOTS.sides = (c, t, u, n) => {
    sunAt(0, 0);
    if (n === 3) { skyU.heat.value = 1.6 + u * .05; cam(c, [0, 1.4, -2 + u * .3], [.6, 1.6, 60], 46); return { focus: 30, aperture: 0, bloom: .45 }; }
    cam(c, [0, 1.5, 2 - u * .3], [-.4, 1.4, -60], 46);
    placeCrowd(c, -60 - u * V, t, 120);
    return { focus: 40, aperture: 0, bloom: .6 };
  };
  // 5–6. колонна сбоку, камера едет рядом; потом взлетает и показывает бесконечную линию
  SHOTS.caravan = (c, t, u, n) => {
    const zc = -t * V; placeCrowd(c, zc + 30, t);
    sunAt(0, zc);
    if (n === 5) { cam(c, [5.5, 1.6, zc + 6], [-.5, 1.1, zc - 14], 46); return { focus: 9, aperture: .0012, bloom: .6 }; }
    const k = ease(lineK(6, t) * 1.2);
    cam(c, [lerp(5.5, 14, k), lerp(1.6, 20, k), zc + lerp(6, 26, k)], [lerp(-.5, 0, k), lerp(1.1, 0, k), zc - lerp(14, 70, k)], lerp(46, 50, k));
    return { focus: 30, aperture: 0, bloom: .7 };
  };
  SHOTS.rulebg = (c, t, u) => {
    const zc = -t * V; placeCrowd(c, zc + 25, t); sunAt(0, zc);
    cam(c, [3.6, 1.4, zc + 4], [0, 1.2, zc - 4], 44);
    return { focus: 3, aperture: .006, bloom: .6 };
  };
  // 10. братья идут рядом с колонной
  const heroWalk = (t) => -t * V;
  SHOTS.brother = (c, t, u) => {
    const z = heroWalk(t), ph = PHQ(t * 5);
    placeCrowd(c, z + 12, t); sunAt(1, z);
    leva.userData.draw({ view: 'side', pose: 'walk', phase: ph, rim: 'left' });
    misha.userData.draw({ view: 'side', pose: 'walk', phase: PHQ(t * 5 + 2), rim: 'left' });
    put(leva, 1.3, 0, z, c); put(misha, 1.75, 0, z - 1.0, c);
    cam(c, [5.6, 1.1, z - .5 - u * .15], [1.5, 1.0, z - .5], 40);
    return { focus: 3.8, aperture: .003, bloom: .7 };
  };
  // 11. трещина и хруст
  SHOTS.fall = (c, t, u) => {
    const tHit = wordT(11, 'хруст'), tCr = wordT(11, 'трещин');
    const z0 = heroWalk(LN(11).start);
    if (t < tHit - .05) {
      const walk = t < tCr ? 1 : 0, z = z0 - (Math.min(t, tCr) - LN(11).start) * V;
      placeCrowd(c, z + 14, t, 230, -2.2); sunAt(1, z);
      misha.userData.draw({ view: 'side', pose: walk ? 'walk' : 'stand', phase: PHQ(t * 5), rim: 'left' });
      put(misha, 1.8, 0, z, c);
      misha.userData.tilt = -clamp((t - tCr) / .5) * .5;   // спотыкается вперёд
      cam(c, [5.0, .85, z - .2], [1.8, .75, z - .2], 38);
      return { focus: 2.4, aperture: .004, bloom: .7 };
    }
    const z = z0 - (tCr - LN(11).start) * V;
    placeCrowd(c, z + 14 - (t - tHit) * V, t); sunAt(1, z);
    misha.userData.draw({ pose: 'hurt', eyes: 'tear', mouth: 'o', rim: 'back' });
    const [sx, sy] = shake(t, hitAmt(t, 11) * 3);
    cam(c, [1.95 + sx, .75 + sy, z - 2.3], [1.8, .55, z + 1], 40);
    put(misha, 1.8, 0, z, c);
    return { focus: 2.3, aperture: .004, bloom: .35 };
  };
  // 12–13. сани полные; старшая качает головой
  SHOTS.sled = (c, t, u, n) => {
    const zs = -t * V; sunAt(0, zs);
    if (n === 12) {
      placeCrowd(c, zs + 20, t);
      bigSled.userData.draw({ sleepers: 1, seed: 1, rim: 'back' }); put(bigSled, .3, 0, zs - 1.5, c);
      const zl = zs + lerp(3.2, .9, ease(lineK(12, t) * 1.6));
      leva.userData.draw({ view: 'back', pose: 'walk', phase: PHQ(t * 8) });
      put(leva, 1.0, 0, zl, c);
      cam(c, [2.0, 1.9, zl + 2.8], [.5, .8, zl - 2.5], 48);
      return { focus: 3, aperture: .002, bloom: .7 };
    }
    placeCrowd(c, zs + 20, t);
    const tw = wordT(13, 'покачал'), hs = t > tw ? Math.sin((t - tw) * 9) * Math.exp(-(t - tw) * 1.2) * 34 : 0;
    elder.userData.draw({ headX: Math.round(hs / 4) * 4, eyes: t < tw - .8 ? 'down' : 'dot', rim: 'back' });
    put(elder, .6, 0, zs, c);
    cam(c, [.75, 1.5, zs - 2.4 - u * .1], [.6, 1.55, zs], 40);
    return { focus: 2.4, aperture: .004, bloom: .35 };
  };
  // 14–15. колонна уходит; солнце всё ближе. Миша: «Иди. Ты успеешь»
  SHOTS.alone = (c, t, u, n) => {
    const T0 = LN(14).start, tail = -3 - (t - T0) * V * 2.2;
    sunAt(1, 0);
    const heat = 1.1 + .7 * clamp((t - T0) / 10);
    skyU.heat.value = heat; sun.intensity = 3.2 * (1 + (heat - 1) * .6);
    if (n === 14) {
      placeCrowd(c, tail, t);
      leva.userData.draw({ view: 'front', pose: 'stand', eyes: 'wide', mouth: 'tight', rim: 'left' });
      misha.userData.draw({ pose: 'hurt', eyes: 'wide', rim: 'left' });
      put(leva, 1.0, 0, .5, c); put(misha, 1.6, 0, .2, c);
      cam(c, [4.6, 1.5, 3.4 + u * .15], [1.0, 1.15, -.6], 46);
      return { focus: 13, aperture: .0015, bloom: .9 };
    }
    placeCrowd(c, tail, t, 0);
    const talk = t > wordT(15, 'иди') - .05 && t < LN(15).end;
    const open = talk && Math.sin((t - LN(15).start) * 22) > -.1;
    misha.userData.draw({ pose: 'hurt', eyes: 'tear', mouth: open ? 'o' : 'smile', rim: 'back' });
    put(misha, 1.6, 0, .2, c);
    cam(c, [1.72, .95, -1.6 + u * .12], [1.6, .82, .4], 38);
    return { focus: 1.8, aperture: .004, bloom: .35 };
  };
  // 16. огонь в ночи — там, где никто не может жить
  SHOTS.light = (c, t, u) => {
    sunAt(1, 0); skyU.heat.value = 1.8;
    const tF = wordT(16, 'огонь'), seen = t > tF - .1;
    leva.userData.draw({ view: 'back', pose: 'stand' });
    put(leva, 1.0, 0, .5, c);
    misha.userData.draw({ pose: 'hurt', eyes: 'wide', rim: 'left' }); put(misha, 1.6, 0, .2, c);
    const dir = new THREE.Vector3().subVectors(FIRE, new THREE.Vector3(1, 0, .5)).setY(0).normalize();
    const back = 2.3 - (seen ? ease((t - tF) / 3) * .6 : 0);
    const [sx, sy] = shake(t, hitAmt(t, 16) * 2);
    const cp = [1.0 - dir.x * back + .35 + sx, 1.62 + sy, .5 - dir.z * back];
    cam(c, cp, [FIRE.x, 2, FIRE.z], seen ? lerp(34, 20, ease((t - tF) / 3)) : 34);
    fireAnim(t, seen ? 1.4 : .5);
    return { focus: 2.3, aperture: .002, bloom: 1.1 };
  };
  // фон выбора: братья со спины, впереди ночь и огонь, позади закат
  SHOTS.choicebg = (c, t, u) => {
    sunAt(1, 0); skyU.heat.value = 1.6;
    placeCrowd(c, -60, t);
    leva.userData.draw({ view: 'back', pose: 'stand' }); put(leva, 1.0, 0, .5, c);
    misha.userData.draw({ pose: 'hurt', eyes: 'wide', rim: 'left' }); put(misha, 1.6, 0, .2, c);
    cam(c, [2.6, 2.0, 5.5 + u * .05], [-6, 1.0, -30], 44);
    fireAnim(t, 1.3);
    return { focus: 5.5, aperture: .001, bloom: .9 };
  };

  return {
    scene, list: Object.keys(SHOTS), has: n => n in SHOTS,
    shot(name, info, c) {
      const t = info.t; state(t);
      const r = SHOTS[name](c, t, info.u, info.li + 1);
      sky.position.copy(c.position);
      // вырезки — лицом к камере уже ПОСЛЕ того, как кадр поставил камеру
      const yaw = o => Math.atan2(c.position.x - o.position.x, c.position.z - o.position.z);
      cuts.forEach(m => { if (m.visible && m.userData.face) { m.rotation.set(0, yaw(m), 0); if (m.userData.tilt) m.rotateZ(m.userData.tilt); } });
      crowd.forEach(w => { if (w.m.visible) w.m.rotation.set(0, yaw(w.m), 0); });
      return r;
    }
  };
}
