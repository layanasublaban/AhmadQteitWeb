import { useEffect, useRef, useState } from 'react';
import heroAhmad from '../../assets/hero-ahmad.png';
import { CandleChart } from './CandleChart';
import { clamp, prefersReducedMotion } from '../lib/motion';
import { useLang } from '../lib/i18n';

/** Order-flow terminal hero: candles + zones behind, order tags pop in, photo in front. */
export function Hero() {
  const { t } = useLang();
  const hero = useRef<HTMLElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const [go, setGo] = useState(false);
  const [tags, setTags] = useState({ t0: false, t1: false, t2: false });
  const [narrow, setNarrow] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width:900px)').matches,
  );
  useEffect(() => {
    const mq = window.matchMedia('(max-width:900px)');
    const on = () => setNarrow(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // entrance sequence: hero, then tags one by one
  useEffect(() => {
    if (prefersReducedMotion()) {
      setGo(true);
      setTags({ t0: true, t1: true, t2: true });
      return;
    }
    const on = (k: 't0' | 't1' | 't2', ms: number) =>
      window.setTimeout(() => setTags((t) => ({ ...t, [k]: true })), ms);
    const ids = [window.setTimeout(() => setGo(true), 120), on('t1', 1800), on('t2', 3600), on('t0', 5200)];
    return () => ids.forEach(clearTimeout);
  }, []);

  // parallax: photo drifts down, copy fades and rises
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let ticking = false;
    const tick = () => {
      ticking = false;
      const h = hero.current, p = photo.current, c = copy.current;
      const y = window.scrollY || 0;
      if (!h || !p || !c || y > h.offsetHeight + 100) return;
      const k = clamp(y / h.offsetHeight, 0, 1);
      p.style.transform = `translate3d(-50%,${(y * 0.07).toFixed(1)}px,0)`;
      c.style.opacity = clamp(1 - k * 1.5, 0, 1).toFixed(3);
      c.style.transform = `translate3d(0,${(-y * 0.1).toFixed(1)}px,0)`;
    };
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(tick);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section className={'hero' + (go ? ' go' : '')} id="top" data-opt="d" ref={hero}>
      <div className="hero-fx" aria-hidden="true">
        <div className="fxd" style={{ position: 'absolute', inset: 0 }}>
          <CandleChart narrow={narrow} />
          <span className={'ftag pk' + (tags.t0 ? ' on' : '')} id="t0" style={narrow ? { left: '60%', top: '27%' } : { left: '62%', top: '50%' }}>
            Sell | -1 LMT | 1,205 $
          </span>
          <span className={'ftag gn' + (tags.t1 ? ' on' : '')} id="t1" style={narrow ? { left: '3%', top: '40%' } : { left: '6%', top: '70%' }}>
            +1 QTY | 520 $
          </span>
          <span className={'ftag or' + (tags.t2 ? ' on' : '')} id="t2" style={narrow ? { left: '62%', top: '45%' } : { left: '66%', top: '62%' }}>
            Stop | -435 $
          </span>
        </div>
      </div>
      <div className="hero-copy" id="hText" ref={copy}>
        <h1 className="rv" style={{ '--d': '.15s' }}>
          {t('Dr. Ahmad ', 'د. أحمد ')}<em>{t('Qteit', 'اقطيط')}</em>
        </h1>
        <div className="hero-cta rv" style={{ '--d': '.45s' }}>
          <a className="btn btn-gold" href="#apply">{t('Book a consultation', 'احجز استشارة')}</a>
          <a className="link" href="#clients">{t('See client results', 'شاهد نتائج العملاء')}</a>
        </div>
      </div>
      <div className="hero-photo">
        <div className="ph" id="hAhmad" ref={photo}>
          <img src={heroAhmad} alt={t('Ahmad Qteit smiling, in a dark blazer', 'أحمد اقطيط مبتسمًا ببدلة داكنة')} />
        </div>
      </div>
      <div className="hero-cta hero-cta-m" aria-label={t('Quick actions', 'إجراءات سريعة')}>
        <a className="btn btn-gold" href="#apply">{t('Book a consultation', 'احجز استشارة')}</a>
        <a className="link" href="#clients">{t('See client results', 'شاهد نتائج العملاء')}</a>
      </div>
    </section>
  );
}
