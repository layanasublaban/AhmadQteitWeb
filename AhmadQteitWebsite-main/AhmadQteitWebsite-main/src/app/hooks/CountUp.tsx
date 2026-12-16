import { useEffect, useRef, useState } from 'react';
import { clamp, prefersReducedMotion } from '../lib/motion';

interface Props {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

const fmt = (v: number, d: number) =>
  v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

/** Counts up from 0 once, when the number scrolls into view (1.6s, ease-out). */
export function CountUp({ value, decimals = 0, prefix = '', suffix = '', className }: Props) {
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !('IntersectionObserver' in window)) return;
    let raf = 0;
    setShown(0);
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        let t0 = 0;
        const step = (t: number) => {
          if (!t0) t0 = t;
          const p = clamp((t - t0) / 1600, 0, 1);
          setShown(value * (1 - Math.pow(1 - p, 3)));
          if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value]);

  return (
    <b ref={ref} className={className}>
      {prefix}
      {fmt(shown, decimals)}
      {suffix}
    </b>
  );
}
