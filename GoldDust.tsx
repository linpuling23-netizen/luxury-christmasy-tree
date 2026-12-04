import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { seededRandom } from '../lib/treeMath';
import type { InteractionState } from '../lib/types';

const vertex = /* glsl */ `
  attribute float aSize;
  attribute float aSeed;
  uniform float uDpr;
  uniform float uTime;
  varying float vSeed;
  void main() {
    vec4 view = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * view;
    gl_PointSize = min(17.0, aSize * uDpr * 85.0 / max(5.0, -view.z));
    vSeed = aSeed + 0.10 * sin(uTime + aSeed * 26.0);
  }
`;
const fragment = /* glsl */ `
  varying float vSeed;
  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float r = length(centered);
    if (r > 0.5) discard;
    float spokes = pow(abs(cos(atan(centered.y, centered.x) * 3.0)), 22.0);
    float spark = exp(-r * r * 31.0) + spokes * exp(-r * r * 10.0) * 0.28;
    float halo = exp(-r * r * 9.0) * 0.19;
    float alpha = (spark + halo) * (0.56 + fract(vSeed * 5.0) * 0.45);
    vec3 golden = mix(vec3(1.35, 0.69, 0.17), vec3(1.65, 1.24, 0.65), fract(vSeed * 3.0));
    gl_FragColor = vec4(golden, alpha);
  }
`;

interface Props {
  interaction: React.RefObject<InteractionState>;
  count: number;
}

/** Actual pointer-gravity physics: cursor attraction, orbital swirl, drag and drifting anchors. */
export function GoldDust({ interaction, count }: Props) {
  const pointsRef = useRef<THREE.Points>(null);
  const data = useMemo(() => {
    const rand = seededRandom(831307);
    const positions = new Float32Array(count * 3);
    const anchor = new Float32Array(count * 3);
    const velocity = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const j = i * 3;
      positions[j] = (rand() - 0.5) * 19;
      positions[j + 1] = (rand() - 0.5) * 13;
      positions[j + 2] = (rand() - 0.5) * 9;
      anchor.set(positions.subarray(j, j + 3), j);
      sizes[i] = 0.3 + rand() * 1.4;
      seeds[i] = rand();
    }
    return { positions, anchor, velocity, sizes, seeds };
  }, [count]);
  const material = useMemo(() => new THREE.ShaderMaterial({
    uniforms: { uDpr: { value: 1 }, uTime: { value: 0 } },
    vertexShader: vertex, fragmentShader: fragment,
    transparent: true, depthWrite: false,
    blending: THREE.AdditiveBlending, toneMapped: false,
  }), []);
  useEffect(() => () => material.dispose(), [material]);

  const scratch = useMemo(() => ({
    screen: new THREE.Vector3(), direction: new THREE.Vector3(), cursor: new THREE.Vector3(),
  }), []);

  useFrame(({ camera, gl, clock }, delta) => {
    const dt = Math.min(delta, 0.04);
    const elapsed = clock.elapsedTime;
    const gesture = interaction.current;
    scratch.screen.set(gesture.ndcX, gesture.ndcY, 0.5).unproject(camera);
    scratch.direction.copy(scratch.screen).sub(camera.position).normalize();
    const alongRay = (3.0 - camera.position.z) / (scratch.direction.z || -0.001);
    scratch.cursor.copy(camera.position).addScaledVector(scratch.direction, alongRay);
    gesture.pointerWorld.copy(scratch.cursor);

    const { positions: p, anchor: a, velocity: v, seeds } = data;
    const pull = gesture.pointerActive ? 1 : 0;
    for (let i = 0; i < count; i++) {
      const j = 3 * i;
      const seed = seeds[i];
      // A weak spring pulls motes back into the field when the hand moves away.
      const springX = (a[j] - p[j]) * 0.36;
      const springY = (a[j + 1] - p[j + 1]) * 0.25;
      const springZ = (a[j + 2] - p[j + 2]) * 0.32;
      let fx = springX + Math.sin(elapsed * 0.39 + seed * 13) * 0.12;
      let fy = springY - 0.042;
      let fz = springZ + Math.cos(elapsed * 0.31 + seed * 19) * 0.10;

      if (pull > 0) {
        const dx = scratch.cursor.x - p[j];
        const dy = scratch.cursor.y - p[j + 1];
        const dz = scratch.cursor.z - p[j + 2];
        const distanceSquared = dx * dx + dy * dy + dz * dz;
        const influence = 20.0 / (distanceSquared + 3.8);
        const falloff = Math.min(1.0, influence);
        fx += dx * influence * 2.2;
        fy += dy * influence * 2.2;
        fz += dz * influence * 1.45;
        // Tangential force makes particles spiral around the gesture.
        fx += -dy * falloff * 1.05;
        fy += dx * falloff * 1.05;
      }

      v[j] = (v[j] + fx * dt) * Math.exp(-1.92 * dt);
      v[j + 1] = (v[j + 1] + fy * dt) * Math.exp(-1.92 * dt);
      v[j + 2] = (v[j + 2] + fz * dt) * Math.exp(-1.92 * dt);
      p[j] += v[j] * dt;
      p[j + 1] += v[j + 1] * dt;
      p[j + 2] += v[j + 2] * dt;
    }
    if (pointsRef.current) {
      const attribute = pointsRef.current.geometry.getAttribute('position') as THREE.BufferAttribute;
      attribute.needsUpdate = true;
    }
    material.uniforms.uDpr.value = Math.min(gl.getPixelRatio(), 2);
    material.uniforms.uTime.value = elapsed;
  });

  return (
    <points ref={pointsRef} frustumCulled={false} renderOrder={4}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[data.positions, 3]} />
        <bufferAttribute attach="attributes-aSize" args={[data.sizes, 1]} />
        <bufferAttribute attach="attributes-aSeed" args={[data.seeds, 1]} />
      </bufferGeometry>
      <primitive object={material} attach="material" />
    </points>
  );
}
