import * as THREE from 'three';
import { VoxelBuilder } from './voxel.js';

export const GRID = 6;          // 6x6 кварталов
export const BLOCK = 18;        // размер квартала
export const ROAD = 8;          // ширина дороги
export const CELL = BLOCK + ROAD;
export const TOTAL = GRID * CELL + ROAD;
export const FLOOR_H = 3;
export const SIDEWALK_TOP = 0.3;

const WALL_COLORS = [0xd9c7a7, 0xc96f4a, 0x8fa8c8, 0xb8b8b0, 0xd8b24c, 0x9c6f5e, 0x7d9b76, 0xc2b8a3];
const ROOF_COLORS = [0x8a4b3a, 0x5b5f6b, 0x6e4a3c, 0x4f5560];
const WINDOW_DARK = [0x2e3a4f, 0x3a4a63, 0x46586f];
const WINDOW_LIT = 0xf2d98c;
const TREE_GREENS = [0x4e8c3f, 0x5f9e4d, 0x3f7a38];

function blockCenter(i) {
  return -TOTAL / 2 + ROAD + BLOCK / 2 + i * CELL;
}

export { blockCenter };

function addHouse(b, wb, cx, cz, rng, obstacles) {
  const floors = 5 + Math.floor(rng() * 8); // 5..12 этажей
  const w = 10 + Math.floor(rng() * 3) * 2;
  const d = 10 + Math.floor(rng() * 3) * 2;
  const h = floors * FLOOR_H;
  // у каждого дома своя доля горящих окон ночью
  const litRatio = 0.35 + rng() * 0.45;
  obstacles.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
  const wall = WALL_COLORS[Math.floor(rng() * WALL_COLORS.length)];
  const roof = ROOF_COLORS[Math.floor(rng() * ROOF_COLORS.length)];

  b.add(cx, h / 2 + SIDEWALK_TOP, cz, w, h, d, wall);

  // окна на всех четырёх фасадах — каждое окно со своей случайностью
  for (let f = 0; f < floors; f++) {
    const y = f * FLOOR_H + FLOOR_H * 0.6 + SIDEWALK_TOP;
    const pickWin = () => {
      const lit = rng() < 0.22;
      const color = lit ? WINDOW_LIT : WINDOW_DARK[Math.floor(rng() * WINDOW_DARK.length)];
      // жёлтые «дневные» окна горят всегда, остальные — с вероятностью litRatio
      const glow = lit || rng() < litRatio ? 1 : 0;
      return { color, glow };
    };
    for (let o = -w / 2 + 2; o <= w / 2 - 2; o += 3) {
      for (const side of [1, -1]) {
        const { color, glow } = pickWin();
        wb.add(cx + o, y, cz + side * (d / 2 + 0.15), 1.6, 1.6, 0.3, color, glow);
      }
    }
    for (let o = -d / 2 + 2; o <= d / 2 - 2; o += 3) {
      for (const side of [1, -1]) {
        const { color, glow } = pickWin();
        wb.add(cx + side * (w / 2 + 0.15), y, cz + o, 0.3, 1.6, 1.6, color, glow);
      }
    }
  }

  // входная дверь
  b.add(cx, 1.2 + SIDEWALK_TOP, cz + d / 2 + 0.2, 2.2, 2.4, 0.35, 0x4a3325);

  // крыша + техкомната
  b.add(cx, h + SIDEWALK_TOP + 0.3, cz, w + 0.8, 0.6, d + 0.8, roof);
  b.add(cx + w / 4, h + SIDEWALK_TOP + 1.5, cz - d / 4, 3, 1.8, 3, roof);
  if (rng() < 0.5) {
    b.add(cx - w / 3, h + SIDEWALK_TOP + 2.5, cz + d / 3, 0.3, 4, 0.3, 0x777777); // антенна
  }
}

function addTree(b, x, z, rng, baseY = SIDEWALK_TOP) {
  const th = 1.6 + rng() * 1.2;
  b.add(x, baseY + th / 2, z, 0.8, th, 0.8, 0x6e4a2f);
  const s = 2.2 + rng() * 1.4;
  b.add(x, baseY + th + s / 2 - 0.3, z, s, s, s, TREE_GREENS[Math.floor(rng() * TREE_GREENS.length)]);
}

