import React, { useEffect, useRef } from 'react';
import { PALETTE, type PaletteKey, type Sprite } from '@/pixel/sprites';

/** Ζωγραφίζει ένα sprite χωρίς θόλωμα, στο μέγεθος των pixel του. */
const PixelSprite: React.FC<{
  sprite: Sprite;
  scale?: number;
  label?: string;
  className?: string;
}> = ({ sprite, scale = 4, label, className }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const width = sprite.rows[0].length * scale;
  const height = sprite.rows.length * scale;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);
    sprite.rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        const color = PALETTE[row[x] as PaletteKey];
        if (!color) continue;
        ctx.fillStyle = color;
        ctx.fillRect(x * scale, y * scale, scale, scale);
      }
    });
  }, [sprite, scale, width, height]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      style={{ width, height, imageRendering: 'pixelated' }}
    />
  );
};

export default PixelSprite;
