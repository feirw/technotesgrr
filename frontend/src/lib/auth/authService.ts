/**
 * Auth service πάνω στο Supabase Auth.
 *
 * Οι κωδικοί, τα sessions και η επιβεβαίωση email ζουν στο Supabase (auth.users)· τα στοιχεία
 * προφίλ στον πίνακα `public.profiles`, που τον γεμίζει trigger στη βάση σε κάθε εγγραφή.
 * Όλα τα σφάλματα μετατρέπονται σε `AuthError` με κωδικούς που ταιριάζουν στο `AUTH_STRINGS.errors`.
 */
import {
  isAuthPKCECodeVerifierMissingError,
  type EmailOtpType,
  type User,
} from '@supabase/supabase-js';
import { AUTH_STRINGS } from '@/data/authStrings';
import { AUTH_STORAGE_KEY, setRememberMe, supabase } from '@/lib/supabase';
import { authRedirectUrl } from '@/utils/siteUrl';

export type AuthErrorCode = keyof typeof AUTH_STRINGS.errors;

export class AuthError extends Error {
  readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode) {
    super(code);
    this.name = 'AuthError';
    this.code = code;
  }
}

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

export type SignupResult = { status: 'confirmation_sent' } | { status: 'signed_in' };

const norm = (email: string) => email.trim().toLowerCase();

export function toAuthUser(user: User): AuthUser {
  // `name` από τη φόρμα εγγραφής, `full_name` από Google/Apple.
  const metaName = user.user_metadata?.name ?? user.user_metadata?.full_name;
  const name =
    typeof metaName === 'string' && metaName.trim()
      ? metaName.trim()
      : (user.email?.split('@')[0] ?? '');
  const fromMeta = user.app_metadata?.providers;
  const providers = Array.isArray(fromMeta)
    ? fromMeta.filter((p): p is string => typeof p === 'string')
    : (user.identities?.map((i) => i.provider) ?? []);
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
    const parsed = JSON.parse(raw) as { user?: User } | null;
    return parsed?.user?.id ? toAuthUser(parsed.user) : null;
  } catch {
    return null;
  }
}

type SupabaseErrorLike = { code?: string; status?: number; name?: string };

/**
 * `otp`: ο κωδικός είναι ο 6ψήφιος του email. `reauth`: ξαναελέγχουμε τον τρέχοντα κωδικό
 * μέσα από τον λογαριασμό (το «λάθος κωδικός» εκεί δεν είναι «λάθος email ή κωδικός»).
 */
export function mapError(
  error: SupabaseErrorLike,
  ctx: { otp?: boolean; reauth?: boolean } = {}
): AuthError {
  switch (error.code) {
    case 'invalid_credentials':
      return new AuthError(ctx.reauth ? 'wrong_current_password' : 'invalid_credentials');
    case 'reauthentication_needed':
    case 'reauthentication_not_valid':
    case 'current_password_required':
      return new AuthError('reauth_required');
    case 'current_password_invalid':
      return new AuthError('wrong_current_password');
    case 'email_not_confirmed':
      return new AuthError('email_not_confirmed');
    case 'user_already_exists':
    case 'email_exists':
      return new AuthError('email_taken');
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
    case 'over_sms_send_rate_limit':
      return new AuthError('too_many_attempts');
    case 'email_address_invalid':
      return new AuthError('email_invalid');
    // Το προεπιλεγμένο SMTP του Supabase στέλνει μόνο σε μέλη της ομάδας: χρειάζεται custom SMTP (Resend).
    case 'email_address_not_authorized':
    case 'signup_disabled':
    case 'email_provider_disabled':
      console.warn(
        `[auth] Το Supabase αρνήθηκε την ενέργεια (${error.code}). Έλεγξε το SMTP και τα Auth settings στο dashboard.`
      );
      return new AuthError('server_error');
    case 'same_password':
      return new AuthError('same_password');
    case 'weak_password':
      return new AuthError('weak_password');
    // Το Supabase δίνει το ίδιο σφάλμα για λάθος και για ληγμένο κωδικό/σύνδεσμο.
    case 'otp_expired':
      return new AuthError(ctx.otp ? 'invalid_code' : 'expired_token');
    case 'flow_state_expired':
      return new AuthError('expired_token');
    case 'flow_state_not_found':
    case 'bad_code_verifier':
    case 'bad_jwt':
    case 'session_not_found':
    case 'session_expired':
      return new AuthError('invalid_token');
    case 'validation_failed':
      return new AuthError(ctx.otp ? 'invalid_code' : 'unknown');
  }
  if (error.name === 'AuthWeakPasswordError') return new AuthError('weak_password');
  if (error.status === 429) return new AuthError('too_many_attempts');
  if (error.name === 'AuthRetryableFetchError' || (error.status ?? 0) >= 500) {
    return new AuthError('server_error');
  }
  return new AuthError('unknown');
}

export function toAuthError(err: unknown): AuthError {
  return err instanceof AuthError ? err : new AuthError('unknown');
}

