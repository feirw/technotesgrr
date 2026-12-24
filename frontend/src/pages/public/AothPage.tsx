import React, { useEffect, useRef } from 'react';

/** Οι σημειώσεις ΑΟΘ είναι αυτόνομη σελίδα HTML στο public/ και εμφανίζονται μέσα σε iframe. */
export const AOTH_NOTES_SRC = '/alla-mathimata/aoth-simeioseis.html';

/** Περνά το θέμα του site (φωτεινό/σκοτεινό) στη σελίδα του iframe. */
function syncTheme(frame: HTMLIFrameElement | null) {
  const root = frame?.contentDocument?.documentElement;
  if (!root) return;
  root.dataset.theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

const AothPage: React.FC = () => {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const observer = new MutationObserver(() => syncTheme(frameRef.current));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <iframe
      ref={frameRef}
      src={AOTH_NOTES_SRC}
      title="Αρχές Οικονομικής Θεωρίας σε ερωτήσεις"
      onLoad={() => syncTheme(frameRef.current)}
      className="block w-full border-0 h-[calc(100dvh-5rem)]"
    />
  );
};

export default AothPage;
