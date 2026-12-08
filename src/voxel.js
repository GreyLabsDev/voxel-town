import * as THREE from 'three';

// Deterministic RNG (mulberry32) — the town is reproducible.
export function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Collect cubes -> a single InstancedMesh for all static town geometry.
export class VoxelBuilder {
  constructor() {
    this.items = [];
  }

  add(x, y, z, sx, sy, sz, color, glow = -1) {
    this.items.push({ x, y, z, sx, sy, sz, color, glow });
  }

  build(material = new THREE.MeshLambertMaterial({ color: 0xffffff })) {
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = material;
    const mesh = new THREE.InstancedMesh(geo, mat, this.items.length);
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const color = new THREE.Color();
    this.items.forEach((it, i) => {
      pos.set(it.x, it.y, it.z);
      scale.set(it.sx, it.sy, it.sz);
      m.compose(pos, quat, scale);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, color.set(it.color));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    // per-instance glow attribute (for windows)
    if (this.items.some((it) => it.glow >= 0)) {
      const arr = new Float32Array(this.items.length);
      this.items.forEach((it, i) => { arr[i] = it.glow < 0 ? 0 : it.glow; });
      geo.setAttribute('aGlow', new THREE.InstancedBufferAttribute(arr, 1));
    }
    return mesh;
  }
}