import * as THREE from 'three';

const PERIOD = 12; // full traffic light cycle, seconds
const GREEN_END = 6;
const YELLOW_END = 7;

function makeLight(rng) {
  const g = new THREE.Group();
  const dark = new THREE.MeshLambertMaterial({ color: 0x3a3d42 });

  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3), dark);
  pole.position.y = 2.5;

  const head = new THREE.Mesh(new THREE.BoxGeometry(1, 2.6, 0.6), dark);
  head.position.y = 5.6;

  const mk = (color, y) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.55, 0.25),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.05 })
    );
    m.position.set(0, y, 0.4);
    return m;
  };
  const red = mk(0xe74c3c, 6.4);
  const yellow = mk(0xf1c40f, 5.6);
  const green = mk(0x2ecc71, 4.8);

  g.add(pole, head, red, yellow, green);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { group: g, red, yellow, green, offset: rng() * PERIOD };
}

function setState(light, state) {
  light.red.material.emissiveIntensity = state === 'red' ? 1 : 0.05;
  light.yellow.material.emissiveIntensity = state === 'yellow' ? 1 : 0.05;
  light.green.material.emissiveIntensity = state === 'green' ? 1 : 0.05;
}

export function createTrafficLights(scene, spots, rng) {
  const lights = spots.map((s) => {
    const light = makeLight(rng);
    light.group.position.set(s.x, 0, s.z);
    light.group.rotation.y = s.rot;
    scene.add(light.group);
    return light;
  });

  function update(t) {
    for (const l of lights) {
      const c = (t + l.offset) % PERIOD;
      setState(l, c < GREEN_END ? 'green' : c < YELLOW_END ? 'yellow' : 'red');
    }
  }

  return { update };
}