import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { chaosPoint, damp, seededRandom, treePoint } from '../lib/treeMath';
import type { InteractionState, TransitionState } from '../lib/types';

type Kind = 'gift' | 'bauble' | 'light';

interface OrnamentData {
  target: THREE.Vector3;
  chaos: THREE.Vector3;
  offset: THREE.Vector3;
  velocity: THREE.Vector3;
  seed: number;
  size: number;
  color: THREE.Color;
  progress: number;
}

interface Props {
  kind: Kind;
  count: number;
  transition: React.RefObject<TransitionState>;
  interaction: React.RefObject<InteractionState>;
}

const PALETTES: Record<Kind, string[]> = {
  gift: ['#cbaf63', '#f1db9f', '#912a35', '#0d6f58', '#f8ead0', '#294b70'],
  bauble: ['#eecb7a', '#f7e4b9', '#a82637', '#dd9f48', '#f2c677', '#7d222d', '#c9d8be'],
  light: ['#ffcf7f', '#fff4c1', '#fce3a1', '#f7b956', '#e9ffbb'],
};

const WEIGHT = {
  gift: { lerpSpeed: 1.7, push: 0.24, sway: 0.025 },
  bauble: { lerpSpeed: 3.5, push: 0.76, sway: 0.075 },
  light: { lerpSpeed: 6.8, push: 1.48, sway: 0.12 },
};

function createData(kind: Kind, count: number): OrnamentData[] {
  const rand = seededRandom(kind === 'gift' ? 151 : kind === 'bauble' ? 615 : 1114);
  return Array.from({ length: count }, () => {
    const target = treePoint(rand, true);
    if (kind === 'gift') target.y = Math.min(target.y, 2.85);
    const outward = new THREE.Vector3(target.x, 0, target.z).normalize();
    target.addScaledVector(outward, kind === 'gift' ? 0.22 : kind === 'bauble' ? 0.15 : 0.08);
    const size = kind === 'gift' ? 0.19 + rand() * 0.17
      : kind === 'bauble' ? 0.072 + rand() * 0.125
      : 0.034 + rand() * 0.037;
    const color = new THREE.Color(PALETTES[kind][Math.floor(rand() * PALETTES[kind].length)]);
    if (kind === 'light') color.multiplyScalar(2.5);
    return {
      target, chaos: chaosPoint(rand, 7.8),
      offset: new THREE.Vector3(), velocity: new THREE.Vector3(),
      seed: rand() * 100, size, color, progress: 1,
    };
  });
}

