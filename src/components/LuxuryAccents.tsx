import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { TREE_BOTTOM, TREE_HEIGHT, TREE_RADIUS, damp } from '../lib/treeMath';
import type { TransitionState } from '../lib/types';

function starShape() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const radius = i % 2 === 0 ? 0.62 : 0.26;
    const theta = (Math.PI / 5) * i + Math.PI / 2;
    const x = Math.cos(theta) * radius;
    const y = Math.sin(theta) * radius;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

export function CrownStar({ transition }: { transition: React.RefObject<TransitionState> }) {
  const root = useRef<THREE.Group>(null);
  const shape = useMemo(starShape, []);
  const geometry = useMemo(() => {
    const extrusion = new THREE.ExtrudeGeometry(shape, {
      depth: 0.12, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.055,
      bevelSegments: 3, steps: 1, curveSegments: 4,
    });
    extrusion.center();
    return extrusion;
  }, [shape]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    if (!root.current) return;
    const p = transition.current.progress;
    const scale = damp(root.current.scale.x, Math.max(0.00001, p), 4.2, delta);
    root.current.scale.setScalar(scale);
    root.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.47) * 0.22;
  });

  return (
    <group ref={root} position={[0, 5.02, 0]}>
      <mesh geometry={geometry}>
        <meshPhysicalMaterial color="#ffdf88" metalness={0.81} roughness={0.1}
          emissive="#ffd66a" emissiveIntensity={0.85} clearcoat={1} />
      </mesh>
      <mesh scale={1.40} geometry={geometry}>
        <meshBasicMaterial color="#f6bb4e" transparent opacity={0.055} depthWrite={false} />
      </mesh>
      <pointLight color="#f6d285" intensity={7} distance={7} decay={2} />
    </group>
  );
}

function ribbonCurve(offset: number): THREE.CatmullRomCurve3 {
  const points: THREE.Vector3[] = [];
  const turns = 4.1;
  const total = 250;
  for (let j = 0; j <= total; j++) {
    const t = j / total;
    const heightT = 0.05 + t * 0.88;
    const radius = TREE_RADIUS * Math.pow(1 - heightT, 0.87) * 1.018;
    const angle = t * turns * Math.PI * 2 + offset;
    points.push(new THREE.Vector3(
      Math.cos(angle) * radius,
      TREE_BOTTOM + heightT * TREE_HEIGHT + Math.sin(angle * 2) * 0.025,
      Math.sin(angle) * radius,
    ));
  }
  return new THREE.CatmullRomCurve3(points);
}

/** Gilded bead-chain garlands take their own path around the scalloped foliage. */
export function GoldenGarlands({ transition }: { transition: React.RefObject<TransitionState> }) {
  const frontMaterial = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#eec478', metalness: 0.92, roughness: 0.12,
    emissive: '#a06d1a', emissiveIntensity: 0.30, transparent: true, opacity: 1,
    depthWrite: false,
  }), []);
  const lowMaterial = useMemo(() => new THREE.MeshBasicMaterial({
    color: '#f2a844', transparent: true, opacity: 0.16,
    depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending,
  }), []);
  const geo1 = useMemo(() => new THREE.TubeGeometry(ribbonCurve(0), 350, 0.033, 6, false), []);
  const geo2 = useMemo(() => new THREE.TubeGeometry(ribbonCurve(Math.PI), 350, 0.024, 6, false), []);
  const glow = useMemo(() => new THREE.TubeGeometry(ribbonCurve(0), 350, 0.075, 5, false), []);
  useEffect(() => () => {
    frontMaterial.dispose(); lowMaterial.dispose(); geo1.dispose(); geo2.dispose(); glow.dispose();
  }, [frontMaterial, lowMaterial, geo1, geo2, glow]);

  useFrame((_state, delta) => {
    const target = transition.current.progress;
    frontMaterial.opacity = damp(frontMaterial.opacity, target, 2.9, delta);
    lowMaterial.opacity = damp(lowMaterial.opacity, target * 0.16, 2.9, delta);
  });

  return (
    <group>
      <mesh geometry={geo1} material={frontMaterial} renderOrder={2} />
      <mesh geometry={geo2} material={frontMaterial} renderOrder={2} />
      <mesh geometry={glow} material={lowMaterial} renderOrder={2} />
    </group>
  );
}

export function RoyalPedestal({ transition }: { transition: React.RefObject<TransitionState> }) {
  const root = useRef<THREE.Group>(null);
  useFrame((_state, delta) => {
    if (!root.current) return;
    const scale = damp(root.current.scale.x, Math.max(0.00001, transition.current.progress), 2.4, delta);
    root.current.scale.setScalar(scale);
  });

  return (
    <group ref={root} position={[0, -4.94, 0]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[3.0, 3.15, 0.34, 80]} />
        <meshPhysicalMaterial color="#0d2b24" metalness={0.60} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.30, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.03, 0.07, 10, 100]} />
        <meshStandardMaterial color="#e6bd67" metalness={0.97} roughness={0.13} emissive="#765016" emissiveIntensity={0.22} />
      </mesh>
      <mesh position={[0, -0.07, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.13, 0.045, 8, 100]} />
        <meshStandardMaterial color="#ab8742" metalness={0.93} roughness={0.2} />
      </mesh>
      <mesh position={[0, -0.09, 0]}>
        <cylinderGeometry args={[2.95, 3.06, 0.09, 80]} />
        <meshStandardMaterial color="#121b16" metalness={0.55} roughness={0.28} />
      </mesh>
    </group>
  );
}
