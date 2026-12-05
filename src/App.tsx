import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import * as THREE from 'three';
import { Crown, Diamond, Hand, MoveHorizontal, MousePointer2, RotateCcw, Sparkles } from 'lucide-react';
import { LuxuryScene } from './components/Scene';
import { SecretGift } from './components/SecretGift';
import type { InteractionState, TreeMode } from './lib/types';

const edition = '2026 · THE HOLIDAY COLLECTION';

function OrnamentsDivider() {
  return (
    <div className="ornaments-divider" aria-hidden="true">
      <span className="rule" /><Diamond size={8} strokeWidth={1.4} /><span className="rule" />
    </div>
  );
}

export default function App() {
  const [mode, setMode] = useState<TreeMode>('FORMED');
  const [reducedDetail, setReducedDetail] = useState(() => typeof window !== 'undefined' &&
    (window.innerWidth < 720 || window.matchMedia('(prefers-reduced-motion: reduce)').matches));
  const stageRef = useRef<HTMLDivElement>(null);
  const interaction = useRef<InteractionState>({
    pressed: false,
    pointerActive: false,
    lastX: 0,
    lastTimestamp: 0,
    angle: 0.16,
    angularVelocity: 0,
    ndcX: 0,
    ndcY: 0,
    pointerWorld: new THREE.Vector3(0, 0, 3),
  });

  useEffect(() => {
    const onResize = () => setReducedDetail(window.innerWidth < 720 ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const onBlur = () => {
      interaction.current.pressed = false;
      interaction.current.pointerActive = false;
    };
    const onKeydown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        setMode((current) => current === 'FORMED' ? 'CHAOS' : 'FORMED');
      }
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('blur', onBlur);
    window.addEventListener('keydown', onKeydown);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('keydown', onKeydown);
    };
  }, []);

  const trackPointer = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const stage = stageRef.current;
    if (!stage) return;
    const bounds = stage.getBoundingClientRect();
    interaction.current.ndcX = (e.clientX - bounds.left) / bounds.width * 2 - 1;
    interaction.current.ndcY = 1 - (e.clientY - bounds.top) / bounds.height * 2;
    interaction.current.pointerActive = true;
  }, []);

  const pointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-ui]')) return;
    trackPointer(e);
    const g = interaction.current;
    g.pressed = true;
    g.lastX = e.clientX;
    g.lastTimestamp = e.timeStamp;
    g.angularVelocity = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const pointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    trackPointer(e);
    const g = interaction.current;
    if (!g.pressed) return;
    const dx = e.clientX - g.lastX;
    const dt = Math.max(0.012, Math.min(0.08, (e.timeStamp - g.lastTimestamp) / 1000));
    const movement = dx * 0.010;
    g.angle += movement;
    const impulse = THREE.MathUtils.clamp(movement / dt, -9, 9);
    g.angularVelocity = THREE.MathUtils.lerp(g.angularVelocity, impulse, 0.43);
    g.lastX = e.clientX;
    g.lastTimestamp = e.timeStamp;
  };

  const pointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    // If the user pauses before releasing, the earlier flick impulse should expire.
    const elapsed = Math.max(0, (e.timeStamp - interaction.current.lastTimestamp) / 1000);
    interaction.current.angularVelocity *= Math.exp(-9.0 * elapsed);
    interaction.current.pressed = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const resetSpin = () => {
    interaction.current.angle = 0.16;
    interaction.current.angularVelocity = 0;
  };

  return (
    <div className="luxury-app" onPointerDown={pointerDown} onPointerMove={pointerMove}
      onPointerUp={pointerUp} onPointerCancel={pointerUp}
      onPointerLeave={() => { if (!interaction.current.pressed) interaction.current.pointerActive = false; }}>
      <div className="backdrop-grain" aria-hidden="true" />
      <div className="frame frame-top-left" aria-hidden="true" />
      <div className="frame frame-top-right" aria-hidden="true" />
      <div className="frame frame-bottom-left" aria-hidden="true" />
      <div className="frame frame-bottom-right" aria-hidden="true" />

      <header className="page-header relative z-20" data-ui>
        <div className="brandmark">
          <div className="brand-icon"><Crown size={25} strokeWidth={1.15} /></div>
          <div className="brand-name">THE GRAND <span>COLLECTION</span><small>MAISON DE NOËL</small></div>
        </div>
        <div className="edition-label">{edition}</div>
        <div className="live-indicator"><span className="live-dot" /> AN INTERACTIVE EXPERIENCE</div>
      </header>

      <main className="hero-layout">
        <section className="editorial" data-ui>
          <div className="overline"><span className="tiny-spark">✦</span> THE MAGIC OF THE SEASON <span className="eyebrow-line" /></div>
          <div className="title-group">
            <h1>GRAND<br /><em>LUXURY</em><br /><span>CHRISTMAS</span></h1>
            <p className="display-subtitle">A celebration of light & wonder.</p>
          </div>
          <OrnamentsDivider />
          <p className="editorial-copy">
            当祖母绿遇见鎏金，<br />让圣诞的每一道光芒，都拥有自己的舞步。<br />
            <span>轻轻挥动，唤醒一场流动的金色魔法。</span>
          </p>
          <div className="editorial-bottom">
            <div className="edition-stamp">NO. 01 <span> / WINTER EXCLUSIVE</span></div>
            <div className="stamp-ornament">✧</div>
          </div>
        </section>

        <div className="stage-wrap" ref={stageRef} aria-label="可挥动旋转并交互的三维圣诞树">
          <div className="stage-aura stage-aura-one" aria-hidden="true" />
          <div className="stage-aura stage-aura-two" aria-hidden="true" />
          <div className="stage-ring" aria-hidden="true" />
          <div className="canvas-layer">
            <LuxuryScene mode={mode} interaction={interaction} reducedDetail={reducedDetail} />
          </div>
          <SecretGift visible={mode === 'FORMED'} />
          <div className="tree-caption" data-ui>
            <div className="caption-diamond">✧</div>
            <div><strong>THE GOLDEN EVERGREEN</strong><small>EST. IN A MOMENT OF WONDER</small></div>
            <div className="caption-diamond">✧</div>
          </div>
        </div>

        <aside className="control-panel" data-ui>
          <div className="panel-topline"><span>THE EXPERIENCE</span><Sparkles size={15} strokeWidth={1.4} /></div>
          <div className="panel-monogram">G<span>✦</span>L</div>
          <div className="panel-title">YOUR MOMENT<br /><em>OF MAGIC</em></div>
          <p className="panel-description">一念散作星河，一念归于圣诞。</p>
          <div className="panel-rule" />
          <div className="mode-heading">CHOOSE A MOMENT <span>01 / 02</span></div>
          <div className="mode-stack" role="group" aria-label="圣诞树形态">
            <button type="button" className={`mode-button ${mode === 'FORMED' ? 'mode-active' : ''}`}
              onClick={() => setMode('FORMED')} aria-pressed={mode === 'FORMED'}>
              <span className="button-icon">✦</span><span className="mode-content"><strong>聚合成树</strong><small>THE GRAND REVEAL</small></span>
              <span className="button-arrow">↗</span>
            </button>
            <button type="button" className={`mode-button ${mode === 'CHAOS' ? 'mode-active' : ''}`}
              onClick={() => setMode('CHAOS')} aria-pressed={mode === 'CHAOS'}>
              <span className="button-icon">✧</span><span className="mode-content"><strong>散落星河</strong><small>SCATTER THE MAGIC</small></span>
              <span className="button-arrow">↗</span>
            </button>
          </div>
          <div className="panel-rule divider-roomy" />
          <div className="gestures-heading">A TOUCH OF WONDER</div>
          <div className="gesture-row"><div className="gesture-symbol"><MoveHorizontal size={19} strokeWidth={1.35} /></div>
            <div><strong>SWIPE TO SPIN</strong><span>拖动、甩动，感受真实旋转惯性</span></div></div>
          <div className="gesture-row"><div className="gesture-symbol"><MousePointer2 size={18} strokeWidth={1.4} /></div>
            <div><strong>MAGICAL GOLD DUST</strong><span>移动光标，让金粉追随你的指尖</span></div></div>
          <div className="panel-bottom"><span><span className="status-indicator" /> {mode === 'FORMED' ? 'TREE IN BLOOM' : 'MAGIC UNBOUND'}</span>
            <button type="button" onClick={resetSpin} title="重置旋转" aria-label="重置旋转"><RotateCcw size={15} /></button>
          </div>
        </aside>
      </main>

      <footer className="footer-bar relative z-20" data-ui>
        <div className="footer-glyph"><Diamond size={10} /> HANDCRAFTED IN LIGHT <Diamond size={10} /></div>
        <div className="footer-instruction"><Hand size={13} /> DRAG TO ROTATE <span>·</span> MOVE TO ATTRACT GOLD DUST <span>·</span> SPACE TO TRANSFORM</div>
        <div className="footer-copyright">A LITTLE EXCESS. A LOT OF MAGIC. <span>© 2026</span></div>
      </footer>
    </div>
  );
}
