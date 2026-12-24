<<<<<<< HEAD
import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { THEME_EVENT } from '@/utils/theme';
=======
import React from 'react';
import NotesFrame from './NotesFrame';
>>>>>>> 2335e951fca031c439c4671ffe293d3426e81374

/** Οι σημειώσεις ΑΟΘ είναι αυτόνομη σελίδα HTML στο public/ και εμφανίζονται μέσα σε iframe. */
export const AOTH_NOTES_SRC = '/alla-mathimata/aoth-simeioseis.html';
export const AOTH_PAGE_PATH = '/alla-mathimata/aoth';

function currentTheme(): 'dark' | 'light' {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

<<<<<<< HEAD
/** Περνά το θέμα του site (φωτεινό/σκοτεινό) στη σελίδα του iframe. */
function syncTheme(frame: HTMLIFrameElement | null) {
  const root = frame?.contentDocument?.documentElement;
  if (!root) return;
  root.dataset.theme = currentTheme();
}

function notesSrc(hash: string) {
  return `${AOTH_NOTES_SRC}?embed=1${hash}`;
}

const AothPage: React.FC = () => {
  const frameRef = useRef<HTMLIFrameElement>(null);
  const location = useLocation();
  const [loaded, setLoaded] = useState(false);
  const srcRef = useRef(notesSrc(location.hash));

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

  const bindFrame = (frame: HTMLIFrameElement | null) => {
    frameRef.current = frame;
  };

  return (
    <div className="relative z-[2] flex min-h-0 flex-1 flex-col bg-white dark:bg-[#1a1028]">
      {!loaded && (
        <div className="absolute inset-0 z-[3] flex items-center justify-center bg-white dark:bg-[#1a1028]">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-pink-500 border-t-transparent" />
        </div>
      )}
      <iframe
        ref={bindFrame}
        src={srcRef.current}
        title="Αρχές Οικονομικής Θεωρίας σε ερωτήσεις"
        onLoad={() => {
          const frame = frameRef.current;
          syncTheme(frame);
          setLoaded(true);
          const win = frame?.contentWindow;
          if (!win) return;
          const syncParentHash = () => {
            const hash = win.location.hash;
            const next = `${AOTH_PAGE_PATH}${hash}`;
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
=======
const AothPage: React.FC = () => (
  <NotesFrame src={AOTH_NOTES_SRC} title="Αρχές Οικονομικής Θεωρίας σε ερωτήσεις" />
);
>>>>>>> 2335e951fca031c439c4671ffe293d3426e81374

export default AothPage;
