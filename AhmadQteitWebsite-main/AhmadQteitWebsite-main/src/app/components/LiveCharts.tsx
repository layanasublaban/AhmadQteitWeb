import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/**
 * Two live, looping charts drawn in SVG: an order flow terminal and an options flow terminal.
 * Prices follow a smooth up-and-down path with noise, so candles form, grow and scroll left,
 * while indicators (order tags, delta numbers, call/put levels, CVD) react to price.
 * They illustrate how I read the market. They are not real data.
 */

type C = { id: number; o: number; h: number; l: number; c: number };
interface Cfg { seed: number; lo: number; hi: number; mid: number; amp: number; vol: number }

class Feed {
  cfg: Cfg; s: number; candles: C[] = []; cur: C; t = 0; id = 0; price: number;
  constructor(cfg: Cfg) {
    this.cfg = cfg; this.s = cfg.seed; this.price = cfg.mid;
    this.cur = { id: 0, o: this.price, h: this.price, l: this.price, c: this.price };
    for (let i = 0; i < 4 * 56; i++) this.step();
  }
  rand() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; }
  step() {
    const { mid, amp, vol } = this.cfg;
    this.t++;
    const tgt = mid + amp * Math.sin(this.t * 0.12) + amp * 0.4 * Math.sin(this.t * 0.31 + 1.3);
    this.price += (tgt - this.price) * 0.2 + (this.rand() - 0.5) * vol;
    const c = this.cur;
    c.c = this.price;
    c.h = Math.max(c.h, this.price + this.rand() * vol * 0.35);
    c.l = Math.min(c.l, this.price - this.rand() * vol * 0.35);
    if (this.t % 4 === 0) {
      this.candles.push({ ...c });
      if (this.candles.length > 90) this.candles.shift();
      this.id++;
      this.cur = { id: this.id, o: this.price, h: this.price, l: this.price, c: this.price };
    }
  }
}

function useLive(cfg: Cfg) {
  const feed = useMemo(() => new Feed(cfg), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [, force] = useReducer((x: number) => x + 1, 0);
  const box = useRef<HTMLDivElement>(null);
  const [vis, setVis] = useState(false);
  const t0 = useRef<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || !('IntersectionObserver' in window)) { setVis(true); return; }
    const io = new IntersectionObserver((e) => setVis(e.some((x) => x.isIntersecting)), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!vis || prefersReducedMotion()) return;
    if (t0.current === null) t0.current = feed.t;
    const id = window.setInterval(() => { feed.step(); force(); }, 240);
    return () => clearInterval(id);
  }, [vis, feed]);
  const phase = Math.floor((feed.t - (t0.current ?? feed.t)) / 4);
  return { feed, box, phase, still: prefersReducedMotion() };
}

const f2 = (n: number) => n.toFixed(2);
const UP = '#6BE04B';
const DOWN = '#9B6BE0';

function ema(vals: number[], k: number) {
  const out: number[] = [];
  vals.forEach((v, i) => out.push(i ? out[i - 1] + (v - out[i - 1]) * k : v));
  return out;
}

/* ------------------------------ order flow ------------------------------ */
const OF: Cfg = { seed: 11, lo: 29550, hi: 29670, mid: 29610, amp: 38, vol: 5 };
const OW = 640, OH = 690, OX = 60, OPW = OW - OX - 10, OY0 = 34, OY1 = 488, ON = 44, OC0 = 548, OC1 = OH - 34;

