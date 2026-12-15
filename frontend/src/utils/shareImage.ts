/**
 * Εικόνα αποτελέσματος στον browser, από το σκορ που μόλις υπολογίστηκε.
 * Δεν υπάρχει δημόσιο attempt id, γι' αυτό δεν φτιάχνεται στον server από query params.
 */
import { absoluteUrl, resolveSiteOrigin } from '@/seo/siteMeta';

export type ShareFormat = 'story' | 'square';

export type ShareCardData =
  | { kind: 'quiz'; quizTitle: string; correct: number; total: number }
  | { kind: 'streak'; days: number; minutesToday: number };

const SIZES: Record<ShareFormat, { width: number; height: number }> = {
  story: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
};

const LOGO_SRC = '/images/brand/logo-80.webp';

export function shareSiteHost(): string {
  const origin = resolveSiteOrigin();
  try {
    return new URL(origin).host;
  } catch {
    return origin.replace(/^https?:\/\//, '');
  }
}

function rankLabel(percent: number): string {
  if (percent >= 85) return 'Μπράβο';
  if (percent >= 60) return 'Καλή προσπάθεια';
  return 'Συνέχισε';
}

async function ensureFontsReady(): Promise<void> {
  try {
    await Promise.all([
      document.fonts.load('800 140px Manrope'),
      document.fonts.load('800 64px Manrope'),
      document.fonts.load('700 48px Manrope'),
      document.fonts.load('600 36px Manrope'),
    ]);
    await document.fonts.ready;
  } catch {
    // Το Manrope φορτώνει ήδη με το site. Αν λείπει, μένει η γραμματοσειρά του συστήματος.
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

function fillRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  ctx.fill();
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      lines.push(line);
      line = word;
      if (lines.length === maxLines) break;
    } else {
      line = testLine;
    }
  }
  if (lines.length < maxLines && line) lines.push(line);
  if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    const used = lines.slice(0, -1).join(' ');
    const rest = text.slice(used.length).trim();
    if (rest !== last) {
      let clipped = last;
      while (clipped.length > 1 && ctx.measureText(`${clipped}…`).width > maxWidth) {
        clipped = clipped.slice(0, -1);
      }
      lines[maxLines - 1] = `${clipped}…`;
    }
  }
  return lines;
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
  const story = format === 'story';
  ctx.imageSmoothingEnabled = true;
  ctx.fillStyle = '#ff97b2';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = 'rgba(255,255,255,0.38)';
  ctx.beginPath();
  ctx.arc(story ? 140 : 90, story ? 220 : 80, story ? 220 : 140, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(width - 60, height - (story ? 180 : 40), story ? 280 : 160, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(224,109,136,0.45)';
  ctx.beginPath();
  ctx.arc(width - 30, story ? 260 : 70, story ? 130 : 80, 0, Math.PI * 2);
  ctx.fill();

  const percent =
    data.kind === 'quiz'
      ? data.total > 0
        ? Math.round((data.correct / data.total) * 100)
        : 0
      : Math.min(100, data.days * 10);
  const scoreText = data.kind === 'quiz' ? `${data.correct}/${data.total}` : `${data.days}`;
  const headline = data.kind === 'quiz' ? rankLabel(percent) : 'Σερί μελέτης';
  const detail =
    data.kind === 'quiz'
      ? data.quizTitle
      : data.days === 1
        ? 'μέρα διαβάσματος'
        : 'μέρες διαβάσματος';
  const extra = data.kind === 'streak' ? `${data.minutesToday} λεπτά σήμερα` : `${percent}%`;

  const cardW = width - (story ? 144 : 96);
  const logoSize = logo ? (story ? 112 : 84) : 0;
  const extraH = story ? 72 : 58;
  const lineHeight = story ? 48 : 38;
  const pillH = story ? 76 : 60;
  const padTop = story ? 64 : 44;
  const padBottom = story ? 52 : 40;
  ctx.font = `700 ${story ? 36 : 28}px Manrope, sans-serif`;
  const lines = wrapLines(ctx, detail, cardW - 120, story ? 3 : 2);
  const cardH =
    padTop +
    (logo ? logoSize + (story ? 20 : 12) : 0) +
    (story ? 78 : 58) +
    (story ? 96 : 72) +
    (story ? 156 : 116) +
    extraH +
    (story ? 40 : 28) +
    lines.length * lineHeight +
    (story ? 36 : 24) +
    pillH +
    padBottom;

  const safeTop = story ? 300 : 72;
  const safeBottom = story ? height - 380 : height - 72;
  const cardX = (width - cardW) / 2;
  const cardY = Math.max(safeTop, safeTop + (safeBottom - safeTop - cardH) / 2);

  ctx.fillStyle = 'rgba(45,28,72,0.12)';
  fillRoundRect(ctx, cardX, cardY + 14, cardW, cardH, 48);
  ctx.fillStyle = '#ffffff';
  fillRoundRect(ctx, cardX, cardY, cardW, cardH, 48);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  let y = cardY + padTop;

  if (logo) {
    ctx.drawImage(logo, width / 2 - logoSize / 2, y, logoSize, logoSize);
    y += logoSize + (story ? 20 : 12);
  }

  ctx.fillStyle = '#e06d88';
  ctx.font = `800 ${story ? 44 : 34}px Manrope, sans-serif`;
  ctx.fillText('technotesgr', width / 2, y);
  y += story ? 78 : 58;

  ctx.fillStyle = '#2d1c48';
  ctx.font = `800 ${story ? 64 : 48}px Manrope, sans-serif`;
  ctx.fillText(headline, width / 2, y);
  y += story ? 96 : 72;

  ctx.fillStyle = '#f07f97';
  ctx.font = `800 ${story ? 132 : 96}px Manrope, sans-serif`;
  ctx.fillText(scoreText, width / 2, y);
  y += story ? 156 : 116;

  ctx.font = `800 ${story ? 40 : 32}px Manrope, sans-serif`;
  const extraWidth = Math.min(ctx.measureText(extra).width + (story ? 56 : 44), cardW - 96);
  ctx.fillStyle = '#fff5f8';
  fillRoundRect(ctx, width / 2 - extraWidth / 2, y, extraWidth, extraH, extraH / 2);
  ctx.fillStyle = '#e06d88';
  ctx.textBaseline = 'middle';
  ctx.fillText(extra, width / 2, y + extraH / 2);
  ctx.textBaseline = 'top';
  y += extraH + (story ? 40 : 28);

  ctx.fillStyle = '#2d1c48';
  ctx.font = `700 ${story ? 36 : 28}px Manrope, sans-serif`;
  for (const line of lines) {
    ctx.fillText(line, width / 2, y);
    y += lineHeight;
  }
  y += story ? 36 : 24;

  const hostText = host.replace(/^www\./, '');
  ctx.font = `700 ${story ? 32 : 26}px Manrope, sans-serif`;
  const pillW = Math.min(ctx.measureText(hostText).width + 72, cardW - 96);
  ctx.fillStyle = '#f07f97';
  fillRoundRect(ctx, width / 2 - pillW / 2, y, pillW, pillH, pillH / 2);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(hostText, width / 2, y + pillH / 2);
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
