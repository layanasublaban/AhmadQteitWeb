import { useLang } from '../lib/i18n';
import { useContent } from '../lib/content';

/**
 * Client results and feedback. Real entries come from the admin panel (Testimonials).
 * The built-in entries below are SAMPLE wording only: they are always marked "Sample" on the page
 * until each one is replaced by a real client's words and marked "verified" in the admin panel.
 */
const SAMPLES = [
  { en: 'Before this I was just guessing from the candles. Now I can see who is really in control of the move.', ar: 'قبل كنت بس أخمّن من الشموع. هلأ صرت أشوف مين المسيطر على الحركة.', ren: 'Reads the market with more clarity', rar: 'صار يقرأ السوق بوضوح أكتر' },
  { en: 'Ahmad explains things in a way that finally clicks. No hype, just what the data shows.', ar: 'أحمد بشرح الأشياء بطريقة أخيرًا فهمتها. بدون مبالغة، بس اللي بتقوله الداتا.', ren: 'Finally understands order flow', rar: 'فهم الـ Order Flow أخيرًا' },
  { en: 'I used to enter trades too early. Now I wait for the level and for confirmation.', ar: 'كنت أدخل الصفقة بدري كتير. هلأ بستنى المستوى وبستنى التأكيد.', ren: 'Stopped entering too early', rar: 'بطّل يدخل الصفقات بدري' },
  { en: 'The consultation was honest. He told me exactly what to work on first and what to ignore.', ar: 'الاستشارة كانت صريحة. حكالي بالضبط شو أشتغل عليه أول وشو أتركه.', ren: 'Has a clear plan to follow', rar: 'صار عنده خطة واضحة' },
  { en: 'I thought options flow was only for big funds. He showed me how to use it on my own charts.', ar: 'كنت أفكر الـ Options Flow للشركات الكبيرة بس. علّمني كيف أستفيد منه على شارتي.', ren: 'Uses options flow on his own charts', rar: 'صار يستخدم الـ Options Flow على شارته' },
  { en: 'My trading feels calmer now. I have a routine and I stick to it.', ar: 'تداولي صار أهدى. عندي روتين وملتزم فيه.', ren: 'A calmer, more consistent routine', rar: 'روتين أهدى وأكثر التزامًا' },
];

export function Clients() {
  const { t, lang } = useLang();
  const live = useContent().testimonials;
  const items = live.length
    ? live.map((x) => ({ q: lang === 'ar' ? x.quote_ar || x.quote_en : x.quote_en || x.quote_ar, r: lang === 'ar' ? x.result_ar || x.result_en : x.result_en || x.result_ar, sample: !x.verified }))
    : SAMPLES.map((x) => ({ q: lang === 'ar' ? x.ar : x.en, r: lang === 'ar' ? x.rar : x.ren, sample: true }));
  return (
    <section className="sec clients" id="clients">
      <div className="wrap">
        <h2 className="sec-t rv">{t('Client results & feedback', 'نتائج وآراء العملاء')}</h2>
        <div className="cl-view">
          <div className="cl-track">
            {[0, 1].map((g) => (
              <div className="cl-g" key={g} aria-hidden={g === 1 ? true : undefined}>
                {items.map((c, i) => (
                  <figure className="cl-card" key={i}>
                    {c.sample && <span className="cl-tag">{t('Sample', 'نموذج')}</span>}
                    <blockquote>{'“' + c.q + '”'}</blockquote>
                    <figcaption><b>{c.r}</b></figcaption>
                  </figure>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="rs-cta rv">
          <a className="btn btn-gold" href="#apply">{t('Book a consultation', 'احجز استشارة')}</a>
        </div>
      </div>
    </section>
  );
}
