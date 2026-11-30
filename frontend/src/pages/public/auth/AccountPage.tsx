import React, { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { CheckCircle2, Loader2 } from 'lucide-react';
import ProfileSection from '@/components/account/ProfileSection';
import SecuritySection from '@/components/account/SecuritySection';
import PrivacySection from '@/components/account/PrivacySection';
import PreferencesSection from '@/components/account/PreferencesSection';
import SupportSection from '@/components/account/SupportSection';
import ActionsSection from '@/components/account/ActionsSection';
import DeleteAccountDialog from '@/components/account/DeleteAccountDialog';
import AuthLayout from '@/components/auth/AuthLayout';
import AuthCard from '@/components/auth/AuthCard';
import FormAlert from '@/components/auth/FormAlert';
import { ButtonLink } from '@/components/auth/Button';
import { AUTH_STRINGS } from '@/data/authStrings';
import { useAuth } from '@/context/AuthContext';
import type { AuthUser } from '@/lib/auth/authService';
import { refreshUser } from '@/lib/auth/accountService';
import Avatar from '@/components/account/Avatar';

const S = AUTH_STRINGS.account;

const NAV_ITEMS = [
  { id: 'profile', label: S.sections.profile },
  { id: 'security', label: S.sections.security },
  { id: 'privacy', label: S.sections.privacy },
  { id: 'preferences', label: S.sections.preferences },
  { id: 'support', label: S.sections.support },
  { id: 'actions', label: S.sections.actions },
] as const;

const Spinner: React.FC = () => (
  <AuthLayout>
    <div className="flex justify-center py-10" role="status" aria-live="polite">
      <Loader2 className="h-8 w-8 animate-spin text-[#e06d88]" aria-hidden />
      <span className="sr-only">{AUTH_STRINGS.common.loading}</span>
    </div>
  </AuthLayout>
);

const AccountPage: React.FC = () => {
  const { user, isLoading: sessionLoading } = useAuth();
  const location = useLocation();
  const emailStepAccepted =
    (location.state as { notice?: string } | null)?.notice === 'email_change_step';
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleted, setDeleted] = useState(false);
  // Φρέσκα στοιχεία από τον server (π.χ. email που περιμένει επιβεβαίωση).
  const [fresh, setFresh] = useState<AuthUser | null>(null);

  const userId = user?.id;
  const userEmail = user?.email;
  const userPending = user?.pendingEmail;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void refreshUser().then((next) => {
      if (!cancelled && next?.id === userId) setFresh(next);
    });
    return () => {
      cancelled = true;
    };
  }, [userId, userEmail, userPending]);

  // Μετά τη διαγραφή ο χρήστης αποσυνδέεται· δείχνουμε επιβεβαίωση αντί για redirect στη σύνδεση.
  if (deleted) {
    return (
      <AuthLayout>
        <AuthCard
          icon={CheckCircle2}
          iconTone="success"
          title={S.delete.deleted}
          subtitle={S.delete.outro}
        >
          <ButtonLink to="/">{S.delete.backHome}</ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  // Περιμένουμε την απάντηση του Supabase πριν αποφασίσουμε ότι δεν υπάρχει session.
  if (!user && sessionLoading) return <Spinner />;
  if (!user) return <Navigate to="/login?redirect=%2Faccount" replace />;

  const current: AuthUser = fresh?.id === user.id ? { ...user, ...fresh, name: user.name } : user;

  return (
    <div className="min-h-screen bg-[#ff97b2] text-gray-900 transition-colors duration-500 dark:bg-[#2d1c48] dark:text-gray-100">
      <div className="mx-auto max-w-5xl px-4 pb-16 pt-24 sm:px-6 lg:pt-28">
        <header className="flex items-center gap-4">
          <Avatar name={current.name} email={current.email} />
          <div className="min-w-0">
            <h1 className="text-2xl font-black tracking-tight text-gray-900 sm:text-4xl dark:text-[#faf5ef]">
              {S.title}
            </h1>
            <p className="mt-1 text-sm text-gray-800 sm:text-base dark:text-gray-300">
              {S.subtitle}
            </p>
          </div>
        </header>

        {emailStepAccepted && (
          <div className="mt-6">
            <FormAlert tone="success" message={S.emailStepAccepted} />
          </div>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:items-start">
          <nav
            aria-label={S.navLabel}
            className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0 lg:sticky lg:top-28"
          >
            <ul className="flex gap-2 lg:flex-col">
              {NAV_ITEMS.map((item) => (
                <li key={item.id} className="shrink-0">
                  <a
                    href={`#${item.id}`}
                    className="block whitespace-nowrap rounded-xl bg-white/80 px-4 py-2.5 text-sm font-bold text-gray-900 shadow-sm transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e06d88] dark:bg-[#3a2658] dark:text-gray-100 dark:hover:bg-[#46306a]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="min-w-0 space-y-6">
            <ProfileSection user={current} />
            <SecuritySection user={current} />
            <PrivacySection onRequestDelete={() => setDeleteOpen(true)} />
            <PreferencesSection />
            <SupportSection />
            <ActionsSection onRequestDelete={() => setDeleteOpen(true)} />
          </div>
        </div>

        <p className="mt-8 text-center text-sm text-gray-800 dark:text-gray-300">
          <Link
            to="/privacy-policy"
            className="inline-block py-2 font-bold underline underline-offset-2"
          >
            {S.legal.privacy}
          </Link>
          {' · '}
          <Link to="/terms" className="inline-block py-2 font-bold underline underline-offset-2">
            {S.legal.terms}
          </Link>
        </p>
      </div>

      <DeleteAccountDialog
        open={deleteOpen}
        user={current}
        onClose={() => setDeleteOpen(false)}
        onDeleted={() => {
          setDeleteOpen(false);
          setDeleted(true);
        }}
      />
    </div>
  );
};

export default AccountPage;
