import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  /** Κλείσιμο με Esc, κλικ στο φόντο ή «Ακύρωση». Αγνοείται όσο τρέχει η ενέργεια (`busy`). */
  onClose: () => void;
  busy?: boolean;
  tone?: 'brand' | 'danger';
  children: React.ReactNode;
};

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Προσβάσιμο modal: role=dialog, εγκλωβισμός Tab, Esc, επαναφορά εστίασης και κλείδωμα scroll. */
const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  onClose,
  busy = false,
  tone = 'brand',
  children,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const busyRef = useRef(busy);
  busyRef.current = busy;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const panel = panelRef.current;
    const focusables = () =>
      panel ? Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)) : [];
    (focusables()[0] ?? panel)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busyRef.current) {
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center p-3 sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-black/55"
        aria-hidden
        onClick={() => {
          if (!busy) onClose();
        }}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`relative max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl border bg-white p-5 shadow-2xl outline-none sm:p-7 dark:bg-[#3a2658] ${
          tone === 'danger'
            ? 'border-red-300 dark:border-red-400/40'
            : 'border-[#f07f97]/35 dark:border-[#f07f97]/25'
        }`}
      >
        <h2
          id={titleId}
          className={`text-xl font-black tracking-tight sm:text-2xl ${
            tone === 'danger'
              ? 'text-red-700 dark:text-red-300'
              : 'text-gray-900 dark:text-[#faf5ef]'
          }`}
        >
          {title}
        </h2>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-gray-700 sm:text-base dark:text-gray-200">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmDialog;
