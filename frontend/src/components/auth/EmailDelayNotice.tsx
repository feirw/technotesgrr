import React from 'react';
import { Info } from 'lucide-react';
import { AUTH_STRINGS } from '@/data/authStrings';

const N = AUTH_STRINGS.emailDelayNotice;

/** Προσωρινή ειδοποίηση για καθυστέρηση στα email επιβεβαίωσης (όριο αποστολών Resend). */
const EmailDelayNotice: React.FC = () => (
  <div
    role="note"
    className="mb-5 flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 dark:border-amber-300/30 dark:bg-amber-300/10 dark:text-amber-100"
  >
    <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
    <p>
      {N.before}
      <a
        href="https://www.instagram.com/elenitechnotes/"
        target="_blank"
        rel="noopener noreferrer"
        className="underline underline-offset-2"
      >
        @elenitechnotes
      </a>
      {N.after}
    </p>
  </div>
);

export default EmailDelayNotice;
