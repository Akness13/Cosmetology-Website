// «2D-персонажи в 3D-мире» — сцены Three.js для render.html.
// Собирается в ../three3d.js:  cd pipeline/three3d && npm i && npm run build
// render.html вызывает R3D.init(TL) и R3D.render(shot, info) → canvas 1080×1920.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildMama } from './mama.js';
import { buildZakat } from './zakat.js';
import { buildDino } from './dino.js';
import { buildDino2D } from './dino2d.js';
import { buildMama2D } from './mama2d.js';
import { buildZakat2D } from './zakat2d.js';

const W = 1080, H = 1920;
let renderer, composer, bokeh, bloom, camera, world = null, w2d = null, post = null;

function init(TL) {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  camera = new THREE.PerspectiveCamera(42, W / H, 0.02, 60);
  const b2 = TL.r3d === 'dino' && (TL.number || 1) >= 2 ? buildDino2D : TL.r3d === 'zakat' && (TL.number || 1) >= 5 ? buildZakat2D : TL.r3d === true && (TL.number || 1) >= 7 ? buildMama2D : null;
  if (b2) { w2d = b2(TL); post = makePost(); world = { has: n => w2d.has(n), list: w2d.list }; return true; }
  world = ({ zakat: buildZakat, dino: buildDino }[TL.r3d] || buildMama)(THREE, TL);   // мир сериала
  composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(world.scene, camera));
  bokeh = new BokehPass(world.scene, camera, { focus: 3, aperture: 0.002, maxblur: 0.008 });
  composer.addPass(bokeh);
  bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.5, 0.5, 0.85);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  return true;
}

function render(shot, info) {
  if (w2d) { const r = w2d.draw(shot, info); return post(r.canvas, r.fx, info.t); }
  const r = world.shot(shot, info, camera);   // ставит камеру, позы, свет; возвращает {focus, aperture, bloom}
  camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = r.focus ?? 3;
  bokeh.uniforms.aperture.value = r.aperture ?? 0.002;
  bloom.strength = r.bloom ?? 0.5;
  composer.render();
  return renderer.domElement;
}

// «живописный» пост-шейдер для 2D-мира: свечение (мип-уровни), объёмные лучи от солнца,
// цветокоррекция по времени суток, мягкая глубина резкости по краям, виньетка, зерно и фактура холста
function makePost() {
  const tex = new THREE.CanvasTexture(document.createElement('canvas'));
  const U = { tex: { value: tex }, sun: { value: new THREE.Vector2(.8, .9) }, rays: { value: 0 }, bloom: { value: .5 }, time: { value: 0 }, grade: { value: 0 }, juice: { value: 0 }, dof: { value: new THREE.Vector2(0, 0) } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `varying vec2 vUv; uniform sampler2D tex; uniform vec2 sun, dof; uniform float rays, bloom, time, grade, juice;
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      vec3 bright(vec3 c, float th){ float l = dot(c, vec3(.299,.587,.114)); return c * smoothstep(th, th+.25, l); }
      void main(){
        vec2 uv = vUv, cc = uv - .5; float r2 = dot(cc*vec2(.5625,1.), cc*vec2(.5625,1.));
        // хроматическая аберрация к краям
        vec3 col = vec3(texture(tex, uv - cc*.004*r2*4.).r, texture(tex, uv).g, texture(tex, uv + cc*.004*r2*4.).b);
        // мягкая глубина резкости: верх/низ кадра (dof.x — сила, dof.y — доля кадра)
        if (dof.x > 0.) { float k = smoothstep(dof.y, 0., uv.y) * dof.x; col = mix(col, textureLod(tex, uv, 2.5).rgb, k); }
        // свечение
        vec3 b = bright(textureLod(tex, uv, 3.).rgb, .78) * .3 + bright(textureLod(tex, uv, 5.).rgb, .72) * .45 + bright(textureLod(tex, uv, 7.).rgb, .66) * .5;
        col += b * bloom;
        // лучи от солнца (радиальное размытие ярких мест)
        if (rays > 0.) { vec2 d = (uv - sun) / 36.; vec2 p = uv; float dec = 1.; vec3 acc = vec3(0.);
          for (int i = 0; i < 36; i++) { p -= d; vec3 s = textureLod(tex, clamp(p, 0., 1.), 3.).rgb; acc += bright(s, .8) * dec; dec *= .955; }
          col += acc / 36. * rays * 2.2 * vec3(1., .9, .72); }
        // цветокоррекция: тени в холод, света в тепло, лёгкая S-кривая, насыщенность
        vec3 sh = grade < .5 ? vec3(.97,1.,1.05) : grade < 1.5 ? vec3(.96,1.,1.06) : grade < 2.5 ? vec3(.94,.98,1.08) : grade < 3.5 ? vec3(.9,.92,1.12) : vec3(.86,.94,1.16);
        vec3 hi = grade < .5 ? vec3(1.06,1.02,.94) : grade < 1.5 ? vec3(1.03,1.02,.97) : grade < 2.5 ? vec3(1.07,1.01,.92) : grade < 3.5 ? vec3(1.1,.98,.88) : vec3(1.08,1.,.9);
        float l = dot(col, vec3(.299,.587,.114));
        if (juice > .5) { sh = sh * vec3(.92, .98, 1.08); hi = hi * vec3(1.05, 1.01, .95); }
        col *= mix(sh, hi, smoothstep(.15, .85, l));
        col = mix(vec3(l), col, juice > .5 ? 1.28 : 1.12);
        if (grade > 4.5) { float sl = dot(col, vec3(.299,.587,.114)); col = mix(col, vec3(sl*1.08, sl*.9, sl*.68) + vec3(.04,.02,0.), .75); }
        col = clamp(col, 0., 1.2); col = col*col*(3.-2.*col)*.3 + col*.7;
        // виньетка
        col *= mix(1., smoothstep(.95, .25, length(cc*vec2(1.,.75))), juice > .5 ? .3 : .55);
        // фактура холста и плёночное зерно
        float paper = vn(uv*vec2(540.,960.)) * .5 + vn(uv*vec2(180.,320.)) * .5;
        col *= .975 + paper * (juice > .5 ? .025 : .05);
        col += (h21(uv*vec2(1080.,1920.) + fract(time*7.31)*100.) - .5) * (juice > .5 ? .015 : .035);
        gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
      }` });
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  sc.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  renderer.toneMapping = THREE.NoToneMapping; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  return (c, fx, t) => {
    if (tex.image !== c) { tex.image = c; }
    tex.colorSpace = THREE.NoColorSpace; tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.needsUpdate = true;
    const s = fx.sun || [.8, .1]; U.sun.value.set(s[0], 1 - s[1]); U.rays.value = fx.rays || 0; U.bloom.value = fx.bloom ?? .5; U.time.value = t;
    U.juice.value = fx.juice || 0; U.grade.value = { warm: 0, day: 1, eve: 2, dusk: 3, night: 4, past: 5 }[fx.grade || 'day'] ?? 1; const d = fx.dof || [0, 0]; U.dof.value.set(d[0], d[1]);
    renderer.render(sc, cam); return renderer.domElement;
  };
}

window.R3D = { init, render, has: (n) => world ? world.has(n) : false, shots: () => world.list };
