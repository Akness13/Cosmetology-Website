// «Мама дома»: квартира-панелька (прихожая со шкафом + кухня) и кадры серии 3.
// Оси: x — поперёк прихожей, z — вдоль (кухня z<1, входная дверь z=6), y — вверх, метры.
import { drawHero, drawCreature, drawCoat, drawPhoneHands, drawKeyNote, drawNote, drawCreatureHand, drawSlitEye, drawSlitFingers, drawRealMom } from './chars.js';

export function buildMama(THREE, TL) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x02040c);
  scene.fog = new THREE.FogExp2(0x060b1c, 0.11);
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;

  // ---------- текстуры ----------
  function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw && draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g }; return t; }
  const parquet = cv(1024, 1024, (g, w, h) => {
    g.fillStyle = '#2a190f'; g.fillRect(0, 0, w, h);
    const S = 64;
    for (let y = 0; y < h; y += S) { let x = -((y / S) % 3) * 110; while (x < w) { const L = 220 + rnd() * 160, v = 38 + rnd() * 28;
      g.fillStyle = `rgb(${v + 58},${v + 26},${v})`; g.fillRect(x + 2, y + 2, L - 4, S - 4);
      for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 2; g.beginPath(); const yy = y + 6 + rnd() * (S - 12); g.moveTo(x + 4, yy); g.lineTo(x + L - 4, yy + rnd() * 6 - 3); g.stroke(); }
      x += L; } }
  });
  parquet.wrapS = parquet.wrapT = THREE.RepeatWrapping; parquet.repeat.set(1.6, 4);
  const wallpaper = cv(512, 512, (g, w, h) => {
    g.fillStyle = '#5d6b5a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(30,40,30,.25)'; g.fillRect(x, 0, 6, h); }
    g.strokeStyle = 'rgba(220,210,170,.18)'; g.lineWidth = 3;
    for (let y = 0; y < h; y += 96) for (let x = 32; x < w; x += 64) { g.beginPath(); g.ellipse(x, y + ((x / 64) % 2) * 48, 14, 24, 0, 0, 7); g.stroke(); }
  });
  wallpaper.wrapS = wallpaper.wrapT = THREE.RepeatWrapping; wallpaper.repeat.set(3, 2.5);
  const tiles = cv(512, 512, (g, w, h) => { g.fillStyle = '#20262c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { const v = 200 + rnd() * 25; g.fillStyle = `rgb(${v},${v},${v - 8})`; g.fillRect(x + 3, y + 3, 58, 58); } });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(5, 3);
  const leather = cv(512, 1024, (g, w, h) => { g.fillStyle = '#4a2a1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a25f'; for (let y = 80; y < h; y += 120) for (let x = 60; x < w; x += 130) { g.beginPath(); g.arc(x + ((y / 120) % 2) * 65, y, 7, 0, 7); g.fill(); } g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; for (let y = 80; y < h; y += 120) { g.beginPath(); for (let x = 0; x < w; x += 65) g.lineTo(x, y + ((x / 65) % 2 ? 60 : 0)); g.stroke(); } });

  const M = o => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0 }, o));
  const ceilings = [];
  function box(w, h, d, mat, x, y, z, parent = scene) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
  function plane(w, h, mat, x, y, z, rx = 0, ry = 0) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; scene.add(m); return m; }

  // ---------- прихожая z 1..6 ----------
  plane(3.4, 8.4, M({ map: parquet, roughness: 0.55 }), 0, 0, 1.8, -Math.PI / 2);
  const wallMat = M({ map: wallpaper });
  plane(1.6, 2.6, wallMat, -0.65, 1.3, 1.8, 0, Math.PI / 2);   // левая стена до шкафа
  plane(2.2, 2.6, wallMat, -0.65, 1.3, 4.9, 0, Math.PI / 2);   // после шкафа
  box(0.04, 0.5, 1.2, wallMat, -0.65, 2.35, 3.2);              // над шкафом
  plane(5, 2.6, wallMat, 0.65, 1.3, 3.5, 0, -Math.PI / 2);
  ceilings.push(plane(1.3, 5, M({ color: 0x8a8a84 }), 0, 2.6, 3.5, Math.PI / 2));
  // входная дверь, обитая дерматином
  box(0.9, 2.05, 0.06, M({ map: leather, roughness: 0.6 }), 0, 1.03, 5.97);
  box(0.06, 0.06, 0.08, M({ color: 0xc9b27a, metalness: .6, roughness: .3 }), -0.32, 1.0, 5.92);
  plane(1.3, 2.6, M({ color: 0x15171c }), 0, 1.3, 6.01, 0, Math.PI);
  // шкаф-ниша слева: x -1.25..-0.65, z 2.6..3.8
  const wood = M({ color: 0x6b4a2e, roughness: 0.6 }), woodIn = M({ color: 0x3a2818, roughness: 0.9 });
  box(0.02, 2.1, 1.24, woodIn, -1.26, 1.05, 3.2); const wardrobeTop = box(0.62, 0.02, 1.24, woodIn, -0.95, 2.11, 3.2); box(0.62, 0.02, 1.24, woodIn, -0.95, 0.0, 3.2);
  box(0.62, 2.1, 0.02, woodIn, -0.95, 1.05, 2.59); box(0.62, 2.1, 0.02, woodIn, -0.95, 1.05, 3.81);
  const doorL = new THREE.Group(); doorL.position.set(-0.65, 0, 2.6); scene.add(doorL);
  box(0.025, 2.1, 0.585, wood, 0, 1.05, 0.2925, doorL);
  const doorR = new THREE.Group(); doorR.position.set(-0.65, 0, 3.8); scene.add(doorR);  // петли у z=3.8, щель у z=3.2
  box(0.025, 2.1, 0.555, wood, 0, 1.05, -0.2775, doorR);
  box(0.02, 0.12, 0.02, M({ color: 0xc9b27a, metalness: .6, roughness: .3 }), 0.02, 1.0, -0.56, doorR);
  // платья внутри шкафа (плоские, как персонажи)
  for (let i = 0; i < 4; i++) { const col = ['#7a3b46', '#3d5a6e', '#8a7a5a', '#4a4a52'][i]; const t = cv(200, 600, g => { g.fillStyle = col; g.beginPath(); g.moveTo(60, 20); g.lineTo(140, 20); g.lineTo(185, 590); g.lineTo(15, 590); g.closePath(); g.fill(); g.lineWidth = 10; g.strokeStyle = '#0b0d14'; g.stroke(); }); const m = plane(0.32, 0.95, new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: .05, side: THREE.DoubleSide }), -1.12 + (i % 2) * .05, 1.45, 2.7 + i * 0.28, 0, Math.PI / 2 + (rnd() - .5) * .4); m.castShadow = true; }
  // вешалка справа, ночник, полка для обуви
  box(0.04, 0.04, 0.5, M({ color: 0x2b2b2b, metalness: .5 }), 0.62, 1.78, 4.6);
  const nightLamp = box(0.06, 0.09, 0.05, new THREE.MeshStandardMaterial({ color: 0xffd9a0, emissive: 0xffc478, emissiveIntensity: 3 }), 0.62, 0.32, 4.35);
  nightLamp.castShadow = false;
  box(0.3, 0.25, 0.7, wood, 0.48, 0.125, 5.3);

  // ---------- кухня z -2.4..1 ----------
  const frontWall = [box(1.25, 2.6, 0.12, wallMat, -1.08, 1.3, 1.0), box(1.25, 2.6, 0.12, wallMat, 1.08, 1.3, 1.0), box(0.9, 0.5, 0.12, wallMat, 0, 2.35, 1.0)];
  const frameMat = M({ color: 0xd8d2c0, roughness: 0.6 });
  frontWall.push(box(0.06, 2.12, 0.16, frameMat, -0.47, 1.06, 1.0), box(0.06, 2.12, 0.16, frameMat, 0.47, 1.06, 1.0), box(1.0, 0.06, 0.16, frameMat, 0, 2.12, 1.0));
  const tileWall = plane(3.4, 2.6, M({ map: tiles, roughness: 0.35 }), 0, 1.3, -2.4);
  const kwall = M({ color: 0xb9b2a0, roughness: 0.95 });
  plane(3.4, 2.6, kwall, -1.7, 1.3, -0.7, 0, Math.PI / 2); plane(3.4, 2.6, kwall, 1.7, 1.3, -0.7, 0, -Math.PI / 2);
  ceilings.push(plane(3.4, 3.4, M({ color: 0x8a8a84 }), 0, 2.6, -0.7, Math.PI / 2));
  const cab = M({ color: 0x7d5b3c, roughness: 0.7 }), top = M({ color: 0x9c968a, roughness: 0.4 });
  box(0.6, 0.86, 2.2, cab, -1.4, 0.43, -1.1); box(0.64, 0.04, 2.24, top, -1.4, 0.88, -1.1); box(0.34, 0.7, 2.2, cab, -1.53, 1.95, -1.1);
  box(0.25, 0.3, 0.25, M({ color: 0x8a2e22, roughness: .4 }), -1.35, 1.05, -1.6);  // чайник
  plane(0.8, 1.0, new THREE.MeshBasicMaterial({ color: 0x3c5d9c }), -1.69, 1.55, 0.25, 0, Math.PI / 2);
  box(0.06, 1.06, 0.06, frameMat, -1.68, 1.55, 0.25);
  // холодильник
  const fridgeBody = M({ color: 0xe8e4d8, roughness: 0.35 });
  const fx = 0.62, fz = -1.95;
  box(0.66, 1.75, 0.04, fridgeBody, fx, 0.875, fz - 0.31); box(0.04, 1.75, 0.66, fridgeBody, fx - 0.31, 0.875, fz); box(0.04, 1.75, 0.66, fridgeBody, fx + 0.31, 0.875, fz);
  box(0.66, 0.04, 0.66, fridgeBody, fx, 1.73, fz); box(0.66, 0.06, 0.66, fridgeBody, fx, 0.03, fz);
  const interior = new THREE.MeshStandardMaterial({ color: 0xfff1d6, emissive: 0xffc478, emissiveIntensity: 0.9 });
  plane(0.58, 1.6, interior, fx, 0.9, fz - 0.28);
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0xffe6b8, emissive: 0xffc478, emissiveIntensity: 1.2, transparent: true, opacity: .7 });
  for (const y of [0.55, 0.95, 1.3]) box(0.58, 0.015, 0.55, shelfMat, fx, y, fz);
  for (let i = 0; i < 5; i++) box(0.08, 0.12, 0.08, M({ color: [0xb33a2a, 0xd9a441, 0x6e8b3d, 0xe0e0d0, 0x9a5b2b][i] }), fx - 0.2 + i * 0.1, 0.62 + (i % 2) * 0.4, fz + 0.05);
  const fdoor = new THREE.Group(); fdoor.position.set(fx + 0.33, 0, fz + 0.33); scene.add(fdoor);
  box(0.66, 1.75, 0.06, fridgeBody, -0.33, 0.875, 0, fdoor);
  // стул
  const chairWood = M({ color: 0x4a2f1e, roughness: 0.6 });
  const cx = -0.5, cz = 0.1;
  box(0.42, 0.04, 0.42, chairWood, cx, 0.46, cz); for (const [dx, dz] of [[-.18, -.18], [.18, -.18], [-.18, .18], [.18, .18]]) box(0.035, 0.46, 0.035, chairWood, cx + dx, 0.23, cz + dz);
  box(0.42, 0.5, 0.035, chairWood, cx, 0.72, cz - 0.2);

  // ---------- свет ----------
  const hemi = new THREE.HemisphereLight(0x3a5a9a, 0x05070d, 0.45); scene.add(hemi);
  const night = new THREE.SpotLight(0xffc478, 3.2, 9, 1.05, 0.7, 1.4);           // ночник светит на шкаф — даёт полоску в щели
  night.position.set(0.55, 0.36, 4.35); night.target.position.set(-0.65, 0.95, 3.2); night.castShadow = true; night.shadow.mapSize.set(2048, 2048); night.shadow.bias = -0.0015;
  scene.add(night, night.target);
  const fridgeLight = new THREE.PointLight(0xffc478, 6, 9, 1.6); fridgeLight.position.set(fx, 1.0, fz + 0.15); fridgeLight.castShadow = true; fridgeLight.shadow.mapSize.set(1024, 1024); fridgeLight.shadow.bias = -0.002; scene.add(fridgeLight);
  const fill = new THREE.SpotLight(0xffb060, 6, 8, 0.75, 0.9, 1.4); fill.position.set(fx - 0.1, 0.5, fz + 0.4); fill.target.position.set(-0.2, 0, 2.5); fill.castShadow = true; fill.shadow.mapSize.set(2048, 2048); scene.add(fill, fill.target);
  const moon = new THREE.DirectionalLight(0x6f8fd8, 0.35); moon.position.set(-4, 3, 0.5); moon.target.position.set(0, 0, -0.5); scene.add(moon, moon.target);
  const hallWarm = new THREE.PointLight(0xffb870, 0.9, 4.5, 1.6); hallWarm.position.set(0.45, 0.5, 4.5); scene.add(hallWarm);
  const hallMoon = new THREE.PointLight(0x5b78c0, 1.2, 6, 1.5); hallMoon.position.set(0.3, 2.2, 5.6); scene.add(hallMoon);
  const pocketLight = new THREE.PointLight(0xbcd8ff, 0, 1.6, 2); scene.add(pocketLight);
  const phoneLight = new THREE.PointLight(0xbcd8ff, 0, 1.4, 2); scene.add(phoneLight);
  const keyLight = new THREE.SpotLight(0xffd2a0, 0, 4, 0.5, 0.8, 1.5); scene.add(keyLight, keyLight.target);   // подсветка вставок
  const coldRim = new THREE.SpotLight(0x8aa8ff, 0, 5, 0.6, 0.8, 1.5); scene.add(coldRim, coldRim.target);

  // ---------- объёмный луч и пыль ----------
  const beamMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { col: { value: new THREE.Color(0xffb060) }, k: { value: 1 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform vec3 col; uniform float k; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float edge=pow(abs(dot(vN,vV)),1.6); float a=pow(vUv.y,2.2)*edge*0.10*k; gl_FragColor=vec4(col*a,a); }`
  });
  const BH = 3.0, beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, BH, 48, 1, true), beamMat);
  const bA = new THREE.Vector3(fx, 1.0, fz + 0.2), bD = new THREE.Vector3(-0.35, 0.0, 1.1).sub(bA).normalize();
  beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), bD); beam.position.copy(bA).addScaledVector(bD, BH / 2); scene.add(beam);
  const dot = cv(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,220,170,1)'); r.addColorStop(1, 'rgba(255,220,170,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  function dustCloud(n, x0, x1, y0, y1, z0, z1, color, size) {
    const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = lerp(x0, x1, rnd()); p[i * 3 + 1] = lerp(y0, y1, rnd()); p[i * 3 + 2] = lerp(z0, z1, rnd()); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ size, map: dot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color }));
    pts.userData.base = p.slice(); scene.add(pts); return pts;
  }
  const dustK = dustCloud(260, fx - 1.1, fx + 0.3, 0.2, 2.0, fz + 0.3, fz + 2.5, 0xffc890, 0.018);
  const dustH = dustCloud(160, -0.6, 0.6, 0.1, 2.2, 2.4, 5.0, 0xffd0a0, 0.012);
  function animDust(pts, t) { const p = pts.geometry.attributes.position.array, b = pts.userData.base; for (let i = 0; i < p.length / 3; i++) { p[i * 3 + 1] = b[i * 3 + 1] + ((t * 0.04 + i * 0.37) % 0.3); p[i * 3] = b[i * 3] + Math.sin(t * 0.8 + i) * 0.02; } pts.geometry.attributes.position.needsUpdate = true; }

  // ---------- плоские персонажи: холст → освещаемая вырезка с тенью ----------
  function cutout(cw, ch, w, h, drawFn) {
    const tex = cv(cw, ch);
    const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.02, roughness: 1, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22 });
    const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);    // опорная точка — ноги
    const m = new THREE.Mesh(geo, mat); m.castShadow = true;
    m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: 0.5 });
    m.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: tex, alphaTest: 0.5 });
    let key = null;
    m.userData.draw = (p) => { const k = JSON.stringify(p); if (k === key) return; key = k; const { c, g } = tex.userData; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.filter = 'none'; drawFn(g, p); tex.needsUpdate = true; };
    scene.add(m); m.visible = false; return m;
  }
  const hero = cutout(600, 1400, 0.74, 1.72, drawHero);
  const creature = cutout(600, 1400, 0.78, 1.82, drawCreature);
  const creatureFace = cutout(600, 1400, 0.78, 1.82, drawCreature);   // второй экземпляр: лицо у щели / за спиной
  const coatHang = cutout(500, 1100, 0.52, 1.12, drawCoat);
  const coatChair = cutout(500, 700, 0.5, 0.72, drawCoat);
  const insert = cutout(900, 900, 0.36, 0.36, (g, p) => { g.scale(900 / 800, 900 / 800); ({ phone: drawPhoneHands, key: drawKeyNote, chand: drawCreatureHand })[p.kind](g, p); });
  const noteM = cutout(900, 900, 0.36, 0.36, (g, p) => drawNote(g, p.text));
  const eyeM = cutout(600, 900, 0.12, 0.18, drawSlitEye);
  insert.castShadow = noteM.castShadow = false;
  const cuts = [hero, creature, creatureFace, coatHang, coatChair, insert, noteM, eyeM];

  // ---------- серия 3 (выбор 1 «не дышать»): пальцы в щели, свет из шкафа ----------
  const fingers = cutout(600, 900, 0.2, 0.3, drawSlitFingers);
  fingers.castShadow = false; cuts.push(fingers);
  const slitLight = new THREE.SpotLight(0xbcd8ff, 0, 5, 0.45, 0.6, 1.4);   // свет экрана изнутри шкафа — выходит только через щель
  slitLight.position.set(-1.05, 0.95, 3.185); slitLight.target.position.set(0.7, 1.35, 3.185); slitLight.castShadow = true; slitLight.shadow.mapSize.set(1024, 1024); slitLight.shadow.bias = -0.002;
  scene.add(slitLight, slitLight.target);

  // ---------- таймлайн ----------
  const LN = n => TL.lines[n - 1];
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const lineK = (n, t) => { const L = LN(n); return clamp((t - L.start) / Math.max(.1, L.end - L.start)); };
  const KNOCKS = [0.3, 0.9, 1.5].map(o => LN(11).start + o);
  const knockJolt = t => KNOCKS.reduce((a, k) => t >= k && t < k + 0.25 ? Math.max(a, Math.exp(-(t - k) * 18)) : a, 0);
  // свет экрана телефона героя: SMS-кадры (7, 16) и реплики 8 и 17
  let screenOn = t => (t >= LN(7).start && t < LN(10).start + 0.6) || (t >= LN(16).start && t < LN(19).start) ? 1 : 0;

  function state(t) {
    fdoor.rotation.y = 0; fridgeLight.intensity = 0; fill.intensity = 0; interior.emissiveIntensity = 0; shelfMat.emissiveIntensity = 0; beamMat.uniforms.k.value = 0;
    coatHang.visible = true; coatChair.visible = false;
    coatHang.position.set(0.6, 0.62, 4.6); coatHang.rotation.set(0, -Math.PI / 2, 0); coatHang.userData.draw({ hanging: true, glow: 0 });
    pocketLight.intensity = 0;
    const kj = knockJolt(t);
    doorR.rotation.y = -kj * 0.012; doorL.rotation.y = kj * 0.008; frontWall.forEach(m => m.visible = true); wardrobeTop.visible = true; hallWarm.intensity = 0.9;
    hemi.intensity = 0.45; moon.intensity = 0.35; night.intensity = 3.2; hallMoon.intensity = 1.2;
    keyLight.intensity = 0; coldRim.intensity = 0; phoneLight.intensity = 0;
    const so = screenOn(t); slitLight.intensity = so * 2.2;
    scene.fog.density = 0.11; ceilings.forEach(c => c.visible = true);
    cuts.forEach(c => { if (c !== coatHang && c !== coatChair) c.visible = false; });
    animDust(dustK, t); animDust(dustH, t); dustK.visible = false;
    return { so, kj };
  }
  // поставить вырезку; face — повернуть к камере (по оси y), иначе угол ry
  function put(m, x, y, z, cam, ry = null) { m.visible = true; m.position.set(x, y, z); m.rotation.set(0, ry ?? Math.atan2(cam.position.x - x, cam.position.z - z), 0); }
  function cam(c, p, look, fov = 42, roll = 0) { c.fov = fov; c.updateProjectionMatrix(); c.up.set(0, 1, 0); c.position.set(...p); c.lookAt(...look); if (roll) c.rotateZ(roll); }
  function shake(t, a) { return [Math.sin(t * 37) * a, Math.sin(t * 29 + 1) * a]; }

  // ---------- кадры ----------
  const SHOTS = {};
  // вид из шкафа через щель
  function slitPOV(c, t, u, eye = true, eyeX = -0.625, push = 0.03) {
    cam(c, [-1.0 + u * push, 1.05, 3.185], [-0.4, 1.05, 3.185], 32);
    if (eye) { eyeM.userData.draw({ look: Math.round(Math.sin(t * 0.7) * 5) / 10 }); put(eyeM, eyeX, 1.05 - 0.09, 3.185, c, -Math.PI / 2); }
    return { focus: 0.6, aperture: 0.004, bloom: 0.6 };
  }
  function heroCloset(c, t, u, pose, extra = {}) {
    hero.userData.draw(Object.assign({ view: 'front', pose, eyes: 'wide', mouth: 'tight' }, extra));
    put(hero, -1.17, -0.42, 2.86, c, Math.PI / 2);
    const [sx, sy] = shake(t, (extra.jolt || 0) * 0.004 + 0.0012);
    cam(c, [-0.69 + sx, 0.88 + sy, 2.9 - (u % 5) * 0.03], [-1.17, 0.84, 2.86], 64);
    if (extra.phone) { phoneLight.position.set(-1.0, 0.62, 2.9); phoneLight.intensity = 0.35 * extra.phone; }
    return { focus: 0.48, aperture: 0.003, bloom: 0.45 + 0.25 * (extra.phone || 0) };
  }

  SHOTS.eye = (c, t, u, n, S) => {
    if (n === 1) return lineK(1, t) < 0.5 ? slitPOV(c, t, u) : heroCloset(c, t, u, 'mouth', { mouth: 'tight' });
    if (n === 2) return heroCloset(c, t, u, 'mouth', { eyes: 'shut', pale: 0.6 });
    if (n === 4) return heroCloset(c, t, u, 'mouth', { eyes: 'wide', pale: 1, jolt: lineK(4, t) });
    // n=14: глаз снова в щели — она прижалась к дверце
    return slitPOV(c, t, u, true, -0.625, 0.05);
  };
  SHOTS.breath = (c, t, u) => slitPOV(c, t, 0);
  SHOTS.turn = (c, t, u, n, S) => {
    if (n === 5) {
      const k = lineK(5, t);
      return slitPOV(c, t, u, true, lerp(-0.625, -0.2, ease(k)), 0);
    }
    creature.userData.draw({ view: 'front', tilt: 0.45 });
    put(creature, 0.12, 0, 3.7, c);
    cam(c, [-0.4, 1.1, 1.7 + u * 0.06], [0.1, 1.0, 3.7], 46);
    return { focus: 2.0, aperture: 0.003, bloom: 0.5 };
  };
  SHOTS.slit = (c, t, u, n, S) => {
    if (n === 8 && lineK(8, t) < 0.45) return heroCloset(c, t, u, 'fist', { phone: 1, eyes: 'wide', mouth: 'o' });
    // полоса холодного света из щели ложится ей на лицо
    const turnK = n === 9 ? ease(lineK(9, t) / 0.35) : 0;
    creature.userData.draw(n === 9 && turnK > 0.5 ? { view: 'front', tilt: lerp(0.1, 0.5, turnK) } : { view: 'side', tilt: 0.35 });
    put(creature, 0.15, 0, 3.32, c);
    hemi.intensity = 0.25; hallWarm.intensity = 0.4; night.intensity = 1.6;
    cam(c, [-0.55, 1.45, 4.75 - u * 0.04], [0.12, 1.3, 3.3], 40);
    return { focus: 1.6, aperture: 0.003, bloom: 0.6 };
  };
  SHOTS.dark = (c, t, u) => { night.intensity = 1.6; hallWarm.intensity = 0.4; return heroCloset(c, t, u, 'fist', { phone: 0, eyes: 'wide', mouth: 'tight' }); };
  SHOTS.knock = (c, t, u, n, S) => {
    if (n === 11) {   // три удара: дверцы вздрагивают, в щели — её платье
      creature.userData.draw({ view: 'front', tilt: 0.4 });
      put(creature, -0.58, 0, 3.17, c, -Math.PI / 2);
      const [sx, sy] = shake(t, S.kj * 0.006);
      phoneLight.position.set(-0.95, 1.0, 3.0); phoneLight.intensity = 0.25 + S.kj * 0.4; slitLight.intensity = 0.5;
      cam(c, [-1.0 + sx, 1.0 + sy, 3.185], [-0.4, 1.0, 3.185], 44);
      return { focus: 0.55, aperture: 0.003, bloom: 0.5 };
    }
    return heroCloset(c, t, u, 'mouth', { eyes: 'wide', mouth: 'tight', jolt: 0.3 });
  };
  SHOTS.closet = (c, t, u, n, S) => {
    if (n === 13) return heroCloset(c, t, u, 'mouth', { eyes: lineK(13, t) < 0.6 ? 'wide' : 'shut', pale: 0.5 });
    return heroCloset(c, t, u, 'fist', { phone: 1.6, eyes: 'wide', mouth: 'o', pale: 1 });   // экран вспыхнул
  };
  SHOTS.top = (c, t, u) => {
    // снаружи: она стоит вплотную к закрытому шкафу, медленный наезд
    creature.userData.draw({ view: 'side', tilt: 0.3 });
    put(creature, -0.32, 0, 3.3, c);
    cam(c, [0.45, 1.2, 5.85 - u * 0.3], [-0.45, 1.0, 3.25], 52);
    return { focus: 1.9, aperture: 0.003, bloom: 0.5 };
  };
  SHOTS.behind = (c, t, u, n, S) => {   // удар: в щель лезут длинные чёрные пальцы, дверца приоткрывается
    const tHit = wordT(18, 'пальц'), k = clamp((t - tHit + 0.6) / 1.6), op = clamp((t - tHit - 0.4) / 2.5);
    doorR.rotation.y = -ease(op) * 0.16;
    fingers.userData.draw({ curl: Math.round(k * 10) / 10 });
    put(fingers, lerp(-0.63, -0.7, ease(k)), 1.05 - 0.15, 3.32, c, -Math.PI / 2);
    phoneLight.position.set(-1.05, 0.9, 3.05); phoneLight.intensity = 0.45;
    const [sx, sy] = shake(t, t > tHit ? 0.002 : 0);
    cam(c, [-1.02 + sx + k * 0.05, 1.05 + sy, 3.2], [-0.4, 1.05, 3.24], 34);
    return { focus: 0.4, aperture: 0.004, bloom: 0.25 };
  };

  // ---------- серия 4 (выбор 2 «позвонить на рабочий»): телефон на полке у двери, звонок, пять ударов ----------
  if (TL.number === 4) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.5), new THREE.MeshStandardMaterial({ color: 0x4a3322, roughness: 0.7 }));
    shelf.position.set(0.5, 0.95, 5.3); shelf.castShadow = shelf.receiveShadow = true; scene.add(shelf);
    const scrMat = new THREE.MeshStandardMaterial({ color: 0x0a0c12, emissive: 0xbcd8ff, emissiveIntensity: 0 });
    const ph4 = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.012, 0.15), [0, 0, scrMat, 0, 0, 0].map(m => m || new THREE.MeshStandardMaterial({ color: 0x111317, roughness: .4 })));
    scene.add(ph4);
    const ph4Light = new THREE.PointLight(0xbcd8ff, 0, 2.2, 2); scene.add(ph4Light);
    const wordsAt = n => (LN(n).knocks || []).map(w => wordT(n, w));
    KNOCKS.length = 0; KNOCKS.push(...wordsAt(15), ...wordsAt(16));
    screenOn = t => (t >= LN(1).start && t < LN(14).start) ? 1 : 0;
    const tRing = LN(3).start, tPick = wordT(5, 'подняла');
    function phoneState(t) {   // где «рабочий» телефон: звонит на полке → у неё в руке
      const ringing = t >= tRing && t < tPick + 0.3;
      const fl = ringing ? (Math.sin(t * 18) > 0 ? 1 : 0.35) : 0;
      ph4.visible = t < tPick; ph4.position.set(0.5 + (ringing ? Math.sin(t * 90) * 0.003 : 0), 0.972, 5.3); ph4.rotation.set(0, 0.3, 0);
      scrMat.emissiveIntensity = 2.2 * fl; ph4Light.position.set(0.48, 1.05, 5.3); ph4Light.intensity = 1.6 * fl;
      return ringing;
    }
    // маска щели: камера стоит в самой щели, края дверец — тёмные размытые полосы по бокам кадра
    const maskTex = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 16; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, 'rgba(6,4,3,1)'); gr.addColorStop(.17, 'rgba(6,4,3,1)'); gr.addColorStop(.3, 'rgba(6,4,3,0)'); gr.addColorStop(.7, 'rgba(6,4,3,0)'); gr.addColorStop(.83, 'rgba(6,4,3,1)'); gr.addColorStop(1, 'rgba(6,4,3,1)');
      g.fillStyle = gr; g.fillRect(0, 0, 512, 16); g.fillStyle = 'rgba(70,45,25,.55)'; g.fillRect(90, 0, 8, 16); g.fillRect(414, 0, 8, 16);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const mask = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: maskTex, transparent: true, depthTest: false, depthWrite: false, fog: false }));
    mask.renderOrder = 999; mask.visible = false; scene.add(mask);
    function slitOut(c, t, look, fov, sh = 0) {
      const [sx, sy] = shake(t, sh);
      cam(c, [-0.6 + sx, 1.1 + sy, 3.215], look, fov);
      const d = 0.05, hgt = 2 * d * Math.tan(fov * Math.PI / 360);
      mask.visible = true; mask.position.copy(c.position).add(new THREE.Vector3(0, 0, -d).applyQuaternion(c.quaternion));
      mask.quaternion.copy(c.quaternion); mask.scale.set(hgt * c.aspect * 1.02, hgt * 1.02, 1);
      hallWarm.intensity = 1.6; hemi.intensity = 0.8; night.intensity = 3.6;
    }
    const S4 = {};
    S4.fingers = (c, t, u) => {
      if (lineK(1, t) > 0.55) return heroCloset(c, t, u, 'fist', { phone: .55, eyes: 'wide', mouth: 'tight', pale: 0.5 });
      fingers.userData.draw({ curl: 1 }); doorR.rotation.y = -0.05;
      put(fingers, -0.7, 1.05 - 0.15, 3.32, c, -Math.PI / 2);
      phoneLight.position.set(-1.05, 0.9, 3.05); phoneLight.intensity = 0.45;
      cam(c, [-0.97 + u * 0.02, 1.05, 3.2], [-0.4, 1.05, 3.24], 34);
      return { focus: 0.4, aperture: 0.004, bloom: 0.25 };
    };
    S4.ring = (c, t, u, n, S) => {   // в щель: на полке у двери вспыхивает и дрожит телефон; её рука ещё в щели
      phoneState(t); fingers.userData.draw({ curl: 1 }); doorR.rotation.y = -0.05;
      creature.userData.draw({ view: 'side', tilt: 0.2 }); put(creature, -0.2, 0, 3.75, c);
      slitOut(c, t, [0.5, 1.0, 5.3], 34, t - LN(3).start < 0.6 ? 0.004 : 0.001);
      return { focus: 2.3, aperture: 0.003, bloom: 0.7 };
    };
    S4.withdraw = (c, t, u) => {   // пальцы уходят, она идёт к двери
      phoneState(t); const k = lineK(4, t);
      doorR.rotation.y = -0.05 * (1 - ease(k * 2));
      creature.userData.draw({ view: 'back', phase: Math.round(t * 6) % 7 });
      put(creature, lerp(-0.2, 0.25, ease(k)), 0, lerp(3.75, 4.85, ease(k)), c);
      slitOut(c, t, [0.3, 1.0, 5.0], 40);
      return { focus: 1.8, aperture: 0.003, bloom: 0.6 };
    };
    S4.answer = (c, t, u) => {   // берёт телефон, подносит к уху; экран светит ей в лицо
      const ringing = phoneState(t), picked = t >= wordT(5, 'подняла');
      creature.userData.draw(picked ? { view: 'front', tilt: 0.35, phone: 1 } : { view: 'side', tilt: 0.2 });
      put(creature, 0.25, 0, 4.95, c);
      if (picked) { ph4Light.position.set(0.32, 1.45, 4.75); ph4Light.intensity = 0.3; }
      slitOut(c, t, [0.3, 1.2, 5.0], 32);
      return { focus: 2.0, aperture: 0.003, bloom: 0.35 };
    };
    S4.closet = (c, t, u, n) => {
      if (n === 6) return heroCloset(c, t, u, 'fist', { phone: .55, eyes: 'wide', mouth: 'tight' });
      if (n === 7) return heroCloset(c, t, u, 'fist', { phone: .55, eyes: 'wide', mouth: 'o', pale: 0.6, jolt: 0.3 });
      if (n === 8) return heroCloset(c, t, u, 'mouth', { phone: .5, eyes: 'wide', pale: 1, jolt: 0.5 });
      return heroCloset(c, t, u, 'fist', { phone: .7, eyes: 'wide', mouth: 'o', pale: 0.8 });
    };
    S4.look = (c, t, u, n) => {
      if (n === 13) return heroCloset(c, t, u, 'fist', { phone: .9, eyes: 'wide', mouth: 'tight', pale: 1 });
      const tw = wordT(12, 'посмотрел'), k = ease((t - tw) / 0.8);
      creature.userData.draw(k > 0.5 ? { view: 'front', tilt: 0.45 } : { view: 'front', tilt: 0.35, phone: 0.3 });
      put(creature, lerp(0.1, 0.05, ease(lineK(12, t))), 0, lerp(4.95, 4.1, ease(lineK(12, t))), c);
      slitOut(c, t, [0.1, 1.25, 4.1], lerp(40, 30, k), t > tw ? 0.002 : 0);
      return { focus: 1.4, aperture: 0.003, bloom: 0.6 };
    };
    S4.knock = (c, t, u, n, S) => {   // изнутри: дверцы вздрагивают на каждый удар; после «пять» — глаз в щели
      const tFive = (KNOCKS[KNOCKS.length - 1] ?? 1e9);
      if (t > tFive + 0.9) return slitPOV(c, t, u, true, -0.625, 0.04);
      const [sx, sy] = shake(t, S.kj * (t > tFive - 0.05 ? 0.012 : 0.006));
      phoneLight.position.set(-0.95, 1.0, 3.0); phoneLight.intensity = 0.25 + S.kj * 0.4; slitLight.intensity = 0.5;
      cam(c, [-1.0 + sx, 1.0 + sy, 3.185], [-0.4, 1.0, 3.185], 44);
      return { focus: 0.55, aperture: 0.003, bloom: 0.5 };
    };
    for (const k of Object.keys(S4)) { const f = S4[k]; S4[k] = (...a) => { mask.visible = false; return f(...a); }; }
    for (const k of Object.keys(SHOTS)) delete SHOTS[k];
    Object.assign(SHOTS, S4);
  }
  // ---------- серия 5 (выбор 1 «открыть шкаф»): пустая прихожая, два телефона, мама за стеклом балкона ----------
  if (TL.number === 5 || TL.number === 6) {
    screenOn = () => 0;
    const ep5 = new THREE.Group(); scene.add(ep5);
    const bdoor = new THREE.Group(); bdoor.position.set(-0.74, 0, -2.42); ep5.add(bdoor);   // створка балконной двери, петли слева
    const dx_ = x => x + 0.74, dz_ = z => z + 2.42;
    // стена с балконной дверью вместо сплошной плитки: проём x -0.8..0, высота 2.1
    tileWall.visible = false;
    const tl2 = M({ map: tiles, roughness: 0.35 });
    box(0.9, 2.6, 0.04, tl2, -1.25, 1.3, -2.42, ep5); box(1.7, 2.6, 0.04, tl2, 0.85, 1.3, -2.42, ep5); box(0.8, 0.5, 0.04, tl2, -0.4, 2.35, -2.42, ep5);
    const paint = M({ color: 0xe6e2d6, roughness: 0.5 });
    box(0.06, 2.1, 0.08, paint, -0.77, 1.05, -2.42, ep5); box(0.06, 2.1, 0.08, paint, -0.03, 1.05, -2.42, ep5); box(0.8, 0.06, 0.08, paint, -0.4, 2.08, -2.42, ep5);
    box(0.7, 0.9, 0.05, paint, dx_(-0.4), 0.45, 0, bdoor); box(0.7, 0.05, 0.08, paint, dx_(-0.4), 0.92, 0, bdoor);
    box(0.04, 1.15, 0.05, paint, dx_(-0.75), 1.5, 0, bdoor); box(0.04, 1.15, 0.05, paint, dx_(-0.05), 1.5, 0, bdoor); box(0.7, 0.04, 0.05, paint, dx_(-0.4), 2.06, 0, bdoor);
    // шпингалет — с нашей стороны, у правого края
    const brass = M({ color: 0xc9a85a, metalness: 0.7, roughness: 0.3 });
    box(0.03, 0.16, 0.025, brass, dx_(-0.08), 1.3, dz_(-2.375), bdoor); const bolt = box(0.012, 0.012, 0.03, brass, dx_(-0.08), 1.3, dz_(-2.36), bdoor);
    box(0.04, 0.03, 0.02, brass, dx_(-0.08), 1.22, dz_(-2.37), bdoor); const boltKnob = box(0.035, 0.02, 0.02, brass, dx_(-0.06), 1.33, dz_(-2.365), bdoor);
    // стекло и надпись на запотевшем стекле
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.1), new THREE.MeshStandardMaterial({ color: 0x9fb8d0, transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0.2 }));
    glass.position.set(dx_(-0.4), 1.5, dz_(-2.43)); bdoor.add(glass);
    const fogTex = cv(512, 860); const fogM = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 1.1), new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, depthWrite: false, fog: false }));
    fogM.position.set(dx_(-0.4), 1.5, dz_(-2.425)); fogM.renderOrder = 5; bdoor.add(fogM);
    let fogKey = '';
    function fogDraw(breath, write) {   // пятно дыхания + буквы, проведённые пальцем (видны изнутри зеркально — она пишет для нас)
      const key = Math.round(breath * 20) + ':' + Math.round(write * 40); if (key === fogKey) return; fogKey = key;
      const { g } = fogTex.userData; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 512, 860);
      if (breath > 0) {
        const r = 60 + 150 * breath, gr = g.createRadialGradient(256, 330, 0, 256, 330, r);
        gr.addColorStop(0, `rgba(150,162,182,${.3 * Math.min(1, breath * 1.5)})`); gr.addColorStop(.75, `rgba(150,162,182,${.22 * Math.min(1, breath * 1.5)})`); gr.addColorStop(1, "rgba(150,162,182,0)");
        g.fillStyle = gr; g.fillRect(0, 0, 512, 860);
      }
      if (write > 0) {
        g.save(); g.globalCompositeOperation = 'destination-out'; g.font = 'bold 70px sans-serif'; g.textAlign = 'center';
        const txt = ['ОТКРОЙ,', 'СЫНОК'], all = txt.join('').length; let shown = Math.floor(write * all);
        txt.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, Math.min(ln.length, shown))); shown -= ln.length; g.lineWidth = 6; g.strokeStyle = '#000'; g.fillStyle = '#000'; g.fillText(part.padEnd(ln.length, ' '), 256, 310 + i * 84); });
        g.restore();
        // капли под буквами
        g.fillStyle = 'rgba(200,215,235,.5)'; for (let i = 0; i < Math.floor(write * 9); i++) g.fillRect(120 + i * 31, 330 + (i % 2) * 84, 4, 30 + (i * 13) % 50);
      }
      fogTex.needsUpdate = true;
    }
    // балкон и ночной двор
    const out = M({ color: 0x3a3f4a, roughness: 0.9 });
    box(1.6, 0.08, 1.2, out, -0.4, -0.04, -3.05, ep5);
    const railBars = []; for (let i = 0; i < 9; i++) railBars.push(box(0.02, 1.0, 0.02, M({ color: 0x1e2128, metalness: .4 }), -1.1 + i * 0.18, 0.5, -3.6, ep5));
    box(1.6, 0.04, 0.04, M({ color: 0x1e2128, metalness: .4 }), -0.4, 1.0, -3.6, ep5);
    const cityT = cv(1024, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#05070f'); gr.addColorStop(1, '#142036'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let b = 0; b < 9; b++) { const x = b * 120 - 20 + rnd() * 30, bh = 180 + rnd() * 200, bw = 90 + rnd() * 50; g.fillStyle = '#0b0f19'; g.fillRect(x, h - bh, bw, bh);
        for (let y = h - bh + 14; y < h - 10; y += 22) for (let xx = x + 8; xx < x + bw - 10; xx += 18) if (rnd() < .12) { g.fillStyle = rnd() < .7 ? '#e8c27a' : '#9fb8e0'; g.fillRect(xx, y, 9, 11); } }
      g.fillStyle = '#e9edf5'; for (let i = 0; i < 70; i++) g.fillRect(rnd() * w, rnd() * h * .45, 2, 2);
    });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(28, 14), new THREE.MeshBasicMaterial({ map: cityT, fog: false }));
    back.position.set(-0.4, 3.5, -16); ep5.add(back);
    const moonOut = new THREE.SpotLight(0x8fb0ff, 0, 6, 0.7, 0.8, 1.2); moonOut.position.set(0.6, 3.2, -3.4); moonOut.target.position.set(-0.4, 1.2, -2.7); ep5.add(moonOut, moonOut.target);
    const realMom = cutout(600, 1400, 0.74, 1.72, drawRealMom); cuts.push(realMom);
    // «отражение» в стекле: то, что стоит у меня за спиной
    const ghost = cutout(600, 1400, 0.78, 1.82, drawCreature); cuts.push(ghost);
    ghost.material.opacity = 0; ghost.material.depthWrite = false; ghost.castShadow = false;
    // два телефона на полу в прихожей
    const chatTex = who => cv(256, 512, (g, w, h) => {
      g.fillStyle = '#0d1118'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2230'; g.fillRect(0, 0, w, 56);
      g.fillStyle = '#e8ecf3'; g.font = 'bold 22px sans-serif'; g.fillText('Сынок', 64, 36); g.fillStyle = '#c7774a'; g.beginPath(); g.arc(34, 28, 16, 0, 7); g.fill();
      const msgs = who === 'mom' ? ['Сынок, это я.', 'Я заперта', 'на балконе.', 'Не открывай шкаф,', 'пока я не постучу', 'пять раз.'] : ['Не дыши.', 'Она идёт на свет.', 'Она ушла.', 'Выходи.'];
      let y = 90; msgs.forEach((m, i) => { g.fillStyle = '#2f6fd8'; g.beginPath(); g.roundRect(60, y, 180, 40, 12); g.fill(); g.fillStyle = '#fff'; g.font = '18px sans-serif'; g.fillText(m, 72, y + 26); y += 52; });
    });
    const phoneMesh = (tex, x, z, ry) => { const scr = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 1.1 });
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.01, 0.15), [0, 0, scr, 0, 0, 0].map(k => k || new THREE.MeshStandardMaterial({ color: 0x15171c, roughness: .4 })));
      m.position.set(x, 0.006, z); m.rotation.y = ry; m.receiveShadow = true; ep5.add(m); return m; };
    const momPhone = phoneMesh(chatTex('mom'), -0.08, 4.42, 0.35), workPhone = phoneMesh(chatTex('work'), 0.14, 4.62, -0.5);
    const floorGlow = new THREE.PointLight(0xbcd8ff, 0, 1.6, 2); floorGlow.position.set(0.03, 0.25, 4.52); ep5.add(floorGlow);
    const tGone = wordT(14, 'обернул');
    const W5 = { breath0: wordT(10, 'подыш'), write0: wordT(10, 'пальц') };
    function ep5State(t) {
      momPhone.visible = t < tGone + 0.2; floorGlow.intensity = 0.6;
      moonOut.intensity = 2.2; ghost.material.opacity = 0;
      fogDraw(clamp((t - W5.breath0) / 1.5) * (t < LN(12).start ? 1 : clamp(1 - (t - LN(12).start) / 10, .3, 1)), clamp((t - W5.write0 - 0.4) / 3.2));
    }
    const S5 = {};
    S5.open = (c, t, u) => {
      const tp = wordT(1, 'толкн');
      if (t < tp) return heroCloset(c, t, u, 'fist', { phone: .4, eyes: 'wide', mouth: 'tight', pale: 0.4 });
      doorL.rotation.y = ease((t - tp) / 1.4) * 1.35;
      hero.userData.draw({ view: 'front', pose: 'fist', eyes: 'wide', mouth: 'tight', pale: 0.4 }); put(hero, -0.97, 0, 2.92, c, Math.PI / 2);
      cam(c, [0.5, 1.4, 4.3 - u * 0.05], [-0.8, 1.1, 2.9], 44);
      return { focus: 1.9, aperture: 0.002, bloom: 0.5 };
    };
    S5.hall = (c, t, u) => {
      cam(c, [-0.35, 1.45, 2.85], [lerp(0.6, 0.0, ease(u / 3.4)), 1.05, 5.6], 52);
      return { focus: 2.2, aperture: 0.002, bloom: 0.5 };
    };
    S5.floor = (c, t, u, n) => {
      doorL.rotation.y = 1.35;
      if (n === 4) { cam(c, [0.03, 0.42 - u * 0.02, 4.12], [0.03, 0, 4.52], 40); return { focus: 0.45, aperture: 0.003, bloom: 0.7 }; }
      const [sx, sy] = shake(t, n === 14 && t > tGone ? 0.004 : 0);
      cam(c, [0.0 + sx, 1.45 + sy, 3.55], [0.02, 0, 4.5], 46);
      return { focus: 1.4, aperture: 0.002, bloom: 0.6 };
    };
    S5.herohall = (c, t, u, n) => {
      doorL.rotation.y = 1.35;
      hero.userData.draw({ view: 'front', pose: 'fist', eyes: 'wide', mouth: n === 13 ? 'o' : 'tight', pale: n === 13 ? 1 : 0.6, phone: n === 13 ? 1 : 0.4 });
      put(hero, 0, 0, 3.7, c);
      phoneLight.position.set(0.05, 1.0, 3.5); phoneLight.intensity = n === 13 ? 0.6 : 0.3;
      cam(c, [0.08, 1.4, 1.75 + u * 0.04], [0, 1.25, 3.7], 42);
      return { focus: 1.15, aperture: 0.003, bloom: 0.45 };
    };
    S5.kitchen = (c, t, u, n) => {
      doorL.rotation.y = 1.35;
      realMom.userData.draw({ eyes: 'me', hands: 'glass', lips: 1 }); put(realMom, -0.4, 0, -2.72, c, 0);
      const knock = n === 6 ? Math.max(0, Math.sin(t * 9)) : 0;
      cam(c, [0.12 + knock * 0.002, 1.5, 3.4 - (t - LN(6).start) * 0.3], [-0.35, 1.3, -2.4], 38);
      return { focus: 4.5, aperture: 0.0015, bloom: 0.55 };
    };
    S5.balcony = (c, t, u, n) => {
      const late = n === 15, tSp = late ? wordT(15, 'спину') : 1e9;
      realMom.userData.draw({ eyes: late && t > wordT(15, 'смотрел') ? 'past' : 'me', hands: 'glass', lips: 1, mouth: late && t > tSp ? 'o' : 'line' });
      put(realMom, -0.4, 0, -2.72, c, 0);
      if (late) { const k = clamp((t - tSp + 0.2) / 1.2); ghost.userData.draw({ view: 'front', tilt: 0.45 }); put(ghost, -0.05, 0.05, -2.45, c, 0); ghost.material.opacity = 0.32 * ease(k); }
      const [sx, sy] = shake(t, late && t > tSp ? 0.006 * Math.exp(-(t - tSp) * 2) + 0.0015 : 0.0008);
      cam(c, [-0.32 + sx, 1.4 + sy, -1.05 + u * 0.03], [-0.38, 1.3, -2.7], 44);
      return { focus: 1.15, aperture: 0.003, bloom: 0.5 };
    };
    S5.latch = (c, t, u) => {
      realMom.userData.draw({ eyes: 'me', hands: 'glass', lips: 1 }); put(realMom, -0.4, 0, -2.72, c, 0);
      keyLight.position.set(0.3, 1.6, -1.6); keyLight.target.position.set(-0.08, 1.3, -2.37); keyLight.intensity = 3;
      cam(c, [0.16, 1.4, -1.72 - u * 0.01], [-0.16, 1.3, -2.38], 38);
      return { focus: 0.4, aperture: 0.004, bloom: 0.5 };
    };
    S5.glass = (c, t, u, n) => {
      const writing = t > W5.write0;
      realMom.userData.draw({ eyes: 'me', hands: writing ? 'write' : 'glass', lips: 1, mouth: t > W5.breath0 && t < W5.breath0 + 1.4 ? 'o' : 'line' });
      put(realMom, -0.4, 0, -2.66, c, 0);
      cam(c, [-0.4, 1.45, -1.15 - (n === 11 ? 0.1 : 0)], [-0.4, 1.42, -2.5], 44);
      return { focus: 0.95, aperture: 0.002, bloom: 0.45 };
    };
    for (const k of Object.keys(S5)) { const f = S5[k]; S5[k] = (c, t, ...a) => { ep5State(t); return f(c, t, ...a); }; }
    for (const k of Object.keys(SHOTS)) delete SHOTS[k];
    Object.assign(SHOTS, S5);
    // ---------- серия 6 (выбор 1 «открыть балкон»): мороз, балкон девятого этажа, оно за стеклом, балкон восьмого ----------
    if (TL.number === 6) {
      // фасад панельки снаружи (вокруг проёмов кухни и балкона ниже)
      const facadeT = cv(1024, 1024, (g, w, h) => {
        g.fillStyle = '#5b5f66'; g.fillRect(0, 0, w, h);
        g.strokeStyle = 'rgba(20,22,28,.55)'; g.lineWidth = 6; for (let x = 0; x < w; x += 256) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y < h; y += 170) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
        for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '0,0,0' : '255,255,255'},.05)`; g.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 8, 3 + rnd() * 8); }
        g.fillStyle = 'rgba(30,20,15,.35)'; for (let x = 0; x < w; x += 256) g.fillRect(x + 90, 0, 10, h);
      });
      facadeT.wrapS = facadeT.wrapT = THREE.RepeatWrapping;
      const facM = (rx, ry) => { const tt = facadeT.clone(); tt.needsUpdate = true; tt.repeat.set(rx, ry); return M({ map: tt, roughness: 0.95 }); };
      const FZ = -2.47, fb = (x0, x1, y0, y1) => box(x1 - x0, y1 - y0, 0.04, facM((x1 - x0) / 2.5, (y1 - y0) / 2.5), (x0 + x1) / 2, (y0 + y1) / 2, FZ, ep5);
      fb(-4, -0.8, -6, 4.5); fb(0, 4, -6, 4.5); fb(-0.8, 0, 2.1, 4.5); fb(-0.8, 0, -0.6, 0); fb(-0.8, 0, -6, -2.7);
      // соседние окна: тёмные с редкими огнями
      const winM = (lit) => new THREE.MeshStandardMaterial({ color: lit ? 0x1a1408 : 0x0a0d14, emissive: lit ? 0xe8b060 : 0x000000, emissiveIntensity: lit ? 0.7 : 0, roughness: 0.2 });
      for (const [x, y, lit] of [[-2.2, 1.5, 0], [1.4, 1.5, 1], [-2.2, -1.2, 1], [1.4, -1.2, 0], [-2.2, 4.2, 0], [1.4, -3.9, 1], [-2.2, -3.9, 0]]) { box(1.0, 1.1, 0.02, winM(lit), x, y, FZ - 0.03, ep5); box(1.06, 0.05, 0.12, M({ color: 0x9a9890 }), x, y - 0.58, FZ - 0.07, ep5); }
      // балкон восьмого этажа: плита, перила, своя дверь (откроется) и тёплая комната за ней
      const LY = -2.7, rail = M({ color: 0x1e2128, metalness: .4 });
      box(1.6, 0.08, 1.2, M({ color: 0x3a3f4a, roughness: 0.9 }), -0.4, LY - 0.04, -3.05, ep5);
      for (let i = 0; i < 9; i++) box(0.02, 1.0, 0.02, rail, -1.1 + i * 0.18, LY + 0.5, -3.6, ep5);
      box(1.6, 0.04, 0.04, rail, -0.4, LY + 1.0, -3.6, ep5);
      box(0.04, 1.0, 1.2, rail, -1.18, LY + 0.5, -3.05, ep5); box(0.04, 1.0, 1.2, rail, 0.38, LY + 0.5, -3.05, ep5);
      railBars.push(box(0.04, 1.0, 1.2, rail, -1.18, 0.5, -3.05, ep5), box(0.04, 1.0, 1.2, rail, 0.38, 0.5, -3.05, ep5));
      const ldoor = new THREE.Group(); ldoor.position.set(-0.74, LY, -2.42); ep5.add(ldoor);
      box(0.7, 0.9, 0.05, paint, 0.34, 0.45, 0, ldoor); box(0.04, 1.2, 0.05, paint, 0.0, 1.5, 0, ldoor); box(0.04, 1.2, 0.05, paint, 0.68, 1.5, 0, ldoor); box(0.7, 0.04, 0.05, paint, 0.34, 2.08, 0, ldoor);
      const lglass = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 1.1), new THREE.MeshStandardMaterial({ color: 0x1a1a22, transparent: true, opacity: 0.55, roughness: 0.05 })); lglass.position.set(0.34, 1.5, -0.01); ldoor.add(lglass);
      box(0.06, 2.1, 0.08, paint, -0.77, LY + 1.05, -2.42, ep5); box(0.06, 2.1, 0.08, paint, -0.03, LY + 1.05, -2.42, ep5);
      box(1.0, 0.02, 1.4, M({ color: 0x3a2a1e }), -0.4, LY, -1.7, ep5); box(1.0, 2.2, 0.02, M({ color: 0x4a3c30 }), -0.4, LY + 1.1, -1.0, ep5);
      const street = new THREE.SpotLight(0xffa860, 0, 40, 0.5, 0.7, 1.0); street.position.set(1.5, -12, -11); street.target.position.set(-0.4, -1.2, -2.6); ep5.add(street, street.target);
      const kDim = new THREE.PointLight(0x8fa8d8, 0, 4, 1.6); kDim.position.set(-0.3, 2.2, -1.0); ep5.add(kDim);
      const lowWarm = new THREE.PointLight(0xffb070, 0, 3.5, 1.6); lowWarm.position.set(-0.4, LY + 1.4, -1.5); ep5.add(lowWarm);
      // снег
      const SN = 1400, snG = new THREE.BufferGeometry(), snP = new Float32Array(SN * 3), snB = [];
      for (let i = 0; i < SN; i++) snB.push([lerp(-3.2, 2.4, rnd()), lerp(-6, 4.5, rnd()), lerp(-2.55, -7.5, rnd()), rnd() * 6.28, .5 + rnd() * .7]);
      snG.setAttribute('position', new THREE.BufferAttribute(snP, 3));
      const snow = new THREE.Points(snG, new THREE.PointsMaterial({ size: 0.028, map: dot, color: 0xeaf2ff, transparent: true, depthWrite: false, opacity: 0.95 })); ep5.add(snow);
      function snowAt(t, wind = 0) { for (let i = 0; i < SN; i++) { const [x, y, z, ph, sp] = snB[i]; let yy = y - t * sp; yy = ((yy + 6) % 10.5 + 10.5) % 10.5 - 6; snP[i * 3] = x + Math.sin(t * .8 + ph) * .12 + wind * ((t * .9 + ph) % 2); snP[i * 3 + 1] = yy; snP[i * 3 + 2] = z + wind * ((t * .7 + ph) % 1.5) * 2.2; } snG.attributes.position.needsUpdate = true; }
      // пар изо рта
      const puffT = cv(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(235,240,255,.55)'); r.addColorStop(1, 'rgba(235,240,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
      const puffs = [0, 1, 2, 3].map(() => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffT, transparent: true, depthWrite: false, opacity: 0 })); ep5.add(s); return s; });
      function puffAt(t, x, y, z, period = 2.6, off = 0, i0 = 0) { for (let i = 0; i < 2; i++) { const s = puffs[i0 + i], k = (((t + off + i * period / 2) % period) + period) % period / period; s.position.set(x + k * .12, y + k * .1, z - k * .08); s.scale.setScalar(.06 + k * .22); s.material.opacity = (1 - k) * .55 * (k > .02 ? 1 : 0); } }
      const ghost6 = cutout(600, 1400, 0.78, 1.82, drawCreature); cuts.push(ghost6);
      const T6 = { open: wordT(1, 'шпингал') + .5, fall: LN(2).start, grab: wordT(3, 'схватил'), slam: wordT(3, 'захлоп'), gone: LN(13).start + .2, ldoor: wordT(14, 'открыл') };
      const KN6 = [0, .42, .84, 1.26, 1.68].map(o => LN(11).start + .25 + o);
      const knock6 = t => KN6.reduce((a, k) => t >= k && t < k + .3 ? Math.max(a, Math.exp(-(t - k) * 16)) : a, 0);
      function ep6State(t) {
        momPhone.visible = false; workPhone.visible = false; floorGlow.intensity = 0; fogDraw(0, 0); ghost.material.opacity = 0;
        const o = t < T6.open ? 0 : t < T6.slam ? ease((t - T6.open) / .5) * 1.5 : Math.max(0, 1.5 - (t - T6.slam) * 9);
        bdoor.rotation.y = o; boltKnob.position.y = t < T6.open - .15 ? 1.33 : 1.25;
        ldoor.rotation.y = t < T6.ldoor ? 0 : ease((t - T6.ldoor) / 1.0) * 1.2; lowWarm.intensity = t < T6.ldoor ? 0 : 4 * ease((t - T6.ldoor) / .6);
        railBars.forEach(b => b.visible = true);
        moonOut.intensity = 2.4; street.intensity = 22; kDim.intensity = 2.2; snowAt(t, t > T6.open && t < T6.slam + .4 ? 1 : 0); puffs.forEach(p => p.material.opacity = 0);
        hemi.intensity = 0.6; scene.fog.density = 0.05;
        const kj = knock6(t); bdoor.position.z = -2.42 + kj * .004;
        return kj;
      }
      const S6 = {};
      const HB = [-0.62, -3.0], MB = [-0.15, -3.05];   // где стоят на балконе герой и мама
      S6.latch = (c, t, u) => {   // рука дёргает шпингалет — дверь распахивается, в кухню летит снег
        realMom.userData.draw({ eyes: 'me', hands: 'glass', lips: 1 }); put(realMom, -0.4, 0, -2.72, c, 0);
        keyLight.position.set(0.3, 1.6, -1.6); keyLight.target.position.set(-0.08, 1.3, -2.37); keyLight.intensity = 3;
        const k = ease((t - T6.open) / .8);
        cam(c, [lerp(0.16, 0.35, k), 1.4, lerp(-1.72, -0.6, k)], [lerp(-0.16, -0.4, k), 1.3, -2.38], lerp(38, 50, k));
        return { focus: lerp(0.4, 2.0, k), aperture: 0.004 - k * .002, bloom: 0.5 };
      };
      S6.enter = (c, t, u, n) => {   // мама вваливается в кухню, хватает, утаскивает на балкон, дверь хлопает
        if (n === 2) {
          const k = ease((t - T6.fall) / 1.2);
          realMom.userData.draw({ eyes: k > .6 ? 'shut' : 'me', hands: 'glass', lips: 1, mouth: 'o' }); put(realMom, -0.4, 0, lerp(-2.75, -1.95, k), c);
          realMom.rotation.x = -0.22 * k;
          const [sx, sy] = shake(t, k > .9 ? 0.004 * Math.exp(-(t - T6.fall - 1.1) * 4) : 0);
          cam(c, [-0.32 + sx, 1.55 + sy - k * .08, -1.2], [-0.4, 1.25 - k * .1, -2.5], 50);
          return { focus: 1.4, aperture: 0.002, bloom: 0.5 };
        }
        realMom.rotation.x = 0;
        const g0 = T6.grab, s0 = T6.slam, k = ease((t - g0) / Math.max(.5, s0 - g0));
        realMom.userData.draw({ eyes: 'me', hands: 'pull', lips: 1, mouth: 'line' });
        hero.userData.draw({ view: 'front', pose: 'walk', phase: t * 7, eyes: 'wide', mouth: 'o' });
        if (t < s0) { put(realMom, lerp(-0.45, -0.3, k), 0, lerp(-1.9, -2.95, k), c); put(hero, lerp(-0.1, -0.55, k), 0, lerp(-1.45, -2.8, k), c); }
        else { realMom.userData.draw({ eyes: 'me', hands: 'hug', lips: 1 }); put(realMom, MB[0], 0, MB[1], c); hero.userData.draw({ view: 'front', pose: 'frozen', eyes: 'wide', mouth: 'o', pale: .6 }); put(hero, HB[0], 0, HB[1], c); }
        const [sx, sy] = shake(t, t > s0 ? 0.008 * Math.exp(-(t - s0) * 5) : 0);
        cam(c, [0.3 + sx, 1.5 + sy, -0.2], [-0.4, 1.2, -2.6], 44);
        return { focus: 2.4, aperture: 0.0015, bloom: 0.5 };
      };
      S6.night9 = (c, t, u) => {   // общий план снаружи: двое на балконе девятого этажа, снег, двор внизу
        realMom.userData.draw({ eyes: 'me', hands: 'hug', lips: 1 }); put(realMom, MB[0], 0, MB[1], c);
        hero.userData.draw({ view: 'front', pose: 'frozen', eyes: 'wide', mouth: 'tight', pale: .6 }); put(hero, HB[0], 0, HB[1], c);
        cam(c, [0.9 - u * .04, 1.9 - u * .03, -5.6], [-0.4, 1.0, -3.0], 44);
        return { focus: 4.5, aperture: 0.001, bloom: 0.55 };
      };
      S6.inside = (c, t, u, n) => {   // с балкона в тёмную кухню: она стоит и улыбается; потом подходит и стучит
        const kj = ep6State(t);
        const near = n >= 10 ? ease((t - LN(10).start) / 1.6) : 0;
        ghost6.userData.draw({ view: 'front', tilt: 0.3 + near * .1, phone: n === 10 ? .6 : 0 }); put(ghost6, lerp(-0.45, -0.38, near), 0, lerp(-1.25, -2.12, near), c);
        coldRim.position.set(-0.4, 2.4, -2.9); coldRim.target.position.set(-0.4, 1.2, -1.5); coldRim.intensity = 1.4;
        const [sx, sy] = shake(t, kj * 0.004);
        cam(c, [-0.35 + sx, 1.45 + sy, -3.45 + u * .02], [-0.4, 1.25, -1.6], 40);
        return { focus: lerp(2.1, 1.3, near), aperture: 0.002, bloom: 0.5 };
      };
      S6.empty = (c, t, u) => {
        coldRim.position.set(-0.4, 2.4, -2.9); coldRim.target.position.set(-0.4, 1.2, -1.5); coldRim.intensity = 1.4;
        cam(c, [-0.35, 1.45, -3.45 + u * .1], [-0.4, 1.25, -1.6], 40 - u * 2);
        return { focus: 2.0, aperture: 0.002, bloom: 0.5 };
      };
      S6.hug = (c, t, u, n) => {   // крупно: мама прижимает к себе, пар изо рта, у неё иней в волосах
        realMom.userData.draw({ eyes: n === 8 ? 'past' : 'me', hands: 'hug', lips: 1, mouth: n === 6 || n === 12 ? (Math.sin(t * 11) > 0 ? 'o' : 'line') : 'line' }); put(realMom, MB[0], 0, MB[1], c);
        hero.userData.draw({ view: 'front', pose: 'frozen', eyes: 'wide', mouth: n === 7 ? (Math.sin(t * 10) > 0 ? 'o' : 'line') : 'tight', pale: .7 }); put(hero, HB[0], 0, HB[1] + .02, c);
        puffAt(t, MB[0] + .02, 1.5, MB[1] - .12, 2.4, 0, 0); puffAt(t, HB[0] + .02, 1.38, HB[1] - .12, 2.0, .7, 2);
        cam(c, [-0.4, 1.42, -4.55 + u * .03], [-0.4, 1.35, -3.0], 40);
        return { focus: 1.5, aperture: 0.003, bloom: 0.5 };
      };
      S6.down = (c, t, u) => {   // взгляд вниз через перила: балкон восьмого, дверь открывается, тёплый свет
        const k = ease((t - LN(14).start) / 1.5); railBars.forEach(b => b.visible = false);
        cam(c, [-0.15, lerp(1.2, 0.4, k), -5.6], [-0.4, -1.9, -2.8], 46);
        return { focus: 4, aperture: 0.0015, bloom: 0.6 };
      };
      S6.below = (c, t, u) => {   // она выходит на нижний балкон и поднимает голову к нам
        const k = ease((t - LN(15).start) / 1.4), up = ease((t - wordT(15, 'подняла')) / .5);
        railBars.forEach(b => b.visible = false);
        ghost6.userData.draw({ view: 'front', tilt: lerp(0.35, 0, up) }); put(ghost6, -0.4, -2.7, lerp(-2.4, -3.2, k), c);
        const [sx, sy] = shake(t, up * 0.006 * Math.exp(-(t - wordT(15, 'подняла')) * 2));
        cam(c, [-0.15 + sx, 0.4 + sy - k * .2, -5.6 + k * .4], [-0.4, -1.6, -3.0], lerp(46, 32, up));
        ghost6.lookAt(c.position);
        return { focus: 3.6, aperture: 0.002, bloom: 0.6 };
      };
      for (const k of Object.keys(S6)) { const f = S6[k]; S6[k] = (c, t, ...a) => { ep6State(t); return f(c, t, ...a); }; }
      for (const k of Object.keys(SHOTS)) delete SHOTS[k];
      Object.assign(SHOTS, S6);
    }
  }
  return {
    scene, list: Object.keys(SHOTS), has: n => n in SHOTS,
    shot(name, info, c) {
      const t = info.t, S = state(t);
      return SHOTS[name](c, t, info.u, info.li + 1, S);
    }
  };
}
