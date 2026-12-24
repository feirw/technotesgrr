/**
 * Ελαφριά βοηθητικά auth που δεν φορτώνουν το Supabase client.
 * Η αρχική σελίδα τα χρειάζεται πριν ζωγραφίσει, οπότε μένουν εκτός του auth bundle.
 */
type StoredAuthUser = {
  id: string;
  email?: string | null;
  email_confirmed_at?: string | null;
  created_at?: string | null;
  last_sign_in_at?: string | null;
  new_email?: string | null;
  user_metadata?: { name?: unknown; full_name?: unknown } | null;
  app_metadata?: { providers?: unknown } | null;
  identities?: Array<{ provider?: string | null }> | null;
};

/** Κλειδί στο storage όπου το Supabase αποθηκεύει το session. */
export const AUTH_STORAGE_KEY = 'technotes-auth';

const RECOVERY_FLAG = 'technotes_recovery_ready';
const RECOVERY_REQUEST_KEY = 'technotes_recovery_requested_at';
const RECOVERY_REQUEST_MS = 2 * 60 * 60 * 1000;

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  /** ISO date της δημιουργίας του λογαριασμού. */
  createdAt: string | null;
  /** ISO date της τελευταίας σύνδεσης (κωδικός ή πάροχος). */
  lastSignInAt: string | null;
  /** Νέο email που περιμένει επιβεβαίωση (αλλαγή email σε εξέλιξη). */
  pendingEmail: string | null;
  /** Τρόποι σύνδεσης: 'email', 'google', 'apple'. */
  providers: string[];
};

export function toAuthUser(user: StoredAuthUser): AuthUser {
  const metaName = user.user_metadata?.name ?? user.user_metadata?.full_name;
  const name =
    typeof metaName === 'string' && metaName.trim()
      ? metaName.trim()
      : (user.email?.split('@')[0] ?? '');
  const fromMeta = user.app_metadata?.providers;
  const providers = Array.isArray(fromMeta)
    ? fromMeta.filter((p): p is string => typeof p === 'string')
    : (user.identities?.map((i) => i.provider).filter((p): p is string => typeof p === 'string') ?? []);
  return {
    id: user.id,
    name,
    email: user.email ?? '',
    emailVerified: Boolean(user.email_confirmed_at),
    createdAt: user.created_at ?? null,
    lastSignInAt: user.last_sign_in_at ?? null,
    pendingEmail: user.new_email ?? null,
    providers,
  };
}

/** Έχει ο λογαριασμός δικό του κωδικό (σε αντίθεση με σύνδεση μόνο με Google/Apple); */
export const hasPassword = (user: Pick<AuthUser, 'providers'>): boolean =>
  user.providers.includes('email');

/** Συγχρονισμένη ανάγνωση του αποθηκευμένου session ώστε να μην «αναβοσβήνει» το UI στο refresh. */
export function readStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY) ?? sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { user?: StoredAuthUser } | null;
    return parsed?.user?.id ? toAuthUser(parsed.user) : null;
  } catch {
    return null;
  }
}

export type EmailLink = {
  /** PKCE authorization code (?code=…) — το προεπιλεγμένο email template του Supabase. */
  code: string | null;
  /** token_hash + type — για custom email templates, δουλεύει και από άλλη συσκευή. */
  tokenHash: string | null;
  type: string | null;
  /** error_code όταν το Supabase γύρισε τον χρήστη με σφάλμα (π.χ. otp_expired). */
  errorCode: string | null;
  /** Implicit flow: tokens στο hash, μαζί με type=recovery ή type=signup. */
  accessToken: string | null;
  refreshToken: string | null;
};

/** Διαβάζει τις παραμέτρους του link από το query string ΚΑΙ από το hash. */
export function readEmailLink(href?: string): EmailLink {
  const url = new URL(href ?? window.location.href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const pick = (key: string) => url.searchParams.get(key) ?? hash.get(key);
  return {
    code: pick('code'),
    tokenHash: pick('token_hash'),
    type: pick('type'),
    errorCode: pick('error_code') ?? (pick('error') ? 'access_denied' : null),
    accessToken: pick('access_token'),
    refreshToken: pick('refresh_token'),
  };
}

export const hasEmailLink = (link: EmailLink) =>
  Boolean(link.code || link.tokenHash || link.errorCode || (link.accessToken && link.refreshToken));

/**
 * Η αλλαγή email θέλει επιβεβαίωση και από τις δύο διευθύνσεις. Όταν πατηθεί ο ΠΡΩΤΟΣ σύνδεσμος,
 * το Supabase δεν στέλνει code: γυρνά τον χρήστη στην αρχική με ?message=Confirmation link accepted…
 * Το αναγνωρίζουμε ώστε να του πούμε ότι λείπει ο δεύτερος σύνδεσμος.
 */
export function readLinkNotice(href?: string): 'email_change_step' | null {
  const url = new URL(href ?? window.location.href);
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  const message = url.searchParams.get('message') ?? hash.get('message') ?? '';
  return /confirmation link accepted/i.test(message) ? 'email_change_step' : null;
}

/** Σημειώνει ότι αυτός ο browser μόλις ζήτησε επαναφορά, για να ξεχωρίσουμε το link αν λείπει το type. */
export function markRecoveryRequested(): void {
  try {
    localStorage.setItem(RECOVERY_REQUEST_KEY, String(Date.now()));
  } catch {
    /* storage unavailable */
  }
}

export function hasPendingRecoveryRequest(): boolean {
  try {
    const raw = localStorage.getItem(RECOVERY_REQUEST_KEY);
    if (!raw) return false;
    const at = Number(raw);
    if (!Number.isFinite(at) || Date.now() - at > RECOVERY_REQUEST_MS) {
      localStorage.removeItem(RECOVERY_REQUEST_KEY);
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function clearRecoveryRequest(): void {
  try {
    localStorage.removeItem(RECOVERY_REQUEST_KEY);
  } catch {
    /* storage unavailable */
  }
}

/**
 * Αν το Supabase αγνοήσει το redirect και αφήσει τον χρήστη στην αρχική με το token,
 * τον γυρνάμε στη σελίδα που ξέρει να το ολοκληρώσει.
 */
export function decideAuthLinkPath(
  pathname: string,
  link: EmailLink,
  pendingRecovery: boolean
): '/reset-password' | '/verify-email' | null {
  if (!hasEmailLink(link)) return null;
  const recovery = link.type === 'recovery' || (link.type == null && pendingRecovery);
  const target = recovery ? '/reset-password' : '/verify-email';
  return pathname === target ? null : target;
}

export function isPasswordRecoveryPending(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_FLAG) === '1';
  } catch {
    return false;
  }
}

export function markPasswordRecoveryReady(): void {
  try {
    sessionStorage.setItem(RECOVERY_FLAG, '1');
  } catch {
    /* storage unavailable */
  }
}

export function clearPasswordRecoveryReady(): void {
  try {
    sessionStorage.removeItem(RECOVERY_FLAG);
  } catch {
    /* storage unavailable */
  }
}
