import React from 'react';

interface State {
  failed: boolean;
}

/** Αν σκάσει ένα route, ο μαθητής βλέπει μήνυμα αντί για λευκή οθόνη. */
class AppErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div className="min-h-screen bg-[#fff5f8] px-6 py-16 text-[#2d1c48]">
        <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-lg">
          <h1 className="text-2xl font-black">Κάτι πήγε στραβά</h1>
          <p className="mt-3 text-base text-gray-700">
            Η σελίδα δεν φορτώθηκε. Η πρόοδός σου στη συσκευή δεν σβήστηκε.
          </p>
          <button
            type="button"
            className="mt-6 inline-flex min-h-12 items-center justify-center rounded-2xl bg-[#f07f97] px-6 py-3 font-bold text-white hover:bg-[#e06d88]"
            onClick={() => window.location.assign('/')}
          >
            Επιστροφή στην αρχική
          </button>
        </div>
      </div>
    );
  }
}

export default AppErrorBoundary;
