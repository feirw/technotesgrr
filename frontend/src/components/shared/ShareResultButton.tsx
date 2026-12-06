import React, { useEffect, useId, useRef, useState } from 'react';
import { Check, Copy, Download, Loader2, Share2, X } from 'lucide-react';
import { trackEvent } from '@/utils/analytics';
import {
  canShareFile,
  copyImageBlob,
  downloadBlob,
  generateShareImageBlob,
  shareFile,
  shareLinkFor,
  type ShareCardData,
  type ShareFormat,
} from '@/utils/shareImage';

type Status = 'preparing' | 'ready' | 'shared' | 'saved' | 'copied' | 'error';

interface ShareResultButtonProps {
  data: ShareCardData;
  className?: string;
}

const FORMAT_LABEL: Record<ShareFormat, string> = {
  story: 'Story',
  square: 'Τετράγωνο',
};

function filenameFor(data: ShareCardData, format: ShareFormat): string {
  const kind = data.kind === 'quiz' ? 'quiz' : 'streak';
  return `technotesgr-${kind}-${format}.png`;
}

function dataKey(data: ShareCardData): string {
  return data.kind === 'quiz'
    ? `quiz:${data.quizTitle}:${data.correct}:${data.total}`
    : `streak:${data.days}:${data.minutesToday}`;
}

