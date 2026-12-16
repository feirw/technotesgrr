import React, { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { RewardId } from './data';
import { ACCESSORIES, PLANNER_PALETTE, SPARKLE, STAR, type PlannerSprite } from './sprites';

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

const MASCOT_SRC = '/images/planner/mascot.png';

/** Η μαθήτρια του planner, με τα αξεσουάρ που έχει φορέσει ο χρήστης. */
export const PixelCat: React.FC<PixelCatProps> = ({
  size = 120,
  equipped = [],
  className,
  celebrate,
  title,
}) => {
  const reduceMotion = useReducedMotion();
  const golden = equipped.includes('golden');
  const stars = equipped.includes('stars');
  const worn = LAYER_ORDER.filter((id) => equipped.includes(id));
  const badge = Math.min(46, Math.round(size * 0.34));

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
    >
      {stars && (
        <>
          <PixelSprite
            sprite={STAR}
            size={size * 0.16}
            className="pp-twinkle absolute -left-[6%] top-[8%] z-10"
          />
          <PixelSprite
            sprite={SPARKLE}
            size={size * 0.14}
            className="pp-twinkle pp-delay-1 absolute right-[-2%] top-[46%] z-10"
          />
          <PixelSprite
            sprite={STAR}
            size={size * 0.12}
            className="pp-twinkle pp-delay-2 absolute left-[8%] bottom-[4%] z-10"
          />
        </>
      )}
      <img
        src={MASCOT_SRC}
        alt={title ?? 'Μαθήτρια'}
        width={610}
        height={826}
        draggable={false}
        className="h-full w-full object-contain"
        style={golden ? { filter: 'sepia(0.55) saturate(1.5)' } : undefined}
      />
      {worn.map((id, index) => (
        <span key={id} className="absolute z-10" style={{ top: 2 + index * badge * 0.7, right: 0 }}>
          <PixelSprite sprite={ACCESSORIES[id]} size={badge} />
        </span>
      ))}
    </motion.div>
  );
};
