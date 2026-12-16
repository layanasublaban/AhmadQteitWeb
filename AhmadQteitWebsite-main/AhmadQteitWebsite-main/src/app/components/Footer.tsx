import logoFull from '../../assets/logo-full.png';
import { useLang } from '../lib/i18n';
import { safeUrl, useContent } from '../lib/content';

/** Instagram profile. */
const DEFAULT_INSTAGRAM = 'https://www.instagram.com/ahmad_qtiet';

export function Footer() {
  const { t } = useLang();
  const INSTAGRAM = safeUrl(useContent().settings.instagram_url) || DEFAULT_INSTAGRAM;
  return (
    <footer className="foot">
      <div className="wrap">
        <div className="fgrid">
          <img src={logoFull} alt={t('Ahmad Qteit', 'أحمد اقطيط')} />
          <nav className="fl" aria-label={t('Footer', 'التذييل')}>
            <a href="#results">{t('Results', 'النتائج')}</a>
            <a href="#method">{t('Method', 'الأسلوب')}</a>
            <a href="#story">{t('Story', 'قصتي')}</a>
            <a href="#community">{t('Community', 'المجتمع')}</a>
            <a href="#apply">{t('Book', 'احجز')}</a>
          </nav>
          <div className="fsoc">
            <a href={INSTAGRAM} aria-label={t('Instagram', 'إنستغرام')}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.1" /><circle cx="17.3" cy="6.7" r=".6" fill="currentColor" />
              </svg>
            </a>
          </div>
        </div>
        <div className="legal">
          <p>{t('For education only. Not financial advice. Trading carries a real risk of loss.', 'للأغراض التعليمية فقط. ليست نصيحة مالية. التداول ينطوي على خطر حقيقي للخسارة.')}</p>
          <p>{t('Past results do not guarantee future results.', 'النتائج السابقة لا تضمن نتائج مستقبلية.')}</p>
          <p>{t('© 2026 Ahmad Qteit. All rights reserved.', '© 2026 أحمد اقطيط. جميع الحقوق محفوظة.')}</p>
        </div>
      </div>
    </footer>
  );
}
