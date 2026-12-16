import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { RewardId } from './data';
import {
  ACCESSORIES,
  CAT,
  CAT_BLINK,
  GOLDEN_SWAP,
  PLANNER_PALETTE,
  SPARKLE,
  STAR,
  type PlannerSprite,
} from './sprites';

type Run = { x: number; y: number; w: number; color: string };

function toRuns(sprite: PlannerSprite, swap?: Record<string, string>): Run[] {
  const runs: Run[] = [];
  sprite.rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const key = row[x];
      if (key === '.') {
        x += 1;
        continue;
      }
      let end = x + 1;
      while (end < row.length && row[end] === key) end += 1;
      runs.push({ x, y, w: end - x, color: swap?.[key] ?? PLANNER_PALETTE[key] });
      x = end;
    }
  });
  return runs;
}

type PixelSpriteProps = {
  sprite: PlannerSprite;
  size?: number;
  className?: string;
  title?: string;
  swap?: Record<string, string>;
};

/** Ζωγραφίζει ένα sprite ως SVG με καθαρά pixel σε κάθε μέγεθος. */
export const PixelSprite: React.FC<PixelSpriteProps> = ({
  sprite,
  size = 32,
  className,
  title,
  swap,
}) => {
  const runs = useMemo(() => toRuns(sprite, swap), [sprite, swap]);
  const height = (size * sprite.height) / sprite.width;
  return (
    <svg
      viewBox={`0 0 ${sprite.width} ${sprite.height}`}
      width={size}
      height={height}
      shapeRendering="crispEdges"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {runs.map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.color} />
      ))}
    </svg>
  );
};

const LAYER_ORDER: Exclude<RewardId, 'stars' | 'golden'>[] = [
  'scarf',
  'glasses',
  'bow',
  'gradcap',
  'crown',
  'balloon',
];

type PixelCatProps = {
  size?: number;
  equipped?: RewardId[];
  className?: string;
  /** Μικρό αναπήδημα όταν ξεκλειδώνεται κάτι. */
  celebrate?: boolean;
  title?: string;
};

/** Το γατάκι του planner με τα αξεσουάρ που έχει φορέσει ο χρήστης. */
export const PixelCat: React.FC<PixelCatProps> = ({
  size = 120,
  equipped = [],
  className,
  celebrate,
  title,
}) => {
  const reduceMotion = useReducedMotion();
  const [blink, setBlink] = useState(false);

  useEffect(() => {
    if (reduceMotion) return;
    let timeout: number;
    const interval = window.setInterval(() => {
      setBlink(true);
      timeout = window.setTimeout(() => setBlink(false), 160);
    }, 3800);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(timeout);
    };
  }, [reduceMotion]);

  const golden = equipped.includes('golden');
  const stars = equipped.includes('stars');
  const swap = golden ? GOLDEN_SWAP : undefined;

  return (
    <motion.div
      className={`relative inline-block ${className ?? ''}`}
      style={{ width: size, height: size }}
      animate={reduceMotion ? undefined : celebrate ? { y: [0, -18, 0, -8, 0] } : { y: [0, -3, 0] }}
      transition={
        celebrate
          ? { duration: 0.9, ease: 'easeOut' }
          : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }
      }
      role="img"
      aria-label={title ?? 'Pixel γατάκι'}
    >
      {stars && (
        <>
          <PixelSprite
            sprite={STAR}
            size={size * 0.16}
            className="pp-twinkle absolute -left-[6%] top-[18%]"
          />
          <PixelSprite
            sprite={SPARKLE}
            size={size * 0.14}
            className="pp-twinkle pp-delay-1 absolute right-[-4%] top-[52%]"
          />
          <PixelSprite
            sprite={STAR}
            size={size * 0.12}
            className="pp-twinkle pp-delay-2 absolute left-[10%] bottom-[2%]"
          />
        </>
      )}
      <PixelSprite
        sprite={blink ? CAT_BLINK : CAT}
        size={size}
        swap={swap}
        className="absolute inset-0"
      />
      {LAYER_ORDER.filter((id) => equipped.includes(id)).map((id) => (
        <PixelSprite key={id} sprite={ACCESSORIES[id]} size={size} className="absolute inset-0" />
      ))}
    </motion.div>
  );
};
