import * as THREE from 'three';
import { VoxelBuilder } from './voxel.js';
import { BLOCK, CELL, GRID, ROAD, TOTAL, SIDEWALK_TOP, blockCenter } from './town.js';

const POLE_H = 4.5;
const LIGHT_BASE = 160; // street lamp brightness at night (candela)

// Lamps along sidewalks + dynamic PointLights at intersections
export function createStreetLights(scene, rng) {
  const poles = new VoxelBuilder();
  const glow = new VoxelBuilder();
  const glowMat = new THREE.MeshLambertMaterial({
    color: 0x3a3d42, emissive: 0xffd9a0, emissiveIntensity: 0,
  });

  const edges = [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const cx = blockCenter(i);
      const cz = blockCenter(j);
      for (const [dx, dz] of edges) {
        if (rng() < 0.35) continue; // skip some edges so the layout is not a strict grid
        const x = cx + dx * (BLOCK / 2 + 0.7);
        const z = cz + dz * (BLOCK / 2 + 0.7);
        poles.add(x, SIDEWALK_TOP + POLE_H / 2, z, 0.25, POLE_H, 0.25, 0x2f3236);
        poles.add(x + dx * 0.45, SIDEWALK_TOP + POLE_H, z + dz * 0.45, 0.9, 0.2, 0.9, 0x2f3236);
        glow.add(x + dx * 0.8, SIDEWALK_TOP + POLE_H - 0.25, z + dz * 0.8, 0.55, 0.35, 0.55);
      }
    }
  }
  scene.add(poles.build());
  scene.add(glow.build(glowMat));

  // point lights above intersections (limited count)
  const lights = [];
  for (let i = 1; i <= GRID; i += 2) {
    for (let j = 1; j <= GRID; j += 2) {
      const l = new THREE.PointLight(0xffd9a0, 0, 55, 2);
      l.position.set(-TOTAL / 2 + ROAD / 2 + i * CELL, 6.5, -TOTAL / 2 + ROAD / 2 + j * CELL);
      scene.add(l);
      lights.push({ light: l, phase: rng() * Math.PI * 2 });
    }
  }

  function update(nightFactor, t) {
    glowMat.emissiveIntensity = nightFactor;
    for (const { light, phase } of lights) {
      light.intensity = nightFactor * (LIGHT_BASE + Math.sin(t * 6 + phase) * 8);
    }
  }

  return { update };
}