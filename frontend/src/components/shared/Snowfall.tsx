import React, { useLayoutEffect, useMemo } from 'react';
import './snowfall.css';

type Flake = {
  id: number;
  left: string;
  delay: string;
  duration: string;
  size: string;
  opacity: number;
  drift: string;
  symbol: string;
};

const SYMBOLS = ['❄', '❅', '❆', '•'];
const PAGE_FILL_CLASS = 'snow-page-fill';

function buildFlakes(count: number): Flake[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: `${(i * 19 + 7) % 100}%`,
    delay: `${((i * 0.37) % 8).toFixed(2)}s`,
    duration: `${9 + (i % 8)}s`,
    size: `${18 + (i % 16)}px`,
    opacity: 0.7 + (i % 5) * 0.06,
    drift: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 16))}px`,
    symbol: SYMBOLS[i % SYMBOLS.length],
  }));
}

function pageRoot(main: HTMLElement): HTMLElement | null {
  return (
    [...main.children].find(
      (el): el is HTMLElement => el instanceof HTMLElement && !el.classList.contains('snowfall'),
    ) ?? null
  );
}

function clearMainFill(main: HTMLElement) {
  main.style.backgroundColor = '';
  main.style.backgroundImage = '';
  main.style.backgroundSize = '';
  main.style.backgroundPosition = '';
  main.style.backgroundRepeat = '';
}

/** Μεταφέρει το φόντο της σελίδας στο main, ώστε οι νιφάδες να μένουν πίσω από όλο το περιεχόμενο. */
function syncPageFill() {
  const main = document.getElementById('main-content');
  if (!main) return;
  const page = pageRoot(main);
  if (!page) {
    clearMainFill(main);
    return;
  }

  page.classList.remove(PAGE_FILL_CLASS);
  const previousTransition = page.style.transition;
  page.style.transition = 'none';
  void page.offsetHeight;
  const style = getComputedStyle(page);
  main.style.backgroundColor = style.backgroundColor;
  main.style.backgroundImage = style.backgroundImage;
  main.style.backgroundSize = style.backgroundSize;
  main.style.backgroundPosition = style.backgroundPosition;
  main.style.backgroundRepeat = style.backgroundRepeat;
  page.style.transition = previousTransition;
  page.classList.add(PAGE_FILL_CLASS);
}

const Snowfall: React.FC<{ count?: number }> = ({ count }) => {
  const flakeCount =
    count ??
    (typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches ? 18 : 42);
  const flakes = useMemo(() => buildFlakes(flakeCount), [flakeCount]);

  useLayoutEffect(() => {
    const syncPaused = () => {
      document.body.classList.toggle('snow-paused', document.hidden);
    };
    syncPaused();
    document.addEventListener('visibilitychange', syncPaused);

    const main = document.getElementById('main-content');
    if (!main) {
      return () => {
        document.removeEventListener('visibilitychange', syncPaused);
        document.body.classList.remove('snow-paused');
      };
    }

    syncPageFill();
    const pageObserver = new MutationObserver(syncPageFill);
    pageObserver.observe(main, { childList: true });
    const themeObserver = new MutationObserver(() => {
      syncPageFill();
      requestAnimationFrame(syncPageFill);
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => {
      document.removeEventListener('visibilitychange', syncPaused);
      document.body.classList.remove('snow-paused');
      pageObserver.disconnect();
      themeObserver.disconnect();
      pageRoot(main)?.classList.remove(PAGE_FILL_CLASS);
      clearMainFill(main);
    };
  }, []);

  return (
    <div className="snowfall" aria-hidden="true">
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="snowfall-flake"
          style={
            {
              left: flake.left,
              animationDelay: flake.delay,
              animationDuration: flake.duration,
              fontSize: flake.size,
              opacity: flake.opacity,
              '--snowfall-drift': flake.drift,
            } as React.CSSProperties
          }
        >
          {flake.symbol}
        </span>
      ))}
    </div>
  );
};

export default Snowfall;
