import { useLang } from '../lib/i18n';
import { toEmbed, useContent } from '../lib/content';
import heroAhmad from '../../assets/hero-ahmad.png';

/** The video link is set in the admin panel (Settings). Empty shows his photo as a placeholder. */
export function Story() {
  const { t } = useLang();
  const VIDEO_EMBED = toEmbed(useContent().settings.video_url);
  return (
    <section className="sec story" id="story">
      <div className="wrap">
        <p className="lead2 rv">
          {t('It started with two words.', 'بلّش كل اشي بكلمتين.')}<br /><span className="g">{t('Why not?', 'ليش لا؟')}</span>
        </p>
        <div className="st-video rv">
          {VIDEO_EMBED ? (
            <iframe src={VIDEO_EMBED} title={t('Ahmad Qteit, my story', 'أحمد اقطيط، قصتي')} allow="fullscreen; picture-in-picture" allowFullScreen loading="lazy" referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"></iframe>
          ) : (
            <div className="st-vph" role="img" aria-label={t('Video placeholder with Ahmad', 'مكان الفيديو مع أحمد')}>
              <img className="st-ph" src={heroAhmad} alt="" />
              <div className="st-cap">
                <span className="st-play" aria-hidden="true"><svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M26 20 L46 32 L26 44 Z" fill="currentColor" /></svg></span>
                <b>{t('Watch my story', 'شاهد قصتي')}</b>
                <span>{t('[ My video goes here ]', '[ الفيديو هنا ]')}</span>
              </div>
            </div>
          )}
        </div>
        <div className="cta-row rv" style={{ textAlign: 'center' }}>
          <a className="btn btn-gold" href="#apply">{t('Book a consultation', 'احجز استشارة')}</a>
        </div>
      </div>
    </section>
  );
}
