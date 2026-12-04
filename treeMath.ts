import * as THREE from 'three';

export const TREE_BOTTOM = -4.5;
export const TREE_HEIGHT = 9;
export const TREE_TOP = TREE_BOTTOM + TREE_HEIGHT;
export const TREE_RADIUS = 3.55;

// Seeded randomness keeps the festive layout consistent across renders and toggles.
export function seededRandom(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

export function chaosPoint(rand: () => number, radius = 7.4): THREE.Vector3 {
  const azimuth = rand() * Math.PI * 2;
  const elevation = Math.acos(2 * rand() - 1);
  const distance = Math.cbrt(rand()) * radius;
  return new THREE.Vector3(
    Math.sin(elevation) * Math.cos(azimuth) * distance,
    Math.cos(elevation) * distance * 0.86,
    Math.sin(elevation) * Math.sin(azimuth) * distance,
  );
}

/** Needle silhouettes gather in softly scalloped layers instead of a perfect polygon cone. */
export function treePoint(rand: () => number, surface = false): THREE.Vector3 {
  const t = surface ? 0.05 + Math.pow(rand(), 1.22) * 0.90 : Math.pow(rand(), 0.91);
  const y = TREE_BOTTOM + t * TREE_HEIGHT;
  const theta = rand() * Math.PI * 2;
  const branchLayer = Math.pow(Math.abs(Math.sin(t * 37 * Math.PI + theta * 0.6)), 3.3);
  const droop = Math.max(0, Math.sin(theta * 8 + t * 40)) * 0.08;
  const outside = TREE_RADIUS * Math.pow(1 - t, 0.87);
  const depth = surface ? 0.84 + rand() * 0.18 : 0.23 + Math.pow(rand(), 0.47) * 0.78;
  const radius = outside * depth * (0.83 + branchLayer * 0.16) + droop;
  return new THREE.Vector3(
    Math.cos(theta) * radius,
    y - (1 - t) * branchLayer * 0.15,
    Math.sin(theta) * radius,
  );
}

export function damp(value: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.lerp(value, target, 1 - Math.exp(-lambda * Math.min(dt, 0.05)));
}
