import React, { useEffect, useRef } from 'react';

/** Περνά το θέμα του site (φωτεινό/σκοτεινό) στη σελίδα του iframe. */
function syncTheme(frame: HTMLIFrameElement | null) {
  const root = frame?.contentDocument?.documentElement;
  if (!root) return;
  root.dataset.theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

interface NotesFrameProps {
  /** Αυτόνομη σελίδα HTML μέσα στο public/. */
  src: string;
  title: string;
}

/** Εμφανίζει αυτόνομες σημειώσεις HTML σε iframe σε όλο το ύψος της σελίδας. */
const NotesFrame: React.FC<NotesFrameProps> = ({ src, title }) => {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const observer = new MutationObserver(() => syncTheme(frameRef.current));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <iframe
      ref={frameRef}
      src={src}
      title={title}
      onLoad={() => syncTheme(frameRef.current)}
      className="block w-full border-0 h-[calc(100dvh-5rem)]"
    />
  );
};

export default NotesFrame;
