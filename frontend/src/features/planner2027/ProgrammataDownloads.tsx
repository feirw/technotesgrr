import React from 'react';
import { Download } from 'lucide-react';

const PROGRAMMATA = [
  {
    id: 1,
    title: 'Το πρόγραμμά μου',
    detail: 'Καρό φόντο',
    src: '/images/planner/programmata/programma-1.png',
    fileName: 'Πρόγραμμα 1.png',
  },
  {
    id: 2,
    title: 'Το πρόγραμμά μου',
    detail: 'Καρδιές',
    src: '/images/planner/programmata/programma-2.png',
    fileName: 'Πρόγραμμα 2.png',
  },
  {
    id: 3,
    title: 'Το πρόγραμμα της εβδομάδας',
    detail: 'Δευτέρα έως Σάββατο',
    src: '/images/planner/programmata/programma-3.png',
    fileName: 'Πρόγραμμα 3.png',
  },
  {
    id: 4,
    title: 'Πρόγραμμα μαθημάτων',
    detail: 'Καρτέλες ημερών',
    src: '/images/planner/programmata/programma-4.png',
    fileName: 'Πρόγραμμα 4.png',
  },
  {
    id: 5,
    title: 'Σχολικό πρόγραμμα',
    detail: 'Με όνομα και τάξη',
    src: '/images/planner/programmata/programma-5.png',
    fileName: 'Πρόγραμμα 5.png',
  },
  {
    id: 6,
    title: 'Το πρόγραμμά μου',
    detail: 'Γατάκια',
    src: '/images/planner/programmata/programma-6.png',
    fileName: 'Πρόγραμμα 6.png',
  },
  {
    id: 7,
    title: 'Πρόγραμμα μαθημάτων',
    detail: 'Με όνομα και τάξη',
    src: '/images/planner/programmata/programma-7.png',
    fileName: 'Πρόγραμμα 7.png',
  },
  {
    id: 8,
    title: 'Σχολικό πρόγραμμα',
    detail: 'Βιβλία',
    src: '/images/planner/programmata/programma-8.png',
    fileName: 'Πρόγραμμα 8.png',
  },
] as const;

const ZIP_HREF = '/images/planner/programmata/orologia-programmata-technotes.zip';

const ProgrammataDownloads: React.FC = () => (
  <section className="pp-card mb-6 p-4 sm:p-6" aria-labelledby="programmata-title">
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-black uppercase tracking-[0.2em] text-[color:var(--pp-pink-3)]">
          Για εκτύπωση
        </p>
        <h2 id="programmata-title" className="mt-1 text-xl font-black sm:text-2xl">
          Ωρολόγια προγράμματα
        </h2>
        <p className="mt-1 text-sm font-semibold text-[color:var(--pp-muted)]">
          Διάλεξε σχέδιο και κατέβασέ το ως εικόνα PNG.
        </p>
      </div>
      <a
        href={ZIP_HREF}
        download="Ωρολόγια προγράμματα technotes.zip"
        className="pp-chip shrink-0 self-start sm:self-auto"
      >
        <Download className="h-4 w-4" aria-hidden />
        Λήψη όλων
      </a>
    </div>

    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {PROGRAMMATA.map((item) => (
        <li key={item.id} className="pp-card-soft overflow-hidden">
          <a href={item.src} target="_blank" rel="noopener noreferrer" className="block">
            <img
              src={item.src}
              alt={`${item.title}, ${item.detail}`}
              className="aspect-[4/3] w-full object-cover object-top"
              loading="lazy"
              decoding="async"
            />
          </a>
          <div className="flex items-center justify-between gap-2 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-black">{item.title}</p>
              <p className="truncate text-xs font-semibold text-[color:var(--pp-muted)]">
                {item.detail}
              </p>
            </div>
            <a
              href={item.src}
              download={item.fileName}
              className="pp-chip !px-2.5 !py-1.5 !text-xs"
              aria-label={`Λήψη ${item.title}, ${item.detail}`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden />
              Λήψη
            </a>
          </div>
        </li>
      ))}
    </ul>
  </section>
);

export default ProgrammataDownloads;
