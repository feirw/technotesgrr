/**
 * Εικόνα αποτελέσματος στον browser, από το σκορ που μόλις υπολογίστηκε.
 * Δεν υπάρχει δημόσιο attempt id, γι' αυτό δεν φτιάχνεται στον server από query params.
 * Τα sprites ζωγραφίζονται pixel-pixel, με nearest-neighbor.
 */
import {
  BRICK,
  CLOUD,
  COIN,
  DIGITS,
  GROUND,
  MASCOT,
  PALETTE,
  PIPE,
  STAR,
  type PaletteKey,
  type Sprite,
} from '@/pixel/sprites';
import { absoluteUrl, resolveSiteOrigin } from '@/seo/siteMeta';

export type ShareFormat = 'story' | 'square';

export type ShareCardData =
  | { kind: 'quiz'; quizTitle: string; correct: number; total: number }
  | { kind: 'streak'; days: number; minutesToday: number };

const SIZES: Record<ShareFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

const LOGO_SRC = '/images/logo-80.webp';

export function shareSiteHost(): string {
  const origin = resolveSiteOrigin();
  try {
    return new URL(origin).host;
  } catch {
    return origin.replace(/^https?:\/\//, '');
  }
}

function rankLabel(percent: number): string {
  if (percent >= 85) return 'Νέο επίπεδο';
  if (percent >= 60) return 'Μπράβο';
  return 'Συνέχισε';
}

function coinCount(percent: number): number {
  if (percent >= 85) return 5;
  if (percent >= 60) return 3;
  return 1;
}

async function ensureFontsReady(): Promise<void> {
  try {
    if (!document.getElementById('tn-pixel-font')) {
      const link = document.createElement('link');
      link.id = 'tn-pixel-font';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap';
      document.head.appendChild(link);
    }
    await Promise.all([
      document.fonts.load('24px "Press Start 2P"'),
      document.fonts.load('800 64px Manrope'),
      document.fonts.load('700 48px Manrope'),
      document.fonts.load('600 36px Manrope'),
    ]);
    await document.fonts.ready;
  } catch {
    // Το Manrope είναι ήδη στο site. Αν λείπει το pixel font, μένει το Courier New.
  }
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawSprite(
  ctx: CanvasRenderingContext2D,
  sprite: Sprite,
  x: number,
  y: number,
  scale: number
) {
  sprite.rows.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx += 1) {
      const color = PALETTE[row[dx] as PaletteKey];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x + dx * scale), Math.round(y + dy * scale), scale, scale);
    }
  });
}

function pixelTextWidth(text: string, scale: number): number {
  let width = 0;
  for (const char of text) {
    const sprite = DIGITS[char];
    if (!sprite) continue;
    width += sprite.rows[0].length * scale + scale;
  }
  return Math.max(0, width - scale);
}

function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  scale: number
): number {
  let x = centerX - pixelTextWidth(text, scale) / 2;
  let height = 0;
  for (const char of text) {
    const sprite = DIGITS[char];
    if (!sprite) continue;
    drawSprite(ctx, sprite, x, y, scale);
    x += sprite.rows[0].length * scale + scale;
    height = Math.max(height, sprite.rows.length * scale);
  }
  return height;
}

function wrapCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number
): number {
  const words = text.split(' ');
  let line = '';
  let y = startY;
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, centerX, y);
      line = word;
      y += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, centerX, y);
    y += lineHeight;
  }
  return y;
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: ShareCardData,
  logo: HTMLImageElement | null,
  host: string,
  format: ShareFormat
) {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#fff5f8';
  ctx.fillRect(0, 0, width, height);

  const groundY = height - 8 * 10;
  drawSprite(ctx, CLOUD, 70, format === 'story' ? 70 : 28, 8);
  drawSprite(ctx, CLOUD, width - 280, format === 'story' ? 120 : 48, 7);
  for (let x = 0; x < width; x += 16 * 8) {
    drawSprite(ctx, x % (16 * 16) === 0 ? BRICK : GROUND, x, groundY, 8);
  }
  drawSprite(ctx, PIPE, width - 180, groundY - 16 * 8, 8);

  const percent =
    data.kind === 'quiz'
      ? data.total > 0
        ? Math.round((data.correct / data.total) * 100)
        : 0
      : Math.min(100, data.days * 10);
  const scoreText = data.kind === 'quiz' ? `${data.correct}/${data.total}` : `${data.days}`;
  const safeTop = format === 'story' ? 280 : 88;
  const safeBottom = format === 'story' ? height - 360 : height - 88;
  let y = safeTop;

  ctx.textAlign = 'center';
  ctx.fillStyle = '#2d1c48';
  if (logo) {
    ctx.imageSmoothingEnabled = true;
    const logoSize = format === 'story' ? 88 : 64;
    ctx.drawImage(logo, width / 2 - logoSize / 2, y, logoSize, logoSize);
    ctx.imageSmoothingEnabled = false;
    y += logoSize + 28;
  }

  ctx.font = '800 42px Manrope, sans-serif';
  ctx.fillText('technotesgr', width / 2, y + 36);
  y += 64;

  const mascotScale = format === 'story' ? 8 : 6;
  drawSprite(ctx, MASCOT, width / 2 - (16 * mascotScale) / 2, y, mascotScale);
  y += 16 * mascotScale + 28;

  ctx.font = format === 'story' ? '800 54px Manrope, sans-serif' : '800 42px Manrope, sans-serif';
  ctx.fillStyle = '#e06d88';
  ctx.fillText(data.kind === 'quiz' ? rankLabel(percent) : 'Σερί μελέτης', width / 2, y + 48);
  y += 72;

  const scoreScale = format === 'story' ? 12 : 9;
  y += drawPixelText(ctx, scoreText, width / 2, y, scoreScale) + 24;
  if (data.kind === 'quiz') {
    y += drawPixelText(ctx, `${percent}%`, width / 2, y, format === 'story' ? 8 : 6) + 36;
  } else {
    ctx.font = '700 36px Manrope, sans-serif';
    ctx.fillStyle = '#2d1c48';
    ctx.fillText(
      data.days === 1 ? 'μέρα διαβάσματος' : 'μέρες διαβάσματος',
      width / 2,
      y + 36
    );
    y += 72;
  }

  ctx.font = format === 'story' ? '700 40px Manrope, sans-serif' : '700 32px Manrope, sans-serif';
  ctx.fillStyle = '#2d1c48';
  const title =
    data.kind === 'quiz'
      ? data.quizTitle
      : `${data.minutesToday} λεπτά σήμερα`;
  y = wrapCenteredText(ctx, title, width / 2, y + 40, width - 160, format === 'story' ? 52 : 42);

  const coins = data.kind === 'quiz' ? coinCount(percent) : Math.min(5, Math.max(1, data.days));
  const coinScale = 8;
  const coinWidth = 8 * coinScale;
  const gap = 12;
  const rowWidth = coins * coinWidth + (coins - 1) * gap;
  let coinX = width / 2 - rowWidth / 2;
  const coinY = Math.min(y + 16, safeBottom - 180);
  for (let i = 0; i < coins; i += 1) {
    drawSprite(ctx, percent >= 85 && data.kind === 'quiz' ? STAR : COIN, coinX, coinY, coinScale);
    coinX += coinWidth + gap;
  }

  const pillW = Math.min(760, width - 120);
  const pillH = 96;
  const pillX = width / 2 - pillW / 2;
  const pillY = safeBottom - pillH;
  ctx.fillStyle = '#e06d88';
  ctx.fillRect(pillX, pillY, pillW, pillH);
  ctx.fillStyle = '#2d1c48';
  ctx.fillRect(pillX + pillW, pillY + 8, 8, pillH);
  ctx.fillRect(pillX + 8, pillY + pillH, pillW, 8);
  ctx.font = '24px "Press Start 2P", Courier New, monospace';
  ctx.fillStyle = '#ffffff';
  const hostText = ctx.measureText(host).width > pillW - 48 ? host.replace(/^www\./, '') : host;
  ctx.fillText(hostText, width / 2, pillY + 58);
}

export async function generateShareImageBlob(
  data: ShareCardData,
  format: ShareFormat
): Promise<Blob> {
  const [{ width, height }, logo] = await Promise.all([
    Promise.resolve(SIZES[format]),
    ensureFontsReady().then(() => loadImage(LOGO_SRC)),
  ]);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D context is not available');
  drawScene(ctx, width, height, data, logo, shareSiteHost(), format);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Η δημιουργία της εικόνας απέτυχε'));
      },
      'image/png'
    );
  });
}

export function shareLinkFor(data: ShareCardData): string {
  return absoluteUrl(data.kind === 'quiz' ? '/quiz' : '/study-timer');
}

export type ShareFileOutcome = 'shared' | 'cancelled' | 'unsupported';

export function canShareFile(file: File): boolean {
  const nav = navigator as Navigator & { canShare?: (data?: ShareData) => boolean };
  if (typeof navigator.share !== 'function') return false;
  if (typeof nav.canShare !== 'function') return true;
  try {
    return nav.canShare({ files: [file] });
  } catch {
    return false;
  }
}

/** Το share καλείται σύγχρονα μέσα στο click, χωρίς προηγούμενο await. */
export function shareFile(file: File): Promise<ShareFileOutcome> {
  if (!canShareFile(file) || typeof navigator.share !== 'function') {
    return Promise.resolve('unsupported');
  }
  return navigator.share({ files: [file] }).then(
    () => 'shared' as const,
    (err: unknown) => {
      if ((err as { name?: string })?.name === 'AbortError') return 'cancelled';
      return 'unsupported';
    }
  );
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copyImageBlob(blob: Blob): Promise<boolean> {
  if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
  try {
    await navigator.clipboard.write([new ClipboardItem({ [blob.type || 'image/png']: blob })]);
    return true;
  } catch {
    return false;
  }
}
