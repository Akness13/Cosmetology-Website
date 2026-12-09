// «Мама дома»: квартира-панелька (прихожая со шкафом + кухня) и кадры серии 3.
// Оси: x — поперёк прихожей, z — вдоль (кухня z<1, входная дверь z=6), y — вверх, метры.
import { drawHero, drawCreature, drawCoat, drawPhoneHands, drawKeyNote, drawNote, drawCreatureHand, drawSlitEye } from './chars.js';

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
  box(0.02, 2.1, 1.24, woodIn, -1.26, 1.05, 3.2); box(0.62, 0.02, 1.24, woodIn, -0.95, 2.11, 3.2); box(0.62, 0.02, 1.24, woodIn, -0.95, 0.0, 3.2);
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
  plane(3.4, 2.6, M({ map: tiles, roughness: 0.35 }), 0, 1.3, -2.4);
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

  // ---------- таймлайн ----------
  const LN = n => TL.lines[n - 1];
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const lineK = (n, t) => { const L = LN(n); return clamp((t - L.start) / Math.max(.1, L.end - L.start)); };
  const NOTE = (TL.lines.find(l => l.note) || {}).note || '';
  const T_RING = LN(5).start, T_GRAB = LN(7).start + 0.33 * (LN(7).end - LN(7).start), T_SILENT = wordT(16, 'замолч');
  const T_CLOSE0 = LN(17).start, T_CLOSE1 = LN(17).end + 0.1;

  function state(t) {
    const fk = t < LN(7).start ? 0 : t < T_CLOSE0 ? 1 : 1 - ease((t - T_CLOSE0) / (T_CLOSE1 - T_CLOSE0));
    const fl = 1 + 0.06 * Math.sin(t * 23) * Math.sin(t * 7.3);          // лампа старого холодильника подрагивает
    fdoor.rotation.y = lerp(0, -1.75, fk);
    fridgeLight.intensity = 6 * fk * fl; fill.intensity = 6 * fk * fl; interior.emissiveIntensity = 0.9 * fk * fl; shelfMat.emissiveIntensity = 1.2 * fk; beamMat.uniforms.k.value = fk;
    const ringing = t >= T_RING && t < T_SILENT;
    const ringPulse = ringing ? 0.6 + 0.4 * Math.abs(Math.sin(t * 9)) : 0;
    coatHang.visible = t < T_GRAB; coatChair.visible = t >= T_GRAB;
    coatHang.position.set(0.6, 0.62, 4.6); coatHang.rotation.set(0, -Math.PI / 2, 0);
    coatHang.userData.draw({ hanging: true, glow: t < T_GRAB ? Math.round(ringPulse * 10) / 10 : 0 });
    coatChair.position.set(cx, 0.44, cz - 0.16); coatChair.rotation.set(0, 0.25, 0); coatChair.userData.draw({});
    pocketLight.position.set(0.5, 1.05, 4.7); pocketLight.intensity = t < T_GRAB ? ringPulse * 0.35 : 0;
    doorR.rotation.y = 0; doorL.rotation.y = t >= LN(9).start ? Math.PI - 0.12 : 0; frontWall.forEach(m => m.visible = true); hallWarm.intensity = 0.9;
    hemi.intensity = 0.45; moon.intensity = 0.35; night.intensity = 3.2; hallMoon.intensity = 1.2;
    keyLight.intensity = 0; coldRim.intensity = 0; phoneLight.intensity = 0;
    scene.fog.density = 0.11; ceilings.forEach(c => c.visible = true);
    cuts.forEach(c => { if (c !== coatHang && c !== coatChair) c.visible = false; });
    animDust(dustK, t); animDust(dustH, t); dustK.visible = fk > 0.05;
    return { fk, ringing, ringPulse, phoneOn: t >= LN(7).start && t < T_SILENT ? 1 : clamp(1 - (t - T_SILENT) / 0.25) };
  }
  // поставить вырезку; face — повернуть к камере (по оси y), иначе угол ry
  function put(m, x, y, z, cam, ry = null) { m.visible = true; m.position.set(x, y, z); m.rotation.set(0, ry ?? Math.atan2(cam.position.x - x, cam.position.z - z), 0); }
  function cam(c, p, look, fov = 42, roll = 0) { c.fov = fov; c.updateProjectionMatrix(); c.up.set(0, 1, 0); c.position.set(...p); c.lookAt(...look); if (roll) c.rotateZ(roll); }
  function shake(t, a) { return [Math.sin(t * 37) * a, Math.sin(t * 29 + 1) * a]; }

  // ---------- кадры ----------
  const SHOTS = {};
  // вид из шкафа через щель: глаз прижат с той стороны
  function slitPOV(c, t, u, s, eye = true, snap = 0) {
    const push = u * 0.03;
    cam(c, [-1.0 + push + snap * 0.08, 1.05, 3.185], [-0.4, 1.05, 3.185], 32 - snap * 9);
    if (eye) {
      eyeM.userData.draw({ look: Math.round(Math.sin(t * 0.7) * 5) / 10 });
      put(eyeM, -0.625, 1.05 - 0.09, 3.185, c, -Math.PI / 2);
    }
    return { focus: 0.6, aperture: 0.004, bloom: 0.6 };
  }
  function heroCloset(c, t, u, pose, extra = {}) {
    hero.userData.draw(Object.assign({ view: 'front', pose, eyes: 'wide', mouth: 'tight' }, extra));
    put(hero, -1.17, -0.42, 2.86, c, Math.PI / 2);
    const [sx, sy] = shake(t, extra.jolt ? 0.004 : 0.0012);
    cam(c, [-0.69 + sx, 0.88 + sy, 2.9 - u * 0.03], [-1.17, 0.82, 2.86], 56);
    if (extra.phone) { phoneLight.position.set(-1.05, 0.62, 2.9); phoneLight.intensity = 0.25 * extra.phone; }
    return { focus: 0.48, aperture: 0.003, bloom: 0.45 };
  }
  function insertShot(c, kind, p, at, look, dist = 0.42, fov = 34) {
    insert.userData.draw(Object.assign({ kind }, p));
    const dir = new THREE.Vector3(...look).sub(new THREE.Vector3(...at)).normalize();
    const pos = new THREE.Vector3(...at).addScaledVector(dir, dist);
    insert.visible = true; insert.position.set(pos.x, pos.y - 0.18, pos.z); insert.lookAt(at[0], pos.y - 0.18, at[2]);
    cam(c, at, [pos.x, pos.y, pos.z], fov);
    keyLight.position.set(at[0] + 0.3, at[1] + 0.4, at[2]); keyLight.target.position.copy(pos); keyLight.intensity = 0.8;
    return { focus: dist, aperture: 0.006, bloom: 0.7 };
  }

  SHOTS.eye = (c, t, u, n, S) => {
    if (n === 1) {
      if (lineK(1, t) < 0.48) return slitPOV(c, t, u, S);
      const typed = 'Оно у шкафа'.slice(0, Math.floor(clamp((lineK(1, t) - .5) / .35) * 11));
      return insertShot(c, 'phone', { glow: 0.8, text: typed }, [-0.9, 1.0, 3.2], [-1.1, 0.75, 3.0], 0.42, 34);
    }
    if (n === 2) return heroCloset(c, t, u, 'fist', { phone: 0.5 });
    // n=4: кулак дёрнулся → наезд на глаз
    if (lineK(4, t) < 0.4) return heroCloset(c, t, u, 'fist', { phone: 0.2, jolt: 1 });
    return slitPOV(c, t, u, S, true, ease((lineK(4, t) - 0.4) / 0.15));
  };
  SHOTS.ring = (c, t, u, n, S) => {
    const k = lineK(5, t);
    if (k < 0.55) { cam(c, [-0.4, 1.35, 3.1 + u * 0.06], [0.6, 1.0, 4.65], 42); return { focus: 1.8, aperture: 0.003, bloom: 0.5 }; }
    const [sx, sy] = shake(t, 0.002 * S.ringPulse);
    pocketLight.intensity *= 0.5; cam(c, [-0.3 + sx, 1.15 + sy, 3.85], [0.6, 1.0, 4.68], 34); return { focus: 1.2, aperture: 0.004, bloom: 0.4 };
  };
  SHOTS.turn = (c, t, u, n, S) => {
    const k = lineK(6, t);
    creature.userData.draw({ view: 'back', tilt: 0.38, phase: t * 5 });
    if (k < 0.5) {   // в щели пусто, существо уходит к вешалке
      cam(c, [-0.4, 1.1, 2.15], [0.25, 1.0, 4.7], 42);
      put(creature, lerp(-0.1, 0.2, ease(k * 2)), 0, lerp(4.0, 4.7, ease(k * 2)), c);
      return { focus: 1.2, aperture: 0.003, bloom: 0.6 };
    }
    const kk = ease((k - 0.5) * 2);
    cam(c, [0.0, 0.18, 3.0 + kk * 0.3], [0.15, 0.35, 4.6], 46);
    put(creature, 0.15, 0, lerp(4.0, 4.45, kk), c);
    return { focus: 1.3, aperture: 0.004, bloom: 0.6 };
  };
  SHOTS.kitchen = (c, t, u, n, S) => {
    if (n === 7) {
      const k = lineK(7, t);
      if (k < 0.33) {   // достаёт телефон из пальто: лицо снизу в свете экрана
        creature.userData.draw({ view: 'front', tilt: 0.42, phone: S.phoneOn, smile: 1 });
        put(creature, 0.28, 0, 4.45, c);
        cam(c, [-0.45, 1.3, 2.95 - u * 0.05], [0.25, 1.25, 4.45], 40);
        phoneLight.position.set(0.25, 1.0, 4.25); phoneLight.intensity = 0.5;
        return { focus: 1.65, aperture: 0.003, bloom: 0.7 };
      }
      if (k < 0.7) {    // спиной у открытого холодильника, пальто на стуле
        creature.userData.draw({ view: 'back', tilt: 0.38, rimCol: 'rgba(255,190,110,.95)' });
        put(creature, 0.12, 0, -0.95, c, 0);
        const kk = (k - 0.33) / 0.37;
        cam(c, [-0.05, 1.18, 4.6 - kk * 0.25], [0.12, 0.98, -1.2], 42);
        phoneLight.position.set(0.2, 1.05, -1.1); phoneLight.intensity = 0.6;
        return { focus: 5.5, aperture: 0.0022, bloom: 0.5 };
      }
      creature.userData.draw({ view: 'side', tilt: 0.42, phone: S.phoneOn });
      put(creature, 0.12, 0, -0.95, c);
      cam(c, [-1.05 + u * 0.03, 1.4, 0.85], [0.1, 1.3, -0.95], 40);
      phoneLight.position.set(0.35, 1.0, -0.85); phoneLight.intensity = 0.5;
      return { focus: 2.15, aperture: 0.003, bloom: 0.4 };
    }
    if (n === 16 || (n < 16 && n > 15)) {
      return insertShot(c, 'chand', { glow: Math.round(S.phoneOn * 20) / 20 }, [-0.25, 1.15, -0.5], [0.12, 1.0, -0.95], 0.4, 34);
    }
    // n=17: дверца холодильника закрывается сама
    creature.userData.draw({ view: 'back', tilt: 0.38, rimCol: `rgba(255,190,110,${(.95 * S.fk).toFixed(2)})` });
    put(creature, 0.12, 0, -0.95, c, 0);
    cam(c, [0.02, 1.2, 2.3], [0.3, 0.95, -1.4], 40);
    return { focus: 3.4, aperture: 0.002, bloom: 0.5 };
  };
  SHOTS.closet = (c, t, u, n, S) => {
    const k = lineK(9, t);
    if (k < 0.55) {
      const kk = ease(k / 0.5);
      doorL.rotation.y = kk * (Math.PI - 0.12);
      hero.userData.draw({ view: 'front', pose: 'walk', eyes: 'wide', mouth: 'tight', phase: kk * 3 });
      put(hero, lerp(-0.95, -0.3, kk), 0, 2.95, c);
      cam(c, [0.45, 1.35, 4.95], [-0.45, 0.95, 2.9], 40);
      return { focus: 2.1, aperture: 0.002, bloom: 0.6 };
    }
    const kk = (k - 0.55) / 0.45;
    hero.userData.draw({ view: 'back', pose: 'walk', phase: t * 3.5 });
    put(hero, -0.1, 0, 3.0 - kk * 0.35, c, 0);
    cam(c, [0.2, 0.35, 5.0], [0.0, 0.85, 1.0], 40);
    return { focus: 2.2, aperture: 0.002, bloom: 0.6 };
  };
  SHOTS.steps = (c, t, u, n, S) => {
    if (n === 10) {
      const k = lineK(10, t);
      hero.userData.draw({ view: 'front', pose: 'walk', eyes: 'wide', mouth: 'tight', phase: t * 4 });
      put(hero, -0.05, 0, lerp(3.3, 2.5, k), c);
      cam(c, [0.12, 0.5, lerp(1.25, 0.95, k)], [0.0, 1.0, 3.3], 44);
      return { focus: lerp(2.1, 1.7, k), aperture: 0.003, bloom: 0.6 };
    }
    const k = lineK(11, t);
    if (k < 0.5 || t < LN(11).end) {   // «Четыре»: доска под ногой
      hero.userData.draw({ view: 'front', pose: 'walk', eyes: 'wide', mouth: 'o', phase: 1.6 });
      put(hero, -0.05, 0, 2.45, c);
      const zoom = ease(k / 0.3);
      cam(c, [0.22, 0.14, 2.05], [-0.05, 0.06, 2.45], 40 - zoom * 12);
      return { focus: 0.45, aperture: 0.005, bloom: 0.6 };
    }
    creature.userData.draw({ view: 'back', tilt: 0.38, phone: S.phoneOn, rimCol: 'rgba(255,190,110,.95)' });
    put(creature, 0.12, 0, -0.95, c, 0);
    cam(c, [0.0, 1.25, 2.2], [0.12, 1.0, -0.95], 40);
    return { focus: 3.2, aperture: 0.002, bloom: 0.5 };
  };
  SHOTS.coat = (c, t, u, n, S) => {
    const k = lineK(12, t);
    creature.userData.draw({ view: 'back', tilt: 0.38, phone: S.phoneOn, rimCol: 'rgba(255,190,110,.95)' });
    put(creature, 0.12, 0, -0.95, c, 0);
    if (k < 0.55) {
      hero.userData.draw({ view: 'back', pose: 'reach' });
      put(hero, -0.38, 0, 0.55, c, 0);
      cam(c, [-0.05, 1.55, 2.45 - u * 0.04], [-0.3, 0.8, -0.3], 40);
      return { focus: 2.0, aperture: 0.002, bloom: 0.5 };
    }
    return insertShot(c, 'key', {}, [-0.3, 1.05, 0.8], [-0.1, 0.95, -0.9], 0.42 - u * 0.01, 34);
  };
  SHOTS.note = (c, t, u, n, S) => {
    creature.userData.draw({ view: 'back', tilt: 0.38, phone: S.phoneOn, rimCol: 'rgba(255,190,110,.95)' });
    put(creature, 0.12, 0, -0.95, c, 0);
    if (n === 13) {
      noteM.userData.draw({ text: NOTE });
      const d = 0.62 - u * 0.02, at = [-0.3, 1.2, 0.75];
      noteM.visible = true; noteM.position.set(-0.3, 0.86, 0.75 - d); noteM.rotation.set(-0.3, 0, 0);
      cam(c, at, [-0.3, 1.02, 0.75 - d], 36);
      keyLight.position.set(0.2, 1.6, 0.4); keyLight.target.position.set(-0.5, 1.0, 0.3); keyLight.intensity = 1.2;
      return { focus: d, aperture: 0.005, bloom: 0.45 };
    }
    hero.userData.draw({ view: 'front', pose: 'frozen', eyes: 'wide', mouth: 'o', pale: 1 });
    put(hero, -0.2, 0, 0.35, c);
    cam(c, [-0.05, 1.42, 1.75 - u * 0.05], [-0.2, 1.35, 0.35], 38);
    return { focus: 1.4, aperture: 0.003, bloom: 0.5 };
  };
  SHOTS.top = (c, t, u, n, S) => {
    ceilings.forEach(m => m.visible = false); scene.fog.density = 0.02;
    hero.userData.draw({ view: 'front', pose: 'frozen', eyes: 'wide', mouth: 'o', pale: 1 });
    creature.userData.draw({ view: 'back', tilt: 0.38, phone: S.phoneOn, rimCol: 'rgba(255,190,110,.95)' });
    frontWall.forEach(m => m.visible = false);
    const h = 5.2 + u * 0.12;
    cam(c, [0.0, h, 3.0 + u * 0.05], [0.0, 0, -0.2], 40);
    put(hero, -0.2, 0, 0.45, c); put(creature, 0.12, 0, -0.95, c);
    return { focus: 5.5, aperture: 0.0, bloom: 0.55 };
  };
  SHOTS.behind = (c, t, u, n, S) => {
    const tHit = wordT(18, 'затыл');
    hemi.intensity = 0.25; hallMoon.intensity = 0.6;
    if (t < tHit) {   // кухня пуста
      cam(c, [0.02, 1.2, 2.2 - u * 0.05], [0.3, 0.95, -1.4], 40);
      return { focus: 3.4, aperture: 0.002, bloom: 0.4 };
    }
    const k = clamp((t - tHit) / 2.5);
    hero.userData.draw({ view: 'front', pose: 'frozen', eyes: 'wide', mouth: 'o', pale: 1 });
    put(hero, -0.2, 0, 0.35, c);
    creatureFace.userData.draw({ view: 'front', tilt: 0.5, smile: 1, faceOnly: true });
    put(creatureFace, lerp(0.12, 0.05, k), lerp(0.02, 0.1, k), lerp(0.05, 0.18, k), c);
    coldRim.position.set(0.6, 2.4, -1.0); coldRim.target.position.set(-0.1, 1.5, 0.2); coldRim.intensity = 2.2;
    cam(c, [-0.12, 1.5, 1.4 - k * 0.12], [-0.1, 1.55, 0.2], 40);
    return { focus: 1.05, aperture: 0.003, bloom: 0.5 };
  };

  return {
    scene, list: Object.keys(SHOTS), has: n => n in SHOTS,
    shot(name, info, c) {
      const t = info.t, S = state(t);
      return SHOTS[name](c, t, info.u, info.li + 1, S);
    }
  };
}
