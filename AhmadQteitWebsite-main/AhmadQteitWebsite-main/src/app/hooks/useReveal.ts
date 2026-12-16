import { useEffect } from 'react';

/**
 * Adds `.in` to every `.rv` element as it scrolls into view, and to the
 * donut ring once it is mostly visible (drives the CSS draw-in animations).
 */
export function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.rv, .rvl, .rvr'));
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('in'));
      document.querySelector('#donut')?.classList.add('in');
      return;
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    );
    els.forEach((e) => io.observe(e));

    const donut = document.querySelector<HTMLElement>('#donut');
    let dio: IntersectionObserver | undefined;
    if (donut) {
      dio = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            donut.classList.add('in');
            dio?.disconnect();
          }
        },
        { threshold: 0.35 },
      );
      dio.observe(donut);
    }
    return () => {
      io.disconnect();
      dio?.disconnect();
    };
  }, []);
}
