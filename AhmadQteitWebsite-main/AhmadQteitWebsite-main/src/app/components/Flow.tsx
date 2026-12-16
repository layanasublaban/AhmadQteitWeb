import { OrderFlowChart, OptionsFlowChart, TogetherChart } from './LiveCharts';

import { useLang } from '../lib/i18n';

type Tile = [string, string, string, string]; // en title, en line, ar title, ar line
const SEE_ORDER: Tile[] = [
  ['Who is in control', 'Whether buyers or sellers are stronger right now', 'من يتحكم بالسعر', 'هل المشترون أم البائعون أقوى الآن'],
  ['Where the action is', 'The prices where most trading happens', 'أين النشاط الأكبر', 'الأسعار التي يتركز فيها التداول'],
  ['Where a push gets blocked', 'Strong buying or selling that fails to move price', 'أين يُصدّ الاندفاع', 'شراء أو بيع قوي لا يحرّك السعر'],
  ['Is the move real', 'Whether real trading volume stands behind it', 'هل الحركة حقيقية', 'هل يدعمها حجم تداول فعلي'],
];
const SEE_OPTIONS: Tile[] = [
  ['Where big money trades', 'Huge trades from dominant market makers', 'أين تتداول الأموال الكبيرة', 'صفقات ضخمة من صنّاع السوق المسيطرين'],
  ['Levels that matter', 'Prices where interest piles up', 'مستويات مهمة', 'أسعار يتجمع حولها الاهتمام'],
  ['How far ahead they look', 'Short-term or long-term trades', 'إلى أين ينظرون', 'صفقات قصيرة الأجل أو بعيدة الأجل'],
  ['Calm or storm', 'How big a move the market expects', 'هدوء أم عاصفة', 'حجم الحركة التي يتوقعها السوق'],
];


function Tiles({ items, ar }: { items: Tile[]; ar: boolean }) {
  return (
    <ul className="fl-tiles">
      {items.map((x, i) => (
        <li key={x[0]} style={{ '--i': i }}>
          <b>{ar ? x[2] : x[0]}</b>
          <span>{ar ? x[3] : x[1]}</span>
        </li>
      ))}
    </ul>
  );
}

/** Order flow, options flow, and why I use them together. */
export function Flow() {
  const { lang, t } = useLang();
  const ar = lang === 'ar';
  return (
    <section className="sec flow" id="method">
      <div className="wrap">
        <p className="lead2 rv">
          {t('Two ways to see how the price changes. ', 'طريقتان لرؤية كيف يتغير السعر. ')}<span className="g">{t('Stronger together.', 'وهما أقوى معًا.')}</span>
        </p>

        <article className="fl-row">
          <div className="fl-txt rvl">
            <h3 className="fl-h">{t('Order flow shows me what is happening behind the price change.', 'Order Flow يُريني ما يحدث وراء تغيّر السعر.')}</h3>
            <p>{t('Every candle hides the trades inside it. Order flow opens the candle and shows how many buyers and sellers traded, and who pushed harder.', 'كل شمعة تُخفي في داخلها صفقات كثيرة. Order Flow يفتح الشمعة ويُريني كم تداول المشترون والبائعون، ومن منهم دفع بقوة أكبر.')}</p>
            <Tiles items={SEE_ORDER} ar={ar} />
          </div>
          <figure className="fl-fig rvr">
            <div className="fr fx" style={{ aspectRatio: "640 / 690" }}><OrderFlowChart label={t('Animated order flow chart: candles, supply and demand zones, cumulative delta and order markers', 'شارت Order Flow متحرك: شموع ومناطق عرض وطلب ودلتا تراكمية وعلامات أوامر')} /></div>
          </figure>
        </article>

        <article className="fl-row rev">
          <div className="fl-txt rvr">
            <h3 className="fl-h">{t('Options flow shows me where big money is positioned.', 'Options Flow يُريني أين تتمركز الأموال الكبيرة.')}</h3>
            <p>{t('An option is a contract to buy or sell at a set price by a set date. Big institutions use them a lot, so their activity shows where large money is placed.', 'خيار هو عقد لشراء أو بيع أصل بسعر محدد قبل تاريخ محدد. المؤسسات الكبرى تستخدمه كثيرًا، لذلك يكشف نشاطه أين تتمركز الأموال الكبيرة.')}</p>
            <Tiles items={SEE_OPTIONS} ar={ar} />
          </div>
          <figure className="fl-fig rvl">
            <div className="fr fx" style={{ aspectRatio: '560 / 600' }}><OptionsFlowChart tested={t('tested', 'تم اختباره')} label={t('Animated options flow chart: candles and call and put levels', 'شارت Options Flow متحرك: شموع ومستويات Call وPut')} /></div>
          </figure>
        </article>

        <div className="fl-both rv">
          <div className="fl-diagram">
            <TogetherChart label={t('Animated chart: price reaches an options flow level and order flow shows who wins', 'شارت متحرك: السعر يصل إلى مستوى من Options Flow وOrder Flow يُظهر من الأقوى')} />
            <div className="fl-legend">
              <span className="fl-tag t-lvl">{t('Key level from options flow', 'المستوى المهم من Options Flow')}</span>
            <span className="fl-tag t-now">{t('Buyers vs sellers from order flow', 'المشترون مقابل البائعين من Order Flow')}</span>
            </div>
          </div>
          <div className="fl-pair">
            <p>
              <b>{t('Options flow is my map.', 'Options Flow هو خريطتي.')}</b> {t('It highlights the important areas before the price reaches them.', 'يُبرز لي المناطق المهمة قبل أن يصل السعر إليها.')}
            </p>
            <p>
              <b>{t('Order flow is my view of the road.', 'Order Flow هو رؤيتي للطريق.')}</b> {t('It shows what is actually happening when the price gets there.', 'يُريني ما يحدث فعلًا عند السعر الفعلي.')}
            </p>
            <p className="fl-sum">
              {t('One gives me context and key levels. The other gives me confirmation to enter trades. When price reaches a key level, I watch how buyers and sellers behave, then I decide.', 'الأول يعطيني السياق والمستويات المهمة، والثاني يعطيني التأكيد لدخول الصفقات. عندما يصل السعر إلى مستوى مهم أراقب سلوك المشترين والبائعين، ثم أقرر.')}
            </p>
          </div>
        </div>

        <p className="gq rv">
          {t('Go beyond the ', 'ما وراء ')}<em>{t('naked chart.', 'الشارت المجرّد.')}</em>
        </p>
        <p className="gq-sub rv">
          {t('A normal chart mainly shows the result of what already happened. With order flow and options flow I see the activity behind the candles, so my decisions rest on more evidence than shapes and lines.', 'الشارت العادي يُظهر نتيجة ما حدث فقط. مع Order Flow وOptions Flow أرى النشاط خلف الشموع، فتستند قراراتي إلى أدلة أكثر من مجرد أشكال وخطوط.')}
        </p>
        <div className="cta-row rv" style={{ textAlign: 'center' }}>
          <a className="btn btn-gold" href="#apply">{t('Book a consultation', 'احجز استشارة')}</a>
        </div>
      </div>
    </section>
  );
}