export function OrderFlowChart({ label }: { label: string }) {
  const { feed, box, phase, still } = useLive(OF);
  const dx = OPW / ON;
  const y = (p: number) => OY0 + (OY1 - OY0) * (1 - (p - OF.lo) / (OF.hi - OF.lo));
  const all = [...feed.candles.slice(-(ON + 2)), feed.cur];
  const latest = feed.cur.id;
  const shift = OX - (latest - (ON - 1)) * dx;
  const mean = ema(all.map((c) => c.c), 0.22);
  const path = all.map((c, i) => `${i ? 'L' : 'M'}${(c.id * dx + dx / 2).toFixed(1)} ${y(mean[i]).toFixed(1)}`).join(' ');
  const cur = feed.cur;
  // cumulative volume delta, drawn under the price panel
  let acc = 0;
  const cvd = all.map((c) => (acc += c.c - c.o));
  const cmin = Math.min(...cvd), cmax = Math.max(...cvd);
  const cvy = (v: number) => OC1 - ((v - cmin) / Math.max(1, cmax - cmin)) * (OC1 - OC0 - 16) - 4;
  const cpts = all.map((c, i) => `${(c.id * dx + dx / 2).toFixed(1)},${cvy(cvd[i]).toFixed(1)}`);
  const ph = still ? 99 : phase % 38;
  const tags = [
    { p: 29658, t: 'Subm | -1 LMT | 1,205 $', col: '#C2417A', on: ph > 3 },
    { p: 29606, t: '+1 QTY | 520 $', col: '#1E8A4C', on: ph > 10 },
    { p: 29571, t: 'Subm | -1 STP | -435 $', col: '#C4623E', on: ph > 17 },
  ];
  return (
    <div className="lc" ref={box} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${OW} ${OH}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <clipPath id="clipO"><rect x={OX} y={OY0} width={OPW} height={OY1 - OY0} /></clipPath>
          <clipPath id="clipOC"><rect x={OX} y={OC0} width={OPW} height={OC1 - OC0} /></clipPath>
          <linearGradient id="cvdo" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={UP} stopOpacity=".35" /><stop offset="1" stopColor={UP} stopOpacity="0" /></linearGradient>
        </defs>
        <rect width={OW} height={OH} fill="#141414" />
        <text x="10" y="20" fontSize="14" fill="#cfcfcf">
          O:{f2(cur.o)}  H:{f2(cur.h)}  L:{f2(cur.l)}  C:<tspan fill={cur.c >= cur.o ? UP : DOWN}>{f2(cur.c)}</tspan>   ΔV:{Math.round((cur.c - cur.o) * 4)}
        </text>
        {[0, 1, 2, 3, 4].map((k) => (
          <g key={k}>
            <line x1={OX} x2={OW - 10} y1={OY0 + k * ((OY1 - OY0) / 4)} y2={OY0 + k * ((OY1 - OY0) / 4)} stroke="#fff" strokeOpacity=".05" />
            <text x="4" y={OY0 + k * ((OY1 - OY0) / 4) + 4} fontSize="12.5" fill="#a39a52">{(OF.hi - k * ((OF.hi - OF.lo) / 4)).toFixed(0)}</text>
          </g>
        ))}
        {/* zones */}
        <rect x={OX} y={y(29664)} width={OPW} height={y(29658) - y(29664)} fill="#7A1C1C" fillOpacity=".9" stroke="#B89A2E" />
        <rect x={OX} y={y(29566)} width={OPW} height={y(29560) - y(29566)} fill="#7A1C1C" fillOpacity=".9" stroke="#B89A2E" />
        <rect x={OX + OPW * 0.12} y={y(29592)} width={OPW * 0.4} height={y(29580) - y(29592)} fill="#1E6B3A" fillOpacity=".5" stroke="#2F9A57" strokeOpacity=".6" />
        <rect x={OX + OPW * 0.5} y={y(29625)} width={OPW * 0.5} height={y(29612) - y(29625)} fill="#1E6B3A" fillOpacity=".45" stroke="#2F9A57" strokeOpacity=".6" />
        <g clipPath="url(#clipO)">
          <g style={{ transform: `translateX(${shift}px)`, transition: still ? 'none' : 'transform .96s linear' }}>
            {all.map((c) => {
              const up = c.c >= c.o;
              const col = up ? UP : DOWN;
              const x = c.id * dx + dx / 2;
              const top = y(Math.max(c.o, c.c)), bot = y(Math.min(c.o, c.c));
              return (
                <g key={c.id}>
                  <line x1={x} x2={x} y1={y(c.h)} y2={y(c.l)} stroke={col} />
                  <rect x={x - dx * 0.3} y={top} width={dx * 0.6} height={Math.max(2, bot - top)} fill={col} fillOpacity={up ? 1 : 0.6} stroke={col} />
                  {c.id % 3 === 1 && c.id !== latest && (() => {
                    const size = Math.abs(c.c - c.o) * 7 + 22;
                    const by = up ? y(c.l) + 13 : y(c.h) - 13; // buyers sit under the candle, sellers above it
                    return (
                      <g>
                        <circle cx={x} cy={by} r="11" fill={up ? '#1E8A4C' : '#7A52C7'} fillOpacity=".9" />
                        <text x={x} y={by + 4} fontSize="11" fill="#fff" textAnchor="middle">{Math.round(size)}</text>
                      </g>
                    );
                  })()}
                </g>
              );
            })}
            <path d={path} fill="none" stroke="#8BE76A" strokeOpacity=".85" strokeWidth="2" />
          </g>
        </g>
        {/* order tags */}
        {tags.map((g, i) => {
          const yy = y(g.p);
          const w = g.t.length * 7.4 + 16;
          const x0 = OX + OPW * 0.26;
          return (
            <g key={i} style={{ opacity: g.on ? 1 : 0, transition: 'opacity .6s' }}>
              <line x1={x0 + w + 84} x2={OW - 12} y1={yy} y2={yy} stroke={g.col} />
              <rect x={x0} y={yy - 11} width={w} height="22" rx="3" fill={g.col} />
              <text x={x0 + 8} y={yy + 4.5} fontSize="13" fill="#fff">{g.t}</text>
              {['SL', 'TP', 'X'].map((s, k) => (
                <g key={s}>
                  <rect x={x0 + w + 6 + k * 27} y={yy - 11} width="23" height="22" rx="3" fill={g.col} />
                  <text x={x0 + w + 17.5 + k * 27} y={yy + 4.5} fontSize="12" fill="#fff" textAnchor="middle">{s}</text>
                </g>
              ))}
              {g.on && <circle className="lc-ping" cx={x0 + 2} cy={yy} r="5" fill="none" stroke={g.col} />}
            </g>
          );
        })}
        <circle className="lc-ping2" cx={OX + (ON - 1) * dx + dx / 2} cy={y(cur.c)} r="5" fill="none" stroke="#8BE76A" />
        {/* CVD panel */}
        <line x1={0} x2={OW} y1={OC0 - 14} y2={OC0 - 14} stroke="#fff" strokeOpacity=".12" />
        <text x="8" y={OC0 + 4} fontSize="14" fill="#fff" fontWeight="700">CVD</text>
        <g clipPath="url(#clipOC)">
          <g style={{ transform: `translateX(${shift}px)`, transition: still ? 'none' : 'transform .96s linear' }}>
            <polygon points={`${cpts[0].split(',')[0]},${OC1} ${cpts.join(' ')} ${cpts[cpts.length - 1].split(',')[0]},${OC1}`} fill="url(#cvdo)" />
            <polyline points={cpts.join(' ')} fill="none" stroke={UP} strokeWidth="2" />
          </g>
        </g>
        <text x={OX} y={OH - 10} fontSize="12.5" fill="#8a8a8a">Deepchart® - dxFeed</text>
      </svg>
    </div>
  );
}

