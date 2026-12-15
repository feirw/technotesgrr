import React from 'react';
import { ExternalLink } from 'lucide-react';

const GAME_URL = 'https://technotesjump.technotes.gr/';

const TechnotesJumpPage: React.FC = () => (
  <div className="min-h-screen bg-gradient-to-br from-coral-wash via-white to-coral-wash dark:from-[#2d1c48] dark:via-[#2d1c48] dark:to-[#1a1028]">
    <header className="border-b border-[#f07f97]/35 bg-white/90 px-4 py-10 backdrop-blur-md dark:border-white/10 dark:bg-[#3a2658]/90 sm:px-6 sm:py-12">
      <div className="mx-auto max-w-4xl text-center">
        <h1 className="text-3xl font-black tracking-tight text-gray-900 dark:text-[#faf5ef] sm:text-4xl">
          technotes jump
        </h1>
        <p className="mt-3 text-base text-gray-700 dark:text-gray-300">
          Μικρό διάλειμμα. Μεγάλα άλματα.
        </p>
      </div>
    </header>

    <main className="mx-auto max-w-4xl px-4 py-8 pb-16 sm:px-6 sm:py-12">
      <article className="overflow-hidden rounded-3xl border-2 border-[#f07f97]/25 bg-white shadow-xl dark:border-white/15 dark:bg-[#3a2658]">
        <a href={GAME_URL} target="_blank" rel="noopener noreferrer">
          <img
            src="/images/jump/technotes-jump-preview.jpg"
            alt="Προεπισκόπηση του technotes jump: ηρωίδα σε ροζ τοπίο"
            width={1024}
            height={476}
            className="h-auto w-full"
          />
        </a>
        <div className="p-6 text-center sm:p-8">
          <p className="text-base leading-relaxed text-gray-700 dark:text-gray-300">
            Πήδα τα εμπόδια, μάζεψε καρδούλες και κάνε ένα μικρό διάλειμμα από το διάβασμα.
          </p>
          <a
            href={GAME_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#f07f97] px-10 py-4 text-lg font-extrabold text-white shadow-lg transition-colors hover:bg-[#e06d88]"
          >
            Παίξε
            <ExternalLink className="h-5 w-5" aria-hidden />
          </a>
        </div>
      </article>
    </main>
  </div>
);

export default TechnotesJumpPage;
