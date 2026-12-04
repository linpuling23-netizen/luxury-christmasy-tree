import * as THREE from 'three';

export type TreeMode = 'FORMED' | 'CHAOS';

export interface InteractionState {
  pressed: boolean;
  pointerActive: boolean;
  lastX: number;
  lastTimestamp: number;
  angle: number;
  angularVelocity: number;
  ndcX: number;
  ndcY: number;
  pointerWorld: THREE.Vector3;
}

export interface TransitionState {
  progress: number;
  target: number;
}
