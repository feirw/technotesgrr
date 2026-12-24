import { createClient } from '@supabase/supabase-js';
import { AUTH_STORAGE_KEY } from '@/lib/auth/authSession';

type SupabaseEnvKey = 'VITE_SUPABASE_URL' | 'VITE_SUPABASE_ANON_KEY';

/** Πρώτα το runtime env.js (Docker), μετά το build-time Vite env — όπως στο backendUrl. */
function readEnv(key: SupabaseEnvKey): string {
  if (typeof window !== 'undefined') {
    const runtime = window.__ENV__?.[key];
    if (typeof runtime === 'string' && runtime.trim().length > 0) return runtime.trim();
  }
  const build = import.meta.env[key];
  return typeof build === 'string' ? build.trim() : '';
}

const supabaseUrl = readEnv('VITE_SUPABASE_URL').replace(/\/+$/, '');
const supabaseKey = readEnv('VITE_SUPABASE_ANON_KEY');

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey);

/** URL της Edge Function του newsletter, π.χ. newsletterApiUrl('/subscribe'). */
export const newsletterApiUrl = (path: string): string =>
  `${supabaseUrl}/functions/v1/newsletter${path}`;

if (!isSupabaseConfigured) {
  // Δεν πετάμε σφάλμα: η υπόλοιπη εφαρμογή (quiz, flashcards κ.λπ.) πρέπει να δουλεύει και χωρίς auth.
  console.warn(
    '[auth] Λείπουν τα VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — η σύνδεση δεν θα λειτουργεί.'
  );
}

/** Κλειδί στο storage όπου το Supabase αποθηκεύει το session (το διαβάζουμε και συγχρονισμένα). */
export { AUTH_STORAGE_KEY };

const REMEMBER_FLAG = 'technotes_auth_remember';

/**
 * «Να με θυμάσαι»: με ενεργό flag το session μένει στο localStorage (επιβιώνει του κλεισίματος
 * του browser), αλλιώς μένει στο sessionStorage (χάνεται όταν κλείσει το tab/browser).
 * Καλείται ΠΡΙΝ από κάθε ενέργεια που δημιουργεί session.
 */
export function setRememberMe(remember: boolean): void {
  try {
    localStorage.setItem(REMEMBER_FLAG, remember ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

function sessionOnly(): boolean {
  try {
    return localStorage.getItem(REMEMBER_FLAG) === '0';
  } catch {
    return false;
  }
}

const authStorage = {
  getItem(key: string): string | null {
    try {
      return localStorage.getItem(key) ?? sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      const [target, other] = sessionOnly()
        ? [sessionStorage, localStorage]
        : [localStorage, sessionStorage];
      other.removeItem(key);
      target.setItem(key, value);
    } catch {
      /* storage unavailable */
    }
  },
  removeItem(key: string): void {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
  },
};

export const supabase = createClient(
  // Placeholders ώστε το createClient να μην πετάξει όταν λείπει το env — οι κλήσεις απλά αποτυγχάνουν.
  supabaseUrl || 'https://supabase-url-not-configured.invalid',
  supabaseKey || 'supabase-anon-key-not-configured',
  {
    auth: {
      storage: authStorage,
      storageKey: AUTH_STORAGE_KEY,
      flowType: 'pkce',
      persistSession: true,
      autoRefreshToken: true,
      // Τα links των email τα διαβάζουν ρητά οι σελίδες verify-email / reset-password.
      detectSessionInUrl: false,
    },
  }
);

/**
 * Προσωρινός client που δεν αγγίζει το τρέχον session: χρησιμεύει για να ξαναελέγξουμε τον κωδικό
 * (αλλαγή κωδικού/email, διαγραφή λογαριασμού) χωρίς να δημιουργηθεί δεύτερο session στη λίστα συσκευών.
 */
export function createEphemeralClient() {
  return createClient(
    supabaseUrl || 'https://supabase-url-not-configured.invalid',
    supabaseKey || 'supabase-anon-key-not-configured',
    {
      auth: {
        storageKey: 'technotes-reauth',
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    }
  );
}
