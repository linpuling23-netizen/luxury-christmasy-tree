import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { chaosPoint, seededRandom, treePoint } from '../lib/treeMath';
import type { TransitionState } from '../lib/types';

const vertexShader = /* glsl */ `
  attribute vec3 aChaos;
  attribute float aScale;
  attribute float aTint;
  uniform float uProgress;
  uniform float uTime;
  uniform float uPixelRatio;
  varying float vTint;
  varying float vGlow;
  void main() {
    float p = smoothstep(0.0, 1.0, uProgress);
    vec3 chaos = aChaos + vec3(
      sin(uTime * 0.35 + aTint * 19.0) * 0.18,
      cos(uTime * 0.43 + aTint * 9.0) * 0.13,
      sin(uTime * 0.32 + aTint * 12.0) * 0.18
    ) * (1.0 - p);
    vec3 transformed = mix(chaos, position, p);
    transformed.x += sin(uTime * 0.9 + position.y * 2.8) * 0.026 * p;
    transformed.z += cos(uTime * 0.7 + position.y * 3.2) * 0.026 * p;
    vec4 eye = modelViewMatrix * vec4(transformed, 1.0);
    gl_Position = projectionMatrix * eye;
    gl_PointSize = min(8.5, uPixelRatio * aScale * 57.0 / max(5.0, -eye.z));
    vTint = aTint;
    vGlow = 0.72 + sin(uTime * 1.6 + aTint * 51.7) * 0.15;
  }
`;

const fragmentShader = /* glsl */ `
  varying float vTint;
  varying float vGlow;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float r = length(uv);
    if (r > 0.5) discard;
    float opacity = pow(1.0 - r * 2.0, 1.45);
    vec3 darkEmerald = vec3(0.015, 0.13, 0.082);
    vec3 midEmerald  = vec3(0.042, 0.34, 0.19);
    vec3 jade        = vec3(0.18, 0.58, 0.34);
    vec3 gold        = vec3(1.12, 0.73, 0.29);
    vec3 color = mix(darkEmerald, midEmerald, smoothstep(0.04, 0.75, vTint));
    color = mix(color, jade, smoothstep(0.74, 0.97, vTint) * 0.64);
    color = mix(color, gold, step(0.985, vTint) * 0.85);
    gl_FragColor = vec4(color * vGlow, opacity * 0.93);
  }
`;

interface Props {
  transition: React.RefObject<TransitionState>;
  count: number;
}

export function Foliage({ transition, count }: Props) {
  const { gl } = useThree();
  const attributes = useMemo(() => {
    const rand = seededRandom(20261224);
    const target = new Float32Array(count * 3);
    const chaos = new Float32Array(count * 3);
    const scale = new Float32Array(count);
    const tint = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const t = treePoint(rand);
      const c = chaosPoint(rand);
      target.set(t.toArray(), i * 3);
      chaos.set(c.toArray(), i * 3);
      scale[i] = 0.55 + rand() * 1.35;
      tint[i] = rand();
    }
    return { target, chaos, scale, tint };
  }, [count]);

  const shader = useMemo(() => new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 1 },
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  }), []);

  useEffect(() => () => shader.dispose(), [shader]);
  useFrame((state) => {
    shader.uniforms.uTime.value = state.clock.elapsedTime;
    shader.uniforms.uProgress.value = transition.current.progress;
    shader.uniforms.uPixelRatio.value = Math.min(gl.getPixelRatio(), 2);
  });

  return (
    <points frustumCulled={false} renderOrder={1}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[attributes.target, 3]} />
        <bufferAttribute attach="attributes-aChaos" args={[attributes.chaos, 3]} />
        <bufferAttribute attach="attributes-aScale" args={[attributes.scale, 1]} />
        <bufferAttribute attach="attributes-aTint" args={[attributes.tint, 1]} />
      </bufferGeometry>
      <primitive object={shader} attach="material" />
    </points>
  );
}
