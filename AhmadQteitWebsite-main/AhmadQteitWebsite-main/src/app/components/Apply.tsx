import { FormEvent, KeyboardEvent, useMemo, useRef, useState } from 'react';
import { countryOptions } from '../lib/countries';
import { useLang } from '../lib/i18n';
import { CRM_CONFIG, ApplicationPayload, sendToCrm, tierFor } from '../lib/crm';

type Values = Record<string, string>;
type Errors = Record<string, string>;

// [value, English, Arabic, score]. Values stay English so the CRM data and filters never change.
const EXPERIENCE = [
  ['beginner', 'Beginner', 'مبتدئ', 1],
  ['under_1y', 'Less than a year', 'أقل من سنة', 2],
  ['1_3y', '1 to 3 years', 'من سنة إلى 3 سنوات', 3],
  ['3y_plus', 'More than 3 years', 'أكثر من 3 سنوات', 4],
] as const;
const STATUS = [
  ['not_started', 'I have not started yet', 'لم أبدأ بعد', 0],
  ['demo', 'Practicing on a demo account', 'أتدرّب على حساب تجريبي (Demo)', 1],
  ['prop', 'Trading with a prop firm', 'أتداول مع شركة تمويل (Prop Firm)', 2],
  ['live', 'Trading my own live account', 'أتداول بحساب حقيقي', 3],
] as const;
const HOURS = [
  ['lt5', 'Less than 5 hours', 'أقل من 5 ساعات', 0],
  ['5_10', '5 to 10 hours', 'من 5 إلى 10 ساعات', 1],
  ['10p', 'More than 10 hours', 'أكثر من 10 ساعات', 2],
] as const;

type Choice = readonly (readonly [string, string, string, number])[];
const score = (list: Choice, v: string) => list.find((c) => c[0] === v)?.[3] ?? 0;

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const STEPS = 2;

