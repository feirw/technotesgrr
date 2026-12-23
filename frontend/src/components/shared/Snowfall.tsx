import React, { useMemo } from 'react';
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

function buildFlakes(count: number): Flake[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i,
    left: `${(i * 19 + 7) % 100}%`,
    delay: `${((i * 0.37) % 8).toFixed(2)}s`,
    duration: `${9 + (i % 8)}s`,
    size: `${10 + (i % 12)}px`,
    opacity: 0.45 + (i % 5) * 0.1,
    drift: `${(i % 2 === 0 ? 1 : -1) * (10 + (i % 16))}px`,
    symbol: SYMBOLS[i % SYMBOLS.length],
  }));
}

const Snowfall: React.FC<{ count?: number }> = ({ count = 42 }) => {
  const flakes = useMemo(() => buildFlakes(count), [count]);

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
