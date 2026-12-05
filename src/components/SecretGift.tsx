import { useEffect, useState } from 'react';
import { secretWish } from '../secretWish';

type GiftStep = 'closed' | 'envelope' | 'card';

interface Props {
  visible: boolean;
}

/** A discreet, accessible two-step surprise; all 3D interactions remain unchanged. */
export function SecretGift({ visible }: Props) {
  const [step, setStep] = useState<GiftStep>('closed');

  useEffect(() => {
    if (step === 'closed') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setStep('closed');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [step]);

  return (
    <>
      {visible && (
        <button
          type="button"
          className="secret-gift-trigger"
          data-ui
          aria-label="打开树下的一份隐藏礼物"
          title="树下好像有什么……"
          onClick={() => setStep('envelope')}
        >
          <span className="secret-gift-shimmer" aria-hidden="true">✦</span>
          <span className="secret-gift-lid" aria-hidden="true" />
          <span className="secret-gift-body" aria-hidden="true" />
          <span className="secret-gift-ribbon-vertical" aria-hidden="true" />
          <span className="secret-gift-ribbon-horizontal" aria-hidden="true" />
          <span className="secret-gift-bow" aria-hidden="true">✧</span>
        </button>
      )}

      {step !== 'closed' && (
        <div className="secret-surprise-overlay" data-ui role="presentation" onMouseDown={(e) => {
          if (e.currentTarget === e.target) setStep('closed');
        }}>
          <div className="secret-surprise-sparkle" aria-hidden="true" />
          <section className={`secret-surprise-panel ${step === 'card' ? 'secret-surprise-panel-card' : ''}`}
            role="dialog" aria-modal="true" aria-label="一份秘密圣诞礼物">
            <button type="button" className="secret-close" onClick={() => setStep('closed')}
              aria-label="关闭隐藏礼物">×</button>

            {step === 'envelope' ? (
              <div className="secret-envelope-view">
                <div className="secret-envelope-overline">SOMETHING KEPT FOR YOU · NO. 01</div>
                <div className="secret-envelope-art" aria-hidden="true">
                  <div className="secret-envelope-flap" />
                  <div className="secret-envelope-paper" />
                  <div className="secret-envelope-seal">✦</div>
                </div>
                <h2>There is a little secret.</h2>
                <p>那一点红色，藏着一句还没有说出口的祝福。</p>
                <button type="button" className="secret-primary-button" onClick={() => setStep('card')}>
                  拆开这封信 <span aria-hidden="true">↗</span>
                </button>
              </div>
            ) : (
              <div className="secret-card-view">
                <img className="secret-card-image" src="/christmas-secret-card.png"
                  alt="祖母绿与鎏金圣诞贺卡，金色圣诞树上藏着几颗红色装饰" />
                <div className="secret-card-letter">
                  <div className="secret-envelope-overline">{secretWish.heading}</div>
                  <h2>{secretWish.salutation}</h2>
                  {secretWish.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
                  {secretWish.privateHint && <p className="secret-private-hint">{secretWish.privateHint}</p>}
                  <div className="secret-signature">{secretWish.signature}</div>
                  <button type="button" className="secret-secondary-button" onClick={() => setStep('closed')}>
                    把祝福轻轻收好 ✧
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
