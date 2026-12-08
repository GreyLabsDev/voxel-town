import * as THREE from 'three';
import { TOTAL, ROAD, CELL, GRID } from './town.js';

const CAR_COLORS = [0xc0392b, 0x2980b9, 0x27ae60, 0xf39c12, 0xecf0f1, 0x2c3e50, 0x8e44ad, 0xd4ac2c];
const CAR_COUNT = 24;
const HALF = TOTAL / 2 + 6;

function makeCar(rng, headMat, tailMat) {
  const g = new THREE.Group();
  const color = CAR_COLORS[Math.floor(rng() * CAR_COLORS.length)];
  const bodyMat = new THREE.MeshLambertMaterial({ color });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x1c1e22 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.7, 3.6), bodyMat);
  body.position.y = 0.6;
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1.8), darkMat);
  cabin.position.set(0, 1.2, -0.2);
  g.add(body, cabin);

  for (const [wx, wz] of [[-0.95, 1.1], [0.95, 1.1], [-0.95, -1.1], [0.95, -1.1]]) {
    const wheel = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.5, 0.7), darkMat);
    wheel.position.set(wx, 0.3, wz);
    g.add(wheel);
  }
  for (const hx of [-0.6, 0.6]) {
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.12), headMat);
    head.position.set(hx, 0.6, 1.82);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.25, 0.12), tailMat);
    tail.position.set(hx, 0.6, -1.82);
    g.add(head, tail);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// Автомобильный трафик: прямые маршруты по полосам дорог, обе оси
export function createTraffic(scene, rng) {
  const headMat = new THREE.MeshLambertMaterial({ color: 0x999999, emissive: 0xfff2c0, emissiveIntensity: 0 });
  const tailMat = new THREE.MeshLambertMaterial({ color: 0x999999, emissive: 0xff3b30, emissiveIntensity: 0 });

  const cars = [];
  for (let k = 0; k < CAR_COUNT; k++) {
    const horizontal = rng() < 0.5;
    const idx = Math.floor(rng() * (GRID + 1));
    const dir = rng() < 0.5 ? 1 : -1;
    const center = -TOTAL / 2 + ROAD / 2 + idx * CELL;
    // правостороннее движение: полоса зависит от направления
    const lane = horizontal ? center + (ROAD / 4) * dir : center - (ROAD / 4) * dir;
    const mesh = makeCar(rng, headMat, tailMat);
    scene.add(mesh);
    cars.push({
      mesh, horizontal, dir, lane,
      pos: (rng() - 0.5) * TOTAL,
      speed: 8 + rng() * 6,
    });
  }

  function update(dt, nightFactor) {
    headMat.emissiveIntensity = nightFactor * 1.4;
    tailMat.emissiveIntensity = nightFactor * 0.9;
    for (const c of cars) {
      c.pos += c.speed * c.dir * dt;
      if (c.pos > HALF) c.pos = -HALF;
      if (c.pos < -HALF) c.pos = HALF;
      if (c.horizontal) {
        c.mesh.position.set(c.pos, 0.2, c.lane);
        c.mesh.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        c.mesh.position.set(c.lane, 0.2, c.pos);
        c.mesh.rotation.y = c.dir > 0 ? 0 : Math.PI;
      }
    }
  }

  return { update };
}