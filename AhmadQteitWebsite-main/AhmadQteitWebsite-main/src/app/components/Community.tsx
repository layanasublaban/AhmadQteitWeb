import logoMark from '../../assets/logo-mark.png';
import { useLang } from '../lib/i18n';
import { safeUrl, useContent } from '../lib/content';

/** The invite link is set in the admin panel (Settings). Until then the button points to the booking form. */

/** A quiet, open-door community strip shown before the booking form. */
export function Community() {
  const { t } = useLang();
  const COMMUNITY_LINK = safeUrl(useContent().settings.community_url) || '#apply';
  return (
    <section className="sec community" id="community">
      <div className="wrap">
        <div className="cm-panel rv">
          <div className="cm-ring" aria-hidden="true">
            <i></i><i></i><i></i>
            <img src={logoMark} alt="" />
          </div>
          <div className="cm-text">
            <h2>{t('You do not have to learn this alone.', 'ما رح تتعلم كل هاد لحالك.')}</h2>
            <p>
              {t(
                'I have a community of people learning order flow and options flow together. Ask questions, share charts, grow with others. Anyone can join.',
                'عندي مجتمع من الناس بتعلّموا Order Flow وOptions Flow. اسأل، وشارك صفقاتك وتحليلاتك، واستفد من خبرات غيرك. الانضمام مفتوح للجميع.',
              )}
            </p>
          </div>
          <a className="btn btn-gold cm-btn" href={COMMUNITY_LINK}>{t('Join the community', 'انضم إلى المجتمع')}</a>
        </div>
      </div>
    </section>
  );
}
