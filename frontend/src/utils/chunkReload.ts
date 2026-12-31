import { lazy, type ComponentType } from 'react';

/**
 * Μετά από νέο deploy, μια ανοιχτή καρτέλα (ή ο service worker) ζητά ακόμη τα παλιά αρχεία JS/CSS,
 * που δεν υπάρχουν πια στον server. Τότε η σελίδα που ανοίγει για πρώτη φορά (π.χ. Planner 2027)
 * δεν φορτώνει. Εδώ αναγνωρίζουμε αυτό το σφάλμα και κάνουμε μία ανανέωση, ώστε ο browser να πάρει
 * τη νέα έκδοση του site.
 */

const RELOAD_KEY = 'technotes:chunk-reload-at';
/** Μέσα σε αυτό το διάστημα δεν ξαναγίνεται ανανέωση, για να μην μπει σε βρόχο. */
const RELOAD_GUARD_MS = 20_000;

const CHUNK_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i, // Chrome, Edge
  /Importing a module script failed/i, // Safari
  /error loading dynamically imported module/i, // Firefox
  /Unable to preload CSS/i, // Vite (CSS της σελίδας)
  /is not a valid JavaScript MIME type/i,
  /ChunkLoadError|Loading chunk .* failed/i,
];

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : '';
  return CHUNK_ERROR_PATTERNS.some((re) => re.test(message));
}

/**
 * Ανανεώνει τη σελίδα, εκτός αν έγινε ήδη ανανέωση για τον ίδιο λόγο πριν από λίγο.
 * Επιστρέφει true αν ξεκίνησε ανανέωση.
 */
export function reloadForNewVersion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const last = Number(window.sessionStorage.getItem(RELOAD_KEY) || 0);
    if (Date.now() - last < RELOAD_GUARD_MS) return false;
    window.sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Χωρίς sessionStorage δεν μπορούμε να αποκλείσουμε βρόχο, οπότε δεν ανανεώνουμε.
    return false;
  }
  window.location.reload();
  return true;
}

/** Σαν το React.lazy, αλλά αν λείπει το αρχείο λόγω νέας έκδοσης, ανανεώνει μία φορά τη σελίδα. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithReload<T extends ComponentType<any>>(
  factory: () => Promise<{ default: T }>
) {
  return lazy(() =>
    factory().catch((error: unknown) => {
      if (isChunkLoadError(error) && reloadForNewVersion()) {
        // Η σελίδα ανανεώνεται: μένει το spinner μέχρι τότε.
        return new Promise<{ default: T }>(() => {});
      }
      throw error;
    })
  );
}
