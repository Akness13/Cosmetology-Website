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

const W = 1080, H = 1920;
let renderer, composer, bokeh, bloom, camera, world = null;

function init(TL) {
  renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setSize(W, H);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;
  camera = new THREE.PerspectiveCamera(42, W / H, 0.02, 60);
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
  const r = world.shot(shot, info, camera);   // ставит камеру, позы, свет; возвращает {focus, aperture, bloom}
  camera.updateMatrixWorld();
  bokeh.uniforms.focus.value = r.focus ?? 3;
  bokeh.uniforms.aperture.value = r.aperture ?? 0.002;
  bloom.strength = r.bloom ?? 0.5;
  composer.render();
  return renderer.domElement;
}

window.R3D = { init, render, has: (n) => world ? world.has(n) : false, shots: () => world.list };