/* ------------------------------------------------------------------------------------------ */
/* Σύνδεση / εγγραφή / αποσύνδεση                                                              */
/* ------------------------------------------------------------------------------------------ */

export async function login(input: {
  email: string;
  password: string;
  remember: boolean;
}): Promise<{ status: 'ok'; user: AuthUser }> {
  setRememberMe(input.remember);
  const { data, error } = await supabase.auth.signInWithPassword({
    email: norm(input.email),
    password: input.password,
  });
  if (error) throw mapError(error);
  return { status: 'ok', user: toAuthUser(data.user) };
}

export async function signup(input: {
  name: string;
  email: string;
  password: string;
  /** Πού να καταλήξει ο χρήστης μετά την επιβεβαίωση (μόνο όταν ήρθε από προστατευμένη σελίδα). */
  redirect?: string;
}): Promise<SignupResult> {
  setRememberMe(true);
  const verifyPath = input.redirect
    ? `/verify-email?redirect=${encodeURIComponent(input.redirect)}`
    : '/verify-email';
  const { data, error } = await supabase.auth.signUp({
    email: norm(input.email),
    password: input.password,
    options: {
      // Διαβάζονται από το trigger handle_new_user() που δημιουργεί τη γραμμή στο public.profiles.
      data: { name: input.name.trim(), terms_accepted: true },
      emailRedirectTo: authRedirectUrl(verifyPath),
    },
  });
  if (error) throw mapError(error);
  // Για υπάρχον επιβεβαιωμένο email το Supabase δεν δίνει σφάλμα (για να μη διαρρέει ποιοι έχουν
  // λογαριασμό) αλλά επιστρέφει χρήστη χωρίς identities και δεν στέλνει email.
  if (data.user && data.user.identities?.length === 0) throw new AuthError('email_taken');
  return { status: data.session ? 'signed_in' : 'confirmation_sent' };
}

export async function logout(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw mapError(error);
}

/* ------------------------------------------------------------------------------------------ */
/* Links από email (επιβεβαίωση, επαναφορά κωδικού)                                            */
/* ------------------------------------------------------------------------------------------ */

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

const RECOVERY_REQUEST_KEY = 'technotes_recovery_requested_at';
const RECOVERY_REQUEST_MS = 2 * 60 * 60 * 1000;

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

function clearRecoveryRequest(): void {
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

const AUTH_URL_PARAMS = [
  'code',
  'token_hash',
  'type',
  'error',
  'error_code',
  'error_description',
  'access_token',
  'refresh_token',
  'expires_in',
  'expires_at',
  'token_type',
];

/** Τα codes είναι μίας χρήσης: τα βγάζουμε από το URL ώστε το refresh να μην τα ξαναδοκιμάσει. */
function clearAuthParamsFromUrl() {
  try {
    const url = new URL(window.location.href);
    AUTH_URL_PARAMS.forEach((p) => url.searchParams.delete(p));
    url.hash = '';
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
  } catch {
    /* ignore */
  }
}

const OTP_TYPES: readonly EmailOtpType[] = [
  'signup',
  'email',
  'recovery',
  'invite',
  'magiclink',
  'email_change',
];

const asOtpType = (value: string | null): EmailOtpType | null =>
  OTP_TYPES.find((t) => t === value) ?? null;

function linkError(errorCode: string): AuthError {
  return new AuthError(errorCode === 'otp_expired' ? 'expired_token' : 'invalid_token');
}

// Το React StrictMode τρέχει τα effects δύο φορές· τα codes/tokens των links όμως δουλεύουν μία φορά.
const linkRequests = new Map<string, Promise<unknown>>();

function once<T>(key: string, run: () => Promise<T>): Promise<T> {
  let pending = linkRequests.get(key) as Promise<T> | undefined;
  if (!pending) {
    pending = run();
    linkRequests.set(key, pending);
  }
  return pending;
}

type LinkResult = { error: SupabaseErrorLike | null; verifierMissing: boolean };

/** Ανταλλαγή PKCE code ή επαλήθευση token_hash — κοινό για επιβεβαίωση email και reset κωδικού. */
function consumeLink(link: EmailLink, fallbackType: EmailOtpType): Promise<LinkResult> {
  if (link.tokenHash) {
    const tokenHash = link.tokenHash;
    const type = asOtpType(link.type) ?? fallbackType;
    return once(`hash:${tokenHash}:${type}`, async () => {
      const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
      return { error, verifierMissing: false };
    });
  }
  if (link.code) {
    const code = link.code;
    return once(`code:${code}`, async () => {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      return {
        error,
        verifierMissing: Boolean(error && isAuthPKCECodeVerifierMissingError(error)),
      };
    });
  }
  if (link.accessToken && link.refreshToken) {
    const accessToken = link.accessToken;
    const refreshToken = link.refreshToken;
    return once(`implicit:${accessToken.slice(0, 24)}`, async () => {
      const { error } = await supabase.auth.setSession({
        access_token: accessToken,
        refresh_token: refreshToken,
      });
      return { error, verifierMissing: false };
    });
  }
  return Promise.resolve({ error: { code: 'bad_code_verifier' }, verifierMissing: false });
}

/**
 * Επιβεβαίωση email από το link. Επιτυχία = ο λογαριασμός είναι ενεργός· αν το link άνοιξε στον ίδιο
 * browser που έγινε η εγγραφή, ο χρήστης μένει και συνδεδεμένος.
 */
export async function verifyEmailLink(link: EmailLink): Promise<void> {
  if (link.errorCode) {
    clearAuthParamsFromUrl();
    throw linkError(link.errorCode);
  }
  setRememberMe(true);
  try {
    const { error, verifierMissing } = await consumeLink(link, 'signup');
    // Το Supabase επιβεβαιώνει το email πριν κάνει redirect εδώ. Αν το link ανοίχτηκε από άλλη
    // συσκευή/browser δεν μπορεί να δημιουργηθεί session, αλλά ο λογαριασμός είναι ήδη ενεργός.
    if (error && !verifierMissing) throw mapError(error);
  } finally {
    clearAuthParamsFromUrl();
  }
}

/** Επιβεβαίωση με τον 6ψήφιο κωδικό που στέλνει το Supabase στο email (template με {{ .Token }}). */
export async function verifyOtp(input: { email: string; code: string }): Promise<AuthUser> {
  const email = norm(input.email);
  if (!email) throw new AuthError('invalid_code');
  setRememberMe(true);
  // 'signup' για νέους λογαριασμούς, 'email' για λογαριασμούς που ήδη επιβεβαιώθηκαν.
  let result = await supabase.auth.verifyOtp({ email, token: input.code, type: 'signup' });
  if (result.error || !result.data.user) {
    result = await supabase.auth.verifyOtp({ email, token: input.code, type: 'email' });
  }
  if (result.error) throw mapError(result.error, { otp: true });
  if (!result.data.user) throw new AuthError('invalid_code');
  return toAuthUser(result.data.user);
}

export async function resendCode(input: {
  email: string;
  kind: 'verify' | 'otp' | 'reset';
  redirect?: string;
}): Promise<void> {
  const email = norm(input.email);
  if (!email) throw new AuthError('invalid_code');
  if (input.kind === 'reset') {
    await requestPasswordReset(email);
    return;
  }
  const verifyPath = input.redirect
    ? `/verify-email?redirect=${encodeURIComponent(input.redirect)}`
    : '/verify-email';
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { emailRedirectTo: authRedirectUrl(verifyPath) },
  });
  if (error) throw mapError(error);
}

