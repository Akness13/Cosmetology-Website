// «Идти за закатом»: бесконечная равнина на границе дня и ночи, колонна, кадры серии 1.
// Оси: колонна идёт в −z (в ночь), солнце позади, со стороны +z, почти на горизонте. y — вверх, метры.
import { drawLeva, drawMisha, drawElder, drawWalker, drawSled, drawMom, drawCompass, drawBarrel, drawStranger } from './zchars.js';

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
  const skyU = { sunDir: { value: SUN }, heat: { value: 1 }, day: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir; uniform float heat; uniform float day;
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
        vec3 dc = mix(vec3(.62,.76,.92), vec3(.16,.36,.74), clamp(h*1.6,0.,1.)) + vec3(1.,.95,.8)*pow(max(sd,0.),40.)*.5 + vec3(1.,.98,.9)*smoothstep(.9990,.9994,sd)*3.;
        col = mix(col, dc, day);
        col = mix(col, mix(vec3(.09,.06,.08), vec3(.35,.36,.38), day), smoothstep(0.,-.08,h));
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
  let SHY = Math.atan2(SUN.x, SUN.z);   // поворот «теневых» копий лицом к солнцу (плоский профиль иначе не отбрасывает тень)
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
    skyU.heat.value = 1; skyU.day.value = 0; skyU.sunDir.value = SUN; SHY = Math.atan2(SUN.x, SUN.z); sun.color.set(0xffa060); hemi.color.set(0x8a6a9a); hemi.groundColor.set(0x3a2418); FOG.color.set(0x2c1c24); FOG.density = .0045; sun.intensity = 3.2; hemi.intensity = .55; nightRim.intensity = .6; renderer_exposure = 1;
    fireAnim(t, 1); hooks.forEach(h => h());
  }
  let renderer_exposure = 1;
  const hooks = [];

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


  // ================= СЕРИЯ 2: ночь, город-воспоминание, бочка с огнём и люк =================
  if (TL.number >= 2) {
    hooks.push(() => { city.visible = false; night2.visible = false; compassM.visible = false; breathS.forEach(b => b.visible = false); });
    // ---------- город 8 лет назад (стоит отдельно, земля пустоши в этих кадрах скрыта) ----------
    const city = new THREE.Group(); scene.add(city); city.visible = false;
    const asph = cv(512, 512, (g, w, h) => { g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '20,20,24' : '120,120,125'},${rnd() * .15})`; g.fillRect(rnd() * w, rnd() * h, 2, 2); } g.fillStyle = '#d8d0b0'; g.fillRect(w / 2 - 4, 0, 8, h * .5); });
    asph.wrapS = asph.wrapT = THREE.RepeatWrapping; asph.repeat.set(1, 30);
    const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 300).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: asph, roughness: .9 })); road.receiveShadow = true; city.add(road);
    const tileT = cv(256, 256, (g, w, h) => { g.fillStyle = '#9a958c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(40,35,30,.4)'; g.lineWidth = 3; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); } });
    tileT.wrapS = tileT.wrapT = THREE.RepeatWrapping; tileT.repeat.set(3, 100);
    for (const sx of [-1, 1]) { const sw = new THREE.Mesh(new THREE.BoxGeometry(6, .15, 300), new THREE.MeshStandardMaterial({ map: tileT, roughness: .9 })); sw.position.set(sx * 7.5, .075, 0); sw.receiveShadow = true; city.add(sw); }
    const winT = (col) => cv(256, 512, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let y = 20; y < h; y += 64) for (let x = 16; x < w; x += 60) { g.fillStyle = rnd() < .2 ? '#e8d9a0' : '#2c3a48'; g.fillRect(x, y, 34, 40); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, y + 38, 34, 4); } g.fillStyle = 'rgba(0,0,0,.08)'; for (let y = 0; y < h; y += 64) g.fillRect(0, y, w, 3); });
    const bcols = ['#c9b79a', '#a9b6b8', '#d0a98a', '#b9bfa0'];
    for (const sx of [-1, 1]) for (let z = -140, k = 0; z < 140; k++) {
      const wd = 14 + rnd() * 14, hg = 12 + Math.floor(rnd() * 4) * 6, dp = 12;
      const t = winT(bcols[k % 4]); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(wd / 6, hg / 6);
      const b = new THREE.Mesh(new THREE.BoxGeometry(dp, hg, wd), new THREE.MeshStandardMaterial({ map: t, roughness: .85 }));
      b.position.set(sx * (10.5 + dp / 2), hg / 2, z + wd / 2); b.castShadow = b.receiveShadow = true; city.add(b); z += wd + 2 + rnd() * 4;
    }
    // остановка, фонарь-столб и уличные часы
    const metal = new THREE.MeshStandardMaterial({ color: 0x3e4a52, roughness: .5, metalness: .4 });
    const stop = new THREE.Group(); stop.position.set(7.6, .15, 0); city.add(stop);
    for (const z of [-1.6, 1.6]) { const pz = new THREE.Mesh(new THREE.BoxGeometry(.08, 2.4, .08), metal); pz.position.set(.9, 1.2, z); pz.castShadow = true; stop.add(pz); }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, .08, 3.6), new THREE.MeshStandardMaterial({ color: 0x8a3a2a, roughness: .6 })); roof.position.set(.6, 2.42, 0); roof.castShadow = true; stop.add(roof);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(.03, 1.8, 3.2), new THREE.MeshStandardMaterial({ color: 0x9fc0d0, transparent: true, opacity: .35, roughness: .1 })); glass.position.set(1.3, 1.3, 0); stop.add(glass);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(.45, .08, 2.6), new THREE.MeshStandardMaterial({ color: 0x6b4a2e })); bench.position.set(1.05, .45, 0); bench.castShadow = true; stop.add(bench);
    const POLE = new THREE.Vector3(5.2, .15, 3.4);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 6, 8), metal); pole.position.copy(POLE).setY(3.15); pole.castShadow = true; city.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, .06, .06), metal); arm.position.copy(POLE).add(new THREE.Vector3(-.7, 5.9, 0)); arm.castShadow = true; city.add(arm);
    const clockTex = cv(256, 256); const CLOCK = new THREE.Vector3(5.4, .15, -3.2);
    const cpost = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.6, 8), metal); cpost.position.copy(CLOCK).setY(1.45); cpost.castShadow = true; city.add(cpost);
    const cface = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, .12, 32), [metal, new THREE.MeshStandardMaterial({ map: clockTex, emissive: 0xffffff, emissiveMap: clockTex, emissiveIntensity: .25 }), new THREE.MeshStandardMaterial({ map: clockTex })]);
    cface.rotation.set(Math.PI / 2, 0, 0); cface.rotateZ(0); cface.position.copy(CLOCK).setY(3.0); cface.castShadow = true; city.add(cface);
    let clockKey = -1;
    function clockTime(hours) {   // часы на площади идут, тень — нет
      const k = Math.round(hours * 60); if (k === clockKey) return; clockKey = k;
      const { g } = clockTex.userData; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#f3eedd'; g.fillRect(0, 0, 256, 256);
      g.save(); g.translate(128, 128); g.rotate(Math.PI);   // нижняя грань цилиндра смотрит на камеру «вверх ногами»
      g.strokeStyle = '#1a1a1a'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.lineWidth = 8; g.beginPath(); g.moveTo(Math.sin(a) * 100, -Math.cos(a) * 100); g.lineTo(Math.sin(a) * 118, -Math.cos(a) * 118); g.stroke(); }
      const hA = (hours % 12) / 12 * Math.PI * 2, mA = (hours % 1) * Math.PI * 2;
      g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(hA) * 62, -Math.cos(hA) * 62); g.stroke();
      g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(mA) * 100, -Math.cos(mA) * 100); g.stroke(); g.restore(); clockTex.needsUpdate = true;
    }
    // трамвай
    const tramT = cv(512, 256, (g, w, h) => { g.fillStyle = '#c8402e'; g.fillRect(0, 0, w, h); g.fillStyle = '#efe3c4'; g.fillRect(0, 40, w, 110); g.fillStyle = '#2c3a48'; for (let x = 20; x < w; x += 70) g.fillRect(x, 50, 52, 88); g.fillStyle = '#8a2a1e'; g.fillRect(0, 200, w, 12); });
    const tram = new THREE.Mesh(new THREE.BoxGeometry(2.5, 3.1, 14), new THREE.MeshStandardMaterial({ map: tramT, roughness: .6 })); tram.castShadow = true; city.add(tram);
    // провода
    const wm = new THREE.LineBasicMaterial({ color: 0x222222 });
    for (const x of [-1.2, 1.2]) city.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, 6, -150), new THREE.Vector3(x, 6, 150)]), wm));
    const SUNH = new THREE.Vector3(.42, .86, .3).normalize();
    function cityLight() {
      land.visible = false; city.visible = true; skyU.day.value = 1; skyU.sunDir.value = SUNH; SHY = Math.atan2(SUNH.x, SUNH.z);
      sun.color.set(0xfff0d8); sun.intensity = 3.0; sun.target.position.set(5, 0, 0); sun.position.copy(sun.target.position).addScaledVector(SUNH, 120);
      hemi.color.set(0xbfd6f0); hemi.groundColor.set(0x6a6050); hemi.intensity = .9; nightRim.intensity = 0;
      FOG.color.set(0xb8c6d6); FOG.density = .006;
    }
    const mom = cutout(600, 1400, .78, 1.8, drawMom);
    const kid = cutout(600, 1400, .56, 1.3, drawLeva);
    // ---------- ночь: бочка, люк, следы ----------
    const night2 = new THREE.Group(); scene.add(night2); night2.visible = false;
    const barTex = cv(1024, 512);
    let barKey = -1; const barrelReveal = k => { const q = Math.round(k * 40); if (q === barKey) return; barKey = q; const { g } = barTex.userData; g.setTransform(1, 0, 0, 1, 0, 0); drawBarrel(g, { reveal: q / 40 }); barTex.needsUpdate = true; };
    barrelReveal(0);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(.32, .3, .9, 32, 1, true), new THREE.MeshStandardMaterial({ map: barTex, roughness: .8, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: barTex, emissiveIntensity: .3 }));
    barrel.position.copy(FIRE).setY(.45); barrel.castShadow = true; night2.add(barrel);
    const rivT = cv(256, 256, (g) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#141416'; g.lineWidth = 6; for (const r of [40, 80, 118]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; g.fillStyle = '#4a4a50'; g.beginPath(); g.arc(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112, 7, 0, 7); g.fill(); } g.fillStyle = '#3a3a3e'; g.fillRect(70, 120, 116, 16); });
    const HATCH = FIRE.clone().add(new THREE.Vector3(.95, 0, .7));
    const hatch = new THREE.Mesh(new THREE.CylinderGeometry(.46, .46, .05, 40), [new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: .6, roughness: .5 }), new THREE.MeshStandardMaterial({ map: rivT, metalness: .5, roughness: .6, emissive: 0xff6020, emissiveIntensity: .04 }), new THREE.MeshStandardMaterial({ color: 0x111111 })]);
    hatch.position.copy(HATCH).setY(.025); hatch.receiveShadow = true; night2.add(hatch);
    const steamTex = cv(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(235,240,250,.55)'); gr.addColorStop(1, 'rgba(235,240,250,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    const steam = [0, 1, 2, 3, 4].map(i => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); night2.add(sp); return sp; });
    function steamAnim(t) { steam.forEach((sp, i) => { const k = ((t * .35 + i / 5) % 1); sp.position.copy(HATCH).add(new THREE.Vector3(Math.sin(t + i) * .15 * k, .05 + k * 1.4, Math.cos(t * .7 + i) * .1 * k)); sp.scale.setScalar(.3 + k * .9); sp.material.opacity = (1 - k) * .3; }); }
    // следы на инее: от бочки — дальше в ночь
    const fp = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a3550, roughness: 1 }), 60);
    for (let i = 0; i < 60; i++) { const d = .6 + i * .38, side = i % 2 ? .1 : -.1; const dir = new THREE.Vector3(-.45, 0, -1).normalize(); const pos = FIRE.clone().addScaledVector(dir, d).add(new THREE.Vector3(side, .012, 0));
      m4.compose(pos, q.setFromEuler(e.set(0, Math.atan2(dir.x, dir.z), 0)), new THREE.Vector3(.055, 1, .12)); fp.setMatrixAt(i, m4); }
    night2.add(fp);
    // пар изо рта
    const breathS = [0, 1, 2].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); scene.add(sp); sp.visible = false; return sp; });
    function breathAt(t, pos, dir) { breathS.forEach((sp, i) => { const k = ((t * .8 + i / 3) % 1); sp.visible = true; sp.position.copy(pos).addScaledVector(dir, k * .5).add(new THREE.Vector3(0, k * .15, 0)); sp.scale.setScalar(.1 + k * .35); sp.material.opacity = (1 - k) * .7; }); }
    const SUNN = new THREE.Vector3(SUN.x, -.05, SUN.z).normalize();
    function nightLight(t, fk = .8) {
      land.visible = true; night2.visible = true; skyU.heat.value = .35; skyU.sunDir.value = SUNN; sun.intensity = .35; sun.color.set(0xff8050);
      hemi.color.set(0x3a4a7a); hemi.groundColor.set(0x12141e); hemi.intensity = .5; nightRim.intensity = 1.0;
      FOG.color.set(0x0a0f1c); FOG.density = .01; fireAnim(t, fk); if (fk < .5) fireGlow.scale.setScalar(2.2);
    }
    const compassM = cutout(900, 900, .3, .3, drawCompass); compassM.userData.shadow.visible = false;
    function compassIn(c, p) {   // компас крупно, в нижней части кадра перед камерой
      compassM.userData.draw(p); compassM.visible = true; compassM.userData.face = false;
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), up = new THREE.Vector3(0, 1, 0).applyQuaternion(c.quaternion);
      compassM.position.copy(c.position).addScaledVector(fwd, .42).addScaledVector(up, -.2); compassM.quaternion.copy(c.quaternion);
    }
    const PATH = t => FIRE.clone().add(new THREE.Vector3(18, 0, 40)).addScaledVector(new THREE.Vector3(-18, 0, -40).normalize(), t * .9);   // путь к огню
    const S2 = {};
    S2.carry = (c, t, u, n) => {
      nightLight(t); const p0 = PATH(t), ph = PHQ(t * 5);
      leva.userData.draw({ view: 'side', pose: 'walk', phase: ph, carry: 1, whisper: n === 3 && Math.sin(t * 20) > 0, mishaFrost: n === 3, rim: 'left' });
      put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
      const side = new THREE.Vector3(40, 0, -18).normalize();
      if (n === 1) { const cp = p0.clone().addScaledVector(side, 5.5); cam(c, [cp.x, 1.4, cp.z], [p0.x, 1.0, p0.z], 44); return { focus: 5.5, aperture: .002, bloom: .7 }; }
      const cp = p0.clone().addScaledVector(side, 1.9); cam(c, [cp.x, 1.55, cp.z], [p0.x, 1.45, p0.z], 40);
      breathAt(t, p0.clone().add(new THREE.Vector3(0, 1.5, 0)), new THREE.Vector3(-18, 0, -40).normalize());
      return { focus: 1.9, aperture: .004, bloom: .7 };
    };
    S2.frost = (c, t, u) => {
      nightLight(t); const p0 = PATH(t);
      leva.userData.draw({ view: 'front', pose: 'walk', phase: PHQ(t * 5), frost: 1, eyes: 'shut', mouth: 'tight', rim: 'back' });
      put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
      const fwd = new THREE.Vector3(-18, 0, -40).normalize(); const cp = p0.clone().addScaledVector(fwd, 2.1);
      const [sx, sy] = shake(t, .003);
      cam(c, [cp.x + sx, 1.45 + sy, cp.z], [p0.x, 1.3, p0.z], 44);
      breathAt(t, p0.clone().add(new THREE.Vector3(0, 1.38, 0)).addScaledVector(fwd, .12), fwd);
      return { focus: 2.1, aperture: .004, bloom: .5 };
    };
    S2.street = (c, t, u, n) => {
      cityLight(); clockTime(11 - .05 + (n === 4 ? 0 : 0));
      const L4 = LN(4); tram.position.set(1.8, 1.7, lerp(-70, -14, ease((t - L4.start) / (L4.end - L4.start))));
      mom.userData.draw({ pose: 'stand', mouth: 'smile' }); kid.userData.draw({ view: 'front', kid: 1, mouth: 'smile', eyes: 'dot' });
      put(mom, 5.4, .15, .6, c); put(kid, 4.75, .15, .7, c);
      if (n === 4) { cam(c, [2.6, 1.5, -6.5 + u * .15], [5.0, 1.3, .4], 44); return { focus: 7, aperture: .0015, bloom: .4 }; }
      tram.position.z = -14;
      const tw = wordT(5, 'останов'), k = ease((t - tw + .3) / 1.6);
      kid.userData.draw({ view: 'front', kid: 1, mouth: k > .5 ? 'o' : 'smile', eyes: k > .5 ? 'wide' : 'dot' });
      const look = new THREE.Vector3(5.0, 1.3, .4).lerp(new THREE.Vector3(3, 1.4, -5).addScaledVector(SUNH, 60), k);
      cam(c, [3, 1.4, -5], look.toArray(), lerp(44, 50, k));
      return { focus: 6, aperture: .0015, bloom: lerp(.4, .9, k) };
    };
    S2.shadow = (c, t, u, n) => {
      cityLight(); tram.position.set(1.8, 1.7, -14);
      if (n === 6) {
        const talk = Math.sin(t * 22) > -.1;
        mom.userData.draw({ pose: 'point', mouth: talk ? 'o' : 'smile' }); kid.userData.draw({ view: 'front', kid: 1, mouth: 'line', eyes: 'wide' });
        put(mom, 5.4, .15, .6, c); put(kid, 4.75, .15, .7, c); clockTime(11.1);
        cam(c, [4.9, 1.45, -2.2], [5.2, 1.4, .6], 40); return { focus: 2.8, aperture: .003, bloom: .4 };
      }
      // часы бегут (таймлапс), тень от столба стоит
      clockTime(11.2 + (t - LN(7).start) * 1.4);
      cam(c, [6.6, 5.2, -5.6], [5.6, .2, 1.2], 44);
      return { focus: 6.5, aperture: 0, bloom: .35 };
    };
    S2.pack = (c, t, u, n) => {
      cityLight(); tram.visible = false; clockTime(19.4);
      kid.userData.draw({ view: 'front', kid: 1, mouth: 'line', eyes: 'wide' });
      if (n === 8) { mom.userData.draw({ pose: 'give', mouth: 'smile' }); put(mom, 5.0, .15, .6, c); put(kid, 5.75, .15, .7, c); cam(c, [5.35, 1.1, -2.4 + u * .1], [5.35, .95, .6], 42); return { focus: 3, aperture: .003, bloom: .4 }; }
      const talk = t < LN(9).end && Math.sin(t * 22) > -.1;
      mom.userData.draw({ pose: 'give', mouth: talk ? 'o' : 'smile', eyes: 'tear' }); put(mom, 5.0, .15, .6, c);
      cam(c, [5.05, 1.32, -.75], [5.0, 1.3, .6], 40); return { focus: 1.35, aperture: .004, bloom: .45 };
    };
    S2.compass = (c, t, u, n) => {
      if (n === 10) {
        cityLight(); tram.visible = false; clockTime(19.5);
        cam(c, [5.6, 1.15, -1.2], [5.2, .9, 1.5], 44);
        compassIn(c, { ang: 2.35 + Math.sin(t * 3) * .04, kid: 1 });
        return { focus: .45, aperture: .006, bloom: .35 };
      }
      // три года назад: мама стоит, колонна уходит
      const zc = -t * V; placeCrowd(c, zc + 12 - (t - LN(11).start) * V * 2, t); sunAt(1, zc);
      mom.userData.draw({ pose: 'stand', mouth: 'line', rim: 'left' }); put(mom, 1.6, 0, zc + 8, c);
      cam(c, [3.6, 1.4, zc + 11.5], [1.0, 1.15, zc + 4], 44);
      return { focus: 7.5, aperture: .0015, bloom: .6 };
    };
    S2.compassnow = (c, t, u) => {
      nightLight(t); const p0 = PATH(LN(12).end); sunAt(p0.x, p0.z);
      cam(c, [p0.x, 1.45, p0.z], [FIRE.x, .9, FIRE.z], 40);
      const k = clamp((t - wordT(12, 'показыва')) / 1.2), tr = Math.sin(t * 17) * .35 * (1 - k) + Math.sin(t * 5) * .1;
      const toFire = 0;   // стрелка смотрит вперёд-вверх в кадре = на огонь
      compassIn(c, { ang: lerp(1.2, toFire, ease(k)) + tr, frost: 1, glow: k });
      return { focus: .45, aperture: .004, bloom: .5 };
    };
    S2.fire = (c, t, u, n) => {
      nightLight(t, n === 13 ? .55 : .25); steamAnim(t); sunAt(FIRE.x, FIRE.z);
      if (n === 13) {
        const p0 = FIRE.clone().add(new THREE.Vector3(2.2, 0, 4.0)).lerp(FIRE.clone().add(new THREE.Vector3(1.4, 0, 2.0)), ease(lineK(13, t)));
        leva.userData.draw({ view: 'side', pose: 'walk', phase: PHQ(t * 4), carry: 1, mishaEyes: 'shut', mishaFrost: 1, rim: 'left' }); put(leva, p0.x, 0, p0.z, c);
        cam(c, [FIRE.x + 5.5, 1.9, FIRE.z + 4.5], [FIRE.x + .4, .7, FIRE.z - .6], 46);
        return { focus: 6, aperture: .0015, bloom: .45 };
      }
      barrelReveal(clamp((t - wordT(14, 'написан') - .3) / 2.2));
      const cp = FIRE.clone().add(new THREE.Vector3(1.4, .75, 2.05));
      barrel.rotation.y = Math.atan2(cp.x - FIRE.x, cp.z - FIRE.z) - Math.PI;
      cam(c, [cp.x, cp.y + .25, cp.z], [FIRE.x, -.2, FIRE.z], 38);
      return { focus: 1.3, aperture: .003, bloom: .3 };
    };
    S2.hatch = (c, t, u) => {
      nightLight(t, .35); steamAnim(t); sunAt(FIRE.x, FIRE.z);
      barrelReveal(1);
      const tm = wordT(15, 'миша');
      if (t < tm - .1) { cam(c, [HATCH.x + .9, 1.5, HATCH.z + .9], [HATCH.x, 0, HATCH.z], 46); return { focus: 1.6, aperture: .003, bloom: .35 }; }
      const p0 = HATCH.clone().add(new THREE.Vector3(.4, 0, .6));
      misha.userData.draw({ view: 'front', eyes: 'shut', frost: 1, mouth: 'line' }); put(misha, p0.x, .45, p0.z, c);
      const [sx, sy] = shake(t, hitAmt(t, 15) * 2), dz = 1.45 - (t - tm) * .06;
      cam(c, [p0.x + .35 + sx, 1.45 + sy, p0.z + dz], [p0.x, 1.5, p0.z], 38);
      return { focus: 1.5, aperture: .004, bloom: .35 };
    };
    S2.choicebg = (c, t, u) => {
      nightLight(t, .6); steamAnim(t); barrelReveal(1); sunAt(FIRE.x, FIRE.z);
      const p0 = HATCH.clone().add(new THREE.Vector3(.4, 0, .6));
      leva.userData.draw({ view: 'side', pose: 'stand', carry: 1, mishaEyes: 'shut', mishaFrost: 1, rim: 'left' }); put(leva, p0.x, 0, p0.z, c);
      cam(c, [FIRE.x + 4.5, 2.6, FIRE.z + 5], [FIRE.x - 1, .5, FIRE.z - 2], 46);
      return { focus: 6, aperture: .001, bloom: .5 };
    };
    for (const k of Object.keys(SHOTS)) delete SHOTS[k];
    Object.assign(SHOTS, S2);
    // ================= СЕРИЯ 3 (выбор 2 «идти по следам»): труба, тёплая земля, человек из-под снега =================
    if (TL.number >= 3) {
      const D3 = new THREE.Vector3(-.45, 0, -1).normalize(), SIDE3 = new THREE.Vector3(-D3.z, 0, D3.x);   // SIDE3 — вправо от хода
      const PIPE = FIRE.clone().addScaledVector(D3, 60);
      const P3 = t => FIRE.clone().addScaledVector(D3, Math.min(57.5, 30 + t * 0.95));
      const g3 = new THREE.Group(); scene.add(g3);
      // следы от бочки до трубы
      const fp3 = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a3550, roughness: 1 }), 80);
      for (let i = 0; i < 80; i++) { const pos = FIRE.clone().addScaledVector(D3, 23 + i * .46).addScaledVector(SIDE3, i % 2 ? .1 : -.1).setY(.012);
        m4.compose(pos, q.setFromEuler(e.set(0, Math.atan2(D3.x, D3.z), 0)), new THREE.Vector3(.055, 1, .12)); fp3.setMatrixAt(i, m4); }
      g3.add(fp3);
      // труба-перископ с колпаком
      const rust = new THREE.MeshStandardMaterial({ color: 0x5a3a2a, roughness: .7, metalness: .5 });
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(.28, .32, 2.4, 24), rust); pipe.position.copy(PIPE).setY(1.2); pipe.castShadow = true; g3.add(pipe);
      const elbow = new THREE.Mesh(new THREE.TorusGeometry(.42, .28, 14, 24, Math.PI / 2), rust); elbow.position.copy(PIPE).add(new THREE.Vector3(0, 2.4, 0)).addScaledVector(SIDE3, .42);
      elbow.rotation.set(0, Math.atan2(SIDE3.x, SIDE3.z) - Math.PI / 2, Math.PI / 2); g3.add(elbow);
      const mouthPos = PIPE.clone().add(new THREE.Vector3(0, 2.82, 0)).addScaledVector(SIDE3, .42 + .1);
      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(.33, .05, 8, 24), rust); ring1.position.copy(PIPE).setY(.6); ring1.rotation.x = Math.PI / 2; g3.add(ring1);
      const hatchDoor = new THREE.Mesh(new THREE.BoxGeometry(.32, .45, .04), new THREE.MeshStandardMaterial({ color: 0x3a2a20, metalness: .5, roughness: .6 }));
      hatchDoor.position.copy(PIPE).setY(1.0).addScaledVector(D3, -.3); hatchDoor.rotation.y = Math.atan2(-D3.x, -D3.z); g3.add(hatchDoor);
      const inner = new THREE.PointLight(0xffa050, 0, 6, 2); inner.position.copy(mouthPos); g3.add(inner);
      // мокрая тёплая земля вокруг
      const wetT = cv(512, 512, g => { const gr = g.createRadialGradient(256, 256, 30, 256, 256, 256); gr.addColorStop(0, 'rgba(40,24,16,.95)'); gr.addColorStop(.7, 'rgba(55,34,22,.8)'); gr.addColorStop(.86, 'rgba(160,180,210,.5)'); gr.addColorStop(1, 'rgba(200,215,235,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
        g.fillStyle = 'rgba(140,160,190,.35)'; for (let i = 0; i < 60; i++) { const a = rnd() * 6.28, r = 60 + rnd() * 150; g.beginPath(); g.ellipse(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 6 + rnd() * 14, 3 + rnd() * 6, a, 0, 7); g.fill(); } });
      const wet = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: wetT, transparent: true, roughness: .15, metalness: .1, depthWrite: false }));
      wet.position.copy(PIPE).setY(.015); g3.add(wet);
      const steam3 = [0, 1, 2, 3, 4, 5].map(() => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false })); g3.add(sp); return sp; });
      function steam3Anim(t, k = 1) { steam3.forEach((sp, i) => { const a = ((t * .3 + i / 6) % 1); sp.position.copy(mouthPos).addScaledVector(SIDE3, a * .6).add(new THREE.Vector3(Math.sin(t + i) * .2 * a, a * 2.4, Math.cos(t * .7 + i) * .15 * a)); sp.scale.setScalar(.4 + a * 1.6); sp.material.opacity = (1 - a) * .55 * k; }); }
      // огни на горизонте ночи
      const lights = [];
      for (let i = 0; i < 9; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
        const p = FIRE.clone().addScaledVector(D3, 260 + rnd() * 300).addScaledVector(SIDE3, (rnd() - .5) * 260).setY(2 + rnd() * 4); sp.position.copy(p); sp.scale.setScalar(26 + rnd() * 16); sp.userData.ph = rnd() * 6; g3.add(sp); lights.push(sp); }
      // снежный бугор, из которого встаёт человек
      const SNOW = PIPE.clone().addScaledVector(SIDE3, 7.5).addScaledVector(D3, 3);
      const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xdfe8f4, roughness: .95 }));
      mound.position.copy(SNOW); mound.scale.set(.9, .5, .7); mound.castShadow = mound.receiveShadow = true; g3.add(mound);
      const chunks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.12), new THREE.MeshStandardMaterial({ color: 0xe8eef8, roughness: .9 }), 18); g3.add(chunks);
      const stranger = cutout(600, 1400, .82, 1.9, drawStranger);
      const lamp = new THREE.PointLight(0xffb060, 0, 9, 1.6); scene.add(lamp);
      const tRise = TL.number === 3 ? wordT(11, 'шевельн') : -20, tUp = TL.number === 3 ? LN(12).start : -20;
      function snowState(t) {
        const k = clamp((t - tRise) / 2.2), up = ease(clamp((t - tUp) / 2.4));
        mound.visible = up < .98; mound.scale.set(.9 + .1 * k, .5 + .2 * k - .55 * up, .7 + .1 * k);
        chunks.visible = t > tUp - .2; for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28, r = .5 + up * (1.2 + (i % 3) * .3); const h = Math.max(0, Math.sin(Math.min(1, up * 1.5) * Math.PI) * (.4 + (i % 4) * .15));
          m4.compose(SNOW.clone().add(new THREE.Vector3(Math.cos(a) * r, h + .05, Math.sin(a) * r)), q.setFromEuler(e.set(i, i * 2, 0)), new THREE.Vector3(1, 1, 1)); chunks.setMatrixAt(i, m4); }
        chunks.instanceMatrix.needsUpdate = true;
        return up;
      }
      function strangerAt(c, t, opt = {}) {
        const up = snowState(t); if (up <= 0) return 0;
        stranger.userData.draw(Object.assign({ lamp: 1, arm: 'lamp', snow: 1 }, opt)); put(stranger, SNOW.x, lerp(-1.9, 0, up), SNOW.z, c);
        stranger.userData.shadow.visible = up > .9;
        lamp.position.copy(SNOW).add(new THREE.Vector3(0, lerp(-1.4, 1.0, up), 0)).addScaledVector(SIDE3, -.25); lamp.intensity = .9 * up * (.9 + .1 * Math.sin(t * 9)); lamp.position.addScaledVector(D3, -1.2);
        return up;
      }
      function night3(t, fk = .5) { nightLight(t, fk); skyU.heat.value = .2; FOG.density = .008; inner.intensity = 1.5; steam3Anim(t); lamp.intensity = 0; snowState(t);
        lights.forEach(sp => { sp.material.opacity = .6 + .4 * Math.sin(t * 1.3 + sp.userData.ph); }); }
      hooks.push(() => { g3.visible = TL.number >= 3; lamp.intensity = 0; });
      const S3 = {};
      S3.trail = (c, t, u) => {
        night3(t); const p0 = P3(t);
        leva.userData.draw({ view: 'side', pose: 'walk', phase: PHQ(t * 5), carry: 1, mishaEyes: 'shut', mishaFrost: 1, rim: 'left' });
        put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
        const cp = p0.clone().addScaledVector(SIDE3, -.7).addScaledVector(D3, -3.2), lk = p0.clone().addScaledVector(D3, 3);
        cam(c, [cp.x, .9, cp.z], [lk.x, .8, lk.z], 46);
        return { focus: 3.2, aperture: .003, bloom: .55 };
      };
      S3.carry = (c, t, u) => {
        night3(t); const p0 = P3(t);
        leva.userData.draw({ view: 'side', pose: 'walk', phase: PHQ(t * 5), carry: 1, mishaEyes: 'shut', mishaFrost: 1, rim: 'left', mouth: Math.sin(t * 18) > 0 ? 'o' : 'line' });
        put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
        const cp = p0.clone().addScaledVector(SIDE3, -2.0);
        cam(c, [cp.x, 1.5, cp.z], [p0.x, 1.4, p0.z], 42);
        breathAt(t, p0.clone().add(new THREE.Vector3(0, 1.5, 0)).addScaledVector(D3, .15), D3);
        return { focus: 2.0, aperture: .004, bloom: .5 };
      };
      S3.frost = (c, t, u) => {
        night3(t); const p0 = P3(t);
        leva.userData.draw({ view: 'front', pose: 'walk', phase: PHQ(t * 5), frost: 1, eyes: 'shut', mouth: 'tight', rim: 'back' });
        put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
        const cp = p0.clone().addScaledVector(D3, 2.1); const [sx, sy] = shake(t, .003);
        cam(c, [cp.x + sx, 1.45 + sy, cp.z], [p0.x, 1.3, p0.z], 44);
        breathAt(t, p0.clone().add(new THREE.Vector3(0, 1.38, 0)).addScaledVector(D3, .12), D3);
        return { focus: 2.1, aperture: .004, bloom: .5 };
      };
      S3.stars = (c, t, u) => {
        night3(t); const p0 = P3(t);
        leva.userData.draw({ view: 'back', pose: 'stand', carry: 1 }); put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
        const cp = p0.clone().addScaledVector(D3, -3.2), lk = p0.clone().addScaledVector(D3, 30);
        cam(c, [cp.x, .4, cp.z], [lk.x, 18 + u * 1.5, lk.z], 60);
        return { focus: 3.2, aperture: 0, bloom: .7 };
      };
      S3.rulebg = (c, t, u) => {
        night3(t); const p0 = P3(LN(5).start); sunAt(p0.x, p0.z);
        const cp = p0.clone().addScaledVector(D3, -1.5), lk = p0.clone().addScaledVector(D3, 400);
        cam(c, [cp.x, 1.5, cp.z], [lk.x, 6, lk.z], 40);
        return { focus: 20, aperture: 0, bloom: .9 };
      };
      S3.lights = (c, t, u) => {
        night3(t); const p0 = P3(t);
        leva.userData.draw({ view: 'back', pose: 'stand', carry: 1 }); put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
        const cp = p0.clone().addScaledVector(D3, -2.4).addScaledVector(SIDE3, -.7), lk = p0.clone().addScaledVector(D3, 400);
        cam(c, [cp.x, 1.55, cp.z], [lk.x, lerp(20, 4, ease(u / 3)), lk.z], 44);
        return { focus: 2.4, aperture: .002, bloom: .9 };
      };
      S3.pipe = (c, t, u, n) => {
        night3(t); sunAt(PIPE.x, PIPE.z);
        if (n === 7) {
          const p0 = P3(t); leva.userData.draw({ view: 'side', pose: 'walk', phase: PHQ(t * 4), carry: 1, mishaEyes: 'shut', mishaFrost: 1, rim: 'left' }); put(leva, p0.x, 0, p0.z, c);
          const cp = PIPE.clone().addScaledVector(D3, 3.5).addScaledVector(SIDE3, -5.5);
          cam(c, [cp.x, 1.7, cp.z], [PIPE.x, 1.3, PIPE.z], 46); return { focus: 6, aperture: .0015, bloom: .6 };
        }
        const cp = PIPE.clone().addScaledVector(D3, -2.2).addScaledVector(SIDE3, -1.4);
        cam(c, [cp.x, .45 + u * .03, cp.z], [PIPE.x, .3, PIPE.z], 46); return { focus: 2.4, aperture: .003, bloom: .55 };
      };
      const mishaSpot = PIPE.clone().addScaledVector(D3, -.55).addScaledVector(SIDE3, -.15);
      const levaSpot = PIPE.clone().addScaledVector(D3, -.9).addScaledVector(SIDE3, -.85);
      S3.mishapipe = (c, t, u, n) => {
        night3(t); sunAt(PIPE.x, PIPE.z);
        misha.userData.draw({ pose: 'hurt', eyes: 'shut', frost: n === 16 ? 1 : 0, rim: 'left' }); put(misha, mishaSpot.x, 0, mishaSpot.z, c);
        if (n === 9) { leva.userData.draw({ view: 'front', pose: 'kneel', frost: 1, eyes: 'wide', mouth: 'tight' }); put(leva, levaSpot.x, 0, levaSpot.z, c);
          const tb = wordT(9, 'вздохн'); if (t > tb && t < tb + 2.5) breathAt(t, mishaSpot.clone().add(new THREE.Vector3(0, .75, 0)), D3.clone().negate()); }
        const cp = mishaSpot.clone().addScaledVector(D3, -2.0).addScaledVector(SIDE3, -.4);
        cam(c, [cp.x, .95, cp.z + 0], [mishaSpot.x, .55, mishaSpot.z], n === 16 ? 34 - u * .6 : 44);
        if (n === 16) { const s2 = strangerAt(c, t, { arm: 'down', lamp: 1 }); }
        return { focus: 2.0, aperture: .004, bloom: .5 };
      };
      S3.pipetop = (c, t, u) => {
        night3(t); steam3Anim(t, .35); inner.intensity = 2.5; sunAt(PIPE.x, PIPE.z);
        const cp = PIPE.clone().addScaledVector(D3, -1.2).addScaledVector(SIDE3, -.4);
        cam(c, [cp.x, 1.2, cp.z], [mouthPos.x, mouthPos.y - .2 + u * .05, mouthPos.z], 46);
        return { focus: 1.9, aperture: .003, bloom: .5 };
      };
      S3.snow = (c, t, u) => {
        night3(t); sunAt(SNOW.x, SNOW.z);
        leva.userData.draw({ view: 'back', pose: 'stand' }); put(leva, levaSpot.x, 0, levaSpot.z, c);
        const cp = levaSpot.clone().addScaledVector(SIDE3, -2.2).addScaledVector(D3, -1.5); const [sx, sy] = shake(t, t > tRise ? .003 : 0);
        cam(c, [cp.x + sx, 1.6 + sy, cp.z], [SNOW.x, .4, SNOW.z], 44);
        return { focus: 8, aperture: .0015, bloom: .55 };
      };
      S3.stranger = (c, t, u, n) => {
        night3(t); sunAt(SNOW.x, SNOW.z);
        if (n === 12) {
          strangerAt(c, t, {});
          const cp = SNOW.clone().addScaledVector(SIDE3, -4.2).addScaledVector(D3, -1.2);
          cam(c, [cp.x, 1.2, cp.z], [SNOW.x, 1.0, SNOW.z], 44); return { focus: 4.3, aperture: .002, bloom: .4 };
        }
        const pointing = n === 15 && t > wordT(15, 'внизу') - .2;
        strangerAt(c, t, { arm: pointing ? 'point' : 'lamp', tilt: n === 13 ? Math.sin(t * 2) * .04 : 0 });
        const cp = SNOW.clone().addScaledVector(SIDE3, -2.0).addScaledVector(D3, -.4); const [sx, sy] = shake(t, hitAmt(t, n) * 1.5);
        cam(c, [cp.x + sx, 1.55 + sy, cp.z], [SNOW.x, 1.4, SNOW.z], 42);
        return { focus: 2.0, aperture: .003, bloom: .35 };
      };
      S3.levaclose = (c, t, u) => {
        night3(t); strangerAt(c, t, {}); lamp.position.copy(levaSpot).add(new THREE.Vector3(0, 1.3, 0)).addScaledVector(SIDE3, -1.2); lamp.intensity = 3;
        leva.userData.draw({ view: 'front', pose: 'stand', frost: 1, eyes: 'wide', mouth: 'o' }); put(leva, levaSpot.x, 0, levaSpot.z, c);
        const cp = levaSpot.clone().addScaledVector(SIDE3, -1.6);
        cam(c, [cp.x, 1.48, cp.z], [levaSpot.x, 1.38, levaSpot.z], 40 - u * .8);
        return { focus: 1.6, aperture: .004, bloom: .5 };
      };
      S3.choicebg = (c, t, u) => {
        night3(t, .3); sunAt(PIPE.x, PIPE.z); strangerAt(c, t, { arm: 'point' });
        misha.userData.draw({ pose: 'hurt', eyes: 'shut', frost: 1 }); put(misha, mishaSpot.x, 0, mishaSpot.z, c);
        leva.userData.draw({ view: 'back', pose: 'stand' }); put(leva, levaSpot.x, 0, levaSpot.z, c);
        const cp = PIPE.clone().addScaledVector(D3, -7).addScaledVector(SIDE3, -2);
        cam(c, [cp.x, 2.4, cp.z], [PIPE.x, 1.0, PIPE.z].map((v, i) => i === 0 ? v + SIDE3.x * 3 : i === 2 ? v + SIDE3.z * 3 : v), 44);
        return { focus: 7, aperture: .001, bloom: .6 };
      };
      for (const k of Object.keys(SHOTS)) delete SHOTS[k];
      Object.assign(SHOTS, S3);

      // ================= СЕРИЯ 4: люк под снегом, Лёва один, бег к закату, огни колонны =================
      if (TL.number === 4) {
        mound.visible = false; chunks.visible = false;
        const g4 = new THREE.Group(); scene.add(g4);
        const HT = SNOW.clone();                                    // люк там, где лежал бугор
        const RD = new THREE.Vector3(SUN.x, 0, SUN.z).normalize(), RS = new THREE.Vector3(-RD.z, 0, RD.x);   // к закату / вправо
        const ST = HT.clone().addScaledVector(RD, -.2).addScaledVector(RS, 1.05);   // где стоит человек в белом
        const LV = HT.clone().addScaledVector(RD, .6).addScaledVector(RS, -1.0);   // где стоит Лёва
        const iron = new THREE.MeshStandardMaterial({ color: 0x2a2a2e, metalness: .6, roughness: .5 });
        const rim4 = new THREE.Mesh(new THREE.TorusGeometry(.5, .07, 10, 40), iron); rim4.rotation.x = Math.PI / 2; rim4.position.copy(HT).setY(.06); g4.add(rim4);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(.47, .47, 3, 32, 1, true), new THREE.MeshStandardMaterial({ color: 0x40281a, emissive: 0xff8a3a, emissiveIntensity: .0, side: THREE.BackSide, roughness: .8 }));
        shaft.position.copy(HT).setY(-1.45); g4.add(shaft);
        const glowDisc = new THREE.Mesh(new THREE.CircleGeometry(.47, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffb060, transparent: true, opacity: .9 }));
        glowDisc.position.copy(HT).setY(-1.2); g4.add(glowDisc);
        const rungs = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .04, .04), iron, 6); for (let i = 0; i < 6; i++) { m4.compose(HT.clone().addScaledVector(RD, .38).setY(-.15 - i * .3), q.identity(), new THREE.Vector3(1, 1, 1)); rungs.setMatrixAt(i, m4); } g4.add(rungs);
        const lidPivot = new THREE.Group(); lidPivot.position.copy(HT).addScaledVector(RD, -.5).setY(.08); lidPivot.rotation.y = Math.atan2(RD.x, RD.z); g4.add(lidPivot);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .06, 40), [iron, new THREE.MeshStandardMaterial({ map: (() => { const t = cv(256, 256, g => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#141416'; g.lineWidth = 6; for (const r of [40, 80, 118]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); } }); return t; })(), metalness: .5, roughness: .6 }), iron]);
        lid.position.set(0, 0, .5); lid.castShadow = true; lidPivot.add(lid);
        const inLight = new THREE.PointLight(0xffa050, 0, 7, 1.6); inLight.position.copy(HT).setY(.3); g4.add(inLight);
        // снег, который заносит люк
        const coverT = cv(256, 256, g => { const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, 'rgba(236,242,250,1)'); gr.addColorStop(.7, 'rgba(230,238,248,.95)'); gr.addColorStop(1, 'rgba(230,238,248,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
        const cover = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: coverT, transparent: true, roughness: .95, depthWrite: false }));
        cover.position.copy(HT).setY(.13); cover.scale.setScalar(.9); g4.add(cover);
        // разметённый снег вокруг люка — валик
        const berm = new THREE.Mesh(new THREE.TorusGeometry(1.0, .22, 10, 40), new THREE.MeshStandardMaterial({ color: 0xdfe8f4, roughness: .95 })); berm.rotation.x = Math.PI / 2; berm.scale.set(1, 1, .5); berm.position.copy(HT).setY(.02); berm.receiveShadow = true; g4.add(berm);
        // позёмка: снежинки по ветру
        const NSN = 900, snG = new THREE.BufferGeometry(), snP = new Float32Array(NSN * 3), snSeed = [];
        for (let i = 0; i < NSN; i++) snSeed.push([rnd(), rnd(), rnd()]);
        snG.setAttribute('position', new THREE.BufferAttribute(snP, 3));
        const snow4 = new THREE.Points(snG, new THREE.PointsMaterial({ color: 0xeef4ff, size: .035, transparent: true, opacity: .85, depthWrite: false })); snow4.frustumCulled = false; g4.add(snow4);
        function snowAround(c, t, wind = 1) {
          for (let i = 0; i < NSN; i++) { const [a, b, d] = snSeed[i];
            const x = ((a * 24 + t * 2.4 * wind) % 24) - 12, y = ((b * 6 - t * .5) % 6 + 6) % 6, z = (d - .5) * 24;
            snP[i * 3] = c.position.x + x * RS.x + z * RD.x; snP[i * 3 + 1] = y * .9 + Math.sin(t * 2 + i) * .05; snP[i * 3 + 2] = c.position.z + x * RS.z + z * RD.z; }
          snG.attributes.position.needsUpdate = true;
        }
        // следы Лёвы от люка к гребню
        const RUN0 = LV.clone(), tGo = LN(9).start, tRun = wordT(9, 'побежал');
        const dRun = t => t < tGo ? 0 : t < tRun ? (t - tGo) * 1.1 : (tRun - tGo) * 1.1 + (t - tRun) * 2.6;
        const P4 = t => RUN0.clone().addScaledVector(RD, Math.min(dRun(t), dRun(LN(12).start)));
        const fp4 = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 12).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a3550, roughness: 1 }), 70);
        for (let i = 0; i < 70; i++) { const pos = RUN0.clone().addScaledVector(RD, .4 + i * .55).addScaledVector(RS, i % 2 ? .1 : -.1).setY(.013);
          m4.compose(pos, q.setFromEuler(e.set(0, Math.atan2(RD.x, RD.z), 0)), new THREE.Vector3(.055, 1, .12)); fp4.setMatrixAt(i, m4); }
        g4.add(fp4);
        // гребень и колонна с фонарями
        const RIDGE = RUN0.clone().addScaledVector(RD, 120);
        const ridge = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16), new THREE.MeshStandardMaterial({ color: 0x1c2230, roughness: 1 }));
        ridge.scale.set(140, 9, 22); ridge.position.copy(RIDGE).setY(-3); ridge.rotation.y = Math.atan2(RD.x, RD.z); g4.add(ridge);
        const lanterns = [];
        for (let i = 0; i < 26; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true }));
          sp.userData.i = i; sp.userData.ph = rnd() * 6; g4.add(sp); lanterns.push(sp); }
        const tLit = wordT(10, 'загорел'), tBack = LN(11).start;
        function lanternsAt(t) {   // огни загораются по одному на гребне, потом спускаются навстречу
          const down = clamp((t - tBack) / 14);
          lanterns.forEach(sp => { const i = sp.userData.i, on = clamp((t - tLit - i * .07) / .3);
            const off = (i - 13) * 2.2, p = RIDGE.clone().addScaledVector(RS, off + Math.sin(i * 1.7) * .8).addScaledVector(RD, -11 - down * 60 - (i % 3) * 1.5);
            sp.position.copy(p).setY(lerp(5.6, 1.0, ease(down)) - Math.abs(off) * .02 + .2 * Math.sin(t * 3 + sp.userData.ph));
            sp.scale.setScalar(1.2 * on); sp.material.opacity = on * (.8 + .2 * Math.sin(t * 7 + sp.userData.ph)); sp.visible = on > 0; });
        }
        // Вера Андреевна и люди с фонарями
        const MEET = P4(LN(12).start), VERA = MEET.clone().addScaledVector(RD, 1.7).addScaledVector(RS, .25);
        const vLamp = new THREE.PointLight(0xffb060, 0, 8, 1.5); g4.add(vLamp);
        const wk = [0, 1, 2, 3, 4].map(i => cutout(400, 1000, .7, 1.75, drawWalker));
        const wkLamps = wk.map(() => { const l = new THREE.PointLight(0xffa850, 0, 5, 1.8); g4.add(l); return l; });
        function column(c, t) {
          wk.forEach((m, i) => { const sd = [1, 3, 0, 4, 2][i];
            m.userData.draw({ seed: sd, phase: 0, lamp: 1, rim: 'left' });
            const p = VERA.clone().addScaledVector(RD, 1.6 + i * 1.3).addScaledVector(RS, (i % 2 ? 1 : -1) * (.8 + i * .35));
            put(m, p.x, 0, p.z, c); wkLamps[i].position.copy(p).setY(1.0).addScaledVector(RD, -.4); wkLamps[i].intensity = .6; });
        }
        const elderDraw = (t, o) => elder.userData.draw(Object.assign({ lamp: 1, rim: 'back' }, o));
        const tLid = LN(5).start + .5;
        function hatchState(t) {
          const lidUp = t < tLid ? 1 : 1 - ease((t - tLid) / .7);
          lidPivot.rotation.x = 0; lidPivot.rotation.set(0, Math.atan2(RD.x, RD.z), 0); lidPivot.rotateX(-lidUp * 1.75);
          const open = lidUp > .05; glowDisc.visible = open; inLight.intensity = open ? 2.4 * lidUp * (.9 + .1 * Math.sin(t * 5)) : 0;
          const fill = clamp((t - tLid - .9) / 3.2); cover.material.opacity = t < tLid ? 0 : ease(fill); cover.scale.setScalar(.6 + fill * .7);
          lid.visible = true; rim4.visible = fill < .9;
          if (open) steam.forEach((sp, i) => { const k = ((t * .35 + i / 5) % 1); sp.visible = true; sp.position.copy(HT).add(new THREE.Vector3(Math.sin(t + i) * .15 * k, .05 + k * 1.6, Math.cos(t * .7 + i) * .1 * k)); sp.scale.setScalar(.2 + k * .6); sp.material.opacity = (1 - k) * .22 * lidUp; });
          else steam.forEach(sp => sp.visible = false);
        }
        function night4(c, t, fk = .4) {
          night3(t, fk); night2.visible = true; barrel.visible = false; hatch.visible = false; fp.visible = false; mound.visible = false; chunks.visible = false;
          skyU.heat.value = .55; FOG.density = .0065; g4.visible = true; hatchState(t); lanternsAt(t); snowAround(c, t);
          lights.forEach(sp => sp.visible = false);
        }
        hooks.push(() => { g4.visible = false; leva.scale.x = 1; vLamp.intensity = 0; wkLamps.forEach(l => l.intensity = 0); });
        const S4 = {};
        const strangerCarry = (c, o = {}) => { stranger.userData.draw(Object.assign({ arm: 'carry', snow: 1 }, o)); put(stranger, ST.x, 0, ST.z, c);
          lamp.position.copy(HT).setY(.5).addScaledVector(RS, .6); lamp.intensity = 1.4; };
        S4.lift = (c, t, u) => {
          const L = LN(1), k = ease(clamp((t - L.start - .3) / 1.6));
          stranger.userData.draw({ arm: 'carry', snow: 1 }); put(stranger, ST.x, lerp(-.45, 0, k), ST.z, c);
          leva.userData.draw({ view: 'front', pose: 'stand', eyes: 'wide', mouth: 'tight', frost: 1, rim: 'back' }); put(leva, LV.x, 0, LV.z, c);
          const cp = HT.clone().addScaledVector(RD, 6.6).addScaledVector(RS, .1);
          cam(c, [cp.x, 1.3, cp.z], [HT.x, .85, HT.z], 44 - u * .5);
          night4(c, t); lamp.position.copy(HT).setY(.4).addScaledVector(RS, .6); lamp.intensity = 1.6;
          return { focus: 3.6, aperture: .002, bloom: .5 };
        };
        S4.hatch = (c, t, u) => {
          const cp = HT.clone().addScaledVector(RS, -1.3).addScaledVector(RD, 1.2);
          cam(c, [cp.x, 1.55 - u * .2, cp.z], [HT.x, -.2, HT.z], 46);
          night4(c, t); strangerCarry(c);
          return { focus: 1.9, aperture: .003, bloom: .8 };
        };
        S4.kiss = (c, t, u) => {
          strangerCarry(c, { mishaFrost: 1 });
          const lp = ST.clone().addScaledVector(RD, -.85).addScaledVector(RS, .25);
          const tk = wordT(3, 'поцел'), lean = ease(clamp((t - tk + .2) / .6)) * (1 - ease(clamp((t - wordT(3, 'холодн') - .4) / .8)));
          leva.userData.draw({ view: 'side', pose: 'stand', scarf: .3, rim: 'back' }); put(leva, lp.x, -.25 - lean * .06, lp.z, c); leva.userData.tilt = -.2 - lean * .14;
          const cp = ST.clone().addScaledVector(RS, 3.0).addScaledVector(RD, -.42);
          cam(c, [cp.x, 1.15, cp.z], [ST.x - RD.x * .42, 1.08, ST.z - RD.z * .42], 34 - u * .8);
          night4(c, t); lamp.position.copy(ST).setY(.6).addScaledVector(RS, .9); lamp.intensity = 2.0;
          return { focus: 2.0, aperture: .004, bloom: .5 };
        };
        S4.stranger = (c, t, u) => {
          strangerCarry(c, { tilt: Math.sin(t * 1.6) * .03 });
          const cp = ST.clone().addScaledVector(RS, 1.8).addScaledVector(RD, .35);
          cam(c, [cp.x, 1.0, cp.z], [ST.x, 1.4, ST.z], 40 - u * 1.2);
          night4(c, t); lamp.position.copy(ST).setY(.5).addScaledVector(RS, .8); lamp.intensity = 2.2;
          return { focus: 1.8, aperture: .003, bloom: .45 };
        };
        S4.hatchclose = (c, t, u) => {
          const cp = HT.clone().addScaledVector(RD, 3.2).addScaledVector(RS, .7);
          cam(c, [cp.x, 1.15, cp.z], [HT.x - RS.x * .5, .25, HT.z - RS.z * .5], 44);
          night4(c, t, .3);
          leva.userData.draw({ view: 'front', pose: 'stand', frost: 1, eyes: 'wide', mouth: 'tight', rim: 'back' }); put(leva, LV.x + RS.x * .2, 0, LV.z + RS.z * .2, c);
          return { focus: 2.2, aperture: .003, bloom: .55 };
        };
        S4.alone = (c, t, u) => {
          const k = ease(u / 4.5);
          leva.userData.draw({ view: 'front', pose: 'stand', frost: 1, eyes: 'wide', mouth: 'tight', rim: 'back' }); put(leva, LV.x, 0, LV.z, c);
          const cp = LV.clone().addScaledVector(RD, lerp(2.4, 9, k)).addScaledVector(RS, lerp(.6, 3, k));
          cam(c, [cp.x, lerp(1.4, 9, k), cp.z], [LV.x, lerp(1.1, 0, k), LV.z], 44);
          night4(c, t, .3);
          return { focus: lerp(2.5, 12, k), aperture: .002 * (1 - k), bloom: .5 };
        };
        S4.sunset = (c, t, u, n) => {
          night4(c, t, .3); sunAt(LV.x, LV.z);
          if (n === 7) {
            leva.userData.draw({ view: 'back', pose: 'stand' }); put(leva, LV.x, 0, LV.z, c);
            const cp = LV.clone().addScaledVector(RD, -3.4).addScaledVector(RS, .3), lk = LV.clone().addScaledVector(RD, 300);
            cam(c, [cp.x, .9, cp.z], [lk.x, lerp(14, 4, ease(u / 5)), lk.z], 48);
            return { focus: 2.6, aperture: .0015, bloom: .9 };
          }
          leva.userData.draw({ view: 'front', pose: 'stand', frost: 1, eyes: 'wide', mouth: 'tight', rim: 'back' }); put(leva, LV.x, 0, LV.z, c);
          const cp = LV.clone().addScaledVector(RD, 2.4 + u * .1);
          cam(c, [cp.x, 1.3, cp.z], [LV.x, 1.35, LV.z], 40);
          breathAt(t, LV.clone().setY(1.38).addScaledVector(RD, .12), RD);
          return { focus: 2.4, aperture: .004, bloom: .6 };
        };
        S4.run = (c, t, u) => {
          night4(c, t, .3); const p0 = P4(t), running = t > tRun;
          leva.userData.draw({ view: 'side', pose: running ? 'run' : 'walk', phase: PHQ(t * (running ? 9 : 5)), scarf: running ? 1 : .6, rim: 'left' });
          put(leva, p0.x, 0, p0.z, c); sunAt(p0.x, p0.z);
          const cp = p0.clone().addScaledVector(RS, 3.6).addScaledVector(RD, .3);
          cam(c, [cp.x, 1.1, cp.z], [p0.x + RD.x * .3, 1.0, p0.z + RD.z * .3], 42);
          return { focus: 3.4, aperture: .002, bloom: .55 };
        };
        S4.ridge = (c, t, u) => {
          night4(c, t, .3); const p0 = P4(t), running = t < LN(10).start + 1.2;
          leva.userData.draw({ view: 'back', pose: running ? 'walk' : 'stand', phase: PHQ(t * 7) }); put(leva, p0.x, 0, p0.z, c);
          const cp = p0.clone().addScaledVector(RD, -4.6).addScaledVector(RS, .45), lk = RIDGE.clone();
          cam(c, [cp.x, 1.5, cp.z], [lk.x, 3, lk.z], lerp(44, 32, ease(clamp((t - tLit) / 3))));
          return { focus: 2.2, aperture: .0015, bloom: 1.0 };
        };
        S4.rulebg = (c, t, u) => {
          night4(c, t, .3); const p0 = P4(t);
          const cp = p0.clone().addScaledVector(RD, -1.5), lk = RIDGE.clone();
          cam(c, [cp.x, 1.4, cp.z], [lk.x, 2.5, lk.z], 30);
          return { focus: 30, aperture: 0, bloom: 1.0 };
        };
        S4.vera = (c, t, u) => {
          night4(c, t, .3); column(c, t);
          const tp = wordT(12, 'труб'), side = t > tp - .25;
          elderDraw(t, { eyes: side ? 'left' : 'down', wide: side ? 1 : 0 }); put(elder, VERA.x, 0, VERA.z, c);
          vLamp.position.copy(VERA).setY(1.1).addScaledVector(RD, -.4); vLamp.intensity = 1.2;
          leva.userData.draw({ view: 'side', pose: 'stand', frost: 1, scarf: .8, rim: 'back' }); put(leva, MEET.x, 0, MEET.z, c);
          if (!side) { const cp = MEET.clone().addScaledVector(RS, 5.6).addScaledVector(RD, .85);
            cam(c, [cp.x, 1.25, cp.z], [MEET.x + RD.x * .85, .95, MEET.z + RD.z * .85], 42); return { focus: 3.6, aperture: .002, bloom: .6 }; }
          const cp = VERA.clone().addScaledVector(RS, 2.2).addScaledVector(RD, -.15);
          cam(c, [cp.x, 1.45, cp.z], [VERA.x, 1.3, VERA.z], 40 - u * .5); return { focus: 2.6, aperture: .0015, bloom: .6 };
        };
        S4.veraclose = (c, t, u) => {
          night4(c, t, .3); column(c, t);
          const tq = wordT(13, 'где'), talk = t > tq - .05 && Math.sin((t - tq) * 20) > -.2 && t < LN(13).end - .1;
          elderDraw(t, { eyes: 'dot', mouth: talk ? 'o' : 'line' }); put(elder, VERA.x, 0, VERA.z, c);
          vLamp.position.copy(VERA).setY(.7).addScaledVector(RD, -.5); vLamp.intensity = 2.6;
          const cp = VERA.clone().addScaledVector(RD, -1.5).addScaledVector(RS, .25);
          cam(c, [cp.x, 1.55, cp.z], [VERA.x, 1.55, VERA.z], 36 - u * 1.0);
          breathAt(t, VERA.clone().setY(1.5).addScaledVector(RD, -.15), RD.clone().negate());
          return { focus: 1.5, aperture: .004, bloom: .5 };
        };
        S4.choicebg = (c, t, u) => {
          night4(c, t, .3); column(c, t);
          elderDraw(t, { eyes: 'dot' }); put(elder, VERA.x, 0, VERA.z, c); vLamp.position.copy(VERA).setY(1.1).addScaledVector(RD, -.4); vLamp.intensity = 1.2;
          leva.userData.draw({ view: 'back', pose: 'stand' }); put(leva, MEET.x, 0, MEET.z, c);
          const cp = MEET.clone().addScaledVector(RD, -5.5).addScaledVector(RS, -1.6);
          cam(c, [cp.x, 2.2, cp.z], [VERA.x, 1.0, VERA.z], 44);
          return { focus: 5.5, aperture: .001, bloom: .7 };
        };
        for (const k of Object.keys(SHOTS)) delete SHOTS[k];
        Object.assign(SHOTS, S4);
      }
    }
  }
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
