import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft } from 'lucide-react';
import { THEME_EVENT } from '@/utils/theme';

function currentTheme(): 'dark' | 'light' {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

/** Περνά το θέμα του site (φωτεινό/σκοτεινό) στη σελίδα του iframe. */
function syncTheme(frame: HTMLIFrameElement | null) {
  const root = frame?.contentDocument?.documentElement;
  if (!root) return;
  root.dataset.theme = currentTheme();
}

interface NotesFrameProps {
  /** Αυτόνομη σελίδα HTML μέσα στο public/. */
  src: string;
  title: string;
  /** Διαδρομή της σελίδας στο SPA, για συγχρονισμό του hash. */
  pagePath: string;
  /** Προαιρετικός σύνδεσμος επιστροφής πάνω από τις σημειώσεις. */
  back?: { to: string; label: string };
}

function notesSrc(src: string, hash: string) {
  return `${src}?embed=1${hash}`;
}

/** Εμφανίζει αυτόνομες σημειώσεις HTML σε iframe σε όλο το ύψος της σελίδας. */
const NotesFrame: React.FC<NotesFrameProps> = ({ src, title, pagePath, back }) => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const location = useLocation();
  const [loaded, setLoaded] = useState(false);
  const srcRef = useRef(notesSrc(src, location.hash));

  useEffect(() => {
    const sync = () => syncTheme(frameRef.current);
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener(THEME_EVENT, sync);
    return () => {
      observer.disconnect();
      window.removeEventListener(THEME_EVENT, sync);
    };
  }, []);

  useEffect(() => {
    const frame = frameRef.current;
    const nextHash = location.hash;
    if (!frame?.contentWindow || !loaded) return;
    if (frame.contentWindow.location.hash !== nextHash) {
      frame.contentWindow.location.hash = nextHash;
    }
  }, [location.hash, loaded]);

  return (
    <div className="relative z-[2] flex min-h-0 flex-1 flex-col bg-white dark:bg-[#1a1028]">
      {back && (
        <nav
          aria-label="Διαδρομή"
          className="flex items-center gap-1 border-b border-[#ffc4d6] bg-[#fff5f8] px-3 py-1.5 text-sm font-bold text-[#2d1c48] dark:border-[#3a2658] dark:bg-[#231536] dark:text-[#ffc4d6] sm:px-6"
        >
          <Link
            to={back.to}
            className="inline-flex min-h-9 items-center gap-1 rounded-full px-2 underline decoration-[#e06d88] underline-offset-4 hover:bg-[#ffc4d6]/40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            {back.label}
          </Link>
          <span aria-hidden>/</span>
          <span className="px-1" aria-current="page">
            {title}
          </span>
        </nav>
      )}
      {!loaded && (
        <div className="absolute inset-0 z-[3] flex items-center justify-center bg-white dark:bg-[#1a1028]">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-pink-500 border-t-transparent" />
        </div>
      )}
      <iframe
        ref={frameRef}
        src={srcRef.current}
        title={title}
        onLoad={() => {
          const frame = frameRef.current;
          syncTheme(frame);
          setLoaded(true);
          const win = frame?.contentWindow;
          if (!win) return;
          const syncParentHash = () => {
            const hash = win.location.hash;
            const next = `${pagePath}${hash}`;
            if (`${window.location.pathname}${window.location.hash}` !== next) {
              window.history.replaceState(window.history.state, '', next);
            }
          };
          win.addEventListener('hashchange', syncParentHash);
          syncParentHash();
        }}
        className="block h-full min-h-0 w-full flex-1 border-0"
      />
    </div>
  );
};

export default NotesFrame;
