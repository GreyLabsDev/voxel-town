import * as THREE from 'three';
import { PointerLockControls } from 'three/examples/jsm/controls/PointerLockControls.js';
import { TOTAL, ROAD, CELL, GRID } from './town.js';

const EYE_HEIGHT = 1.7;
const WALK_SPEED = 8;
const RUN_SPEED = 14;
const PLAYER_R = 0.7;
const BOUNDS = TOTAL / 2;

// Walk mode: WASD/arrows + mouse (pointer lock), house collisions
export function createWalkMode(camera, domElement, obstacles, onUnlock) {
  const plc = new PointerLockControls(camera, domElement);
  const keys = new Set();

  const onKeyDown = (e) => {
    // fallback exit when pointer lock is unavailable/inactive
    if (e.code === 'Escape' && active && !plc.isLocked) onUnlock();
    keys.add(e.code);
  };
  const onKeyUp = (e) => keys.delete(e.code);
  addEventListener('keydown', onKeyDown);
  addEventListener('keyup', onKeyUp);
  plc.addEventListener('unlock', () => {
    keys.clear();
    onUnlock();
  });

  let active = false;

  function enter() {
    active = true;
    // start at the central intersection
    const cx = -TOTAL / 2 + ROAD / 2 + (GRID / 2) * CELL;
    camera.position.set(cx, EYE_HEIGHT, cx);
    camera.rotation.set(0, 0, 0);
    plc.lock();
  }

  // push out of the expanded house AABB along the min-penetration axis
  function collide(pos) {
    for (const o of obstacles) {
      const minX = o.minX - PLAYER_R, maxX = o.maxX + PLAYER_R;
      const minZ = o.minZ - PLAYER_R, maxZ = o.maxZ + PLAYER_R;
      if (pos.x > minX && pos.x < maxX && pos.z > minZ && pos.z < maxZ) {
        const dMinX = pos.x - minX, dMaxX = maxX - pos.x;
        const dMinZ = pos.z - minZ, dMaxZ = maxZ - pos.z;
        const m = Math.min(dMinX, dMaxX, dMinZ, dMaxZ);
        if (m === dMinX) pos.x = minX;
        else if (m === dMaxX) pos.x = maxX;
        else if (m === dMinZ) pos.z = minZ;
        else pos.z = maxZ;
      }
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -BOUNDS, BOUNDS);
    pos.z = THREE.MathUtils.clamp(pos.z, -BOUNDS, BOUNDS);
  }

  function update(dt) {
    if (!active) return;
    const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? RUN_SPEED : WALK_SPEED) * dt;
    if (keys.has('KeyW') || keys.has('ArrowUp')) plc.moveForward(speed);
    if (keys.has('KeyS') || keys.has('ArrowDown')) plc.moveForward(-speed);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) plc.moveRight(-speed);
    if (keys.has('KeyD') || keys.has('ArrowRight')) plc.moveRight(speed);
    collide(camera.position);
    camera.position.y = EYE_HEIGHT;
  }

  function isActive() {
    return active && plc.isLocked;
  }

  function dispose() {
    removeEventListener('keydown', onKeyDown);
    removeEventListener('keyup', onKeyUp);
  }

  return { enter, update, isActive, dispose };
}