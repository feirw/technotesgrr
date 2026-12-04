import React from 'react';
import { Link } from 'react-router-dom';
import { CircleHelp, Home, Megaphone, Users } from 'lucide-react';

const helpfulLinks = [
  { to: '/announcements', label: 'Ανακοινώσεις', icon: Megaphone },
  { to: '/faq', label: 'FAQ', icon: CircleHelp },
  { to: '/community', label: 'Community', icon: Users },
];

const NotFound: React.FC = () => {
  return (
    <div className="flex min-h-[calc(100vh-5rem)] items-center bg-[#ff97b2] px-4 py-12 text-gray-900 dark:bg-[#2d1c48] dark:text-gray-100 sm:py-16">
      <div className="mx-auto w-full max-w-xl rounded-3xl border-2 border-[#f07f97]/30 bg-white/90 px-6 py-10 text-center shadow-lg dark:border-white/15 dark:bg-[#3a2658]/90 sm:px-10">
        <p
          className="text-7xl font-black tracking-tight text-[#f07f97] dark:text-[#ffc4d6] sm:text-8xl"
          aria-hidden="true"
        >
          404
        </p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-gray-900 dark:text-[#faf5ef] sm:text-4xl">
          Η σελίδα δεν βρέθηκε
        </h1>
        <p className="mx-auto mt-3 max-w-md text-base leading-7 text-gray-700 dark:text-gray-200 sm:text-lg">
          Ο σύνδεσμος μπορεί να είναι λάθος ή η σελίδα να έχει μετακινηθεί.
        </p>

        <Link
          to="/"
          className="mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-[#f07f97] px-8 py-3 text-lg font-extrabold text-white shadow-lg transition-colors hover:bg-[#e06d88]"
        >
          <Home className="h-5 w-5" aria-hidden />
          Επιστροφή στην αρχική
        </Link>

        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {helpfulLinks.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-[#f07f97]/30 bg-white px-3 py-3 text-sm font-bold text-[#c2185b] shadow-md transition-colors hover:border-[#f07f97] hover:bg-[#fff5f8] dark:border-white/15 dark:bg-[#2d1c48] dark:text-[#ffc4d6] dark:hover:bg-white/10"
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};

export default NotFound;