const ShareResultButton: React.FC<ShareResultButtonProps> = ({ data, className = '' }) => {
  const [format, setFormat] = useState<ShareFormat>('story');
  const [status, setStatus] = useState<Status>('preparing');
  const [modalOpen, setModalOpen] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const blobs = useRef<Partial<Record<ShareFormat, Blob>>>({});
  const titleId = useId();
  const key = dataKey(data);

  useEffect(() => {
    let cancelled = false;
    blobs.current = {};
    setStatus('preparing');
    setModalOpen(false);
    const formats: ShareFormat[] = ['story', 'square'];
    Promise.all(
      formats.map((item) =>
        generateShareImageBlob(data, item).then((blob) => {
          if (!cancelled) blobs.current[item] = blob;
        })
      )
    )
      .then(() => {
        if (!cancelled) setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
    // Το key κρατάει τα πεδία του σκορ. Το data object φτιάχνεται ξανά σε κάθε render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!modalOpen) {
      setPreviewUrl((current) => {
        if (current) URL.revokeObjectURL(current);
        return null;
      });
      return;
    }
    const blob = blobs.current[format];
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    setPreviewUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return url;
    });
    return () => URL.revokeObjectURL(url);
  }, [modalOpen, format, status]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalOpen]);

  const fileFor = (blob: Blob) => new File([blob], filenameFor(data, format), { type: 'image/png' });

  const remember = (method: 'share' | 'download' | 'copy_image' | 'copy_link') => {
    const percent =
      data.kind === 'quiz' && data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0;
    trackEvent('share_result', { kind: data.kind, format, method, percent });
  };

  const handleShare = () => {
    const blob = blobs.current[format];
    if (!blob || status === 'preparing') return;
    const file = fileFor(blob);
    if (!canShareFile(file)) {
      setModalOpen(true);
      return;
    }
    void shareFile(file).then((outcome) => {
      if (outcome === 'cancelled') return;
      if (outcome === 'unsupported') {
        setModalOpen(true);
        return;
      }
      remember('share');
      setStatus('shared');
    });
  };

  const handleDownload = () => {
    const blob = blobs.current[format];
    if (!blob) return;
    downloadBlob(blob, filenameFor(data, format));
    remember('download');
    setStatus('saved');
  };

  const handleCopyImage = async () => {
    const blob = blobs.current[format];
    if (!blob) return;
    const ok = await copyImageBlob(blob);
    if (!ok) {
      setStatus('error');
      return;
    }
    remember('copy_image');
    setStatus('copied');
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareLinkFor(data));
      remember('copy_link');
      setStatus('copied');
    } catch {
      setStatus('error');
    }
  };

  const scoreAlt =
    data.kind === 'quiz'
      ? `Αποτέλεσμα quiz ${data.correct} από ${data.total}`
      : `Σερί μελέτης ${data.days} μέρες`;

  const statusText =
    status === 'preparing'
      ? 'Ετοιμάζω την εικόνα...'
      : status === 'shared'
        ? 'Άνοιξε το μενού κοινοποίησης. Διάλεξε Instagram και μετά Story.'
        : status === 'saved'
          ? 'Η εικόνα κατέβηκε.'
          : status === 'copied'
            ? 'Αντιγράφηκε.'
            : status === 'error'
              ? 'Δεν ολοκληρώθηκε. Δοκίμασε ξανά.'
              : null;

  return (
    <div className={`flex flex-col items-center gap-3 ${className}`}>
      <div role="radiogroup" aria-label="Μέγεθος εικόνας" className="flex gap-2">
        {(['story', 'square'] as const).map((item) => {
          const selected = format === item;
          return (
            <button
              key={item}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setFormat(item)}
              className={`min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors ${
                selected
                  ? 'bg-[#c2185b] text-white shadow-lg'
                  : 'border-2 border-[#f07f97]/25 bg-white text-gray-700 hover:border-[#f07f97] dark:border-white/15 dark:bg-[#3a2658] dark:text-gray-200'
              }`}
            >
              {FORMAT_LABEL[item]}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={handleShare}
        disabled={status === 'preparing'}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c2185b] to-[#9d1448] px-5 py-3 font-bold text-white shadow-lg transition-colors hover:from-[#9d1448] hover:to-[#7a1038] disabled:opacity-70"
      >
        {status === 'preparing' ? (
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
        ) : status === 'shared' || status === 'copied' || status === 'saved' ? (
          <Check className="h-5 w-5" aria-hidden />
        ) : (
          <Share2 className="h-5 w-5" aria-hidden />
        )}
        Κοινοποίηση
      </button>

      <p className="max-w-sm text-center text-sm text-gray-600 dark:text-gray-300">
        Στο κινητό ανοίγει το μενού της συσκευής. Διάλεξε Instagram και μετά Story. Από τον browser
        δεν ανεβαίνει απευθείας.
      </p>
      {statusText ? (
        <p role="status" className="text-center text-sm font-semibold text-[#2d1c48] dark:text-[#fff5f8]">
          {statusText}
        </p>
      ) : null}

      {modalOpen ? (
        <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#2d1c48]/60 p-4 sm:items-center">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-md rounded-3xl border-2 border-[#f07f97]/40 bg-white p-4 shadow-xl dark:bg-[#3a2658]"
          >
            <div className="mb-3 flex items-start justify-between gap-3">
              <h2 id={titleId} className="text-lg font-black text-[#2d1c48] dark:text-white">
                Κοινοποίηση αποτελέσματος
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center"
                aria-label="Κλείσιμο"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={scoreAlt}
                className="mx-auto mb-4 max-h-[50vh] w-auto rounded-2xl border-2 border-[#f07f97]/30"
              />
            ) : null}
            <div className="grid gap-2">
              <button type="button" onClick={handleDownload} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#c2185b] to-[#9d1448] px-4 py-3 font-bold text-white shadow-lg">
                <Download className="h-4 w-4" aria-hidden />
                Λήψη εικόνας
              </button>
              <button type="button" onClick={() => void handleCopyImage()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#f07f97]/30 bg-white px-4 py-3 font-semibold text-[#c2185b] hover:border-[#f07f97] dark:border-white/15 dark:bg-[#2d1c48] dark:text-[#ffc4d6]">
                <Copy className="h-4 w-4" aria-hidden />
                Αντιγραφή εικόνας
              </button>
              <button type="button" onClick={() => void handleCopyLink()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-[#f07f97]/30 bg-white px-4 py-3 font-semibold text-[#c2185b] hover:border-[#f07f97] dark:border-white/15 dark:bg-[#2d1c48] dark:text-[#ffc4d6]">
                <Copy className="h-4 w-4" aria-hidden />
                Αντιγραφή συνδέσμου
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default ShareResultButton;
