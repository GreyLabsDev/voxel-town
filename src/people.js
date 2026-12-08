import * as THREE from 'three';
import { SIDEWALK_TOP } from './town.js';

const SKIN = [0xe8b892, 0xc68e5e, 0x8d5a3a, 0xf0c9a8];
const SHIRT = [0xc0392b, 0x2980b9, 0x27ae60, 0xf39c12, 0x8e44ad, 0x16a085, 0xdfe4ea];
const PANTS = [0x2c3e50, 0x4a3b2a, 0x34495e, 0x5d4037];

function makePerson(rng) {
  const g = new THREE.Group();
  const skin = SKIN[Math.floor(rng() * SKIN.length)];
  const shirt = SHIRT[Math.floor(rng() * SHIRT.length)];
  const pants = PANTS[Math.floor(rng() * PANTS.length)];

  const legs = new THREE.Mesh(
    new THREE.BoxGeometry(0.5, 0.8, 0.3),
    new THREE.MeshLambertMaterial({ color: pants })
  );
  legs.position.y = 0.4;

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.7, 0.35),
    new THREE.MeshLambertMaterial({ color: shirt })
  );
  body.position.y = 1.15;

  const head = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.4, 0.4),
    new THREE.MeshLambertMaterial({ color: skin })
  );
  head.position.y = 1.72;

  g.add(legs, body, head);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// точка и направление движения по периметру прямоугольного маршрута
function rectPoint(hw, hh, s) {
  const a = 2 * hw, b = 2 * hh, P = 2 * (a + b);
  s = ((s % P) + P) % P;
  if (s < a) return { x: -hw + s, z: -hh, dx: 1, dz: 0 };
  s -= a;
  if (s < b) return { x: hw, z: -hh + s, dx: 0, dz: 1 };
  s -= b;
  if (s < a) return { x: hw - s, z: hh, dx: -1, dz: 0 };
  s -= a;
  return { x: -hw, z: hh - s, dx: 0, dz: -1 };
}

export function createPeople(scene, paths, rng, count = 40) {
  const people = [];
  for (let k = 0; k < count; k++) {
    const path = paths[Math.floor(rng() * paths.length)];
    const mesh = makePerson(rng);
    scene.add(mesh);
    people.push({
      mesh, path,
      s: rng() * 100,
      speed: 1.5 + rng() * 1.5,
      dir: rng() < 0.5 ? 1 : -1,
      phase: rng() * Math.PI * 2,
    });
  }

  let time = 0;
  function update(dt) {
    time += dt;
    for (const p of people) {
      p.s += p.speed * p.dir * dt;
      const pt = rectPoint(p.path.hw, p.path.hh, p.s);
      p.mesh.position.set(
        p.path.cx + pt.x,
        SIDEWALK_TOP + Math.abs(Math.sin(time * 8 + p.phase)) * 0.06,
        p.path.cz + pt.z
      );
      p.mesh.rotation.y = Math.atan2(pt.dx * p.dir, pt.dz * p.dir);
    }
  }

  return { update };
}