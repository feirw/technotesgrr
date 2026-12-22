// Edge Function «newsletter»: εγγραφή, επιβεβαίωση, διαγραφή, διαχείριση καμπανιών, αποστολή, webhook Resend.
// Deploy: supabase functions deploy newsletter --no-verify-jwt
// (η εγγραφή και τα webhooks έρχονται χωρίς σύνδεση· η διαχείριση ελέγχει μόνη της το token).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createHandler, type Mailer, type OutgoingEmail } from './handler.ts';
import { supabaseStore } from './store.ts';

const env = (name: string) => (Deno.env.get(name) ?? '').trim();

const db = createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false, autoRefreshToken: false },
});

function resendPayload(email: OutgoingEmail) {
  const payload: Record<string, unknown> = {
    from: env('NEWSLETTER_FROM') || 'Technotes <newsletter@technotes.gr>',
    to: [email.to],
    subject: email.subject,
    html: email.html,
    text: email.text,
  };
  if (email.unsubscribeUrl) {
    payload.headers = {
      'List-Unsubscribe': `<${email.unsubscribeUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    };
  }
  return payload;
}

async function resend(path: string, body: unknown): Promise<unknown> {
  const key = env('RESEND_API_KEY');
  if (!key) throw new Error('missing_resend_key');
  const response = await fetch(`https://api.resend.com${path}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) {
    console.warn('Resend request failed', response.status, text.slice(0, 300));
    throw new Error(`resend_${response.status}`);
  }
  return text ? JSON.parse(text) : {};
}

const mailer: Mailer = {
  async send(email) {
    const data = (await resend('/emails', resendPayload(email))) as { id?: string };
    return String(data.id ?? '');
  },
  async sendBatch(emails) {
    const data = (await resend('/emails/batch', emails.map(resendPayload))) as {
      data?: Array<{ id?: string }>;
    };
    return (data.data ?? []).map((row) => String(row.id ?? ''));
  },
};

const handler = createHandler({
  store: supabaseStore(db),
  mailer,
  env,
  async userEmailFromToken(token) {
    const { data, error } = await db.auth.getUser(token);
    if (error || !data.user?.email) return null;
    return data.user.email;
  },
  waitUntil(promise) {
    // deno-lint-ignore no-explicit-any
    const runtime = (globalThis as any).EdgeRuntime;
    if (runtime?.waitUntil) runtime.waitUntil(promise);
  },
});

Deno.serve(handler);
