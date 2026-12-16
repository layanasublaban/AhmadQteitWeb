import { useMemo } from 'react';

/**
 * The hero's order-flow terminal: candles, supply/demand zones and a
 * volume-weighted path. Seeded, so it renders the same chart every time.
 */
const W = 1440;
const N = 72;

function build() {
  let s = 7;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const dx = (W - 60) / N;
  let px = 660;
  const candles: { x: number; hi: number; lo: number; o: number; c: number; up: boolean }[] = [];
  let path = '';
  for (let i = 0; i < N; i++) {
    const t = i / N;
    const tr = t < 0.45 ? -0.4 : t < 0.62 ? -1.2 : -5.2;
    const o = px;
    let c = o + tr * 3 + (rand() - 0.5) * (t < 0.45 ? 46 : 30) + (t > 0.5 && t < 0.62 ? 10 : 0);
    if (t < 0.12) c += 8;
    let hi = Math.min(o, c) - rand() * 18 - 4;
    let lo = Math.max(o, c) + rand() * 18 + 4;
    if (i === 44) {
      c = o - 70;
      hi = c - 8;
      lo = o + 6;
    }
    const up = c < o;
    const x = 30 + i * dx;
    candles.push({ x, hi, lo, o, c, up });
    path += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + (c + (up ? 40 : 55)).toFixed(1);
    px = c;
  }
  return { candles, path };
}

const UP = '#6BE04B';
const DOWN = '#9B6BE0';
const ZONE_STROKE = { stroke: '#2F9A57', strokeOpacity: 0.6 };

export function CandleChart({ narrow }: { narrow: boolean }) {
  const { candles, path } = useMemo(build, []);
  return (
    <svg
      id="dsvg"
      viewBox={`0 0 ${W} 860`}
      preserveAspectRatio={narrow ? 'none' : 'xMidYMax slice'}
      className={narrow ? 'fit' : undefined}
    >
      <g transform={narrow ? 'translate(0,64) scale(1,.5)' : undefined}>
      <g>
        {[0, 1, 2, 3, 4, 5].map((k) => (
          <line key={k} x1="0" x2={W} y1={150 + k * 120} y2={150 + k * 120} stroke="#fff" strokeOpacity=".05" />
        ))}
      </g>
      <g className="zr">
        <rect x="0" y="236" width={W} height="44" fill="#7A1C1C" fillOpacity=".85" />
        <line x1="0" x2={W} y1="236" y2="236" stroke="#B89A2E" />
        <line x1="0" x2={W} y1="280" y2="280" stroke="#B89A2E" />
        <rect x="40" y="690" width="260" height="90" fill="#1E6B3A" fillOpacity=".55" {...ZONE_STROKE} />
        <rect x="560" y="470" width="380" height="110" fill="#1E6B3A" fillOpacity=".5" {...ZONE_STROKE} />
        <rect x="1010" y="380" width="430" height="60" fill="#1E6B3A" fillOpacity=".5" {...ZONE_STROKE} />
      </g>
      <g className="rev">
        {candles.map((k, i) => {
          const col = k.up ? UP : DOWN;
          return (
            <g key={i}>
              <line x1={k.x.toFixed(1)} x2={k.x.toFixed(1)} y1={k.hi.toFixed(1)} y2={k.lo.toFixed(1)} stroke={col} />
              <rect
                x={(k.x - 4.5).toFixed(1)}
                y={Math.min(k.o, k.c).toFixed(1)}
                width="9"
                height={Math.max(3, Math.abs(k.c - k.o)).toFixed(1)}
                fill={col}
                fillOpacity={k.up ? 1 : 0.55}
                stroke={col}
              />
            </g>
          );
        })}
        <path d={path} fill="none" stroke="#7BE85A" strokeOpacity=".75" strokeWidth="2.2" />
      </g>
      </g>
    </svg>
  );
}