/* ------------------------------ options flow ------------------------------ */
const OP: Cfg = { seed: 29, lo: 29350, hi: 29850, mid: 29585, amp: 128, vol: 22 };
const PW2 = 560, PH2 = 600, PX = 0, PPW = PW2 - 64, PY0 = 30, PY1 = PH2 - 36, PN = 44;
const LEVELS = [
  { p: 29675, k: 'call', a: '▼▼' },
  { p: 29595, k: 'call', a: '▼' },
  { p: 29475, k: 'put', a: '▲▲' },
  { p: 29437, k: 'put', a: '▲' },
] as const;

export function OptionsFlowChart({ label, tested }: { label: string; tested: string }) {
  const { feed, box, still } = useLive(OP);
  const dx = PPW / PN;
  const y = (p: number) => PY0 + (PY1 - PY0) * (1 - (p - OP.lo) / (OP.hi - OP.lo));
  const all = [...feed.candles.slice(-(PN + 2)), feed.cur];
  const latest = feed.cur.id;
  const shift = PX - (latest - (PN - 1)) * dx;
  const cur = feed.cur;
  const vwap = ema(all.map((c) => c.c), 0.08);
  const vpath = all.map((c, i) => `${i ? 'L' : 'M'}${(c.id * dx + dx / 2).toFixed(1)} ${y(vwap[i]).toFixed(1)}`).join(' ');
  const hit = (p: number) => Math.abs(cur.c - p) < 16;
  return (
    <div className="lc" ref={box} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${PW2} ${PH2}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <clipPath id="clipP"><rect x={PX} y={PY0} width={PPW} height={PY1 - PY0} /></clipPath>
        </defs>
        <rect width={PW2} height={PH2} fill="#141414" />
        <text x="10" y="20" fontSize="14" fill="#cfcfcf">
          O:{f2(cur.o)}  H:{f2(cur.h)}  L:{f2(cur.l)}  C:<tspan fill={cur.c >= cur.o ? UP : DOWN}>{f2(cur.c)}</tspan>
        </text>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => {
          const p = OP.hi - k * 50;
          return (
            <g key={k}>
              <line x1={PX} x2={PPW} y1={y(p)} y2={y(p)} stroke="#fff" strokeOpacity=".04" />
              <text x={PPW + 6} y={y(p) + 4} fontSize="12.5" fill="#cfcfcf">{p}.00</text>
            </g>
          );
        })}
        {LEVELS.map((l) => {
          const col = l.k === 'call' ? '#3FB561' : '#D8403F';
          const on = hit(l.p);
          return (
            <g key={l.p}>
              <line x1={PX} x2={PPW} y1={y(l.p)} y2={y(l.p)} stroke={col} strokeDasharray="4 4" strokeWidth={on ? 2.4 : 1.2} strokeOpacity={on ? 1 : 0.7} style={{ transition: 'all .3s' }} />
              <text x="8" y={y(l.p) - 7} fontSize="13.5" fill={on ? '#fff' : '#d6d6d6'} fontWeight={on ? 700 : 400} stroke="#141414" strokeWidth="3.5" paintOrder="stroke">
                {l.k === 'call' ? 'Call' : 'Put'} W(V)(0D) {l.a}{on ? '  · ' + tested : ''}
              </text>
              {on && <rect x={PX} y={y(l.p) - 10} width={PPW} height="20" fill={col} fillOpacity=".14" />}
            </g>
          );
        })}
        <g clipPath="url(#clipP)">
          <g style={{ transform: `translateX(${shift}px)`, transition: still ? 'none' : 'transform .96s linear' }}>
            {all.map((c) => {
              const up = c.c >= c.o;
              const col = up ? UP : DOWN;
              const x = c.id * dx + dx / 2;
              const top = y(Math.max(c.o, c.c)), bot = y(Math.min(c.o, c.c));
              return (
                <g key={c.id}>
                  <line x1={x} x2={x} y1={y(c.h)} y2={y(c.l)} stroke={col} />
                  <rect x={x - dx * 0.3} y={top} width={dx * 0.6} height={Math.max(2, bot - top)} fill={col} fillOpacity={up ? 1 : 0.6} stroke={col} />
                </g>
              );
            })}
            <path d={vpath} fill="none" stroke="#9C8E3E" strokeWidth="1.6" />
          </g>
        </g>
        {/* last price */}
        <line x1={PX} x2={PPW} y1={y(cur.c)} y2={y(cur.c)} stroke="#fff" strokeDasharray="2 3" strokeOpacity=".75" />
        <rect x={PPW + 2} y={y(cur.c) - 11} width="60" height="22" rx="2" fill="#A987E8" />
        <text x={PPW + 32} y={y(cur.c) + 4.5} fontSize="12.5" fill="#fff" textAnchor="middle">{f2(cur.c)}</text>
        <circle className="lc-ping2" cx={PX + (PN - 1) * dx + dx / 2} cy={y(cur.c)} r="5" fill="none" stroke={UP} />
        <text x={PX + 8} y={PH2 - 10} fontSize="12.5" fill="#8a8a8a">Deepchart® - dxFeed</text>
      </svg>
    </div>
  );
}


