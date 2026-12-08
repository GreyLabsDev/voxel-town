import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { AfterimagePass } from 'three/examples/jsm/postprocessing/AfterimagePass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { buildTown, TOTAL } from './town.js';
import { createPeople } from './people.js';
import { createTrafficLights } from './trafficLights.js';
import { createWeather } from './weather.js';
import { createStreetLights } from './streetLights.js';
import { createTraffic } from './traffic.js';
import { createWalkMode } from './walkMode.js';
import { createRng } from './voxel.js';

const SKY = 0x87b5e5;
const DAY_LENGTH = 60; // секунд на полный цикл день/ночь
const SUN_RADIUS = TOTAL * 1.2;

const SKY_DAY = new THREE.Color(0x87b5e5);
const SKY_DUSK = new THREE.Color(0xe8926b);
const SKY_NIGHT = new THREE.Color(0x0d1630);

const scene = new THREE.Scene();
scene.background = new THREE.Color(SKY);
scene.fog = new THREE.Fog(SKY, TOTAL * 1.4, TOTAL * 3.2);

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 2000);
camera.position.set(TOTAL * 0.75, TOTAL * 0.6, TOTAL * 0.75);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// освещение
const hemi = new THREE.HemisphereLight(0xcfe4ff, 0x6f8f5a, 0.9);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xfff2d9, 1.6);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -TOTAL * 0.75;
sun.shadow.camera.right = TOTAL * 0.75;
sun.shadow.camera.top = TOTAL * 0.75;
sun.shadow.camera.bottom = -TOTAL * 0.75;
sun.shadow.camera.far = SUN_RADIUS * 4;
sun.shadow.bias = -0.0005;
scene.add(sun);

// луна — холодный свет без теней, включается ночью
const moon = new THREE.DirectionalLight(0x8aa8ff, 0);
scene.add(moon);

// город
const rng = createRng(20240607);
const { paths, lightSpots, windowMaterial, obstacles } = buildTown(scene, rng);
const people = createPeople(scene, paths, rng, 40);
const trafficLights = createTrafficLights(scene, lightSpots, rng);
const weather = createWeather(scene, rng);
const streetLights = createStreetLights(scene, rng);
const traffic = createTraffic(scene, rng);

// режим ходьбы
const savedOrbitPos = new THREE.Vector3();
const hint = document.getElementById('hint');
const walkBtn = document.getElementById('walkBtn');

const walk = createWalkMode(camera, renderer.domElement, obstacles, () => {
  // выход по ESC: возвращаем орбитальную камеру
  camera.position.copy(savedOrbitPos);
  controls.enabled = true;
  controls.update();
  hint.style.display = 'none';
  walkBtn.classList.remove('active');
});

walkBtn.addEventListener('click', () => {
  savedOrbitPos.copy(camera.position);
  controls.enabled = false;
  hint.style.display = 'block';
  walkBtn.classList.add('active');
  walk.enter();
});

// управление камерой
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 12, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2 - 0.05;
controls.minDistance = 20;
controls.maxDistance = TOTAL * 2.5;
controls.update();

// постобработка: DoF -> bloom -> лёгкий motion blur -> вывод
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));

const bokeh = new BokehPass(scene, camera, { focus: 200, aperture: 0.00012, maxblur: 0.008 });
composer.addPass(bokeh);

const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.55, 0.4, 0.78);
composer.addPass(bloom);

const afterimage = new AfterimagePass(0);
composer.addPass(afterimage);

composer.addPass(new OutputPass());

// motion blur: сила зависит от скорости движения камеры
const prevCamPos = new THREE.Vector3().copy(camera.position);
const prevCamQuat = new THREE.Quaternion().copy(camera.quaternion);
let blurAmount = 0;

function updateMotionBlur(dt) {
  const speed = (camera.position.distanceTo(prevCamPos) + camera.quaternion.angleTo(prevCamQuat) * 40) / Math.max(dt, 1e-4);
  const target = THREE.MathUtils.clamp(speed * 0.02, 0, 1);
  blurAmount = THREE.MathUtils.lerp(blurAmount, target, 0.12);
  afterimage.uniforms.damp.value = blurAmount * 0.8;
  prevCamPos.copy(camera.position);
  prevCamQuat.copy(camera.quaternion);
}

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
});

const clock = new THREE.Clock();

// плавный переход цвета: ночь -> закат -> день по высоте солнца
const skyColor = new THREE.Color();
let dayTime = 0.3; // старт с утра
let timeMode = 'auto';
const TIME_PRESETS = { morning: 0.28, day: 0.5, evening: 0.73, night: 0.02 };

// кнопки UI
function bindGroup(id, attr, onPick) {
  const group = document.getElementById(id);
  group.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    group.querySelectorAll('button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    onPick(btn.dataset[attr]);
  });
}
bindGroup('weather', 'w', (mode) => weather.setMode(mode));
bindGroup('time', 't', (mode) => {
  timeMode = mode;
  if (mode !== 'auto') dayTime = TIME_PRESETS[mode];
});

function updateDayNight(dt) {
  if (timeMode === 'auto') dayTime = (dayTime + dt / DAY_LENGTH) % 1;
  const angle = (dayTime - 0.25) * Math.PI * 2; // 0.25 — полдень
  const elevation = Math.sin(angle);

  sun.position.set(Math.cos(angle) * SUN_RADIUS, elevation * SUN_RADIUS, SUN_RADIUS * 0.3);
  sun.intensity = 1.6 * THREE.MathUtils.clamp(elevation * 3, 0, 1);
  sun.visible = sun.intensity > 0.01;

  const nf = THREE.MathUtils.clamp((0.2 - elevation) / 0.35, 0, 1); // 0 — день, 1 — ночь
  moon.position.set(-sun.position.x, Math.abs(sun.position.y) + SUN_RADIUS * 0.3, -sun.position.z);
  moon.intensity = 0.35 * nf;
  hemi.intensity = THREE.MathUtils.lerp(0.9, 0.12, nf);
  windowMaterial.emissiveIntensity = nf * 0.9;

  // цвет неба и тумана
  const dusk = THREE.MathUtils.clamp(1 - Math.abs(elevation) / 0.3, 0, 1);
  skyColor.copy(SKY_NIGHT).lerp(SKY_DAY, 1 - nf).lerp(SKY_DUSK, dusk * (1 - nf) * 0.7);
  scene.background = skyColor;
  scene.fog.color.copy(skyColor);

  return nf;
}

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  const nf = updateDayNight(dt);
  people.update(dt);
  weather.update(dt);
  streetLights.update(nf, clock.elapsedTime);
  traffic.update(dt, nf);
  trafficLights.update(clock.elapsedTime);
  if (walk.isActive()) {
    walk.update(dt);
  } else {
    controls.update();
  }
  bokeh.uniforms.focus.value = walk.isActive() ? 14 : camera.position.distanceTo(controls.target);
  updateMotionBlur(dt);
  composer.render();
});