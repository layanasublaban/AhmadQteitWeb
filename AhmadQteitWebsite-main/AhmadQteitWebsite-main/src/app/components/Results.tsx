import { CountUp } from '../hooks/CountUp';
import { useLang } from '../lib/i18n';

/** My results: the account statistics, Jan 1 to Nov 17, 2026. */
export function Results() {
  const { t } = useLang();
  return (
    <section className="sec results" id="results">
      <div className="wrap">
        <h2 className="sec-t rv">{t('My results', 'نتائجي')}</h2>
        <p className="sec-s rv">{t('Jan 1 to Nov 17, 2026', 'من 1 يناير إلى 17 نوفمبر 2026')}</p>
        <div className="rs-grid">
          {/* Net profit: gross profit split into what I kept and what I lost */}
          <div className="rs-net rv rs-draw">
            <span className="rs-k">{t('Net profit', 'صافي الربح')}</span>
            <CountUp className="rs-big" value={117235} prefix="$" />
            <div className="rs-sbar" role="img" aria-label={t('69% of gross profit kept, 31% lost', 'احتفظت بـ 69% من إجمالي الربح وخسرت 31%')}>
              <i className="w" style={{ '--w': '69%' }}></i>
              <i className="x" style={{ '--w': '31%' }}></i>
            </div>
            <div className="rs-sl three">
              <div><b className="gw">$169,850</b><span>{t('Gross profit', 'إجمالي الربح')}</span></div>
              <div><b><bdi dir="ltr">−$52,615</bdi></b><span>{t('Gross loss', 'إجمالي الخسارة')}</span></div>
              <div><b className="gw">69%</b><span>{t('Kept', 'المتبقي')}</span></div>
            </div>
          </div>

          {/* 425 trades: one clear split */}
          <div className="rs-split rv rs-draw" style={{ '--d': '.12s' }}>
            <span className="rs-k">{t('Trades taken', 'عدد الصفقات')}</span>
            <CountUp className="rs-big sm" value={425} />
            <div className="rs-sbar" role="img" aria-label={t('277 winning trades and 148 losing trades', '277 صفقة رابحة و148 صفقة خاسرة')}>
              <i className="w" style={{ '--w': '65.2%' }}></i>
              <i className="x" style={{ '--w': '34.8%' }}></i>
            </div>
            <div className="rs-sl">
              <div><b className="gw">277</b><span>{t('winning trades', 'صفقة رابحة')}</span></div>
              <div><b>148</b><span>{t('losing trades', 'صفقة خاسرة')}</span></div>
            </div>
          </div>

          {/* Key figures, each with its plain-language meaning */}
          <div className="rs-fig rv rs-draw" style={{ '--d': '.05s' }}>
            <div className="rs-f">
              <CountUp className="rs-n" value={65} suffix="%" />
              <b>{t('Win rate', 'نسبة الصفقات الرابحة')}</b>
              <p>{t('277 of 425 trades finished in profit.', '277 من أصل 425 صفقة انتهت بربح.')}</p>
            </div>
            <div className="rs-f">
              <CountUp className="rs-n" value={275.85} decimals={2} prefix="$" />
              <b>{t('Expectancy per trade', 'العائد المتوقع لكل صفقة')}</b>
              <p>{t('What I make on average per trade, after counting every loss.', 'ما أربحه في المتوسط لكل صفقة بعد احتساب كل الخسائر.')}</p>
            </div>
            <div className="rs-f">
              <CountUp className="rs-n" value={18720} prefix="$" />
              <b>{t('Maximum drawdown', 'أقصى تراجع')}</b>
              <p>{t('The biggest drop from a peak in the account during this period.', 'أكبر تراجع من قمة الحساب خلال هذه الفترة.')}</p>
            </div>
          </div>
        </div>
        <p className="rs-cap rv">{t('Past results do not guarantee future results.', 'النتائج السابقة لا تضمن نتائج مستقبلية.')}</p>
      </div>
    </section>
  );
}
