import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AUTH_STRINGS } from '@/data/authStrings';
import { readStoredUser, toAuthUser, type AuthUser } from '@/lib/auth/authSession';
import { isChunkLoadError, reloadForNewVersion } from '@/utils/chunkReload';

export type { AuthUser };

interface AuthContextValue {
  user: AuthUser | null;
  /** True μέχρι να απαντήσει το Supabase για το αρχικό session (το `user` μπορεί ήδη να είναι γνωστό). */
  isLoading: boolean;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

export { getAuthToken } from '@/utils/authToken';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const sameUser = (a: AuthUser | null, b: AuthUser | null) =>
  a === b ||
  (a !== null &&
    b !== null &&
    a.id === b.id &&
    a.email === b.email &&
    a.name === b.name &&
    a.emailVerified === b.emailVerified &&
    a.pendingEmail === b.pendingEmail &&
    a.lastSignInAt === b.lastSignInAt &&
    a.providers.join(',') === b.providers.join(','));

/** Μετατρέπει τα AuthError σε Error με το ελληνικό μήνυμα (για οθόνες που δείχνουν `error.message`). */
async function withMessage<T>(run: () => Promise<T>): Promise<void> {
  try {
    await run();
  } catch (err) {
    const { AuthError } = await import('@/lib/auth/authService');
    const code = err instanceof AuthError ? err.code : 'unknown';
    throw new Error(AUTH_STRINGS.errors[code]);
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Ξεκινάμε από το αποθηκευμένο session (συγχρονισμένα) ώστε να μη φαίνεται «αποσυνδεδεμένος» στο refresh.
  const [user, setUser] = useState<AuthUser | null>(() => readStoredUser());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const start = () => {
      import('@/lib/supabase')
        .then(({ supabase }) => {
          if (cancelled) return;
          // Μην καλείς άλλες μεθόδους του supabase.auth μέσα στο callback (κίνδυνος deadlock) — μόνο setState.
          const { data } = supabase.auth.onAuthStateChange((_event, session) => {
            const next = session?.user ? toAuthUser(session.user) : null;
            // Σταθερή ταυτότητα αντικειμένου: τα refresh/focus events δεν πρέπει να ξανατρέχουν effects.
            setUser((prev) => (sameUser(prev, next) ? prev : next));
            setIsLoading(false);
          });
          unsubscribe = () => data.subscription.unsubscribe();
        })
        .catch((error: unknown) => {
          // Παλιά έκδοση του site μετά από deploy: ανανέωση. Αλλιώς δεν μένει για πάντα το spinner.
          if (cancelled) return;
          if (isChunkLoadError(error) && reloadForNewVersion()) return;
          setIsLoading(false);
        });
    };

    // Μετά το πρώτο paint: η αρχική δεν περιμένει το Supabase για να δείξει το hero.
    const frame = window.requestAnimationFrame(start);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frame);
      unsubscribe?.();
    };
  }, []);

  const login = useCallback(
    (email: string, password: string, rememberMe: boolean) =>
      withMessage(async () => {
        const { login: loginRequest } = await import('@/lib/auth/authService');
        await loginRequest({ email, password, remember: rememberMe });
      }),
    []
  );

  const register = useCallback(
    (name: string, email: string, password: string) =>
      withMessage(async () => {
        const { signup: signupRequest } = await import('@/lib/auth/authService');
        await signupRequest({ name, email, password });
      }),
    []
  );

  const logout = useCallback(
    () =>
      withMessage(async () => {
        const { logout: logoutRequest } = await import('@/lib/auth/authService');
        await logoutRequest();
      }),
    []
  );

  const value = useMemo(
    () => ({ user, isLoading, login, register, logout }),
    [user, isLoading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
