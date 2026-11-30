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
  return {
    id: user.id,
    name,
    email: user.email ?? '',
    emailVerified: Boolean(user.email_confirmed_at),
  };
}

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

function mapError(error: SupabaseErrorLike, ctx: { otp?: boolean } = {}): AuthError {
  switch (error.code) {
    case 'invalid_credentials':
      return new AuthError('invalid_credentials');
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

/* ------------------------------------------------------------------------------------------ */
/* Σύνδεση με Google / Apple (OAuth)                                                           */
/* ------------------------------------------------------------------------------------------ */

export type SocialProvider = 'google' | 'apple';

/**
 * Στέλνει τον χρήστη στον πάροχο (Google/Apple). Μετά τη συναίνεση ο πάροχος γυρνά στο Supabase και
 * εκείνο στο `/auth/callback?code=…`, όπου ολοκληρώνεται η σύνδεση (`completeSocialLogin`).
 * Το PKCE verifier μένει στο localStorage, γι' αυτό το «remember» ενεργοποιείται ΠΡΙΝ το redirect.
 */
export async function signInWithProvider(
  provider: SocialProvider,
  redirect?: string
): Promise<void> {
  setRememberMe(true);
  const path = redirect
    ? `/auth/callback?redirect=${encodeURIComponent(redirect)}`
    : '/auth/callback';
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo: authRedirectUrl(path),
      // Να διαλέγει λογαριασμό Google αντί να μπαίνει αυτόματα στον πρώτο.
      queryParams: provider === 'google' ? { prompt: 'select_account' } : undefined,
    },
  });
  if (error) throw mapError(error);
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
};

/** Διαβάζει τις παραμέτρους του link από το query string ΚΑΙ από το hash. */
export function readEmailLink(): EmailLink {
  const search = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const pick = (key: string) => search.get(key) ?? hash.get(key);
  return {
    code: pick('code'),
    tokenHash: pick('token_hash'),
    type: pick('type'),
    errorCode: pick('error_code') ?? (pick('error') ? 'access_denied' : null),
  };
}

export const hasEmailLink = (link: EmailLink) =>
  Boolean(link.code || link.tokenHash || link.errorCode);

const AUTH_URL_PARAMS = ['code', 'token_hash', 'type', 'error', 'error_code', 'error_description'];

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

/**
 * Ολοκλήρωση σύνδεσης με Google/Apple: ανταλλάσσει το `?code=` που γύρισε το Supabase με session.
 * Αν ο χρήστης ακύρωσε ή ο πάροχος απέτυχε, το Supabase γυρνά με `?error=…` αντί για code.
 */
export async function completeSocialLogin(link: EmailLink): Promise<AuthUser> {
  if (link.errorCode) {
    clearAuthParamsFromUrl();
    throw new AuthError(link.errorCode === 'access_denied' ? 'social_cancelled' : 'social_failed');
  }
  if (!link.code) throw new AuthError('social_failed');
  setRememberMe(true);
  try {
    const { error } = await consumeLink(link, 'signup');
    if (error) {
      const mapped = mapError(error);
      // Τα προβλήματα δικτύου/ορίων δείχνουν τα δικά τους μηνύματα· τα υπόλοιπα είναι αποτυχία σύνδεσης.
      throw mapped.code === 'server_error' || mapped.code === 'too_many_attempts'
        ? mapped
        : new AuthError('social_failed');
    }
    const { data, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !data.session) throw new AuthError('social_failed');
    return toAuthUser(data.session.user);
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
  if (link.code || link.tokenHash) {
    setRememberMe(true);
    try {
      const { error } = await consumeLink(link, 'recovery');
      if (error) throw mapError(error);
      sessionStorage.setItem(RECOVERY_FLAG, '1');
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
  // Ο χρήστης συνδέεται ξανά με τον νέο κωδικό· κλείνουν και τα υπόλοιπα sessions του λογαριασμού.
  await supabase.auth.signOut();
}
