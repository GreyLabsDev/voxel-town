import * as THREE from 'three';
import { TOTAL } from './town.js';

const AREA = TOTAL + 80;
const HEIGHT = 130;

export function createWeather(scene, rng) {
  // --- снег ---
  const SNOW_COUNT = 2500;
  const snowPos = new Float32Array(SNOW_COUNT * 3);
  const snowSpeed = new Float32Array(SNOW_COUNT);
  const snowPhase = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPos[i * 3] = (rng() - 0.5) * AREA;
    snowPos[i * 3 + 1] = rng() * HEIGHT;
    snowPos[i * 3 + 2] = (rng() - 0.5) * AREA;
    snowSpeed[i] = 4 + rng() * 6;
    snowPhase[i] = rng() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowPoints = new THREE.Points(snowGeo, new THREE.PointsMaterial({
    color: 0xffffff, size: 0.55, sizeAttenuation: true,
    transparent: true, opacity: 0.9, depthWrite: false,
  }));
  snowPoints.frustumCulled = false;
  scene.add(snowPoints);

  // --- дождь (вертикальные отрезки) ---
  const RAIN_COUNT = 1400;
  const rainPos = new Float32Array(RAIN_COUNT * 6);
  const rainSpeed = new Float32Array(RAIN_COUNT);
  for (let i = 0; i < RAIN_COUNT; i++) {
    const x = (rng() - 0.5) * AREA;
    const y = rng() * HEIGHT;
    const z = (rng() - 0.5) * AREA;
    rainSpeed[i] = 35 + rng() * 20;
    rainPos.set([x, y, z, x, y - 1.6, z], i * 6);
  }
  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainLines = new THREE.LineSegments(rainGeo, new THREE.LineBasicMaterial({
    color: 0x9db8d8, transparent: true, opacity: 0.55,
  }));
  rainLines.frustumCulled = false;
  scene.add(rainLines);

  let mode = 'snow';
  function setMode(m) {
    mode = m;
    snowPoints.visible = m === 'snow';
    rainLines.visible = m === 'rain';
  }
  setMode(mode);

  let time = 0;
  function update(dt) {
    time += dt;
    if (mode === 'snow') {
      const arr = snowGeo.attributes.position.array;
      for (let i = 0; i < SNOW_COUNT; i++) {
        arr[i * 3 + 1] -= snowSpeed[i] * dt;
        arr[i * 3] += Math.sin(time * 0.8 + snowPhase[i]) * dt * 1.2;
        if (arr[i * 3 + 1] < 0) {
          arr[i * 3 + 1] = HEIGHT;
          arr[i * 3] = (Math.random() - 0.5) * AREA;
          arr[i * 3 + 2] = (Math.random() - 0.5) * AREA;
        }
      }
      snowGeo.attributes.position.needsUpdate = true;
    } else if (mode === 'rain') {
      const arr = rainGeo.attributes.position.array;
      for (let i = 0; i < RAIN_COUNT; i++) {
        const o = i * 6;
        const drop = rainSpeed[i] * dt;
        arr[o + 1] -= drop;
        arr[o + 4] -= drop;
        if (arr[o + 4] < 0) {
          const x = (Math.random() - 0.5) * AREA;
          const z = (Math.random() - 0.5) * AREA;
          const y = HEIGHT * Math.random();
          arr[o] = x; arr[o + 1] = y; arr[o + 2] = z;
          arr[o + 3] = x; arr[o + 4] = y - 1.6; arr[o + 5] = z;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    }
  }

  return { setMode, update };
}