/* ------------------------------ together: scripted loop ------------------------------ */
// Price climbs into an options-flow level, sellers absorb the buying, price turns down. Then it replays.
const TN = 36, TW = 640, TH = 400, TX0 = 8, TX1 = 506, TY0 = 18, TY1 = 306, TV0 = 328, TV1 = 390, THI = 130, TLO = 96;
const LV_HI = 121, LV_LO = 118;
type TC = { o: number; c: number; h: number; l: number; v: number; buy: number };
const SCRIPT: TC[] = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const closes: number[] = [];
  for (let i = 0; i < TN; i++) {
    const n = (rnd() - 0.5) * 1.8;
    if (i < 21) closes.push(100 + 17.2 * Math.pow(i / 20, 1.08) + n);
    else if (i < 28) closes.push(117.6 + Math.sin((i - 21) * 1.7) * 1.1 + n * 0.5);
    else closes.push(118 - (i - 27) * 1.75 + n);
  }
  const out: TC[] = [];
  for (let i = 0; i < TN; i++) {
    const o = i ? closes[i - 1] : 99.5, c = closes[i];
    const atLevel = i >= 21 && i < 28;
    const up = Math.max(o, c) + rnd() * (atLevel ? 3.2 : 1.1);
    const lo = Math.min(o, c) - rnd() * 1.1;
    const v = 24 + rnd() * 18 + Math.abs(c - o) * 6 + (atLevel ? 30 : 0);
    const buy = atLevel ? 0.3 + rnd() * 0.12 : c >= o ? 0.62 + rnd() * 0.18 : 0.3 + rnd() * 0.15;
    out.push({ o, c, h: up, l: lo, v, buy });
  }
  return out;
})();
const T_STEPS = TN * 3, T_HOLD = 26, T_TOTAL = T_STEPS + T_HOLD;