/** A single draw call per ornament family; instance transforms are driven imperatively. */
export function Ornaments({ kind, count, transition, interaction }: Props) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const ribbon1 = useRef<THREE.InstancedMesh>(null);
  const ribbon2 = useRef<THREE.InstancedMesh>(null);
  const items = useMemo(() => createData(kind, count), [kind, count]);

  const geometry = useMemo(() => kind === 'gift'
    ? new THREE.BoxGeometry(1, 1, 1)
    : new THREE.SphereGeometry(1, kind === 'light' ? 7 : 12, kind === 'light' ? 6 : 10), [kind]);
  const material = useMemo(() => kind === 'light'
    ? new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })
    : new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: kind === 'gift' ? 0.72 : 0.88,
      roughness: kind === 'gift' ? 0.22 : 0.13, clearcoat: 1, clearcoatRoughness: 0.12 }), [kind]);
  const ribbonGeo1 = useMemo(() => new THREE.BoxGeometry(0.16, 1.037, 1.05), []);
  const ribbonGeo2 = useMemo(() => new THREE.BoxGeometry(1.05, 1.037, 0.16), []);
  const ribbonMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f6d691', metalness: 0.88, roughness: 0.15, emissive: '#62420b', emissiveIntensity: 0.12 }), []);

  useEffect(() => () => {
    geometry.dispose(); material.dispose(); ribbonGeo1.dispose(); ribbonGeo2.dispose(); ribbonMat.dispose();
  }, [geometry, material, ribbonGeo1, ribbonGeo2, ribbonMat]);

  useLayoutEffect(() => {
    const inst = mesh.current;
    if (!inst) return;
    inst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ribbon1.current?.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ribbon2.current?.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    const dummy = new THREE.Object3D();
    items.forEach((item, i) => {
      inst.setColorAt(i, item.color);
      dummy.position.copy(item.target);
      dummy.scale.setScalar(item.size);
      dummy.rotation.set(0, item.seed, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);
      ribbon1.current?.setMatrixAt(i, dummy.matrix);
      ribbon2.current?.setMatrixAt(i, dummy.matrix);
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    for (const rim of [ribbon1.current, ribbon2.current]) {
      if (rim) rim.instanceMatrix.needsUpdate = true;
    }
  }, [items]);

  const scratch = useMemo(() => ({
    dummy: new THREE.Object3D(), pos: new THREE.Vector3(), localPointer: new THREE.Vector3(),
  }), []);

  useFrame((state, delta) => {
    const inst = mesh.current;
    if (!inst) return;
    const dt = Math.min(delta, 0.05);
    const time = state.clock.elapsedTime;
    const settings = WEIGHT[kind];
    const goal = transition.current.progress;
    const gesture = interaction.current;
    scratch.localPointer.copy(gesture.pointerWorld).applyAxisAngle(
      THREE.Object3D.DEFAULT_UP, -gesture.angle,
    );

    items.forEach((item, i) => {
      item.progress = damp(item.progress, goal, settings.lerpSpeed, dt);
      const chaosWeight = 1 - item.progress;
      scratch.pos.copy(item.chaos).lerp(item.target, item.progress);
      scratch.pos.x += Math.sin(time * 0.45 + item.seed) * 0.27 * chaosWeight;
      scratch.pos.y += Math.cos(time * 0.38 + item.seed * 1.3) * 0.23 * chaosWeight;
      scratch.pos.z += Math.cos(time * 0.34 + item.seed) * 0.22 * chaosWeight;

      if (gesture.pointerActive) {
        const dx = scratch.pos.x - scratch.localPointer.x;
        const dy = scratch.pos.y - scratch.localPointer.y;
        const dz = scratch.pos.z - scratch.localPointer.z;
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) + 0.0001;
        if (dist < 3.2) {
          const strength = Math.pow(1 - dist / 3.2, 2) * 25 * settings.push * dt;
          item.velocity.x += (dx / dist) * strength;
          item.velocity.y += (dy / dist) * strength;
          item.velocity.z += (dz / dist) * strength;
        }
      }

      item.velocity.multiplyScalar(Math.exp(-3.2 * dt));
      item.offset.addScaledVector(item.velocity, dt);
      item.offset.multiplyScalar(Math.exp(-2.3 * dt));
      scratch.pos.add(item.offset);
      const wobble = Math.sin(time * 1.2 + item.seed) * settings.sway;
      scratch.pos.y += wobble * item.progress;

      scratch.dummy.position.copy(scratch.pos);
      scratch.dummy.rotation.set(
        Math.sin(time * 0.43 + item.seed) * 0.13 + chaosWeight * time * 0.11,
        item.seed + time * (kind === 'light' ? 0.10 : 0.03) * chaosWeight,
        Math.cos(time * 0.37 + item.seed) * 0.12,
      );
      const pulse = kind === 'light' ? 1 + Math.sin(time * 3.7 + item.seed * 2) * 0.18 : 1;
      scratch.dummy.scale.setScalar(item.size * pulse);
      scratch.dummy.updateMatrix();
      inst.setMatrixAt(i, scratch.dummy.matrix);
      if (kind === 'gift') {
        ribbon1.current?.setMatrixAt(i, scratch.dummy.matrix);
        ribbon2.current?.setMatrixAt(i, scratch.dummy.matrix);
      }
    });
    inst.instanceMatrix.needsUpdate = true;
    if (kind === 'gift') {
      if (ribbon1.current) ribbon1.current.instanceMatrix.needsUpdate = true;
      if (ribbon2.current) ribbon2.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group>
      <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} />
      {kind === 'gift' && (
        <>
          <instancedMesh ref={ribbon1} args={[ribbonGeo1, ribbonMat, count]} frustumCulled={false} />
          <instancedMesh ref={ribbon2} args={[ribbonGeo2, ribbonMat, count]} frustumCulled={false} />
        </>
      )}
    </group>
  );
}
