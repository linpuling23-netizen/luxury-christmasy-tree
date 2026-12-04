import { Component, Suspense, useEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Foliage } from './Foliage';
import { GoldDust } from './GoldDust';
import { Ornaments } from './Ornaments';
import { CrownStar, GoldenGarlands, RoyalPedestal } from './LuxuryAccents';
import { damp } from '../lib/treeMath';
import type { InteractionState, TransitionState, TreeMode } from '../lib/types';

class EnvironmentFallback extends Component<{ children: ReactNode }, { unavailable: boolean }> {
  state = { unavailable: false };
  static getDerivedStateFromError() { return { unavailable: true }; }
  render() { return this.state.unavailable ? null : this.props.children; }
}

interface Props {
  mode: TreeMode;
  interaction: React.RefObject<InteractionState>;
  reducedDetail: boolean;
}

function TreeWorld({ mode, interaction, reducedDetail }: Props) {
  const root = useRef<THREE.Group>(null);
  const transition = useRef<TransitionState>({ progress: 1, target: 1 });

  useEffect(() => {
    transition.current.target = mode === 'FORMED' ? 1 : 0;
  }, [mode]);

  useFrame((_state, delta) => {
    const dt = Math.min(delta, 0.06);
    const trans = transition.current;
    trans.progress = damp(trans.progress, trans.target, 1.12, dt);

    const gesture = interaction.current;
    if (!gesture.pressed) {
      gesture.angle += gesture.angularVelocity * dt;
      gesture.angularVelocity *= Math.exp(-2.12 * dt);
      if (Math.abs(gesture.angularVelocity) < 0.002) gesture.angularVelocity = 0;
    }
    if (root.current) root.current.rotation.y = gesture.angle;
  });

  return (
    <>
      <ambientLight intensity={0.56} color="#c8f3d7" />
      <hemisphereLight args={['#e4f8ed', '#112418', 2.15]} />
      <directionalLight position={[5, 9, 7]} intensity={2.1} color="#ffdda0" />
      <directionalLight position={[-7, 4, -4]} intensity={2.9} color="#d7bf73" />
      <pointLight position={[1, -1, 6]} intensity={75} distance={19} decay={2} color="#efc677" />
      <pointLight position={[-5, 3.5, 1]} intensity={36} distance={16} decay={2} color="#0bbf8b" />
      <EnvironmentFallback>
        <Suspense fallback={null}>
          <Environment preset="lobby" background={false} />
        </Suspense>
      </EnvironmentFallback>

      <group ref={root}>
        <Foliage transition={transition} count={reducedDetail ? 11000 : 22500} />
        <Ornaments kind="gift" count={reducedDetail ? 32 : 58} transition={transition} interaction={interaction} />
        <Ornaments kind="bauble" count={reducedDetail ? 125 : 235} transition={transition} interaction={interaction} />
        <Ornaments kind="light" count={reducedDetail ? 420 : 760} transition={transition} interaction={interaction} />
        <GoldenGarlands transition={transition} />
        <CrownStar transition={transition} />
        <RoyalPedestal transition={transition} />
      </group>
      <GoldDust interaction={interaction} count={reducedDetail ? 550 : 1150} />
      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={0.8} intensity={1.2} luminanceSmoothing={0.22} mipmapBlur />
        <Vignette offset={0.29} darkness={0.47} eskil={false} />
      </EffectComposer>
    </>
  );
}

export function LuxuryScene({ mode, interaction, reducedDetail }: Props) {
  return (
    <Canvas
      gl={{ alpha: true, antialias: !reducedDetail, powerPreference: 'high-performance' }}
      camera={{ position: [0, 4, 20], fov: 42, near: 0.1, far: 80 }}
      dpr={[1, reducedDetail ? 1.25 : 1.8]}
      style={{ width: '100%', height: '100%', touchAction: 'none', background: 'transparent' }}
      fallback={<div className="webgl-warning">当前浏览器不支持 WebGL，请尝试最新版 Chrome 或 Safari。</div>}
    >
      <TreeWorld mode={mode} interaction={interaction} reducedDetail={reducedDetail} />
    </Canvas>
  );
}
