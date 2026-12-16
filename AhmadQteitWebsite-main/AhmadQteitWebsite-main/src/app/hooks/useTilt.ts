import { useEffect } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/** Soft 3D tilt + moving light on any [data-tilt] element (fine pointers only). */
export function useTilt() {
  useEffect(() => {
    if (prefersReducedMotion() || !window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tilt]');
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--rx', ((0.5 - y) * 5).toFixed(2) + 'deg');
      el.style.setProperty('--ry', ((x - 0.5) * 6).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    };
    const leave = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>?.('[data-tilt]');
      if (!el) return;
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    };
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerout', leave);
    return () => {
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerout', leave);
    };
  }, []);
}
