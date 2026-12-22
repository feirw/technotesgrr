/**
 * Διαχείριση λογαριασμού πάνω στο Supabase: προφίλ, κωδικός, email, συσκευές, εξαγωγή και
 * διαγραφή δεδομένων, αναφορές προβλήματος.
 *
 * Οι λειτουργίες που διαβάζουν ή σβήνουν δεδομένα του `auth` schema περνούν από συναρτήσεις της
 * βάσης (`my_sessions`, `revoke_my_session`, `export_my_data`, `delete_my_account`) που δουλεύουν
 * πάντα μόνο για τον συνδεδεμένο χρήστη. Δες `supabase/migrations/*_account_management.sql`.
 */
import type { User } from '@supabase/supabase-js';
import { createEphemeralClient, supabase } from '@/lib/supabase';
import { clearProgressLocal } from '@/lib/progressSync';
import { authRedirectUrl } from '@/utils/siteUrl';
import {
  AuthError,
  hasPassword,
  mapError,
  requestPasswordReset,
  toAuthUser,
  type AuthUser,
} from '@/lib/auth/authService';

export const NAME_MAX_LENGTH = 100;
export const REPORT_MIN_LENGTH = 10;
export const REPORT_MAX_LENGTH = 2000;

const norm = (email: string) => email.trim().toLowerCase();

type RpcErrorLike = { message?: string; code?: string; status?: number };

/** Σφάλματα από RPC/πίνακες (PostgREST): τα μηνύματα της βάσης είναι σταθερά κωδικοί. */
function mapDbError(error: RpcErrorLike): AuthError {
  const message = error.message ?? '';
  if (message.includes('reauth_required')) return new AuthError('reauth_required');
  if (message.includes('rate_limited')) return new AuthError('rate_limited');
  if (
    message.includes('not_authenticated') ||
    error.code === '28000' ||
    error.code === 'PGRST301' ||
    error.status === 401
  ) {
    return new AuthError('not_signed_in');
  }
  if (error.status === 429) return new AuthError('too_many_attempts');
  return new AuthError('server_error');
}

/** Ο χρήστης του τρέχοντος session — αλλιώς `not_signed_in`. */
async function requireUser(): Promise<User> {
  const { data } = await supabase.auth.getSession();
  const user = data.session?.user;
  if (!user) throw new AuthError('not_signed_in');
  return user;
}

/**
 * Ξαναελέγχει τον κωδικό χωρίς να αλλάξει το τρέχον session: χρησιμοποιεί προσωρινό client και
 * κλείνει αμέσως το session που δημιουργεί (μόνο αυτό — scope `local`). Η επιτυχής σύνδεση
 * ανανεώνει το `last_sign_in_at`, που ζητά η διαγραφή λογαριασμού.
 */
export async function verifyCurrentPassword(email: string, password: string): Promise<void> {
  if (!password) throw new AuthError('wrong_current_password');
  const client = createEphemeralClient();
  const { error } = await client.auth.signInWithPassword({ email: norm(email), password });
  if (error) throw mapError(error, { reauth: true });
  await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
}

/* ------------------------------------------------------------------------------------------ */
/* Προφίλ και email                                                                            */
/* ------------------------------------------------------------------------------------------ */

/** Φρέσκα στοιχεία από τον server (π.χ. email που περιμένει επιβεβαίωση). `null` αν αποτύχει. */
export async function refreshUser(): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return toAuthUser(data.user);
}

export async function updateDisplayName(name: string): Promise<string> {
  const value = name.trim();
  if (value.length < 2 || value.length > NAME_MAX_LENGTH) throw new AuthError('unknown');
  const user = await requireUser();

  // Πρώτα ο πίνακας `profiles` (RLS: μόνο η δική σου γραμμή, μόνο η στήλη display_name)…
  const { error: profileError } = await supabase
    .from('profiles')
    .update({ display_name: value })
    .eq('id', user.id);
  if (profileError) throw mapDbError(profileError);

  // …και μετά το user_metadata, από όπου διαβάζει το όνομα το UI.
  const { error } = await supabase.auth.updateUser({ data: { name: value } });
  if (error) throw mapError(error);
  return value;
}

export async function requestEmailChange(input: {
  email: string;
  password?: string;
}): Promise<void> {
  const user = await requireUser();
  const current = toAuthUser(user);
  const email = norm(input.email);
  if (email === norm(current.email)) throw new AuthError('same_email');
  if (hasPassword(current)) await verifyCurrentPassword(current.email, input.password ?? '');

  const { error } = await supabase.auth.updateUser(
    { email },
    { emailRedirectTo: authRedirectUrl('/verify-email?redirect=%2Faccount') }
  );
  if (error) throw mapError(error);
}

export async function resendEmailChange(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'email_change',
    email: norm(email),
    options: { emailRedirectTo: authRedirectUrl('/verify-email?redirect=%2Faccount') },
  });
  if (error) throw mapError(error);
}

/* ------------------------------------------------------------------------------------------ */
/* Κωδικός και συνεδρίες                                                                       */
/* ------------------------------------------------------------------------------------------ */

export async function changePassword(input: { current: string; next: string }): Promise<void> {
  const user = await requireUser();
  const current = toAuthUser(user);
  if (!hasPassword(current)) throw new AuthError('reauth_required');
  if (input.current === input.next) throw new AuthError('same_password');

  await verifyCurrentPassword(current.email, input.current);
  // Το current_password το ελέγχει το Supabase Auth όταν είναι ενεργό το
  // «Require current password». Χωρίς αυτό το πεδίο, ένα κλεμμένο session
  // μπορεί να καλέσει updateUser απευθείας και να παρακάμψει τη φόρμα.
  const { error } = await supabase.auth.updateUser({
    password: input.next,
    current_password: input.current,
  });
  if (error) throw mapError(error);

  // Ο κωδικός άλλαξε: οι υπόλοιπες συσκευές χάνουν την πρόσβαση, αυτή μένει συνδεδεμένη.
  await supabase.auth.signOut({ scope: 'others' }).catch(() => undefined);
}

