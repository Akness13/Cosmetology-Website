// «Застрял в мире динозавров»: папоротниковый лес конца мела (Хелл-Крик, 66 млн лет назад)
// + пролог в наши дни (бедленды Монтаны, раскоп, слой с иридием). y — вверх, метры.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { drawTema, drawDad } from './dchars.js';
import { rexCanvas, rexHeadPos } from './drex.js';
import { trikeCanvas } from './dtrike.js';
import { makeEdmonto, skinTextures, toonGrad, inkMat, inkify } from './dmesh.js';

export function buildDino(THREE, TL) {
  const scene = new THREE.Scene();
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = k => { k = clamp(k); return k * k * (3 - 2 * k); };
  const lerp = (a, b, k) => a + (b - a) * k;
  const rnd = (() => { let s = 29; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const FOG = new THREE.FogExp2(0x9fb89a, 0.012); scene.fog = FOG;
  const GM = toonGrad(THREE);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function cv(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw && draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { c, g }; return t; }

  // ---------- небо ----------
  const skyU = { sunDir: { value: V3(0, .1, -1).normalize() }, zen: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, sunCol: { value: new THREE.Color() }, stars: { value: 0 }, haze: { value: 1 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `varying vec3 vD; uniform vec3 sunDir, zen, hor, sunCol; uniform float stars, haze;
      float hash(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      void main(){
        vec3 d = normalize(vD); float h = d.y, sd = dot(d, sunDir);
        vec3 col = mix(hor, zen, pow(clamp(h,0.,1.), .55));
        col += sunCol * pow(max(sd,0.), 6.) * .45 * haze + sunCol * exp(-abs(h)*10.) * smoothstep(-.3,1.,sd) * .35 * haze;
        col += sunCol * smoothstep(.9992,.9996,sd) * 2.5 + sunCol * pow(max(sd,0.),600.) * 1.2;
        float st = hash(floor(d*560.)); col += vec3(.85,.9,1.) * step(.9968, st) * (st-.9968)*300. * stars * clamp(h*5.,0.,1.);
        col = mix(col, hor*.8, smoothstep(0.,-.1,h));
        gl_FragColor = vec4(col,1.);
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);

  // ---------- рельеф: холм героя, долина к −z ----------
  const H = (x, z) => 3.2 * Math.exp(-(x * x + z * z) / 500) - 7 * clamp((-z - 25) / 70) + 1.2 * Math.sin(x * .045 + 1) * Math.cos(z * .035) + .5 * Math.sin(x * .17 + z * .11);
  const litter = cv(1024, 1024, (g, w, h) => {
    g.fillStyle = '#4c5a2e'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 3500; i++) { const c = ['80,96,46', '58,70,34', '110,90,50', '96,72,40', '120,130,60'][Math.floor(rnd() * 5)]; g.fillStyle = `rgba(${c},${.25 + rnd() * .5})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 4 + rnd() * 14, 2 + rnd() * 6, rnd() * 6, 0, 7); g.fill(); }
    for (let i = 0; i < 600; i++) { g.strokeStyle = `rgba(40,30,18,${.2 + rnd() * .3})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.moveTo(x, y); g.lineTo(x + (rnd() - .5) * 40, y + (rnd() - .5) * 40); g.stroke(); }
  });
  litter.wrapS = litter.wrapT = THREE.RepeatWrapping; litter.repeat.set(160, 160);
  const gGeo = new THREE.PlaneGeometry(900, 900, 220, 220); gGeo.rotateX(-Math.PI / 2);
  { const p = gGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, H(p.getX(i), p.getZ(i))); gGeo.computeVertexNormals(); }
  const jungle = new THREE.Group(); scene.add(jungle);
  const ground = new THREE.Mesh(gGeo, new THREE.MeshToonMaterial({ map: litter, color: 0xe8f0d0, gradientMap: GM })); ground.receiveShadow = true; jungle.add(ground);
  // река в долине
  const river = new THREE.Mesh(new THREE.PlaneGeometry(900, 26).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x6a9aa8, roughness: .12, metalness: .55, transparent: true, opacity: .92 }));
  river.position.set(0, -6.3, -150); river.rotation.y = .12; jungle.add(river);

  // ---------- растения ----------
  const fernTex = cv(512, 512, (g) => {
    g.translate(256, 500);
    for (let i = 0; i < 26; i++) {
      const y = -i * 18, len = 230 * Math.sin((i + 2) / 30 * Math.PI) * (1 - i / 34);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(s * len * .5, y - 28, s * len, y - 10 - i); g.quadraticCurveTo(s * len * .5, y - 6, 0, y + 8); g.fillStyle = `hsl(${92 + i * 1.2},${45 + i}%,${24 + i * .9}%)`; g.fill(); }
    }
    g.strokeStyle = '#3a4a1c'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -480); g.stroke();
  });
  const fanTex = cv(512, 512, (g) => {
    g.translate(256, 420);
    for (let i = 0; i < 24; i++) { const a = -Math.PI * .95 + i / 23 * Math.PI * .9; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - .05) * 380, Math.sin(a - .05) * 380); g.lineTo(Math.cos(a + .05) * 360, Math.sin(a + .05) * 360); g.closePath(); g.fillStyle = `hsl(${100 + (i % 3) * 6},40%,${26 + (i % 4) * 4}%)`; g.fill(); }
  });
  function clump(n, w, h, tilt) {
    const parts = [];
    for (let i = 0; i < n; i++) { const pg = new THREE.PlaneGeometry(w, h); pg.translate(0, h / 2, 0); pg.rotateX(-tilt); pg.rotateY(i / n * Math.PI * 2 + .3); parts.push(pg); }
    return mergeGeometries(parts);
  }
  const plantMat = tex => new THREE.MeshToonMaterial({ map: tex, alphaTest: .4, side: THREE.DoubleSide, gradientMap: GM });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  const CLEAR = [[0, 0, 3], [.5, 3.2, 3], [1, 5, 2.2], [-22, 24, 8], [14, 18, 4.5], [40, -10, 3], [6, -1, 3.2], [7.5, 2.5, 2.6], [26, -22, 3], [25.6, -19.6, 2], [28.5, -22, 2.5], [27, -19, 2], [-32, 20, 3.2], [-27, 21, 2.5], [-22.4, 19.2, 2.2], [-22.4, 17, 2], [-22.2, 15, 2.5]];   // поляны: героя, бревно, костёр, лужа
  const clearOf = (x, z, pad = 0) => CLEAR.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + pad);
  const corridor = (x, z) => (Math.abs(x - 30) < 7 && z > -70 && z < -12) || (Math.abs(z - 31) < 6 && x > -45 && x < 0) || (x > 22 && x < 58 && z > -41 && z < -8) || (x > -26 && x < 2 && z > 3 && z < 19);
  function scatter(mesh, N, fn) { let k = 0; for (let i = 0; i < N * 4 && k < N; i++) { const r = fn(); if (!r) continue; mesh.setMatrixAt(k, r.m); if (r.c) mesh.setColorAt(k, r.c); k++; } mesh.count = k; mesh.instanceMatrix.needsUpdate = true; }
  const ferns = new THREE.InstancedMesh(clump(5, 1.6, 1.4, .55), plantMat(fernTex), 4200); ferns.castShadow = true; ferns.receiveShadow = true;
  scatter(ferns, 4200, () => {
    const r = Math.pow(rnd(), .7) * 160, a = rnd() * 6.28, x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (clearOf(x, z, 1.2)) return null;
    let s = .6 + rnd() * 1.4 + (rnd() < .08 ? 1.5 : 0); if (corridor(x, z) || Math.hypot(x + 22, z - 31) < 9) s = .45 + rnd() * .5;
    if (Math.abs(x + 22) < 10 && z > 15 && z < 30.5) s = .02;
    if (x > 22 && x < 58 && z > -32 && z < -24) s = .2;
    m4.compose(V3(x, H(x, z) - .05, z), q.setFromEuler(e.set(0, rnd() * 6, 0)), V3(s, s * (.8 + rnd() * .5), s));
    return { m: m4, c: col.setHSL(.24 + rnd() * .06, .5, .45 + rnd() * .25) };
  });
  jungle.add(ferns);
  // древовидные папоротники и веерные пальмы: ствол + розетка
  const trunkMat = new THREE.MeshToonMaterial({ color: 0x6a4a30, gradientMap: GM });
  const palmTr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.14, .22, 1, 7).translate(0, .5, 0), trunkMat, 260);
  const palmTop = new THREE.InstancedMesh(clump(7, 3.2, 2.6, 1.05), plantMat(fanTex), 260); palmTop.castShadow = palmTr.castShadow = true;
  const tops = [];
  scatter(palmTr, 260, () => {
    const r = 8 + Math.pow(rnd(), .8) * 150, a = rnd() * 6.28, x = Math.cos(a) * r, z = Math.sin(a) * r; if (clearOf(x, z, 1.5) || corridor(x, z) || (Math.abs(x + 22) < 14 && z > 8 && z < 27)) return null;
    const hgt = 3 + rnd() * 6; m4.compose(V3(x, H(x, z), z), q.setFromEuler(e.set((rnd() - .5) * .12, 0, (rnd() - .5) * .12)), V3(1, hgt, 1)); tops.push([x, H(x, z) + hgt, z, .8 + rnd() * .6, rnd() < .5]); return { m: m4 };
  });
  palmTop.count = tops.length; tops.forEach(([x, y, z, s], i) => { m4.compose(V3(x, y - .2, z), q.setFromEuler(e.set(0, rnd() * 6, 0)), V3(s, s, s)); palmTop.setMatrixAt(i, m4); palmTop.setColorAt(i, col.setHSL(.25 + rnd() * .05, .45, .55)); });
  jungle.add(palmTr, palmTop);
  // хвойные гиганты (метасеквойи) — дальний ярус
  const conTr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35, .9, 1, 8).translate(0, .5, 0), new THREE.MeshToonMaterial({ color: 0x7a4a2e, gradientMap: GM }), 340);
  const coneGeo = new THREE.ConeGeometry(1, 1, 9).translate(0, .5, 0);
  const cones = new THREE.InstancedMesh(coneGeo, new THREE.MeshToonMaterial({ color: 0x4f7a34, gradientMap: GM }), 340 * 4); conTr.castShadow = cones.castShadow = true;
  let ci = 0;
  scatter(conTr, 340, () => {
    const r = 18 + Math.pow(rnd(), .6) * 260, a = rnd() * 6.28, x = Math.cos(a) * r, z = Math.sin(a) * r; if (clearOf(x, z, 6) || corridor(x, z)) return null;
    if (z < -60 && z > -230 && rnd() < .7) return null;   // долина свободнее
    const hgt = 16 + rnd() * 22, y0 = H(x, z); m4.compose(V3(x, y0, z), q.identity(), V3(1, hgt, 1));
    for (let k = 0; k < 4; k++) { const ch = hgt * (.36 - k * .05), cw = hgt * (.2 - k * .035); const cy = y0 + hgt * (.3 + k * .17);
      const mm = new THREE.Matrix4().compose(V3(x, cy, z), q.setFromEuler(e.set(0, rnd() * 6, 0)), V3(cw, ch, cw)); cones.setMatrixAt(ci, mm); cones.setColorAt(ci, col.setHSL(.27 + rnd() * .05, .35 + rnd() * .15, .2 + rnd() * .1)); ci++; }
    return { m: m4 };
  });
  cones.count = ci; jungle.add(conTr, cones);
  for (const im of [conTr, cones, palmTr]) { const o = new THREE.InstancedMesh(im.geometry, inkMat(THREE, im === cones ? .02 : .05), im.count); o.instanceMatrix = im.instanceMatrix; o.count = im.count; jungle.add(o); }
  // ствол-укрытие: упал на камни, под ним щель ~0.9 м
  const LOG = V3(-22, H(-22, 26), 26);
  const bark = cv(512, 512, (g, w, h) => { g.fillStyle = '#4e3a28'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${rnd() < .5 ? '30,20,12' : '110,90,60'},.5)`; g.lineWidth = 2 + rnd() * 6; g.beginPath(); const x = rnd() * w; g.moveTo(x, 0); g.bezierCurveTo(x + 20, h * .3, x - 20, h * .6, x + 10, h); g.stroke(); } g.fillStyle = 'rgba(70,100,40,.35)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.ellipse(rnd() * w, rnd() * h * .3, 3 + rnd() * 5, 6 + rnd() * 10, 0, 0, 7); g.fill(); } });
  bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.repeat.set(1, 3);
  const logM = new THREE.Mesh(new THREE.CylinderGeometry(.95, 1.1, 14, 18), new THREE.MeshToonMaterial({ map: bark, gradientMap: GM }));
  logM.rotation.set(0, 0, Math.PI / 2); logM.position.copy(LOG).add(V3(0, 2.55, 0)); logM.castShadow = logM.receiveShadow = true; jungle.add(logM);
  const rockMat = new THREE.MeshToonMaterial({ color: 0x8a8470, gradientMap: GM });
  for (const dx of [-6.2, 5.8]) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), rockMat); r.position.copy(LOG).add(V3(dx, .95, 0)); r.scale.set(1.6, 1.6, 1.6); r.castShadow = r.receiveShadow = true; jungle.add(r); }
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 1.5, 14), new THREE.MeshToonMaterial({ map: bark, gradientMap: GM })); stump.position.copy(LOG).add(V3(8.2, .75, -.4)); jungle.add(stump);
  inkify(THREE, logM, .04); inkify(THREE, stump, .04);
  // костёр
  const FIRE = V3(14, H(14, 18), 18);
  const glowTex = cv(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(.25, 'rgba(255,160,60,.7)'); gr.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); });
  const fireG = new THREE.Group(); fireG.position.copy(FIRE); jungle.add(fireG);
  for (let i = 0; i < 5; i++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.06, .07, .9, 6), trunkMat); s.rotation.set(Math.PI / 2 - .5, i / 5 * 6.28, 0); s.position.set(Math.cos(i / 5 * 6.28) * .2, .18, Math.sin(i / 5 * 6.28) * .2); fireG.add(s); }
  const ring = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.13, 0), rockMat, 12); for (let i = 0; i < 12; i++) { m4.compose(V3(Math.cos(i / 12 * 6.28) * .55, .06, Math.sin(i / 12 * 6.28) * .55), q.identity(), V3(1, .7, 1)); ring.setMatrixAt(i, m4); } fireG.add(ring);
  const fGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); fGlow.position.y = .6; fGlow.scale.set(1.7, 1.7, 1); fireG.add(fGlow);
  const fCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); fCore.position.y = .45; fCore.scale.set(.8, 1.2, 1); fireG.add(fCore);
  const fLight = new THREE.PointLight(0xff8a30, 0, 18, 1.6); fLight.position.y = .9; fireG.add(fLight);
  function fireAnim(t, k) { fireG.visible = k > 0; const f = .8 + .2 * Math.sin(t * 13) * Math.sin(t * 7.3 + 1) + .1 * Math.sin(t * 31); fGlow.material.opacity = k * f; fCore.material.opacity = k * f; fLight.intensity = 3.5 * k * f; }
  // лужа (кольца от шагов)
  const PUD = V3(40, H(40, -10) + .03, -10);
  const pudTex = cv(1024, 1024);
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: pudTex, roughness: .08, metalness: .25, transparent: true })); puddle.position.copy(PUD); puddle.scale.set(1, 1, .7); jungle.add(puddle);
  function drawPuddle(t, beats) {
    const { c, g } = pudTex.userData, w = c.width; g.clearRect(0, 0, w, w);
    g.save(); g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 4, 0, 7); g.clip();
    const gr = g.createLinearGradient(0, 0, 0, w); gr.addColorStop(0, '#cfe3e8'); gr.addColorStop(.55, '#9fc4c9'); gr.addColorStop(1, '#5d7d70'); g.fillStyle = gr; g.fillRect(0, 0, w, w);
    g.fillStyle = 'rgba(40,60,30,.75)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(80 + i * 110, 980, 60, 260, (i - 4) * .1, 0, 7); g.fill(); }   // отражение папоротников
    for (const b of beats) { const a = t - b; if (a < 0 || a > 1.6) continue; for (let k = 0; k < 4; k++) { const r = (a * 380 - k * 60); if (r <= 0) continue; g.strokeStyle = `rgba(255,255,255,${(1 - a / 1.6) * .7})`; g.lineWidth = 6 - k; g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.stroke(); } }
    g.restore(); pudTex.needsUpdate = true;
  }
  // туман-полосы, лучи, светлячки, стрекозы
  const mistTex = cv(512, 256, g => { const gr = g.createRadialGradient(256, 128, 10, 256, 128, 250); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.save(); g.scale(1, .5); g.fillRect(0, 0, 512, 512); g.restore(); });
  const mist = []; for (let i = 0; i < 40; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: .5 })); const r = 20 + rnd() * 160, a = rnd() * 6.28, x = Math.cos(a) * r, z = Math.sin(a) * r - 40; sp.position.set(x, H(x, z) + 1.5 + rnd() * 3, z); sp.scale.set(40 + rnd() * 40, 10 + rnd() * 6, 1); sp.userData.ph = rnd() * 6; jungle.add(sp); mist.push(sp); }
  const rayTex = cv(128, 512, g => { const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, 'rgba(255,240,200,.0)'); gr.addColorStop(.25, 'rgba(255,240,200,.55)'); gr.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 512); const gx = g.createLinearGradient(0, 0, 128, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 128, 512); });
  const rays = new THREE.Group(); jungle.add(rays);
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6 + rnd() * 2, 26), new THREE.MeshBasicMaterial({ map: rayTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, opacity: .35 })); m.userData.o = V3((rnd() - .5) * 18, 0, (rnd() - .5) * 10); rays.add(m); }
  function raysAt(p, sunDir, k) { rays.visible = k > 0; rays.children.forEach((m, i) => { m.position.copy(p).add(m.userData.o).addScaledVector(sunDir, 12); m.position.y += 2; m.lookAt(m.position.clone().add(sunDir)); m.rotateX(Math.PI / 2); m.material.opacity = k * (.22 + .1 * Math.sin(i * 1.7)); }); }
  const ffGeo = new THREE.BufferGeometry(), ffP = new Float32Array(160 * 3); ffGeo.setAttribute('position', new THREE.BufferAttribute(ffP, 3));
  const flies = new THREE.Points(ffGeo, new THREE.PointsMaterial({ map: glowTex, size: .22, color: 0xd8ff80, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); jungle.add(flies);
  const ffSeed = Array.from({ length: 160 }, () => [rnd() * 6.28, 2 + rnd() * 16, rnd() * 2.5, rnd() * 6]);
  function fliesAt(c, t, k) { flies.visible = k > 0; flies.material.opacity = k; ffSeed.forEach(([a, r, h, ph], i) => { const aa = a + t * .05 * (i % 2 ? 1 : -1); ffP[i * 3] = c.x + Math.cos(aa) * r + Math.sin(t * .7 + ph) * .4; ffP[i * 3 + 2] = c.z + Math.sin(aa) * r; ffP[i * 3 + 1] = H(ffP[i * 3], ffP[i * 3 + 2]) + .3 + h + Math.sin(t * 1.3 + ph) * .25; }); ffGeo.attributes.position.needsUpdate = true; }
  const dfTex = cv(256, 128, g => { g.fillStyle = 'rgba(200,230,255,.55)'; for (const s of [-1, 1]) for (const k of [0, 1]) { g.beginPath(); g.ellipse(128 + s * 60, 50 + k * 26, 60, 12, s * (k ? -.15 : .15), 0, 7); g.fill(); } g.fillStyle = '#1e4a5a'; g.fillRect(118, 30, 20, 80); });
  const dflies = [0, 1, 2, 3, 4].map(i => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dfTex, transparent: true, depthWrite: false })); sp.scale.set(.5, .25, 1); jungle.add(sp); return sp; });
  function dfAt(p, t) { dflies.forEach((sp, i) => { sp.visible = true; const a = t * (.5 + i * .13) + i * 2; sp.position.copy(p).add(V3(Math.cos(a) * (2 + i), 1.4 + Math.sin(t * 2 + i) * .5 + i * .3, Math.sin(a * 1.3) * (2 + i * .7))); sp.material.rotation = Math.sin(t * 40 + i) * .08; }); }

  // ---------- объёмные динозавры ----------
  const skinT = skinTextures(THREE);
  const herd = []; for (let i = 0; i < 12; i++) { const e = makeEdmonto(THREE, skinT, (rnd() - .5) * .04); const x = -60 + i * 9 + rnd() * 5, z = -88 - rnd() * 22; e.root.userData = { x, z, ph: rnd() * 6, sc: .8 + rnd() * .35 }; e.root.scale.setScalar(e.root.userData.sc); jungle.add(e.root); herd.push(e); }
  function herdAt(c, t) { herd.forEach(e => { const m = e.root, d = m.userData; m.visible = true; const x = d.x + t * 1.1; m.position.set(x, H(x, d.z) - .1, d.z); m.rotation.y = 0; e.update(t, t * 2.2 + d.ph); }); }
  // ---------- пролог: бедленды Монтаны, наши дни ----------
  const now = new THREE.Group(); scene.add(now); const NX = 3000;   // далеко от леса
  const bandTex = cv(512, 1024, (g, w, h) => {
    const bands = ['#c9a77c', '#b88f63', '#d8bf98', '#a77a52', '#c4a07a', '#8e7a6a', '#b59570', '#d0b48c'];
    let y = 0, k = 0; while (y < h) { const bh = 30 + rnd() * 70; g.fillStyle = bands[k++ % bands.length]; g.fillRect(0, y, w, bh); y += bh; }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(60,40,25,${rnd() * .15})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 20, 1 + rnd() * 3); }
  });
  bandTex.wrapS = bandTex.wrapT = THREE.RepeatWrapping;
  const butte = new THREE.MeshStandardMaterial({ map: bandTex, roughness: .95, flatShading: true });
  for (let i = 0; i < 26; i++) { const r = 30 + rnd() * 120, a = -Math.PI * .9 + rnd() * Math.PI * .8, h = 8 + rnd() * 22; const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .08 + rnd() * 4, r * .2 + 6, h, 7), butte); m.position.set(NX + Math.cos(a) * r, h / 2 - 1, Math.sin(a) * r); now.add(m); }
  const nGround = new THREE.Mesh(new THREE.PlaneGeometry(800, 800).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xb59a78, roughness: 1 })); nGround.position.set(NX, 0, 0); nGround.receiveShadow = true; now.add(nGround);
  // стена раскопа со слоем K-Pg
  const LINE_V = 1 - 1.35 / 4;   // доля высоты холста, где тонкий тёмный слой
  const wallTex = cv(1024, 1024, (g, w, h) => {
    const top = ['#7a6c60', '#8a7a6a', '#6e6258', '#857566'], bot = ['#caa57a', '#b98d60', '#d6b98e', '#a8805a', '#c19c74'];
    let y = 0, k = 0; while (y < h * LINE_V - 6) { const bh = 24 + rnd() * 50; g.fillStyle = top[k++ % top.length]; g.fillRect(0, y, w, Math.min(bh, h * LINE_V - 6 - y)); y += bh; }
    y = h * LINE_V + 6; k = 0; while (y < h) { const bh = 30 + rnd() * 60; g.fillStyle = bot[k++ % bot.length]; g.fillRect(0, y, w, bh); y += bh; }
    g.fillStyle = '#231816'; g.beginPath(); g.moveTo(0, h * LINE_V - 11); for (let x = 0; x <= w; x += 32) g.lineTo(x, h * LINE_V - 11 + Math.sin(x * .03) * 3); for (let x = w; x >= 0; x -= 32) g.lineTo(x, h * LINE_V + 11 + Math.sin(x * .05) * 3); g.fill();
    g.fillStyle = 'rgba(150,60,40,.6)'; g.fillRect(0, h * LINE_V - 1, w, 2);
    for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(40,25,15,${rnd() * .18})`; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 26, 1 + rnd() * 3); }
    // кость в нижних слоях
    g.fillStyle = '#efe2c4'; g.strokeStyle = '#5a4430'; g.lineWidth = 5; g.save(); g.translate(700, h * .86); g.scale(.4, 1); g.beginPath(); g.ellipse(0, 0, 120, 22, -.2, 0, 7); g.fill(); g.stroke(); g.beginPath(); g.arc(-110, 18, 26, 0, 7); g.arc(110, -18, 26, 0, 7); g.fill(); g.stroke(); g.restore();
  });
  const WALL = V3(NX, 0, -6);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(10, 4), new THREE.MeshStandardMaterial({ map: wallTex, roughness: .95 })); wall.position.copy(WALL).setY(2); wallTex.repeat.set(1, 1); wall.receiveShadow = true; now.add(wall);
  const LINE_Y = 4 * (1 - LINE_V);   // высота слоя над землёй
  const lineGlow = new THREE.Mesh(new THREE.PlaneGeometry(10, .1), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); lineGlow.position.copy(WALL).setY(LINE_Y).add(V3(0, 0, .02)); now.add(lineGlow);
  const tentMat = new THREE.MeshStandardMaterial({ color: 0xd26a2c, roughness: .8, side: THREE.DoubleSide });
  for (const [dx, dz, s] of [[-7, 6, 1], [-11, 9, .9], [8, 10, 1.1]]) { const tent = new THREE.Mesh(new THREE.ConeGeometry(1.6 * s, 1.8 * s, 4), tentMat); tent.position.set(NX + dx, .9 * s, dz); tent.rotation.y = .7; tent.castShadow = true; now.add(tent); }
  const grid = new THREE.Group(); now.add(grid);   // сетка раскопа: колышки и шнуры
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .4, 4), trunkMat); p.position.set(NX - 2 + i * 1.4, .2, -4 + j * 1.2); grid.add(p); }
  const boneM = new THREE.Mesh(new THREE.CapsuleGeometry(.12, 1.1, 4, 8), new THREE.MeshStandardMaterial({ color: 0xefe2c4, roughness: .7 })); boneM.rotation.z = Math.PI / 2 - .2; boneM.position.set(NX - .4, .08, -2.6); now.add(boneM);
  // дождь
  const rainGeo = new THREE.BufferGeometry(), rainP = new Float32Array(1800 * 6); rainGeo.setAttribute('position', new THREE.BufferAttribute(rainP, 3));
  const rain = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({ color: 0xaab8d0, transparent: true, opacity: .45, fog: false })); scene.add(rain);
  const rainSeed = Array.from({ length: 1800 }, () => [rnd() - .5, rnd() - .5, rnd(), rnd()]);
  function rainAt(c, t) { rain.visible = true; rainSeed.forEach(([a, b, h, s], i) => { const x = c.x + a * 16, z = c.z + b * 16, y = c.y + 6 - (((t * 9 + h * 12)) % 12); rainP.set([x, y, z, x - .05, y - .5 - s * .3, z], i * 6); }); rainGeo.attributes.position.needsUpdate = true; }

  // ---------- свет ----------
  const hemi = new THREE.HemisphereLight(0xcfe3ff, 0x4a5a2a, .8); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0d0, 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  { const sc = sun.shadow.camera; sc.left = -30; sc.right = 30; sc.top = 30; sc.bottom = -30; sc.near = 1; sc.far = 300; } sun.shadow.bias = -0.0005; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  const fill = new THREE.PointLight(0xffffff, 0, 8, 2); scene.add(fill);
  let SUND = V3(0, .2, -1).normalize();
  const PRESET = {
    dawn: { sd: [.5, .07, -1], zen: 0x4a70b8, hor: 0xf0b080, sc: 0xffa060, sun: 0xffb070, si: 2.8, hc: 0xd8e0ff, hg: 0x6a6a3a, hi: 1.0, fog: 0xc8b898, fd: .0028, stars: 0 },
    morn: { sd: [.35, .3, 1], zen: 0x4f86d0, hor: 0xf4c89a, sc: 0xffc080, sun: 0xffd2a0, si: 3.2, hc: 0xdce8ff, hg: 0x6a6a3a, hi: 1.0, fog: 0xbfc4a8, fd: .0045, stars: 0 },
    day: { sd: [.3, .75, -.6], zen: 0x2f6cc0, hor: 0x9cc4cc, sc: 0xfff0c8, sun: 0xfff2d8, si: 3.0, hc: 0xcfe4ff, hg: 0x4a5a22, hi: .75, fog: 0x8aa88a, fd: .003, stars: 0 },
    sunset: { sd: [-.7, .05, -1], zen: 0x3a4a8a, hor: 0xff9a5a, sc: 0xff7a3a, sun: 0xff9050, si: 2.4, hc: 0xb0a0d0, hg: 0x4a3a2a, hi: .6, fog: 0xc89a7a, fd: .005, stars: 0 },
    night: { sd: [.4, .45, -1], zen: 0x05081a, hor: 0x1a2440, sc: 0x8090c0, sun: 0x8fa8ff, si: .35, hc: 0x40507a, hg: 0x101808, hi: .25, fog: 0x0e1424, fd: .012, stars: 1 },
    badday: { sd: [.5, .6, .7], zen: 0x4a8ad8, hor: 0xe8e0d0, sc: 0xfff0d0, sun: 0xfff2dd, si: 3.4, hc: 0xdcefff, hg: 0x8a7050, hi: .9, fog: 0xe0d8c8, fd: .004, stars: 0 },
    storm: { sd: [.2, .4, 1], zen: 0x070a12, hor: 0x1a2030, sc: 0x404860, sun: 0x8090b0, si: .25, hc: 0x30384a, hg: 0x1a1510, hi: .3, fog: 0x101420, fd: .03, stars: 0 },
  };
  function light(name, at, k = 1) {
    const P = PRESET[name];
    SUND = V3(...P.sd).normalize(); skyU.sunDir.value = SUND; skyU.zen.value.set(P.zen); skyU.hor.value.set(P.hor); skyU.sunCol.value.set(P.sc); skyU.stars.value = P.stars;
    sun.color.set(P.sun); sun.intensity = P.si * k; hemi.color.set(P.hc); hemi.groundColor.set(P.hg); hemi.intensity = P.hi * k; FOG.color.set(P.fog); FOG.density = P.fd;
    sun.target.position.copy(at); sun.position.copy(at).addScaledVector(SUND, 120); SHY = Math.atan2(SUND.x, SUND.z);
  }

  // ---------- вырезки ----------
  let SHY = 0;
  const cutMat = tex => new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .03, roughness: 1, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: .3 });
  function shadowOf(tex, w, h) { const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 })); m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 }); return m; }
  const cuts = [];
  // 2.5D: мягкий свет слева-сверху, тень справа и снизу, блик по краю — плоский рисунок читается объёмным
  function volume(g, w, h) {
    g.save(); g.globalCompositeOperation = 'source-atop';
    const gx = g.createLinearGradient(w * .15, 0, w * .9, 0); gx.addColorStop(0, 'rgba(255,236,200,.16)'); gx.addColorStop(.45, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(15,20,35,.38)'); g.fillStyle = gx; g.fillRect(0, 0, w, h);
    const gy_ = g.createLinearGradient(0, h * .55, 0, h); gy_.addColorStop(0, 'rgba(0,0,0,0)'); gy_.addColorStop(1, 'rgba(10,12,8,.35)'); g.fillStyle = gy_; g.fillRect(0, 0, w, h);
    g.restore();
  }
  function cutout(cw, ch, w, h, drawFn) {
    const tex = cv(cw, ch); const geo = new THREE.PlaneGeometry(w, h); geo.translate(0, h / 2, 0);
    const m = new THREE.Mesh(geo, cutMat(tex)); m.renderOrder = 2; m.userData.shadow = shadowOf(tex, w, h); scene.add(m, m.userData.shadow);
    let key = null; m.userData.draw = (p) => { const k = JSON.stringify(p); if (k === key) return; key = k; const { c, g } = tex.userData; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); drawFn(g, p); if (m.userData.vol) volume(g, c.width, c.height); tex.needsUpdate = true; };
    cuts.push(m); return m;
  }
  const tema = cutout(600, 1400, .72, 1.68, drawTema); tema.userData.vol = 1;
  const dad = cutout(600, 1400, .8, 1.86, drawDad); dad.userData.vol = 1;
  // тираннозавр: рисованная марионетка (drex.js) на плоскости, всегда в профиль к камере
  const RXW = [-6.2, -.3, 6.8, 7.2], RXC = [4096, Math.round(4096 * 7.5 / 13)];
  const rexTex = cv(RXC[0], RXC[1]);
  const rex2 = new THREE.Group(), rexIn = new THREE.Group(); rex2.add(rexIn); scene.add(rex2);
  const rexM = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cutMat(rexTex)); rexM.material.emissiveIntensity = .18; rexM.renderOrder = 2; rexIn.add(rexM);
  const rexSh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }));
  rexSh.castShadow = true; rexSh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: rexTex, alphaTest: .5 }); rexIn.add(rexSh);
  rexIn.scale.set(RXW[2] - RXW[0], RXW[3] - RXW[1], 1);
  let rexKey = null;
  function rexAt(c, x, z, p, y0 = null) {   // вызывать после cam(): плоскость разворачивается к камере
    rex2.visible = true; const k = JSON.stringify(p);
    if (k !== rexKey) { rexKey = k; rexCanvas(rexTex.userData.g, RXC[0], RXC[1], RXW, p); rexTex.needsUpdate = true; }
    const cx = (RXW[0] + RXW[2]) / 2, cy = (RXW[1] + RXW[3]) / 2;
    rexIn.position.set(p.flip ? -cx : cx, cy, 0);
    const fw = new THREE.Vector3(); c.getWorldDirection(fw);   // плоскость параллельна экрану
    rex2.position.set(x, y0 ?? gy(x, z), z); rex2.rotation.set(0, Math.atan2(-fw.x, -fw.z), 0); rex2.updateMatrixWorld(true);
  }
  const rexW = (lx, ly, flip) => rex2.localToWorld(V3(flip ? -lx : lx, ly, 0));
  const hand = cutout(400, 400, .3, .3, (g, p) => { g.translate(200, 230); g.rotate(-.2); g.fillStyle = '#f2d2b4'; g.strokeStyle = '#120c0a'; g.lineWidth = 12; g.lineJoin = 'round';
    g.beginPath(); g.roundRect(-90, -40, 180, 170, 50); g.fill(); g.stroke(); for (let i = 0; i < 4; i++) { g.beginPath(); g.roundRect(-85 + i * 44, -150 + Math.abs(i - 1.5) * 18, 40, 130, 20); g.fill(); g.stroke(); } g.beginPath(); g.roundRect(-150, -10, 90, 40, 20); g.fill(); g.stroke(); });
  // белая вспышка перед камерой
  const white = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); white.renderOrder = 10; scene.add(white);
  const lids = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false, depthWrite: false, fog: false })); lids.renderOrder = 11; scene.add(lids);
  // телефон крупно (POV)
  const phTex = cv(512, 1000);
  function drawPhone(clock, k) { const { g } = phTex.userData; g.clearRect(0, 0, 512, 1000);
    g.fillStyle = '#0c0c10'; g.beginPath(); g.roundRect(6, 6, 500, 988, 70); g.fill(); g.fillStyle = `rgb(${30 + 30 * k},${40 + 40 * k},${70 + 60 * k})`; g.beginPath(); g.roundRect(26, 26, 460, 948, 56); g.fill();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '600 150px Osw, sans-serif'; g.fillText(clock, 256, 330); g.font = '600 40px Osw, sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText('суббота, 14 июня', 256, 395);
    g.fillStyle = 'rgba(255,90,80,.95)'; g.beginPath(); g.roundRect(96, 470, 320, 80, 40); g.fill(); g.fillStyle = '#fff'; g.font = '600 44px Osw, sans-serif'; g.fillText('НЕТ СЕТИ', 256, 526);
    g.font = '600 32px Osw, sans-serif'; g.fillStyle = 'rgba(255,255,255,.8)'; g.textAlign = 'left'; g.fillText('✕ SOS', 50, 80); g.textAlign = 'right'; g.fillText('9%', 440, 80); phTex.needsUpdate = true; }
  const phone = new THREE.Mesh(new THREE.PlaneGeometry(.075, .146), new THREE.MeshBasicMaterial({ map: phTex, transparent: true, fog: false })); scene.add(phone);
  const thumb = new THREE.Mesh(new THREE.CircleGeometry(.02, 16), new THREE.MeshBasicMaterial({ color: 0xd8b090, fog: false })); 

  // ---------- утилиты ----------
  const LN = n => TL.lines[n - 1];
  const wordT = (n, sub) => { const L = LN(n); const w = (L.words || []).find(w => w.w.toLowerCase().includes(sub)); return w ? w.t : L.start; };
  const PHQ = ph => { const qq = Math.PI / 4; return +((((Math.round(ph / qq) * qq) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)).toFixed(3); };
  const gy = (x, z) => H(x, z);
  function put(m, x, y, z, ry = null) { m.visible = true; m.position.set(x, y, z); m.userData.face = ry === null; m.rotation.set(0, ry ?? 0, 0); const s = m.userData.shadow; s.visible = true; s.position.copy(m.position); s.rotation.set(0, SHY, 0); }
  const putG = (m, x, z, dy = 0, ry = null) => put(m, x, gy(x, z) + dy, z, ry);
  function cam(c, p, look, fov = 42, roll = 0) { c.fov = fov; c.far = 4000; c.near = .02; c.updateProjectionMatrix(); c.up.set(0, 1, 0); c.position.set(...p); c.lookAt(...look); if (roll) c.rotateZ(roll); }
  function shake(t, a) { return [Math.sin(t * 37) * a, Math.sin(t * 29 + 1) * a]; }
  function frontOf(c, m, d) { m.position.copy(c.position); m.quaternion.copy(c.quaternion); m.translateZ(-d); }
  const hideAllHooks = [];
  function hideAll() { hideAllHooks.forEach(h => h()); cuts.forEach(m => { m.visible = m.userData.shadow.visible = false; }); herd.forEach(e => e.root.visible = false); rex2.visible = false; dflies.forEach(s => s.visible = false); rain.visible = false; white.material.opacity = 0; lids.material.opacity = 0; phone.visible = false; fill.intensity = 0; }
  function state(t, world) {
    hideAll(); jungle.visible = world !== 'now'; now.visible = world === 'now'; lineGlow.material.opacity = 0;
    fireAnim(t, 0); rays.visible = false; flies.visible = false;
    mist.forEach(sp => { sp.material.opacity = .2 + .06 * Math.sin(t * .3 + sp.userData.ph); });
  }
  const STEP = 1.15;   // период шага тираннозавра, с
  const tQuake = () => wordT(11, 'задрож');
  const beats = () => { const b = []; for (let k = 0; k < 40; k++) b.push(tQuake() - .25 + k * STEP); return b; };
  const quake = t => { let a = 0; for (const b of beats()) { const d = t - b; if (d >= 0 && d < .5) a = Math.max(a, Math.exp(-d * 9)); } return a; };

  // ---------- кадры ----------
  const S = {};
  const HERO = V3(0, gy(0, 0), 0);
  // 1. хук: Тёма на холме на рассвете, потом через плечо — долина и стадо
  S.open = (c, t, u) => {
    state(t); light('dawn', HERO); herdAt(c, t);
    const tw = wordT(1, 'следующ') - .1;
    if (t < tw) {
      tema.userData.draw({ view: 'front', eyes: 'dot', mouth: u > 1.5 && u < 4.5 ? 'talk' : 'line', rim: 'left' }); putG(tema, 0, 0);
      cam(c, [.35, HERO.y + 1.45, 2.3 - u * .08], [0, HERO.y + 1.32, 0], 40);
      return { focus: 2.3, aperture: .004, bloom: .4 };
    }
    const k = ease((t - tw) / 6);
    tema.userData.draw({ view: 'back' }); putG(tema, 0, 0);
    cam(c, [.9 - k * .6, HERO.y + 1.9 + k * 1.2, 3.0 + k * 1.5], [-6, -5, -130], 44);
    raysAt(V3(0, HERO.y, -30), SUND, .5);
    return { focus: 4, aperture: .0015, bloom: .5 };
  };
  // 2. пролог: папа на раскопе, день
  const NOW = V3(NX, 0, 0);
  S.dig = (c, t, u) => {
    state(t, 'now'); light('badday', NOW);
    dad.userData.draw({ pose: 'kneel', brush: 1 }); put(dad, NX - .9, 0, -2.2);
    tema.userData.draw({ view: 'front', eyes: 'dot', mouth: 'smile' }); put(tema, NX + 1.3, 0, -1.2);
    cam(c, [NX + .6, 1.4, 3.6 - u * .15], [NX + .1, .9, -2], 42);
    return { focus: 4.4, aperture: .002, bloom: .3 };
  };
  // 3. стена со слоем: палец папы на полоске, камера ведёт вниз и вверх
  S.line = (c, t, u) => {
    state(t, 'now'); light('badday', NOW);
    dad.userData.draw({ point: 1 }); put(dad, WALL.x + 1.15, .22, WALL.z + .35, 0);
    const tLow = wordT(3, 'ниже'), tHigh = wordT(3, 'выше');
    let ly = LINE_Y, dist = 2.6 - Math.min(u, 3) * .12, lx = WALL.x + .35;
    if (t >= tLow - .2 && t < tHigh - .2) ly = LINE_Y - ease((t - tLow + .2) / 1.0) * .7;
    else if (t >= tHigh - .2) ly = LINE_Y - .7 + ease((t - tHigh + .2) / 1.0) * 1.3;
    lineGlow.material.opacity = 0;
    cam(c, [lx + .25, ly + .15, WALL.z + dist + 1.2], [lx, ly, WALL.z], 46);
    return { focus: dist, aperture: .002, bloom: .4 };
  };
  // 4. гроза ночью: Тёма с фонарём у края, срывается
  S.storm = (c, t, u) => {
    state(t, 'now'); light('storm', NOW); rainAt(c.position, t);
    const bolt = [0.5, 1.7].some(b => u > b && u < b + .12) ? 1 : 0; hemi.intensity = .3 + bolt * 2.2; skyU.hor.value.set(bolt ? 0x8a9ac0 : 0x1a2030);
    const tf = wordT(4, 'сорвал'), fall = ease((t - tf) / .6);
    tema.userData.draw({ view: 'side', pose: fall > 0 ? 'fall' : 'walk', phase: PHQ(t * 5), torch: 1, eyes: fall > 0 ? 'wide' : 'dot', mouth: fall > 0 ? 'o' : 'line', wet: 1 });
    put(tema, NX - 1 + Math.min(u, tf - (t - u)) * .6, -fall * 2.2, 2.5);
    fill.position.set(NX, 1.4, 3.4); fill.intensity = 2.5;
    cam(c, [NX - .2, 1.2, 6.2], [NX - .4, .9 - fall * .8, 2.5], 44);
    return { focus: 3.7, aperture: .002, bloom: .5 };
  };
  // 5. рука на полоске — свечение — белое
  S.flash = (c, t, u) => {
    state(t, 'now'); light('storm', NOW); rainAt(c.position, t);
    const tw = wordT(5, 'бел'), k = clamp((t - LN(5).start) / Math.max(.5, tw - LN(5).start));
    put(hand, WALL.x + .05, LINE_Y - .16, WALL.z + .06, 0); hand.userData.draw({});
    lineGlow.material.opacity = k * 1.0; fill.position.set(WALL.x, LINE_Y, WALL.z + .6); fill.color.set(0xbfe6ff); fill.intensity = 1 + k * 6;
    cam(c, [WALL.x + .2, LINE_Y + .05, WALL.z + .75 - u * .05], [WALL.x + .05, LINE_Y, WALL.z], 42);
    frontOf(c, white, .1); white.material.opacity = clamp((t - tw + .1) / .35);
    return { focus: .7, aperture: .004, bloom: .9 + k };
  };
  // 6. пробуждение: белое тает, взгляд снизу на кроны, моргание
  S.wake = (c, t, u, n) => {
    state(t); light('day', HERO); hemi.intensity = 1.1;
    const P = V3(6, gy(6, -1), -1);
    cam(c, [P.x, P.y + .5, P.z], [P.x - 2, P.y + 7, P.z - 9], 58, .12 - u * .04);
    raysAt(V3(P.x - 2, P.y, P.z - 8), SUND, .9); frontOf(c, white, .1); white.material.opacity = 1 - clamp(u / 1.2);
    frontOf(c, lids, .11); const bl = [[.9, .2], [1.5, .15]].reduce((a, [b, d]) => Math.max(a, u > b && u < b + d ? 1 : 0), 0); lids.material.opacity = bl * .95;
    return { focus: 10, aperture: .001, bloom: .8 };
  };
  // 7. лес: Тёма маленький среди папоротников, лучи, стрекозы
  S.forest = (c, t, u) => {
    state(t); light('day', HERO);
    const P = V3(6, gy(6, -1), -1);
    tema.userData.draw({ view: 'front', eyes: 'wide', mouth: 'o', dirt: 1, rim: 'front' }); putG(tema, P.x, P.z);
    const k = ease(u / 6);
    cam(c, [P.x + .8 + k * 1.2, P.y + 1.3 + k * 2.4, P.z + 2.4 + k * 2.8], [P.x, P.y + 1.1 + k * 1.4, P.z], 46 + k * 8);
    raysAt(P, SUND, .7); dfAt(P, t);
    return { focus: 2.6 + k * 3, aperture: .002, bloom: .45 };
  };
  // 8. телефон: «нет сети», часы; солнце садится
  S.phone = (c, t, u) => {
    state(t); light('sunset', HERO);
    const P = V3(0, HERO.y, 0), ts = wordT(8, 'солнц') - .2, k = ease((t - ts) / 1.2);
    cam(c, [P.x, P.y + 1.5, P.z + 1], [P.x - 8, P.y + 1.2 - (1 - k) * 2.5, P.z - 12], 46);
    phone.visible = true; frontOf(c, phone, .3); phone.translateY(-.04 - k * .1); phone.translateX(.015); phone.rotateX(-.15);
    const mm = 41 + Math.floor((t - LN(8).start) * .2); drawPhone('19:' + mm, 1);
    raysAt(V3(-6, P.y, -10), SUND, .4);
    return { focus: k > .5 ? 30 : .3, aperture: .004, bloom: .7 };
  };
  // 9. факт: сутки 23,5 ч — закат над долиной, время ускорено
  S.fact1 = (c, t, u) => {
    state(t); light('sunset', HERO); herdAt(c, t);
    const k = clamp(u / 9.5); SUND = V3(-.7, .05 - k * .1, -1).normalize(); skyU.sunDir.value = SUND; sun.intensity = 2.4 * (1 - k * .8);
    skyU.zen.value.lerpColors(new THREE.Color(0x3a4a8a), new THREE.Color(0x0a1030), k); skyU.stars.value = k * .8;
    tema.userData.draw({ view: 'back' }); putG(tema, 0, 0);
    cam(c, [.9, HERO.y + 2.0, 4.6], [-8, HERO.y - 2, -60], 46);
    return { focus: 4.6, aperture: .0012, bloom: .6 };
  };
  // 10. ночь у костра
  S.fire = (c, t, u) => {
    state(t); light('night', FIRE); fireAnim(t, 1); fliesAt(FIRE, t, 1);
    const tw = wordT(10, 'провал') - .15;
    tema.userData.draw({ pose: 'sit', eyes: t > tw ? 'wide' : 'dot', mouth: t > tw ? 'o' : 'line', dirt: 1 }); putG(tema, FIRE.x - .95, FIRE.z - .5);
    const zoom = ease((t - tw) / 1.5);
    cam(c, [FIRE.x - .5 - zoom * .3, FIRE.y + 1.0, FIRE.z + 2.1 - zoom * 1.1], [FIRE.x - .75 - zoom * .2, FIRE.y + .75, FIRE.z - .5], 46 - zoom * 8);
    return { focus: 2.6 - zoom * 1.2, aperture: .004, bloom: .55 };
  };
  // 11. лужа дрожит
  S.puddle = (c, t, u) => {
    state(t); light('dawn', PUD); drawPuddle(t, beats());
    const [sx, sy] = shake(t, quake(t) * .01);
    cam(c, [PUD.x + .2 + sx, PUD.y + .55 + sy, PUD.z + 1.2], [PUD.x, PUD.y, PUD.z], 44);
    return { focus: 1.3, aperture: .005, bloom: .5 };
  };
  // 12. тираннозавр: нога в упор → весь профиль над Тёмой → голова, глаз на нас
  const RV = 2.1 / 1.15;                       // скорость: шаг 2.1 м за период STEP — стоящая нога не скользит
  const rexPh = t => ((t - tQuake() + .25) / STEP) * Math.PI;
  const ZR = -34;                              // тропа вдоль x (коридор), идёт к -x
  const rexX = t => { const t0 = LN(12).start; return 44.5 - RV * (t - t0); };
  S.rex = (c, t, u) => {
    state(t); light('morn', V3(28, 0, ZR));
    const L = LN(12), tB = wordT(12, 'двенадц') - .1, tC = wordT(12, 'шёл') - .35;
    const [sx, sy] = shake(t, quake(t) * .02);
    const x = rexX(t), ph = rexPh(t);
    if (t < tB) {   // нога в упор, камера у земли
      const xc = rexX(L.start + .67) - 1.6, cy = gy(xc, ZR + 5.2);
      cam(c, [xc - .5 + sx, cy + .4 + sy, ZR + 6.6], [xc - 1.5, cy + 2.6, ZR], 70);
      rexAt(c, x, ZR, { t, ph, walk: 1, flip: 1 });
      return { focus: 5.2, aperture: .0012, bloom: .4 };
    }
    if (t < tC) {   // общий план: весь зверь, Тёма спиной на переднем плане
      const xm = rexX((tB + tC) / 2) - .3, T = V3(xm + 1.4, 0, ZR + 17);
      tema.userData.draw({ view: 'back' }); putG(tema, T.x, T.z);
      const C = V3(xm + 2.2, 0, ZR + 21.5); C.y = gy(C.x, C.z);
      cam(c, [C.x + sx, C.y + 1.5 + sy, C.z], [xm - .4, gy(xm, ZR) + 4.3, ZR], 50);
      rexAt(c, x, ZR, { t, ph, walk: 1, flip: 1, look: .4 });
      return { focus: 21, aperture: .0008, bloom: .45 };
    }
    // голова: опускается, глаз поворачивается к нам, пасть приоткрывается
    const k = ease((t - tC) / 1.1);
    const p = { t, ph, walk: 1, flip: 1, neck: .35 * k, look: k, jaw: .05 + .3 * k, headTilt: .08 * k };
    const hp = rexHeadPos(p), hx = x - hp[0] + .65, hy = gy(x, ZR) + hp[1] + .25;
    cam(c, [hx - .3 + sx, hy - 1.1 + sy, ZR + 6.4], [hx, hy, ZR], 46);
    rexAt(c, x, ZR, p);
    return { focus: 6.2, aperture: .0012, bloom: .45 };
  };
  // 13. бег к бревну → ноги проходят в упор → морда нюхает в щели под бревном
  S.log = (c, t, u) => {
    state(t); light('morn', LOG);
    const L = LN(13), tCrawl = L.start + 2.6, tSniff = wordT(13, 'нужно') - .6;
    const [sx, sy] = shake(t, quake(t) * .012);
    if (t < tCrawl) {   // сверху из-за бревна: Тёма бежит к нам, за ним — тираннозавр
      const k = clamp((t - L.start) / 2.6), x = LOG.x + 4.5 - k * 4.5, tz = LOG.z - 2.2 - (1 - k) * 4;
      const C = V3(LOG.x + 1.6, 0, LOG.z + 3.2); C.y = LOG.y + 6.2;
      cam(c, [C.x + sx, C.y + sy, C.z], [LOG.x + 2.4, LOG.y + 1.4, LOG.z - 9], 56);
      tema.userData.draw({ view: 'side', pose: 'run', phase: PHQ(t * 9), eyes: 'wide', mouth: 'o' });
      putG(tema, x, tz, 0, Math.atan2(c.position.x - x, c.position.z - tz) + Math.PI);
      rexAt(c, LOG.x + 9.5 - RV * (t - L.start), LOG.z - 10.5, { t, ph: rexPh(t), walk: 1, flip: 1, look: .3 });
      return { focus: 8, aperture: .0012, bloom: .45 };
    }
    const TX = LOG.x - 1, tg = gy(TX, LOG.z - .1);
    tema.userData.draw({ pose: 'crouch', eyes: 'wide', mouth: 'tight', dirt: 1 }); put(tema, TX, tg, LOG.z - .1);
    if (t < tSniff) {   // ноги проходят на переднем плане, Тёма под бревном в глубине
      const C = V3(TX + .4, 0, LOG.z + 10); C.y = gy(C.x, C.z);
      cam(c, [C.x + sx, C.y + .9 + sy, C.z], [TX, tg + 1.6, LOG.z], 44);
      rexAt(c, TX + 5.6 - RV * (t - tCrawl), LOG.z + 5, { t, ph: rexPh(t), walk: 1, flip: 1 });
      fill.position.set(TX, tg + 1, LOG.z + 1.5); fill.intensity = 1.2;
      return { focus: 10, aperture: .001, bloom: .35 };
    }
    // морда опускается за бревном и появляется в щели рядом с Тёмой
    const sn = ease((t - tSniff) / 1.5), sniffK = Math.max(0, Math.sin((t - tSniff) * 8.4)) * .05;
    const p = { t, walk: 0, bow: sn, neck: 1.3 * sn, jaw: .06 + sniffK, look: -.6 * sn, blink: 0, headTilt: .32 * sn };
    const hp = rexHeadPos(p), target = TX + .95;
    cam(c, [TX + 1.05 + sx, tg + .55 + sy, LOG.z - 6.2], [TX + 1.05, tg + 3.0, LOG.z], 50);
    rexAt(c, target + hp[0], LOG.z + 1.35, p, tg - .22);
    fill.position.set(TX + 1.1, tg + .8, LOG.z + .1); fill.intensity = 2.4;
    return { focus: 4.2, aperture: .0015, bloom: .35 };
  };
  // 14. телефон вибрирует под бревном
  S.buzz = (c, t, u) => {
    state(t); light('dawn', LOG); sun.intensity *= .6;
    const LX = LOG.x - 1, b = u < .5 ? Math.sin(u * 90) * .008 : 0, gy0 = gy(LX, LOG.z - .1);
    tema.userData.draw({ pose: 'crouch', eyes: 'wide', mouth: 'o', phone: 1, dirt: 1 }); put(tema, LX + b, gy0, LOG.z - .1);
    fill.position.set(LX, gy0 + .6, LOG.z - .9); fill.color.set(0xaaccff); fill.intensity = 1.5;
    cam(c, [LX + .15, gy0 + .85, LOG.z - 1.7 + u * .06], [LX, gy0 + .7, LOG.z], 42);
    return { focus: 1.5, aperture: .003, bloom: .45 };
  };
  // фон выбора: рассвет, Тёма на холме с телефоном, стадо
  S.choicebg = (c, t, u) => {
    state(t); light('dawn', HERO); herdAt(c, t);
    tema.userData.draw({ view: 'back' }); putG(tema, 0, 0);
    cam(c, [2.2, HERO.y + 2.4, 5], [-4, HERO.y - 2, -60], 48);
    raysAt(V3(0, HERO.y, -30), SUND, .5);
    return { focus: 6, aperture: .001, bloom: .7 };
  };

  // ================= СЕРИЯ 2: долина у реки — стадо трицератопсов, песок, след кроссовка =================
  if (TL.number === 2) {
    const VX = -3000;
    const VAL = new THREE.Group(); scene.add(VAL); VAL.visible = false;
    const sst = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
    const RZ = -40, rc = x => RZ + 2.5 * Math.sin(x * .05);          // ось реки (локально)
    const rd = (x, z) => Math.abs(z - rc(x));
    const HV = (x, z) => { x -= VX; const d = rd(x, z);
      return .5 * Math.sin(x * .03) * Math.cos(z * .04) + .25 * Math.sin(x * .11 + z * .07) + 2.2 * clamp((z - 8) / 30)
        - 1.5 * (1 - sst(5, 13, d)) + (z < RZ - 12 ? (RZ - 12 - z) * .07 : 0); };
    const WY = -.55;
    const EDGE = x => { for (let d = 5; d < 16; d += .05) if (HV(VX + x, rc(x) + d) > WY + .12) return d; return 12; };   // кромка воды, м от оси
    // земля: трава → песок → мокрый песок
    const detail = cv(512, 512, (g, w, h) => { g.fillStyle = '#d8d8d0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4000; i++) { const v = 150 + rnd() * 105; g.fillStyle = `rgba(${v},${v},${v - 10},${.2 + rnd() * .3})`; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 8, 1 + rnd() * 4, rnd() * 6, 0, 7); g.fill(); } });
    detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.repeat.set(70, 70);
    const vg = new THREE.PlaneGeometry(320, 240, 220, 170); vg.rotateX(-Math.PI / 2); vg.translate(VX, 0, -20);
    { const p = vg.attributes.position, cols = []; const cG = new THREE.Color(0x8a9a4a), cS = new THREE.Color(0xe2cfa2), cW = new THREE.Color(0xa58f6c), cc = new THREE.Color();
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = HV(x, z); p.setY(i, y); const d = rd(x - VX, z);
        cc.copy(cG).lerp(cS, 1 - sst(9, 12.5, d)).lerp(cW, 1 - sst(6.3, 8.2, d)); cc.offsetHSL(0, 0, (Math.sin(x * .7) * Math.cos(z * .9)) * .02); cols.push(cc.r, cc.g, cc.b); }
      vg.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); vg.computeVertexNormals(); }
    const vground = new THREE.Mesh(vg, new THREE.MeshToonMaterial({ map: detail, vertexColors: true, gradientMap: GM })); vground.receiveShadow = true; VAL.add(vground);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(320, 60).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x5e8e9a, roughness: .08, metalness: .45, transparent: true, opacity: .9 }));
    water.position.set(VX, WY, RZ); VAL.add(water);
    const glint = cv(256, 256, g => { for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,255,255,${.15 + rnd() * .35})`; g.lineWidth = 1 + rnd() * 2; const x = rnd() * 256, y = rnd() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10 + rnd() * 30, y); g.stroke(); } });
    glint.wrapS = glint.wrapT = THREE.RepeatWrapping; glint.repeat.set(30, 6);
    const ripple = new THREE.Mesh(new THREE.PlaneGeometry(320, 60).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glint, transparent: true, opacity: .35, depthWrite: false, blending: THREE.AdditiveBlending }));
    ripple.position.set(VX, WY + .01, RZ); VAL.add(ripple);
    // растения: папоротники и пальмы по краю луга, хвойные стеной за лугом и за рекой
    const inMeadow = (x, z) => (z < 2 && z > RZ + 12) && Math.abs(x) < 60;
    const vf = new THREE.InstancedMesh(clump(5, 1.6, 1.4, .55), plantMat(fernTex), 2600); vf.castShadow = vf.receiveShadow = true;
    scatter(vf, 2600, () => { const x = (rnd() - .5) * 220, z = -100 + rnd() * 140; const d = rd(x, z); if (d < 12.5 || (x > -20 && x < -2 && z > RZ && d < 18)) return null;
      let s = .7 + rnd() * 1.3; if (inMeadow(x, z)) { if (rnd() < .93) return null; s = .5 + rnd() * .5; }
      if (z > 2 && z < 7 && Math.abs(x) < 8) s *= .6;
      m4.compose(V3(VX + x, HV(VX + x, z) - .05, z), q.setFromEuler(e.set(0, rnd() * 6, 0)), V3(s, s * (.8 + rnd() * .5), s)); return { m: m4, c: col.setHSL(.24 + rnd() * .06, .5, .45 + rnd() * .25) }; });
    VAL.add(vf);
    const vpt = new THREE.InstancedMesh(palmTr.geometry, trunkMat, 160), vpp = new THREE.InstancedMesh(palmTop.geometry, plantMat(fanTex), 160); vpt.castShadow = vpp.castShadow = true;
    const vtops = [];
    scatter(vpt, 160, () => { const x = (rnd() - .5) * 220, z = -100 + rnd() * 140; if (rd(x, z) < 13 || (x > -22 && x < 0 && z > RZ && rd(x, z) < 20) || inMeadow(x, z) || (z > -2 && z < 12 && Math.abs(x) < 6)) return null;
      const hgt = 3 + rnd() * 6, y0 = HV(VX + x, z); m4.compose(V3(VX + x, y0, z), q.setFromEuler(e.set((rnd() - .5) * .12, 0, (rnd() - .5) * .12)), V3(1, hgt, 1)); vtops.push([VX + x, y0 + hgt, z, .8 + rnd() * .6]); return { m: m4 }; });
    vpp.count = vtops.length; vtops.forEach(([x, y, z, s], i) => { m4.compose(V3(x, y - .2, z), q.setFromEuler(e.set(0, rnd() * 6, 0)), V3(s, s, s)); vpp.setMatrixAt(i, m4); vpp.setColorAt(i, col.setHSL(.25 + rnd() * .05, .45, .55)); });
    VAL.add(vpt, vpp);
    const vct = new THREE.InstancedMesh(conTr.geometry, conTr.material, 220), vcc = new THREE.InstancedMesh(coneGeo, cones.material, 880); vct.castShadow = vcc.castShadow = true; let vci = 0;
    scatter(vct, 220, () => { const x = (rnd() - .5) * 300, z = -150 + rnd() * 190; if (rd(x, z) < 18 || (z < 10 && z > RZ + 14 && Math.abs(x) < 90)) return null;
      const hgt = 14 + rnd() * 20, y0 = HV(VX + x, z); m4.compose(V3(VX + x, y0, z), q.identity(), V3(1, hgt, 1));
      for (let k = 0; k < 4; k++) { const ch = hgt * (.36 - k * .05), cw = hgt * (.2 - k * .035), cy = y0 + hgt * (.3 + k * .17); vcc.setMatrixAt(vci, new THREE.Matrix4().compose(V3(VX + x, cy, z), q.setFromEuler(e.set(0, rnd() * 6, 0)), V3(cw, ch, cw))); vcc.setColorAt(vci, col.setHSL(.27 + rnd() * .05, .35 + rnd() * .15, .2 + rnd() * .1)); vci++; }
      return { m: m4 }; });
    vcc.count = vci; VAL.add(vct, vcc);
    for (const im of [vct, vcc, vpt]) { const o = new THREE.InstancedMesh(im.geometry, inkMat(THREE, im === vcc ? .02 : .05), im.count); o.instanceMatrix = im.instanceMatrix; o.count = im.count; VAL.add(o); }
    const vmist = []; for (let i = 0; i < 18; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: .3 })); const x = (rnd() - .5) * 240, z = -130 + rnd() * 60; sp.position.set(VX + x, HV(VX + x, z) + 2 + rnd() * 3, z); sp.scale.set(40 + rnd() * 30, 8 + rnd() * 5, 1); VAL.add(sp); vmist.push(sp); }
    // пыль из-под ног стада
    const dust = []; for (let i = 0; i < 24; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, color: 0xd8c09a, transparent: true, depthWrite: false, opacity: 0 })); VAL.add(sp); dust.push(sp); }
    // ---------- следы на песке ----------
    const printTex = cv(256, 256, g => { g.translate(128, 140); g.fillStyle = 'rgba(70,52,34,.55)'; g.beginPath(); g.ellipse(0, 10, 70, 58, 0, 0, 7); g.fill();
      for (let i = 0; i < 3; i++) { const a = -.7 + i * .7; g.beginPath(); g.ellipse(Math.sin(a) * 78, -Math.cos(a) * 70, 20, 26, a, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(255,240,210,.35)'; g.lineWidth = 6; g.beginPath(); g.ellipse(0, 10, 74, 62, 0, 3.6, 6); g.stroke(); });
    const shoeTex = cv(256, 640, g => {   // подошва 42-го: протектор «ёлочкой»
      g.translate(128, 320); const sole = new Path2D(); sole.moveTo(0, -300); sole.bezierCurveTo(95, -300, 110, -120, 92, 0); sole.bezierCurveTo(80, 90, 60, 130, 62, 200); sole.bezierCurveTo(64, 290, -64, 300, -66, 200); sole.bezierCurveTo(-68, 120, -98, 40, -96, -60); sole.bezierCurveTo(-94, -240, -70, -300, 0, -300);
      g.fillStyle = 'rgba(62,46,30,.6)'; g.fill(sole); g.save(); g.clip(sole); g.strokeStyle = 'rgba(230,214,180,.55)'; g.lineWidth = 9;
      for (let y = -290; y < 300; y += 26) { g.beginPath(); g.moveTo(-110, y + 18); g.lineTo(0, y); g.lineTo(110, y + 18); g.stroke(); }
      g.fillStyle = 'rgba(62,46,30,.55)'; g.beginPath(); g.ellipse(0, 210, 46, 60, 0, 0, 7); g.fill(); g.restore();
      g.strokeStyle = 'rgba(255,244,220,.45)'; g.lineWidth = 7; g.stroke(sole); });
    const decalMat = tex => new THREE.MeshToonMaterial({ map: tex, transparent: true, depthWrite: false, gradientMap: GM, polygonOffset: true, polygonOffsetFactor: -2 });
    const tp = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), decalMat(printTex), 120);
    let tpi = 0; const BANK = z => rc(0) + 7.6;
    for (let k = 0; k < 6; k++) for (let i = 0; i < 18 && tpi < 120; i++) {   // шесть цепочек следов к воде и вдоль берега
      const x = -14 + k * 3.2 + i * 1.05 + (i % 2) * .3, z = rc(x) + EDGE(x) + 1.4 - k * .25 + (i % 2 ? .45 : -.45) - Math.max(0, 6 - i) * .55, sc = (i % 2 ? .62 : .5) * (k === 4 ? .45 : 1);
      m4.compose(V3(VX + x, HV(VX + x, z) + .012, z), q.setFromEuler(e.set(0, -Math.PI / 2 + (rnd() - .5) * .3, 0)), V3(sc, 1, sc)); tp.setMatrixAt(tpi++, m4); }
    tp.count = tpi; VAL.add(tp);
    const SHOE = [];   // цепочка кроссовок: из воды вдоль берега — в сторону болота (+x)
    for (let i = 0; i < 9; i++) SHOE.push([4.2 + i * .78, (i % 2 ? .14 : -.14), i]);
    const sp4 = new THREE.InstancedMesh(new THREE.PlaneGeometry(.12, .3).rotateX(-Math.PI / 2), decalMat(shoeTex), SHOE.length);
    SHOE.forEach(([x, dz], i) => { const z = rc(x) + EDGE(x) + .7 + dz; m4.compose(V3(VX + x, HV(VX + x, z) + .014, z), q.setFromEuler(e.set(0, -Math.PI / 2 + .08 * (i % 2 ? 1 : -1), 0)), V3(1, 1, 1)); sp4.setMatrixAt(i, m4); });
    VAL.add(sp4);
    const PR = (() => { const [x, dz] = SHOE[2]; const z = rc(x) + EDGE(x) + .7 + dz; return V3(VX + x, HV(VX + x, z), z); })();   // «тот самый» отпечаток
    // кроссовки Тёмы сверху (для крупного плана)
    const feetTex = cv(512, 512, g => { for (const s of [-1, 1]) { g.save(); g.translate(256 + s * 70, 270); g.rotate(s * .08);
      g.beginPath(); g.ellipse(0, 0, 52, 150, 0, 0, 7); g.fillStyle = '#e8e2d6'; g.fill(); g.lineWidth = 9; g.strokeStyle = '#15110c'; g.stroke();
      g.beginPath(); g.ellipse(0, -40, 40, 90, 0, 0, 7); g.fillStyle = '#c0472f'; g.fill(); g.stroke(); g.strokeStyle = '#f4f0e8'; g.lineWidth = 6; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-22, -60 + k * 22); g.lineTo(22, -60 + k * 22); g.stroke(); }
      g.fillStyle = '#3c5a8a'; g.fillRect(-46, 120, 92, 140); g.restore(); } });
    const feet = new THREE.Mesh(new THREE.PlaneGeometry(.62, .62).rotateX(-Math.PI / 2), new THREE.MeshToonMaterial({ map: feetTex, transparent: true, alphaTest: .05, gradientMap: GM })); VAL.add(feet);
    // ---------- трицератопсы: рисованные марионетки на плоскостях ----------
    const TWA = [-4.8, -.2, 4.3, 4.6], TWC = [-2.0, -.1, 2.2, 1.9];
    function trike(cw, calf) {
      const W = calf ? TWC : TWA, ch = Math.round(cw * (W[3] - W[1]) / (W[2] - W[0]));
      const tex = cv(cw, ch), grp = new THREE.Group(), inn = new THREE.Group(); grp.add(inn); VAL.add(grp);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), cutMat(tex)); m.material.emissiveIntensity = .2; m.renderOrder = 2; inn.add(m);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true, opacity: 0 }));
      sh.castShadow = true; sh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 }); inn.add(sh);
      inn.scale.set(W[2] - W[0], W[3] - W[1], 1);
      let key = null;
      return { grp, W, at(c, x, z, p, y0 = null) {
        grp.visible = true; const pp = Object.assign({}, p, { calf: calf ? 1 : 0 }); if (pp.ph !== undefined) pp.ph = PHQ(pp.ph * 2) / 2;
        const k = JSON.stringify(pp); if (k !== key) { key = k; trikeCanvas(tex.userData.g, cw, ch, W, pp); tex.needsUpdate = true; }
        const cx = (W[0] + W[2]) / 2, cy = (W[1] + W[3]) / 2; inn.position.set(p.flip ? -cx : cx, cy, 0);
        const fw = new THREE.Vector3(); c.getWorldDirection(fw);
        grp.position.set(x, y0 ?? HV(x, z), z); grp.rotation.set(0, Math.atan2(-fw.x, -fw.z), 0); } };
    }
    const AD = [0, 1, 2, 3, 4, 5].map(i => trike(i < 2 ? 2048 : 1024, false)), CF = [0, 1, 2].map(i => trike(i === 0 ? 1536 : 768, true));
    const allT = [...AD, ...CF];
    const TOM = 2 * Math.PI / 1.6, TV = .84 * TOM / Math.PI;   // фаза/с и скорость (ступня не скользит)
    const MZ = -17;   // середина луга
    // стадо идёт по лугу в +x
    const HERD = [[-6, MZ - 2], [-13, MZ + 3], [-20, MZ - 4], [-27, MZ + 1], [-34, MZ - 3], [-3, MZ - 8]], CALVES = [[-10.5, MZ + 4.6, 1], [-24, MZ + 2.8, 3], [-31, MZ - 1, 4]];
    const T8 = () => LN(8).start;
    function herdWalk(c, t, opt = {}) {
      const dt = t - T8() + (opt.off || 0);
      HERD.forEach(([x, z], i) => AD[i].at(c, VX + x + dt * TV, z, { ph: dt * TOM + i * 1.3, seed: i, blink: ((t + i) % 4) < .15 ? 1 : 0, head: opt.head?.[i] ?? Math.sin(t * .7 + i) * .1 }));
      CALVES.forEach(([x, z, mom], i) => CF[i].at(c, VX + x + dt * TV, z, { ph: dt * TOM * 1.25 + i, seed: i, blink: ((t * 1.3 + i) % 3) < .12 ? 1 : 0, head: Math.sin(t * 1.3 + i) * .15 }));
      dust.forEach((sp, i) => { const a = HERD[i % HERD.length], x = VX + a[0] + dt * TV - 1.5 - (i % 3) * 1.6, z = a[1] + .3; sp.position.set(x, HV(x, z) + .4 + (i % 3) * .2, z); sp.scale.set(4 + (i % 4), 1.6, 1); sp.material.opacity = .22; });
    }
    const TEMA_EDGE = V3(VX + 1.5, 0, 6.5); TEMA_EDGE.y = HV(TEMA_EDGE.x, TEMA_EDGE.z);
    function st2(t, preset, at) {
      state(t, 'val'); jungle.visible = false; now.visible = false; VAL.visible = true; light(preset, at);
      allT.forEach(o => o.grp.visible = false); dust.forEach(sp => sp.material.opacity = 0); feet.visible = false;
      ripple.material.map.offset.set(t * .02, Math.sin(t * .3) * .01);
    }
    hideAllHooks.push(() => { VAL.visible = false; });
    const S2 = {};
    // 1. утро на краю леса: Тёма сидит, печатает папе
    S2.type = (c, t, u) => {
      const P = TEMA_EDGE; st2(t, 'morn', P);
      tema.userData.draw({ pose: 'sit', eyes: 'dot', mouth: 'line', phone: 1, dirt: 1, rim: 'left' }); put(tema, P.x, P.y, P.z);
      cam(c, [P.x + .35, P.y + 1.0, P.z + 1.9 - u * .08], [P.x, P.y + .78, P.z], 40);
      fill.position.set(P.x + .3, P.y + .9, P.z + 1.2); fill.color.set(0xaaccff); fill.intensity = .35;
      return { focus: 2.3, aperture: .003, bloom: .45 };
    };
    // 7. телефон выключен — Тёма уходит к лугу
    S2.off = (c, t, u) => {
      const P = TEMA_EDGE; st2(t, 'morn', P); const k = ease(u / 4), x = P.x - .3, z = P.z - .4 - k * 3.2;
      tema.userData.draw({ view: u < .9 ? 'front' : 'back', pose: u < .9 ? 'stand' : 'walk', phase: PHQ(t * 5) }); put(tema, x, HV(x, z), z);
      cam(c, [P.x + .6, P.y + 1.55, P.z + 2.6], [x - .3, P.y + .9, z - 6], 46);
      return { focus: 3, aperture: .002, bloom: .5 };
    };
    // 8. стадо на лугу, Тёма за папоротником
    S2.herd = (c, t, u) => {
      const P = V3(VX - 2, 0, 1.2); P.y = HV(P.x, P.z); st2(t, 'day', V3(VX - 10, 0, MZ)); herdWalk(c, t);
      tema.userData.draw({ view: 'back' }); put(tema, P.x, P.y - .45, P.z);
      const [sx, sy] = shake(t, .006);
      cam(c, [P.x + .9 + sx, P.y + 1.7 + sy, P.z + 2.6 - u * .2], [VX - 12, -1.6, MZ - 3], 46);
      return { focus: 15, aperture: .0012, bloom: .45 };
    };
    // 9. детёныш с рогами назад — телевик
    S2.calves = (c, t, u) => {
      st2(t, 'day', V3(VX - 10, 0, MZ)); herdWalk(c, t); AD[1].grp.visible = false;
      const dt = t - T8(), cx = VX + CALVES[0][0] + dt * TV, cz = CALVES[0][1];
      cam(c, [cx + .5, HV(cx, cz) + 1.0, cz + 4.8], [cx + .9, HV(cx, cz) + .95, cz], 30);
      return { focus: 3.6, aperture: .003, bloom: .4 };
    };
    // 10. взрослый поднимает голову, фыркает в сторону Тёмы
    const GA = V3(VX + 6, 0, -7);
    S2.guard = (c, t, u) => {
      st2(t, 'day', GA); herdWalk(c, t, { off: 6 });
      const L = LN(10), tu = L.start + .4, tw = wordT(10, 'бьют'), up = ease((t - tu) / .8), sn = t > tw ? Math.exp(-(t - tw) * 2.5) : 0;
      AD[0].at(c, GA.x, GA.z, { walk: 0, ph: 0, seed: 0, head: lerp(-.5, .55, up) + sn * .1, jaw: sn * .6, snort: sn, flip: 1, look: -1, blink: 0 });
      const P = V3(GA.x - 6.5, 0, GA.z + 4); P.y = HV(P.x, P.z);
      tema.userData.draw({ view: 'back' }); put(tema, P.x, P.y - .4, P.z);
      const [sx, sy] = shake(t, sn * .02);
      cam(c, [P.x - .5 + sx, P.y + 1.15 + sy, P.z + 2.8], [GA.x - 3.0, HV(GA.x, GA.z) + 2.0, GA.z], 47 - u * .6);
      dust.slice(0, 4).forEach((sp, i) => { sp.position.set(GA.x - 3 - i * .7, HV(GA.x, GA.z) + 2.2 + i * .1, GA.z + .2); sp.scale.set(1 + sn * 2 + i * .4, .6 + sn, 1); sp.material.opacity = .4 * sn; });
      return { focus: 7, aperture: .002, bloom: .45 };
    };
    // 11. река: стадо пьёт, Тёма пьёт с ладоней
    const RB = x => rc(x) + EDGE(x);   // кромка воды
    S2.river = (c, t, u) => {
      st2(t, 'day', V3(VX, 0, RZ + 8));
      [[2, 0, 4.0], [9, 1, 4.6], [16, 2, 4.2], [24, 3, 5]].forEach(([x, s, dz], i) => AD[i].at(c, VX + x, RB(x) + dz, { walk: 0, ph: 0, seed: s, head: -1, blink: 0, flip: 1 }));
      CF[0].at(c, VX + 5.5, RB(5.5) + 1.8, { walk: 0, ph: 0, head: -1, flip: 1 });
      const P = V3(VX - 4, 0, RB(-4) + .5); P.y = HV(P.x, P.z);
      tema.userData.draw({ pose: 'crouch', eyes: 'shut', mouth: 'o', dirt: 1 }); put(tema, P.x, P.y, P.z);
      cam(c, [P.x - 7, P.y + 1.5, P.z + .5 - u * .1], [P.x + 8, WY + 1.0, RB(4) + .4], 44);
      return { focus: 6.5, aperture: .0015, bloom: .5 };
    };
    // 12. мокрый песок: следы стада … и чужой след
    S2.sand = (c, t, u) => {
      st2(t, 'day', PR);
      const k = ease(u / 3.1), x = lerp(PR.x - 5, PR.x - .6, k), z = PR.z + .4;
      cam(c, [x, PR.y + .55, z + .9], [x + 1.6, PR.y, z - .35], 44);
      return { focus: 1.6, aperture: .004, bloom: .4 };
    };
    // 13. отпечаток кроссовка рядом с ногами Тёмы — сверху
    S2.print = (c, t, u) => {
      st2(t, 'day', PR);
      feet.visible = true; feet.position.set(PR.x - .42, PR.y + .02, PR.z + .1); feet.rotation.set(0, -Math.PI / 2 + .1, 0);
      cam(c, [PR.x - .12, PR.y + 1.25 - u * .06, PR.z + .02], [PR.x - .12, PR.y, PR.z], 40);
      c.up.set(1, 0, 0); c.lookAt(PR.x - .12, PR.y, PR.z);
      return { focus: 1.1, aperture: .003, bloom: .35 };
    };
    // выбор: закат, цепочка следов уходит к тёмному болоту; стадо на берегу
    S2.choicebg = (c, t, u) => {
      st2(t, 'sunset', PR);
      [[-9, 0], [-3.5, 1]].forEach(([x, s], i) => AD[i].at(c, VX + x, RB(x) + 1.0, { walk: 0, ph: 0, seed: s, head: .1 * Math.sin(t + i), blink: 0 }));
      const P = V3(PR.x - 1.5, 0, PR.z + .9); P.y = HV(P.x, P.z);
      tema.userData.draw({ view: 'back' }); put(tema, P.x, P.y, P.z);
      cam(c, [P.x - 2.2, P.y + 1.7, P.z + 2.0], [P.x + 30, P.y - .5, P.z - 4], 46);
      return { focus: 3, aperture: .001, bloom: .7 };
    };
    for (const k of Object.keys(S)) delete S[k];
    Object.assign(S, S2);
  }

  return {
    scene, list: Object.keys(S), has: n => n in S,
    shot(name, info, c) {
      const t = info.t;
      const r = S[name](c, t, info.u, info.li + 1);
      sky.position.copy(c.position);
      const yaw = o => Math.atan2(c.position.x - o.position.x, c.position.z - o.position.z);
      cuts.forEach(m => { if (m.visible && m.userData.face) m.rotation.set(0, yaw(m), 0); });
      return r;
    }
  };
}