export function TogetherChart({ label }: { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const still = prefersReducedMotion();
  const [s, setS] = useState(still ? T_STEPS : 0);
  useEffect(() => {
    if (still) return;
    let vis = false;
    const io = new IntersectionObserver((e) => { vis = e[0].isIntersecting; });
    if (box.current) io.observe(box.current);
    const id = window.setInterval(() => { if (vis) setS((v) => (v + 1) % T_TOTAL); }, 85);
    return () => { window.clearInterval(id); io.disconnect(); };
  }, [still]);

  const dx = (TX1 - TX0) / TN;
  const y = (p: number) => TY0 + (TY1 - TY0) * (1 - (p - TLO) / (THI - TLO));
  const k = Math.min(TN - 1, Math.floor(s / 3));
  const frac = s >= T_STEPS ? 1 : ((s % 3) + 1) / 3;
  const done = s >= T_STEPS;
  const shown = SCRIPT.slice(0, k + 1).map((c, i) => {
    if (i < k || done) return c;
    const cl = c.o + (c.c - c.o) * frac;
    return { ...c, c: cl, h: Math.max(c.o, cl) + (c.h - Math.max(c.o, c.c)) * frac, l: Math.min(c.o, cl) - (Math.min(c.o, c.c) - c.l) * frac, v: c.v * frac };
  });
  const lastIdx = shown.length - 1;
  const atLevel = lastIdx >= 21 && lastIdx < 29;
  const recent = shown.slice(-6);
  const bv = recent.reduce((a, c) => a + c.v * c.buy, 0), sv = recent.reduce((a, c) => a + c.v * (1 - c.buy), 0);
  const bw = Math.min(78, (bv / 260) * 78), sw = Math.min(78, (sv / 260) * 78);
  const ma = ema(shown.map((c) => c.c), 0.2);
  const mpath = shown.map((c, i) => `${i ? 'L' : 'M'}${(TX0 + i * dx + dx / 2).toFixed(1)} ${y(ma[i]).toFixed(1)}`).join(' ');
  const last = shown[lastIdx];
  const fade = !still && s >= T_TOTAL - 5;
  return (
    <div className="lc" ref={box} role="img" aria-label={label}>
      <svg viewBox={`0 0 ${TW} ${TH}`} preserveAspectRatio="xMidYMid meet">
        <rect width={TW} height={TH} fill="#141414" />
        {[0, 1, 2, 3].map((g) => (
          <line key={g} x1={TX0} x2={TX1} y1={TY0 + g * ((TY1 - TY0) / 3)} y2={TY0 + g * ((TY1 - TY0) / 3)} stroke="#fff" strokeOpacity=".05" />
        ))}
        {/* key level from options flow */}
        <rect x={TX0} y={y(LV_HI)} width={TX1 - TX0} height={y(LV_LO) - y(LV_HI)} fill="#D5B063" fillOpacity={atLevel ? 0.26 : 0.14} style={{ transition: 'fill-opacity .3s' }} />
        <line x1={TX0} x2={TX1} y1={y(LV_HI)} y2={y(LV_HI)} stroke="#D5B063" strokeOpacity=".75" strokeDasharray="5 5" />
        <line x1={TX0} x2={TX1} y1={y(LV_LO)} y2={y(LV_LO)} stroke="#D5B063" strokeOpacity=".75" strokeDasharray="5 5" />
        <g style={{ opacity: fade ? 0 : 1, transition: 'opacity .4s' }}>
          {shown.map((c, i) => {
            const up = c.c >= c.o;
            const col = up ? UP : DOWN;
            const x = TX0 + i * dx + dx / 2;
            const top = y(Math.max(c.o, c.c)), bot = y(Math.min(c.o, c.c));
            const vh = Math.max(1.5, (c.v / 80) * (TV1 - TV0));
            return (
              <g key={i}>
                <line x1={x} x2={x} y1={y(c.h)} y2={y(c.l)} stroke={col} />
                <rect x={x - dx * 0.3} y={top} width={dx * 0.6} height={Math.max(1.8, bot - top)} fill={col} fillOpacity={up ? 1 : 0.6} stroke={col} />
                <rect x={x - dx * 0.3} y={TV1 - vh} width={dx * 0.6} height={vh} fill={col} fillOpacity=".35" />
              </g>
            );
          })}
          <path d={mpath} fill="none" stroke="#8BE76A" strokeOpacity=".8" strokeWidth="1.8" />
          {last && <circle className="lc-ping2" cx={TX0 + lastIdx * dx + dx / 2} cy={y(last.c)} r="5" fill="none" stroke={last.c >= last.o ? UP : DOWN} />}
        </g>
        {/* buyers vs sellers from order flow */}
        <g transform="translate(524 110)">
          <rect x="0" y="0" width="100" height="104" rx="10" fill="#0A1F17" stroke="#D5B063" strokeOpacity=".4" />
          <rect x="10" y="22" width={sw} height="14" rx="3" fill={DOWN} fillOpacity=".9" style={{ transition: 'width .12s linear' }} />
          <rect x="10" y="48" width={bw} height="14" rx="3" fill={UP} fillOpacity=".9" style={{ transition: 'width .12s linear' }} />
          <rect x="10" y="74" width={Math.max(4, Math.abs(bw - sw))} height="12" rx="3" fill={bw >= sw ? UP : DOWN} fillOpacity=".5" style={{ transition: 'width .12s linear' }} />
        </g>
      </svg>
    </div>
  );
}