/** Για λογαριασμούς Google/Apple χωρίς κωδικό: στέλνει το email που επιτρέπει να οριστεί ένας. */
export async function sendSetPasswordEmail(email: string): Promise<void> {
  await requestPasswordReset(email);
}

export type UserSession = {
  id: string;
  createdAt: string;
  lastActiveAt: string;
  userAgent: string | null;
  ip: string | null;
  isCurrent: boolean;
};

type SessionRow = {
  id: string;
  created_at: string;
  last_active_at: string;
  user_agent: string | null;
  ip: string | null;
  is_current: boolean;
};

export async function listSessions(): Promise<UserSession[]> {
  const { data, error } = await supabase.rpc('my_sessions');
  if (error) throw mapDbError(error);
  return ((data ?? []) as SessionRow[]).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    lastActiveAt: row.last_active_at,
    userAgent: row.user_agent,
    ip: row.ip,
    isCurrent: row.is_current,
  }));
}

export async function revokeSession(sessionId: string): Promise<void> {
  const { error } = await supabase.rpc('revoke_my_session', { p_session_id: sessionId });
  if (error) throw mapDbError(error);
}

/** Κλείνει όλες τις άλλες συσκευές· αυτή μένει συνδεδεμένη. */
export async function signOutOtherSessions(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'others' });
  if (error) throw mapError(error);
}

/** Κλείνει όλες τις συσκευές, και αυτή. */
export async function signOutEverywhere(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'global' });
  if (error) throw mapError(error);
}

/* ------------------------------------------------------------------------------------------ */
/* Δεδομένα: εξαγωγή και διαγραφή                                                              */
/* ------------------------------------------------------------------------------------------ */

export type PersonalDataExport = Record<string, unknown>;

/** Τα πραγματικά δεδομένα του λογαριασμού από τη βάση (όχι τον κωδικό). */
export async function exportMyData(): Promise<PersonalDataExport> {
  const { data, error } = await supabase.rpc('export_my_data');
  if (error) throw mapDbError(error);
  if (!data || typeof data !== 'object') throw new AuthError('server_error');
  return data as PersonalDataExport;
}

/** Ξεκινά λήψη αρχείου JSON από τον browser. */
export function downloadJson(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Διαγράφει οριστικά τον λογαριασμό. Η βάση δέχεται τη διαγραφή μόνο από session που δημιουργήθηκε
 * (σύνδεση, όχι ανανέωση token) μέσα στα τελευταία 10 λεπτά. Γι' αυτό, σε λογαριασμό με κωδικό,
 * ο κωδικός επαληθεύεται με ΝΕΟ session και η κλήση γίνεται από αυτό: το παλιό ή κλεμμένο session
 * δεν αρκεί. Σε λογαριασμό χωρίς κωδικό η βάση απαντά `reauth_required` αν η σύνδεση είναι παλιά.
 *
 * Το `onDeleted` τρέχει μόλις η βάση επιβεβαιώσει τη διαγραφή και ΠΡΙΝ την τοπική αποσύνδεση,
 * ώστε η σελίδα να προλάβει να δείξει την επιβεβαίωση πριν το guard την πάει στη σύνδεση.
 */
export async function deleteAccount(input: {
  password?: string;
  onDeleted?: () => void;
}): Promise<void> {
  const user = await requireUser();
  const current = toAuthUser(user);

  if (hasPassword(current)) {
    if (!input.password) throw new AuthError('wrong_current_password');
    const client = createEphemeralClient();
    const { error: signInError } = await client.auth.signInWithPassword({
      email: norm(current.email),
      password: input.password,
    });
    if (signInError) throw mapError(signInError, { reauth: true });
    try {
      const { error } = await client.rpc('delete_my_account');
      if (error) throw mapDbError(error);
    } finally {
      // Αν η διαγραφή απέτυχε δεν αφήνουμε το προσωρινό session ανοιχτό· αν πέτυχε, δεν υπάρχει πια.
      await client.auth.signOut({ scope: 'local' }).catch(() => undefined);
    }
  } else {
    const { error } = await supabase.rpc('delete_my_account');
    if (error) throw mapDbError(error);
  }

  // Ο λογαριασμός δεν υπάρχει πια: καθαρίζουμε και ό,τι έμεινε σε αυτό το πρόγραμμα περιήγησης.
  input.onDeleted?.();
  clearProgressLocal(user.id);
  await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
}

/* ------------------------------------------------------------------------------------------ */
/* Αναφορές προβλήματος                                                                        */
/* ------------------------------------------------------------------------------------------ */

export type SupportReportKind = 'problem' | 'bug';

export async function submitSupportReport(input: {
  kind: SupportReportKind;
  message: string;
}): Promise<void> {
  const message = input.message.trim();
  if (message.length < REPORT_MIN_LENGTH || message.length > REPORT_MAX_LENGTH) {
    throw new AuthError('unknown');
  }
  const user = await requireUser();
  const { error } = await supabase.from('support_reports').insert({
    user_id: user.id,
    kind: input.kind,
    message,
    page_url: window.location.pathname.slice(0, 300),
    user_agent: navigator.userAgent.slice(0, 300),
  });
  if (error) throw mapDbError(error);
}
