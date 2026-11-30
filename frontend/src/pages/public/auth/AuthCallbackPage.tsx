import React, { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Link2Off, Loader2, LogIn } from 'lucide-react';
import AuthLayout from '@/components/auth/AuthLayout';
import AuthCard from '@/components/auth/AuthCard';
import { ButtonLink } from '@/components/auth/Button';
import { AUTH_STRINGS } from '@/data/authStrings';
import { completeSocialLogin, readEmailLink, toAuthError } from '@/lib/auth/authService';
import { safeRedirect } from '@/lib/auth/validation';

const S = AUTH_STRINGS.socialCallback;

/**
 * Σημείο επιστροφής μετά τη σύνδεση με Google/Apple. Το Supabase γυρνά εδώ με `?code=…` (ή `?error=…`
 * αν ο χρήστης ακύρωσε)· ανταλλάσσουμε το code με session και συνεχίζουμε στο `?redirect=`.
 */
const AuthCallbackPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const redirect = safeRedirect(params.get('redirect'));
  // Το link διαβάζεται μία φορά στο mount (το code είναι μίας χρήσης).
  const link = useMemo(() => readEmailLink(), []);
  const hasResult = Boolean(link.code || link.errorCode);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!hasResult) return;
    let cancelled = false;
    completeSocialLogin(link)
      .then(() => !cancelled && navigate(redirect, { replace: true }))
      .catch((err) => {
        if (!cancelled) setError(AUTH_STRINGS.errors[toAuthError(err).code]);
      });
    return () => {
      cancelled = true;
    };
  }, [hasResult, link, navigate, redirect]);

  // Άνοιξε η σελίδα χωρίς να έρχεται από πάροχο: δεν υπάρχει τίποτα να ολοκληρωθεί.
  if (!hasResult) return <Navigate to="/login" replace />;

  if (error) {
    return (
      <AuthLayout>
        <AuthCard icon={Link2Off} iconTone="error" title={S.failedTitle} subtitle={error}>
          <ButtonLink
            to={
              redirect === '/account' ? '/login' : `/login?redirect=${encodeURIComponent(redirect)}`
            }
          >
            <LogIn className="h-4 w-4" aria-hidden />
            {S.retry}
          </ButtonLink>
        </AuthCard>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthCard icon={LogIn} title={S.title}>
        <div className="flex justify-center py-4" role="status" aria-live="polite">
          <Loader2 className="h-8 w-8 animate-spin text-[#e06d88]" aria-hidden />
          <span className="sr-only">{S.title}</span>
        </div>
      </AuthCard>
    </AuthLayout>
  );
};

export default AuthCallbackPage;
