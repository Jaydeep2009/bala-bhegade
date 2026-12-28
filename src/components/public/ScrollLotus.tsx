import { useEffect, useRef } from 'react';

export default function ScrollLotus() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let dispose: (() => void) | undefined;
    let active = true;
    async function setup() {
      dispose?.();
      dispose = undefined;
      if (motion.matches) return;
      try {
        const { mountLotus } = await import('./lotusScene');
        if (active && !motion.matches && !dispose) dispose = mountLotus(canvas);
      } catch {
        // The original dividers remain available without WebGL.
        canvas.hidden = true;
      }
    }
    setup();
    motion.addEventListener('change', setup);
    return () => {
      active = false;
      motion.removeEventListener('change', setup);
      dispose?.();
    };
  }, []);
  return <canvas ref={ref} hidden aria-hidden="true" className="fixed left-0 top-0 pointer-events-none z-30" />;
}
