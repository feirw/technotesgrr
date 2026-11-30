import { useCallback, useState } from 'react';
import { AUTH_STRINGS } from '@/data/authStrings';
import { toAuthError } from '@/lib/auth/authService';

/** Κατάσταση μιας ενέργειας (loading / σφάλμα / επιτυχία) με τα ελληνικά μηνύματα του auth. */
export function useAction() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const reset = useCallback(() => {
    setError(null);
    setNotice(null);
  }, []);

  const run = useCallback(
    async <T>(
      action: () => Promise<T>,
      success?: string | ((result: T) => string)
    ): Promise<{ ok: true; value: T } | { ok: false }> => {
      setLoading(true);
      setError(null);
      setNotice(null);
      try {
        const value = await action();
        if (success) setNotice(typeof success === 'function' ? success(value) : success);
        return { ok: true, value };
      } catch (err) {
        setError(AUTH_STRINGS.errors[toAuthError(err).code]);
        return { ok: false };
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { loading, error, notice, run, reset, setError };
}
