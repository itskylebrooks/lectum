import { useEffect, useState } from 'react';
import type { Transition } from 'framer-motion';

/*
 * Lectum keeps motion quiet: pages fade in with a small rise, dialogs settle
 * like paper (see pencil.css), and the pencil marks draw themselves in.
 * Everything here respects `prefers-reduced-motion`.
 */

const pageTransition: Transition = { duration: 0.22, ease: [0.25, 0.8, 0.3, 1] };

export const createPageMotion = (prefersReducedMotion: boolean | null) => {
  if (prefersReducedMotion) {
    return { initial: undefined, animate: undefined, transition: undefined } as const;
  }
  return {
    initial: { opacity: 0, y: 4 },
    animate: { opacity: 1, y: 0 },
    transition: pageTransition,
  } as const;
};

export function useMotionPreferences() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = () => setPrefersReducedMotion(mq.matches);
    handler();
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return { prefersReducedMotion } as const;
}