/** Two-step booking form. Scores each request and sends it to the CRM. */
export function Apply() {
  const { lang, t } = useLang();
  const [step, setStep] = useState(1);
  const [v, setV] = useState<Values>({});
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState<Errors>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<null | { real: boolean; data?: ApplicationPayload }>(null);
  const [copied, setCopied] = useState(false);
  const doneRef = useRef<HTMLDivElement>(null);
  const countries = useMemo(() => countryOptions(lang), [lang]);

  const set = (k: string, val: string) => setV((o) => ({ ...o, [k]: val }));
  const get = (k: string) => (v[k] ?? '').trim();
  const pick = t('Please choose one.', 'يرجى اختيار إجابة.');

  function validate(n: number): boolean {
    const e: Errors = {};
    const need = (key: string) => {
      if (!get(key)) e[key] = t('Please fill this in.', 'يرجى تعبئة هذا الحقل.');
      return !!get(key);
    };
    if (n === 1) {
      need('name');
      if (need('email') && !EMAIL.test(get('email'))) e.email = t('Enter a valid email address.', 'أدخل بريدًا إلكترونيًا صحيحًا.');
      if (need('whatsapp')) {
        if (!get('whatsapp').startsWith('+') && !get('whatsapp').startsWith('00')) e.whatsapp = t('Start with your country code, for example +962.', 'ابدأ برمز الدولة، مثال: 962+');
        else if (get('whatsapp').replace(/\D/g, '').length < 8) e.whatsapp = t('This number looks too short.', 'يبدو الرقم قصيرًا جدًا.');
      }
      if (!v.country) e.country = pick;
    }
    if (n === 2) {
      if (!v.experience) e.experience = pick;
      if (!v.status) e.status = pick;
      if (!v.hours) e.hours = pick;
      if (need('goal') && get('goal').length < 15) e.goal = t('Please write a little more (at least 15 characters).', 'اكتب قليلًا أكثر (15 حرفًا على الأقل).');
      if (!consent) e.consent = t('Please confirm to continue.', 'يرجى التأكيد للمتابعة.');
    }
    setErr(e);
    return Object.keys(e).length === 0;
  }

  const next = () => validate(step) && setStep(step + 1);
  const prev = () => setStep(step - 1);

  const onKeyDown = (ev: KeyboardEvent<HTMLFormElement>) => {
    const el = ev.target as HTMLInputElement;
    if (ev.key === 'Enter' && el.tagName === 'INPUT' && el.type !== 'checkbox' && step < STEPS) {
      ev.preventDefault();
      next();
    }
  };

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    if (!validate(STEPS)) return;
    if (get('site')) return setDone({ real: true }); // honeypot: pretend success
    const total =
      score(EXPERIENCE, v.experience) +
      score(STATUS, v.status) +
      score(HOURS, v.hours) +
      (get('goal').length >= CRM_CONFIG.longText.goal ? 1 : 0) +
      (get('story').length >= CRM_CONFIG.longText.story ? 1 : 0);
    const data: ApplicationPayload = {
      name: get('name'),
      email: get('email'),
      whatsapp: get('whatsapp'),
      country: v.country,
      experience: v.experience,
      trading_status: v.status,
      hours_per_week: v.hours,
      goal: get('goal'),
      story: get('story'),
      consent: true,
      score: total,
      tier: tierFor(total),
      submitted_at: new Date().toISOString(),
      lang,
      source: 'dr-ahmad-qteit-landing',
    };
    if (!CRM_CONFIG.endpoint) {
      setDone({ real: false, data });
      requestAnimationFrame(() => doneRef.current?.focus());
      return;
    }
    setSending(true);
    try {
      await sendToCrm(data);
      setDone({ real: true });
      requestAnimationFrame(() => doneRef.current?.focus());
    } catch {
      setSending(false);
      setErr({ consent: t('We could not send your request. Please try again in a moment.', 'تعذّر إرسال طلبك. حاول مرة أخرى بعد قليل.') });
    }
  }

  const copyPayload = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(done?.data, null, 2));
      setCopied(true);
    } catch {
      /* clipboard blocked */
    }
  };

  const Field = ({ id, label, hint, type = 'text', auto, name = id, errKey = id, ph, ltr }: {
    id: string; label: string; hint?: string; type?: string; auto?: string; name?: string; errKey?: string; ph?: string; ltr?: boolean;
  }) => (
    <div className="f">
      <label htmlFor={id}>{label} {hint && <small>{hint}</small>}</label>
      <input
        id={id}
        name={name}
        type={type}
        autoComplete={auto}
        placeholder={ph}
        dir={ltr ? 'ltr' : undefined}
        style={ltr && lang === 'ar' ? { textAlign: 'right' } : undefined}
        value={v[errKey] ?? ''}
        onChange={(e) => set(errKey, e.target.value)}
        aria-invalid={err[errKey] ? true : undefined}
      />
      <p className="err" id={'e-' + id}>{err[errKey] ?? ''}</p>
    </div>
  );

  const Chips = ({ name, labelId, label, list }: { name: string; labelId: string; label: string; list: Choice }) => (
    <div className="f" role="radiogroup" aria-labelledby={labelId}>
      <span className="lab" id={labelId}>{label}</span>
      <div className="chips">
        {list.map(([val, en, ar]) => (
          <label className="chip" key={val}>
            <input type="radio" name={name} value={val} checked={v[name] === val} onChange={() => set(name, val)} />
            <span>{lang === 'ar' ? ar : en}</span>
          </label>
        ))}
      </div>
      <p className="err" id={'e-' + name}>{err[name] ?? ''}</p>
    </div>
  );

  return (
    <section className="sec apply sec-pad" id="apply">
      <div className="wrap agrid">
        <div className="side">
          <div className="head" style={{ margin: 0 }}>
            <p className="big rv">{t('Ready to ', 'هل أنت مستعد ')}<em>{t('book a consultation?', 'لحجز استشارة؟')}</em></p>
            <p className="lead rv" style={{ '--d': '.2s' }}>{t('Places are limited. Answer a few short questions so I can prepare for your consultation.', 'الأماكن محدودة. أجب عن بضعة أسئلة قصيرة لأستعد لاستشارتك.')}</p>
          </div>
          <ul className="facts rv">
            <li>{t('Two short steps, about two minutes', 'خطوتان قصيرتان، حوالي دقيقتين')}</li>
            <li>{t('I read every request myself', 'أقرأ كل طلب بنفسي')}</li>
            <li>{t('If it is a fit, I will contact you to set a time for your consultation', 'إذا كان هناك توافق، سأتواصل معك لنحدد موعد استشارتك')}</li>
          </ul>
        </div>

        <div className="form rv" style={{ '--d': '.1s' }}>
          <form id="form" noValidate onSubmit={onSubmit} onKeyDown={onKeyDown}>
            {!done && (
              <div className="pg" aria-hidden="true">
                <span id="pgL">{t(`Step ${step} of ${STEPS}`, `الخطوة ${step} من ${STEPS}`)}</span>
                <div className="t"><i id="pgB" style={{ width: `${(step / STEPS) * 100}%` }}></i></div>
              </div>
            )}

            <fieldset className={'fs' + (!done && step === 1 ? ' on' : '')}>
              <legend>{t('Your details', 'بياناتك')}</legend>
              {Field({ id: 'name', label: t('Full name', 'الاسم الكامل'), auto: 'name' })}
              {Field({ id: 'wa', name: 'whatsapp', errKey: 'whatsapp', label: t('WhatsApp number', 'رقم واتساب'), hint: t('(with country code)', '(مع رمز الدولة)'), type: 'tel', auto: 'tel', ph: '+962 7X XXX XXXX', ltr: true })}
              {Field({ id: 'email', label: t('Email', 'البريد الإلكتروني'), type: 'email', auto: 'email', ph: 'name@email.com', ltr: true })}
              <div className="f">
                <label htmlFor="country">{t('Country', 'الدولة')}</label>
                <select id="country" name="country" autoComplete="country-name" value={v.country ?? ''} onChange={(e) => set('country', e.target.value)} aria-invalid={err.country ? true : undefined}>
                  <option value="">{t('Choose your country', 'اختر دولتك')}</option>
                  {countries.arab.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  <option disabled>──────────</option>
                  {countries.other.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                <p className="err" id="e-country">{err.country ?? ''}</p>
              </div>
              <div className="nav-b"><span></span><button type="button" className="btn btn-gold" onClick={next}>{t('Continue →', 'متابعة ←')}</button></div>
            </fieldset>

            <fieldset className={'fs' + (!done && step === 2 ? ' on' : '')}>
              <legend>{t('Your trading', 'تداولك')}</legend>
              {Chips({ name: 'experience', labelId: 'l-exp', label: t('How long have you been trading?', 'منذ متى تتداول؟'), list: EXPERIENCE })}
              {Chips({ name: 'status', labelId: 'l-st', label: t('Where are you right now?', 'أين أنت الآن؟'), list: STATUS })}
              {Chips({ name: 'hours', labelId: 'l-hrs', label: t('How many hours a week can you give to this?', 'كم ساعة في الأسبوع يمكنك تخصيصها؟'), list: HOURS })}
              <div className="f">
                <label htmlFor="goal">{t('What do you want to get out of the mentorship?', 'ما الذي تريد تحقيقه من الإرشاد؟')}</label>
                <textarea id="goal" name="goal" value={v.goal ?? ''} onChange={(e) => set('goal', e.target.value)} aria-invalid={err.goal ? true : undefined} />
                <p className="err" id="e-goal">{err.goal ?? ''}</p>
              </div>
              <div className="f">
                <label htmlFor="story">{t('Tell me briefly about your trading journey', 'حدّثني باختصار عن رحلتك في التداول')} <small>{t('(optional)', '(اختياري)')}</small></label>
                <textarea id="story" name="story" value={v.story ?? ''} onChange={(e) => set('story', e.target.value)} />
              </div>
              <div className="hp" aria-hidden="true">
                <label htmlFor="site">{t('Leave this empty', 'اترك هذا فارغًا')}</label>
                <input id="site" name="site" type="text" tabIndex={-1} autoComplete="off" value={v.site ?? ''} onChange={(e) => set('site', e.target.value)} />
              </div>
              <label className="check">
                <input type="checkbox" id="consent" name="consent" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
                <span>{t('I understand that trading involves risk and profits are not guaranteed. I agree to be contacted.', 'أدرك أن التداول ينطوي على مخاطرة ولا توجد ضمانات للأرباح، وأوافق على التواصل معي.')}</span>
              </label>
              <p className="err" id="e-consent">{err.consent ?? ''}</p>
              <div className="nav-b">
                <button type="button" className="btn btn-line" onClick={prev}>{t('← Back', 'رجوع →')}</button>
                <button type="submit" className="btn btn-gold" id="send" disabled={sending}>{sending ? t('Sending...', 'جارٍ الإرسال...') : t('Book my consultation', 'احجز استشارتي')}</button>
              </div>
            </fieldset>

            <div className={'done' + (done ? ' on' : '')} id="done" role="status" aria-live="polite" tabIndex={-1} ref={doneRef}>
              {done && (
                <>
                  <h3>{done.real ? t('Consultation request received', 'تم استلام طلب الاستشارة') : t('Preview mode', 'وضع المعاينة')}</h3>
                  <p>
                    {done.real
                      ? t('Thank you. I will review it personally and be in touch if there is a fit.', 'شكرًا لك. سأراجع طلبك بنفسي وأتواصل معك إذا كان هناك توافق.')
                      : t('This form is not connected to a CRM yet, so nothing was sent. This is exactly what the CRM would receive, including the fit score and tier used for filtering.', 'هذا النموذج غير متصل بنظام CRM بعد، لذلك لم يُرسل شيء. هذا بالضبط ما سيستقبله النظام، بما فيه درجة الملاءمة والفئة.')}
                  </p>
                  {!done.real && (
                    <>
                      <pre id="payload">{JSON.stringify(done.data, null, 2)}</pre>
                      <div><button type="button" className="btn btn-line" onClick={copyPayload}>{copied ? t('Copied', 'تم النسخ') : t('Copy payload', 'نسخ البيانات')}</button></div>
                    </>
                  )}
                </>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