function addPark(b, cx, cz, rng) {
  b.add(cx, SIDEWALK_TOP + 0.15, cz, BLOCK, 0.3, BLOCK, 0x5f9e4d);
  // дорожки крест-накрест
  b.add(cx, SIDEWALK_TOP + 0.33, cz, 2.5, 0.06, BLOCK, 0xc9b98a);
  b.add(cx, SIDEWALK_TOP + 0.33, cz, BLOCK, 0.06, 2.5, 0xc9b98a);
  // пруд
  if (rng() < 0.6) {
    b.add(cx + 4.5, SIDEWALK_TOP + 0.34, cz + 4.5, 5.5, 0.08, 4.5, 0x4f83c2);
  }
  // деревья
  const n = 4 + Math.floor(rng() * 4);
  for (let k = 0; k < n; k++) {
    const x = cx + (rng() - 0.5) * (BLOCK - 4);
    const z = cz + (rng() - 0.5) * (BLOCK - 4);
    if (Math.abs(x - cx) < 2 && Math.abs(z - cz) < 2) continue;
    addTree(b, x, z, rng, SIDEWALK_TOP + 0.3);
  }
  // скамейки у дорожек
  b.add(cx + 2.2, SIDEWALK_TOP + 0.7, cz - 3, 0.6, 0.5, 2, 0x8a6a45);
  b.add(cx - 2.2, SIDEWALK_TOP + 0.7, cz + 3, 0.6, 0.5, 2, 0x8a6a45);
}

function addRoads(b) {
  // горизонтальные полосы — на всю длину
  for (let j = 0; j <= GRID; j++) {
    const zc = -TOTAL / 2 + ROAD / 2 + j * CELL;
    b.add(0, 0.1, zc, TOTAL, 0.2, ROAD, 0x3d3f45);
    for (let x = -TOTAL / 2 + 3; x < TOTAL / 2; x += 6) {
      b.add(x, 0.23, zc, 2.5, 0.06, 0.3, 0xe8e6da);
    }
  }
  // вертикальные — только между перекрёстками (без пересечений плоскостей)
  for (let i = 0; i <= GRID; i++) {
    const xc = -TOTAL / 2 + ROAD / 2 + i * CELL;
    for (let j = 0; j < GRID; j++) {
      const zc = -TOTAL / 2 + ROAD + j * CELL + BLOCK / 2;
      b.add(xc, 0.1, zc, ROAD, 0.2, BLOCK, 0x3d3f45);
      for (let z = -BLOCK / 2 + 3; z < BLOCK / 2; z += 6) {
        b.add(xc, 0.23, zc + z, 0.3, 0.06, 2.5, 0xe8e6da);
      }
    }
  }
}

export function buildTown(scene, rng) {
  const b = new VoxelBuilder();
  const obstacles = []; // габариты домов для коллизий в режиме ходьбы
  // окна — отдельный меш: ночью включаем у материала emissive,
  // а атрибут aGlow решает, горит ли конкретное окно
  const wb = new VoxelBuilder();
  const windowMaterial = new THREE.MeshLambertMaterial({
    color: 0xffffff, emissive: 0xffc46b, emissiveIntensity: 0,
  });
  windowMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vGlow;');
  };

  // земля
  b.add(0, -0.25, 0, TOTAL + 160, 0.5, TOTAL + 160, 0x6fa15a);
  addRoads(b);

  const paths = [];   // маршруты для людей (прямоугольники вдоль тротуаров)
  const lightSpots = []; // места для светофоров

  for (let i = 0; i < GRID; i++) {
    for (let j = 0; j < GRID; j++) {
      const cx = blockCenter(i);
      const cz = blockCenter(j);
      // тротуарное основание квартала
      b.add(cx, SIDEWALK_TOP / 2, cz, BLOCK + 2, SIDEWALK_TOP, BLOCK + 2, 0x9a9a94);

      if (rng() < 0.16) {
        addPark(b, cx, cz, rng);
      } else {
        addHouse(b, wb, cx, cz, rng, obstacles);
        // пара деревьев у квартала
        if (rng() < 0.7) addTree(b, cx + BLOCK / 2 - 1, cz + BLOCK / 2 - 1, rng);
        if (rng() < 0.5) addTree(b, cx - BLOCK / 2 + 1, cz - BLOCK / 2 + 1, rng);
      }
      paths.push({ cx, cz, hw: BLOCK / 2 + 0.6, hh: BLOCK / 2 + 0.6 });
    }
  }

  // светофоры на части перекрёстков
  for (let i = 0; i <= GRID; i++) {
    for (let j = 0; j <= GRID; j++) {
      if ((i + j) % 2 === 0 && rng() < 0.7) {
        lightSpots.push({
          x: -TOTAL / 2 + ROAD / 2 + i * CELL + ROAD / 2 + 1,
          z: -TOTAL / 2 + ROAD / 2 + j * CELL + ROAD / 2 + 1,
          rot: rng() < 0.5 ? 0 : Math.PI / 2,
        });
      }
    }
  }

  scene.add(b.build());
  scene.add(wb.build(windowMaterial));
  return { paths, lightSpots, windowMaterial, obstacles };
}