/* ------------------------------------------------------------------------------------------ */
/* Επαναφορά κωδικού                                                                           */
/* ------------------------------------------------------------------------------------------ */

const RECOVERY_FLAG = 'technotes_recovery_ready';

export async function requestPasswordReset(email: string): Promise<void> {
  // Το Supabase απαντά με επιτυχία και για email που δεν υπάρχει (χωρίς διαρροή λογαριασμών).
  markRecoveryRequested();
  const { error } = await supabase.auth.resetPasswordForEmail(norm(email), {
    redirectTo: authRedirectUrl('/reset-password'),
  });
  if (error) throw mapError(error);
}

/**
 * Ξεκινά την επαναφορά από το link του email: ανταλλάσσει το code σε προσωρινό session ώστε να
 * επιτραπεί η αλλαγή κωδικού. Μετά από refresh της σελίδας (χωρίς πια code στο URL) αρκεί το session.
 */
export async function startPasswordRecovery(link: EmailLink): Promise<void> {
  if (link.errorCode) {
    clearAuthParamsFromUrl();
    throw linkError(link.errorCode);
  }
  if (link.code || link.tokenHash || (link.accessToken && link.refreshToken)) {
    // Η επαναφορά μένει μόνο σε αυτό το tab, μέχρι να οριστεί ο νέος κωδικός.
    setRememberMe(false);
    try {
      const { error } = await consumeLink(link, 'recovery');
      if (error) throw mapError(error);
      sessionStorage.setItem(RECOVERY_FLAG, '1');
      clearRecoveryRequest();
    } finally {
      clearAuthParamsFromUrl();
    }
    return;
  }
  const { data } = await supabase.auth.getSession();
  let ready = false;
  try {
    ready = sessionStorage.getItem(RECOVERY_FLAG) === '1';
  } catch {
    /* storage unavailable */
  }
  if (!data.session || !ready) throw new AuthError('invalid_token');
}

export function isPasswordRecoveryPending(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_FLAG) === '1';
  } catch {
    return false;
  }
}

export async function resetPassword(input: { password: string }): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (!data.session) throw new AuthError('invalid_token');
  const { error } = await supabase.auth.updateUser({ password: input.password });
  if (error) throw mapError(error);
  try {
    sessionStorage.removeItem(RECOVERY_FLAG);
  } catch {
    /* storage unavailable */
  }
  clearRecoveryRequest();
  // Ο χρήστης συνδέεται ξανά με τον νέο κωδικό· κλείνουν και τα υπόλοιπα sessions του λογαριασμού.
  await supabase.auth.signOut();
}
