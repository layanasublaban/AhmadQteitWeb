import { useEffect, useRef, useState } from 'react';
import logoMark from '../../assets/logo-mark.png';
import { clamp } from '../lib/motion';
import { useLang } from '../lib/i18n';

/** Scroll progress bar + sticky header. Header turns solid after 40px. */
export function Nav() {
  const bar = useRef<HTMLDivElement>(null);
  const [solid, setSolid] = useState(false);
  const { lang, setLang, t } = useLang();

  useEffect(() => {
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const y = window.scrollY || 0;
        const h = document.documentElement.scrollHeight - window.innerHeight;
        if (bar.current) bar.current.style.transform = `scaleX(${h > 0 ? clamp(y / h, 0, 1) : 0})`;
        setSolid(y > 40);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <>
      <div className="bar" id="bar" ref={bar}></div>
      <header className={'nav' + (solid ? ' solid' : '')} id="nav">
        <div className="nav-in">
          <a className="brand" href="#top" aria-label={t('Ahmad Qteit, home', 'أحمد اقطيط، الرئيسية')}>
            <img src={logoMark} alt="" />
            <span>{t('Ahmad Qteit', 'أحمد اقطيط')}</span>
          </a>
          <nav className="links" aria-label={t('Main', 'القائمة الرئيسية')}>
            <a href="#results">{t('Results', 'النتائج')}</a>
            <a href="#method">{t('Method', 'الأسلوب')}</a>
            <a href="#story">{t('Story', 'قصتي')}</a>
            <a href="#community">{t('Community', 'المجتمع')}</a>
          </nav>
          <div className="nav-r">
            <button type="button" className="lang" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label={t('Switch to Arabic', 'Switch to English')} lang={lang === 'ar' ? 'en' : 'ar'}>
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <a className="btn btn-gold" href="#apply">{t('Book', 'احجز')}</a>
          </div>
        </div>
      </header>
    </>
  );
}
