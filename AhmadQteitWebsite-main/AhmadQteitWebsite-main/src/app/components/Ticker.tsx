import { useLang } from '../lib/i18n';

const EN = ['MINDSET', 'DIAGNOSIS', 'DISCIPLINE', 'PRECISION', 'STRATEGY', 'RESILIENCE', 'CONVICTION', 'LEADERSHIP', 'COMPOSURE', 'VENTURE', 'CLARITY', 'EDGE'];
const AR = ['العقلية', 'التشخيص', 'الانضباط', 'الدقة', 'الاستراتيجية', 'الصلابة', 'اليقين', 'القيادة', 'الهدوء', 'المبادرة', 'الوضوح', 'الأفضلية'];

const ECG = 'M0 8H11L14 2L19 14L22 8H40';
const CANDLES = 'M5 11V5M13 14V7M21 10V2M29 12V4M37 7V1';

function Group({ words, hidden }: { words: string[]; hidden?: boolean }) {
  return (
    <div className="tk-g" aria-hidden={hidden ? true : undefined}>
      {words.map((w, i) => (
        <span className="tk" key={w}>
          <i className={'ec' + (i % 2 ? ' cd' : '')}>
            <svg viewBox="0 0 40 16" aria-hidden="true"><path d={i % 2 ? CANDLES : ECG} /></svg>
          </i>
          {w}
          <em>&#9650;</em>
        </span>
      ))}
    </div>
  );
}

export function Ticker() {
  const { lang, t } = useLang();
  const words = lang === 'ar' ? AR : EN;
  return (
    <div className="ticker" role="region" aria-label={t('Mindset, discipline, precision, strategy, resilience, leadership.', 'العقلية، الانضباط، الدقة، الاستراتيجية، الصلابة، القيادة.')}>
      <div className="tk-view">
        <div className="tk-track">
          <Group words={words} />
          <Group words={words} hidden />
        </div>
      </div>
    </div>
  );
}
