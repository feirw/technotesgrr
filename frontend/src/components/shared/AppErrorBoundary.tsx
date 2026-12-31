import React from 'react';
import { isChunkLoadError, reloadForNewVersion } from '@/utils/chunkReload';

interface State {
  failed: boolean;
  /** Ανανεώνουμε τη σελίδα επειδή βγήκε νέα έκδοση του site. */
  reloading: boolean;
}

/** Αν σκάσει ένα route, ο μαθητής βλέπει μήνυμα αντί για λευκή οθόνη. */
class AppErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { failed: false, reloading: false };

  static getDerivedStateFromError(error: unknown): State {
    // Λείπει αρχείο της παλιάς έκδοσης: μία αυτόματη ανανέωση φέρνει τη νέα.
    if (isChunkLoadError(error) && reloadForNewVersion()) {
      return { failed: true, reloading: true };
    }
    return { failed: true, reloading: false };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    if (this.state.reloading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#fff5f8]">
          <div className="w-10 h-10 border-4 border-pink-500 border-t-transparent rounded-full animate-spin" />
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#fff5f8] px-6 py-16 text-[#2d1c48]">
        <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-lg">
          <h1 className="text-2xl font-black">Κάτι πήγε στραβά</h1>
          <p className="mt-3 text-base text-gray-700">
            Η σελίδα δεν φορτώθηκε. Η πρόοδός σου στη συσκευή δεν σβήστηκε.
          </p>
          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="button"
              className="inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#f07f97] px-6 py-3 font-bold text-white hover:bg-[#e06d88]"
              onClick={() => window.location.reload()}
            >
              Δοκίμασε ξανά
            </button>
            <button
              type="button"
              className="inline-flex min-h-12 items-center justify-center rounded-2xl border-2 border-[#f07f97] px-6 py-3 font-bold text-[#c2456a] hover:bg-[#fff0f4]"
              onClick={() => window.location.assign('/')}
            >
              Επιστροφή στην αρχική
            </button>
          </div>
        </div>
      </div>
    );
  }
}

export default AppErrorBoundary;
