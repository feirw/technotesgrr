// Όλη η λογική του newsletter. Το index.ts δίνει τις πραγματικές εξαρτήσεις, τα tests δίνουν ψεύτικες.
import {
  hashToken,
  isUuid,
  isValidEmail,
  newToken,
  normalizeEmail,
  timingSafeEqual,
  verifyResendSignature,
} from './lib.ts';
import type { Campaign, ClaimedDelivery, Store, Subscriber } from './store.ts';
import {
  type Brand,
  type CampaignContent,
  campaignEmail,
  CONSENT_TEXT,
  CONSENT_TEXT_VERSION,
  confirmationEmail,
  SAMPLE_CAMPAIGN,
  SUBJECT_SUGGESTIONS,
  welcomeEmail,
} from './templates.ts';

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl?: string;
};

export interface Mailer {
  /** Επιστρέφει το id του μηνύματος στο Resend. */
  send(email: OutgoingEmail): Promise<string>;
  /** Έως 100 email σε μία κλήση. Επιστρέφει τα ids με την ίδια σειρά. */
  sendBatch(emails: OutgoingEmail[]): Promise<string[]>;
}

export type Deps = {
  store: Store;
  mailer: Mailer;
  env: (name: string) => string;
  /** Email του χρήστη για ένα access token του Supabase, ή null αν δεν ισχύει. */
  userEmailFromToken: (token: string) => Promise<string | null>;
  now?: () => Date;
  /** Συνεχίζει δουλειά μετά την απάντηση (EdgeRuntime.waitUntil). */
  waitUntil?: (promise: Promise<unknown>) => void;
  /** Παύση ανάμεσα σε παρτίδες, για το όριο ρυθμού του Resend. */
  sleep?: (ms: number) => Promise<void>;
};

export const GENERIC_SIGNUP_MESSAGE =
  'Αν το email μπορεί να εγγραφεί, θα λάβεις μήνυμα επιβεβαίωσης. Έλεγξε και τα ανεπιθύμητα.';

const CONFIRM_TTL_MS = 48 * 3600 * 1000;
const UNSUBSCRIBE_TTL_MS = 730 * 24 * 3600 * 1000;
/** Δεν ξαναστέλνουμε επιβεβαίωση στο ίδιο email πιο συχνά από αυτό (προστασία από spam σε τρίτους). */
const CONFIRM_RESEND_GAP_MS = 2 * 60 * 1000;
const BATCH_SIZE = 50;
const BATCHES_PER_RUN = 4;
const MAX_ATTEMPTS = 3;
const RESEND_TEST_ADDRESSES = new Set([
  'delivered@resend.dev',
  'bounced@resend.dev',
  'complained@resend.dev',
]);

class HttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

const DEFAULT_ORIGINS = [
  'https://www.technotes.gr',
  'https://technotes.gr',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
];

export function createHandler(deps: Deps) {
  const { store, mailer, env } = deps;
  const now = deps.now ?? (() => new Date());
  const sleep = deps.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const later = (promise: Promise<unknown>) => {
    const guarded = promise.catch((err) => console.error('newsletter background task failed', err));
    if (deps.waitUntil) deps.waitUntil(guarded);
  };

  const siteUrl = () => (env('PUBLIC_SITE_URL') || 'https://www.technotes.gr').replace(/\/+$/, '');
  const functionUrl = () =>
    `${(env('SUPABASE_URL') || '').replace(/\/+$/, '')}/functions/v1/newsletter`;
  const brand = (): Brand => ({
    siteUrl: siteUrl(),
    logoUrl: `${siteUrl()}/images/brand/logo.png`,
    companyName: env('NEWSLETTER_COMPANY_NAME'),
    companyAddress: env('NEWSLETTER_COMPANY_ADDRESS'),
  });
  const adminEmails = () =>
    new Set(
      env('NEWSLETTER_ADMIN_EMAILS')
        .split(',')
        .map((part) => normalizeEmail(part))
        .filter(Boolean)
    );
  const testEmail = () => normalizeEmail(env('NEWSLETTER_TEST_EMAIL'));
  const restrictRecipients = () =>
    !['0', 'false', 'no'].includes((env('NEWSLETTER_RESTRICT_RECIPIENTS') || 'true').toLowerCase());
  const recipientAllowed = (email: string) => {
    const address = normalizeEmail(email);
    if (RESEND_TEST_ADDRESSES.has(address)) return true;
    const test = testEmail();
    if (test && address === test) return true;
    return !restrictRecipients();
  };
  const allowedOrigins = () => {
    const extra = env('NEWSLETTER_ALLOWED_ORIGINS')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean);
    return new Set([...DEFAULT_ORIGINS, siteUrl(), ...extra]);
  };
  const iso = (date: Date) => date.toISOString();
  const tokenSecret = () => env('NEWSLETTER_TOKEN_SECRET');

  async function storeToken(subscriberId: string, purpose: 'confirm' | 'unsubscribe', ttlMs: number) {
    const token = newToken();
    await store.insertTokens([
      {
        subscriber_id: subscriberId,
        purpose,
        token_hash: await hashToken(token, tokenSecret()),
        expires_at: iso(new Date(now().getTime() + ttlMs)),
      },
    ]);
    return token;
  }

  function unsubscribeLinks(token: string) {
    const quoted = encodeURIComponent(token);
    return {
      page: `${siteUrl()}/newsletter/unsubscribe?token=${quoted}`,
      oneClick: `${functionUrl()}/unsubscribe?token=${quoted}`,
    };
  }

  async function sendConfirmation(subscriber: Subscriber) {
    if (!recipientAllowed(subscriber.email)) {
      console.info('newsletter confirmation skipped by recipient restriction');
      return;
    }
    const last = await store.latestTokenAt(subscriber.id, 'confirm');
    if (last && now().getTime() - new Date(last).getTime() < CONFIRM_RESEND_GAP_MS) return;
    const token = await storeToken(subscriber.id, 'confirm', CONFIRM_TTL_MS);
    const confirmUrl = `${siteUrl()}/newsletter/confirm?token=${encodeURIComponent(token)}`;
    const email = confirmationEmail(confirmUrl, subscriber.first_name, brand());
    await mailer.send({ to: subscriber.email, ...email });
  }

  async function requireAdmin(req: Request) {
    const header = req.headers.get('authorization') ?? '';
    if (!header.toLowerCase().startsWith('bearer ')) {
      throw new HttpError(401, 'Χρειάζεται σύνδεση διαχειριστή.');
    }
    const email = await deps.userEmailFromToken(header.slice(7).trim());
    if (!email) throw new HttpError(401, 'Χρειάζεται σύνδεση διαχειριστή.');
    if (!adminEmails().has(normalizeEmail(email))) throw new HttpError(403, 'Δεν έχεις πρόσβαση.');
  }

  async function readJson(req: Request): Promise<Record<string, unknown>> {
    try {
      const data = await req.json();
      return data && typeof data === 'object' ? (data as Record<string, unknown>) : {};
    } catch {
      throw new HttpError(400, 'Μη έγκυρο αίτημα.');
    }
  }

  function campaignFields(body: Record<string, unknown>) {
    const subject = String(body.subject ?? '').trim();
    const preheader = String(body.preheader ?? '').trim();
    if (subject.length < 1 || subject.length > 180) throw new HttpError(400, 'Το θέμα χρειάζεται 1 έως 180 χαρακτήρες.');
    if (preheader.length > 180) throw new HttpError(400, 'Το preheader χωράει έως 180 χαρακτήρες.');
    const content = body.content && typeof body.content === 'object' ? body.content : {};
    if (JSON.stringify(content).length > 50_000) throw new HttpError(400, 'Το περιεχόμενο είναι πολύ μεγάλο.');
    return { subject, preheader, content };
  }

  async function loadCampaign(id: string): Promise<Campaign> {
    if (!isUuid(id)) throw new HttpError(404, 'Η καμπάνια δεν βρέθηκε.');
    const campaign = await store.getCampaign(id);
    if (!campaign) throw new HttpError(404, 'Η καμπάνια δεν βρέθηκε.');
    return campaign;
  }

  async function allowedActive() {
    const active = await store.listActiveSubscribers();
    return { active, allowed: active.filter((row) => recipientAllowed(row.email)) };
  }

  /** Περνά την καμπάνια σε sending (μόνο από draft/scheduled) και βάζει στην ουρά ένα email ανά συνδρομητή. */
  async function startCampaign(campaignId: string): Promise<boolean> {
    const claimed = await store.updateCampaign(campaignId, { status: 'sending' }, ['draft', 'scheduled']);
    if (!claimed) return false;
    try {
      const { active } = await allowedActive();
      await store.enqueueDeliveries(
        active.map((row) =>
          recipientAllowed(row.email)
            ? { campaign_id: campaignId, subscriber_id: row.id, status: 'queued' as const }
            : {
                campaign_id: campaignId,
                subscriber_id: row.id,
                status: 'skipped' as const,
                error_detail: 'recipient_restricted',
              }
        )
      );
    } catch (err) {
      // Η καμπάνια γυρίζει πίσω ώστε να μπορεί να ξαναπατηθεί η αποστολή. Όσοι μπήκαν ήδη στην ουρά δεν διπλασιάζονται.
      await store.updateCampaign(campaignId, { status: 'draft' });
      throw err;
    }
    return true;
  }

  async function sendClaimed(batch: ClaimedDelivery[]) {
    const campaignCache = new Map<string, Campaign | null>();
    const ready: Array<{ delivery: ClaimedDelivery; email: OutgoingEmail }> = [];
    const unsubscribeRows: Array<Record<string, unknown>> = [];

    for (const delivery of batch) {
      if (!campaignCache.has(delivery.campaign_id)) {
        campaignCache.set(delivery.campaign_id, await store.getCampaign(delivery.campaign_id));
      }
      const campaign = campaignCache.get(delivery.campaign_id);
      if (!campaign || !recipientAllowed(delivery.email)) {
        await store.updateDelivery(delivery.delivery_id, {
          status: 'skipped',
          error_detail: campaign ? 'recipient_restricted' : 'campaign_missing',
        });
        continue;
      }
      const token = newToken();
      unsubscribeRows.push({
        subscriber_id: delivery.subscriber_id,
        purpose: 'unsubscribe',
        token_hash: await hashToken(token, tokenSecret()),
        expires_at: iso(new Date(now().getTime() + UNSUBSCRIBE_TTL_MS)),
      });
      const links = unsubscribeLinks(token);
      const rendered = campaignEmail({
        subject: campaign.subject,
        preheader: campaign.preheader || '',
        content: (campaign.content || {}) as CampaignContent,
        unsubscribeUrl: links.page,
        firstName: delivery.first_name,
        brand: brand(),
      });
      ready.push({
        delivery,
        email: {
          to: delivery.email,
          subject: campaign.subject,
          html: rendered.html,
          text: rendered.text,
          unsubscribeUrl: links.oneClick,
        },
      });
    }
    if (!ready.length) return;
    await store.insertTokens(unsubscribeRows);

    let ids: string[] = [];
    let error: string | null = null;
    try {
      ids = await mailer.sendBatch(ready.map((r) => r.email));
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
    for (const [index, { delivery }] of ready.entries()) {
      if (!error) {
        await store.updateDelivery(delivery.delivery_id, {
          status: 'sent',
          provider_message_id: ids[index] || null,
          error_detail: null,
        });
      } else {
        await store.updateDelivery(delivery.delivery_id, {
          status: delivery.attempts >= MAX_ATTEMPTS ? 'failed' : 'queued',
          error_detail: error.slice(0, 500),
        });
      }
    }
  }

  async function finishCampaigns() {
    for (const id of await store.sendingCampaignIds()) {
      if ((await store.countOpenDeliveries(id)) === 0) {
        await store.updateCampaign(id, { status: 'sent', sent_at: iso(now()) }, ['sending']);
      }
    }
  }

  /** Ξεκινά ό,τι είναι προγραμματισμένο και στέλνει έως BATCHES_PER_RUN παρτίδες. */
  async function processQueue() {
    let started = 0;
    for (const id of await store.dueScheduledCampaignIds(iso(now()))) {
      if (await startCampaign(id)) started++;
    }
    let sent = 0;
    for (let round = 0; round < BATCHES_PER_RUN; round++) {
      const batch = await store.claimDeliveries(BATCH_SIZE);
      if (!batch.length) break;
      await sendClaimed(batch);
      sent += batch.length;
      if (batch.length === BATCH_SIZE) await sleep(600);
    }
    await finishCampaigns();
    return { started, processed: sent };
  }

  async function unsubscribeWithToken(token: string) {
    const row = await store.findToken(await hashToken(token, tokenSecret()), 'unsubscribe');
    if (!row) throw new HttpError(400, 'Ο σύνδεσμος διαγραφής δεν ισχύει.');
    if (new Date(row.expires_at) < now()) throw new HttpError(400, 'Ο σύνδεσμος διαγραφής έχει λήξει.');
    const subscriber = await store.getSubscriber(row.subscriber_id);
    // bounced/complained μένουν ως έχουν: είναι ισχυρότερη απαγόρευση από τη διαγραφή.
    if (subscriber && !['bounced', 'complained'].includes(subscriber.status)) {
      await store.updateSubscriber(row.subscriber_id, {
        status: 'unsubscribed',
        unsubscribed_at: iso(now()),
      });
    }
    await store.markTokenUsed(row.id);
    return { ok: true, message: 'Διαγράφηκες από το newsletter.' };
  }

  type Route = (req: Request, params: string[]) => Promise<unknown>;

  const routes: Array<[string, RegExp, Route]> = [
    [
      'POST',
      /^\/subscribe$/,
      async (req) => {
        const body = await readJson(req);
        if (String(body.website ?? '')) return { ok: true, message: GENERIC_SIGNUP_MESSAGE };
        if (body.consent !== true) throw new HttpError(400, 'Χρειάζεται η συγκατάθεσή σου για την εγγραφή.');
        const email = normalizeEmail(String(body.email ?? ''));
        if (!isValidEmail(email)) throw new HttpError(400, 'Το email δεν είναι έγκυρο.');
        const firstName = String(body.first_name ?? '').trim().slice(0, 80) || null;
        const source = String(body.source ?? 'site').slice(0, 80) || 'site';
        const consent = {
          consent_at: iso(now()),
          consent_text_version: CONSENT_TEXT_VERSION,
          signup_source: source,
        };

        const existing = await store.findSubscriberByEmail(email);
        if (existing && ['active', 'bounced', 'complained'].includes(existing.status)) {
          return { ok: true, message: GENERIC_SIGNUP_MESSAGE };
        }
        let subscriber: Subscriber;
        if (existing) {
          await store.updateSubscriber(existing.id, {
            ...consent,
            first_name: firstName,
            status: 'pending',
            unsubscribed_at: null,
          });
          subscriber = { ...existing, first_name: firstName, status: 'pending' };
        } else {
          subscriber = await store.insertSubscriber({
            ...consent,
            email,
            first_name: firstName,
            status: 'pending',
          });
        }
        try {
          await sendConfirmation(subscriber);
        } catch (err) {
          console.error('newsletter confirmation send failed', err);
        }
        return { ok: true, message: GENERIC_SIGNUP_MESSAGE };
      },
    ],
    [
      'POST',
      /^\/confirm$/,
      async (req) => {
        const body = await readJson(req);
        const token = String(body.token ?? '');
        if (token.length < 20 || token.length > 200) throw new HttpError(400, 'Ο σύνδεσμος δεν ισχύει.');
        const row = await store.findToken(await hashToken(token, tokenSecret()), 'confirm');
        if (!row || row.used_at) {
          throw new HttpError(400, 'Ο σύνδεσμος δεν ισχύει ή έχει ήδη χρησιμοποιηθεί.');
        }
        if (new Date(row.expires_at) < now()) throw new HttpError(400, 'Ο σύνδεσμος επιβεβαίωσης έχει λήξει.');
        const subscriber = await store.getSubscriber(row.subscriber_id);
        if (!subscriber) throw new HttpError(400, 'Ο σύνδεσμος δεν ισχύει.');
        if (['bounced', 'complained'].includes(subscriber.status)) {
          throw new HttpError(400, 'Αυτό το email δεν μπορεί να ενεργοποιηθεί.');
        }
        await store.updateSubscriber(subscriber.id, { status: 'active', confirmed_at: iso(now()) });
        await store.markTokenUsed(row.id);
        if (recipientAllowed(subscriber.email)) {
          try {
            const links = unsubscribeLinks(
              await storeToken(subscriber.id, 'unsubscribe', UNSUBSCRIBE_TTL_MS)
            );
            const welcome = welcomeEmail(subscriber.first_name, links.page, brand());
            await mailer.send({ to: subscriber.email, ...welcome, unsubscribeUrl: links.oneClick });
          } catch (err) {
            console.error('newsletter welcome send failed', err);
          }
        }
        return { ok: true, message: 'Η εγγραφή επιβεβαιώθηκε.' };
      },
    ],
    [
      'GET',
      /^\/unsubscribe$/,
      (req) => {
        // Κάποιες εφαρμογές email ανοίγουν τον σύνδεσμο List-Unsubscribe στον browser.
        // Δεν διαγράφουμε με GET (τα φίλτρα spam ανοίγουν συνδέσμους), πάμε στη σελίδα επιβεβαίωσης.
        const token = new URL(req.url).searchParams.get('token') ?? '';
        const target = `${siteUrl()}/newsletter/unsubscribe${token ? `?token=${encodeURIComponent(token)}` : ''}`;
        return Promise.resolve(Response.redirect(target, 303));
      },
    ],
    [
      'POST',
      /^\/unsubscribe$/,
      async (req) => {
        let token = new URL(req.url).searchParams.get('token') ?? '';
        const type = req.headers.get('content-type') ?? '';
        if (!token && type.includes('application/json')) {
          token = String((await readJson(req)).token ?? '');
        } else if (!token && type.includes('form')) {
          const form = await req.formData();
          token = String(form.get('token') ?? '');
        }
        if (!token) throw new HttpError(400, 'Λείπει ο σύνδεσμος διαγραφής.');
        return unsubscribeWithToken(token);
      },
    ],
    [
      'GET',
      /^\/admin\/meta$/,
      async (req) => {
        await requireAdmin(req);
        const { active, allowed } = await allowedActive();
        return {
          recipient_count: allowed.length,
          active_count: active.length,
          consent_text: CONSENT_TEXT,
          sample: SAMPLE_CAMPAIGN,
          subject_suggestions: SUBJECT_SUGGESTIONS,
          restrict_recipients: restrictRecipients(),
        };
      },
    ],
    [
      'GET',
      /^\/admin\/campaigns$/,
      async (req) => {
        await requireAdmin(req);
        const [campaigns, deliveries, unsubscribed] = await Promise.all([
          store.listCampaigns(),
          store.deliveryStatuses(),
          store.countSubscribers('unsubscribed'),
        ]);
        const stats: Record<string, { sent: number; delivered: number; bounced: number; queued: number; failed: number }> = {};
        for (const row of deliveries) {
          const bucket = (stats[row.campaign_id] ??= { sent: 0, delivered: 0, bounced: 0, queued: 0, failed: 0 });
          if (['sent', 'delivered', 'bounced', 'complained'].includes(row.status)) bucket.sent++;
          if (row.status === 'delivered') bucket.delivered++;
          if (row.status === 'bounced' || row.status === 'complained') bucket.bounced++;
          if (row.status === 'queued' || row.status === 'sending') bucket.queued++;
          if (row.status === 'failed') bucket.failed++;
        }
        return { campaigns, stats, unsubscribed };
      },
    ],
    [
      'POST',
      /^\/admin\/campaigns$/,
      async (req) => {
        await requireAdmin(req);
        const fields = campaignFields(await readJson(req));
        return store.insertCampaign({ ...fields, status: 'draft' });
      },
    ],
    [
      'PUT',
      /^\/admin\/campaigns\/([^/]+)$/,
      async (req, [id]) => {
        await requireAdmin(req);
        await loadCampaign(id);
        const updated = await store.updateCampaign(id, campaignFields(await readJson(req)), [
          'draft',
          'scheduled',
        ]);
        if (!updated) {
          throw new HttpError(400, 'Μπορείς να επεξεργαστείς μόνο πρόχειρη ή προγραμματισμένη καμπάνια.');
        }
        return updated;
      },
    ],
    [
      'POST',
      /^\/admin\/campaigns\/([^/]+)\/preview$/,
      async (req, [id]) => {
        await requireAdmin(req);
        const campaign = await loadCampaign(id);
        return campaignEmail({
          subject: campaign.subject,
          preheader: campaign.preheader || '',
          content: (campaign.content || {}) as CampaignContent,
          unsubscribeUrl: `${siteUrl()}/newsletter/unsubscribe?token=preview`,
          firstName: null,
          brand: brand(),
        });
      },
    ],
    [
      'POST',
      /^\/admin\/campaigns\/([^/]+)\/test$/,
      async (req, [id]) => {
        await requireAdmin(req);
        const target = testEmail();
        if (!target) throw new HttpError(400, 'Δεν έχει οριστεί διεύθυνση δοκιμής.');
        const campaign = await loadCampaign(id);
        const subject = `[Δοκιμή] ${campaign.subject}`;
        const rendered = campaignEmail({
          subject,
          preheader: campaign.preheader || '',
          content: (campaign.content || {}) as CampaignContent,
          unsubscribeUrl: `${siteUrl()}/newsletter/unsubscribe?token=preview`,
          firstName: null,
          brand: brand(),
        });
        try {
          await mailer.send({ to: target, subject, ...rendered });
        } catch (err) {
          console.error('newsletter test send failed', err);
          throw new HttpError(502, 'Η δοκιμαστική αποστολή απέτυχε. Έλεγξε το κλειδί του Resend.');
        }
        return { ok: true, message: 'Η δοκιμαστική αποστολή ολοκληρώθηκε.' };
      },
    ],
    [
      'POST',
      /^\/admin\/campaigns\/([^/]+)\/schedule$/,
      async (req, [id]) => {
        await requireAdmin(req);
        await loadCampaign(id);
        const body = await readJson(req);
        const when = new Date(String(body.scheduled_at ?? ''));
        if (Number.isNaN(when.getTime())) throw new HttpError(400, 'Η ημερομηνία αποστολής δεν είναι έγκυρη.');
        if (when.getTime() <= now().getTime() + 60_000) {
          throw new HttpError(400, 'Η ημερομηνία αποστολής πρέπει να είναι στο μέλλον.');
        }
        const updated = await store.updateCampaign(
          id,
          { ...campaignFields(body), status: 'scheduled', scheduled_at: iso(when) },
          ['draft', 'scheduled']
        );
        if (!updated) throw new HttpError(400, 'Μπορείς να προγραμματίσεις μόνο πρόχειρη καμπάνια.');
        return { ok: true, scheduled_at: iso(when) };
      },
    ],
    [
      'POST',
      /^\/admin\/campaigns\/([^/]+)\/unschedule$/,
      async (req, [id]) => {
        await requireAdmin(req);
        await loadCampaign(id);
        const updated = await store.updateCampaign(id, { status: 'draft', scheduled_at: null }, ['scheduled']);
        if (!updated) throw new HttpError(400, 'Η καμπάνια δεν είναι προγραμματισμένη.');
        return { ok: true };
      },
    ],
    [
      'POST',
      /^\/admin\/campaigns\/([^/]+)\/send$/,
      async (req, [id]) => {
        await requireAdmin(req);
        const body = await readJson(req);
        if (body.confirm !== true) throw new HttpError(400, 'Χρειάζεται ρητή επιβεβαίωση πριν την αποστολή.');
        const campaign = await loadCampaign(id);
        if (!['draft', 'scheduled'].includes(campaign.status)) {
          throw new HttpError(400, 'Η καμπάνια έχει ήδη αποσταλεί ή αποστέλλεται.');
        }
        const { allowed } = await allowedActive();
        if (Number(body.expected_recipients) !== allowed.length) {
          throw new HttpError(400, 'Ο αριθμός παραληπτών άλλαξε. Έλεγξέ τον ξανά.');
        }
        if (!(await startCampaign(id))) {
          throw new HttpError(400, 'Η καμπάνια έχει ήδη αποσταλεί ή αποστέλλεται.');
        }
        // Η πρώτη παρτίδα φεύγει αμέσως, οι υπόλοιπες με το cron κάθε λεπτό.
        later(processQueue());
        return { ok: true, recipient_count: allowed.length, message: 'Η αποστολή ξεκίνησε.' };
      },
    ],
    [
      'POST',
      /^\/cron$/,
      async (req) => {
        const secret = env('NEWSLETTER_CRON_SECRET');
        const given = req.headers.get('x-newsletter-cron') ?? '';
        if (!secret || !timingSafeEqual(given, secret)) throw new HttpError(401, 'Unauthorized');
        return { ok: true, ...(await processQueue()) };
      },
    ],
    [
      'POST',
      /^\/webhooks\/resend$/,
      async (req) => {
        const payload = await req.text();
        if (!(await verifyResendSignature(env('RESEND_WEBHOOK_SECRET'), req.headers, payload))) {
          throw new HttpError(401, 'Invalid signature');
        }
        let event: { type?: string; data?: { email_id?: string; id?: string; to?: unknown } };
        try {
          event = JSON.parse(payload);
        } catch {
          throw new HttpError(400, 'Invalid payload');
        }
        const type = String(event.type ?? '');
        const data = event.data ?? {};
        const messageId = String(data.email_id ?? data.id ?? '');
        const to = Array.isArray(data.to) && data.to.length ? normalizeEmail(String(data.to[0])) : '';
        if (type === 'email.delivered' && messageId) {
          await store.updateDeliveryByMessageId(messageId, { status: 'delivered' });
        }
        if ((type === 'email.bounced' || type === 'email.complained') && to) {
          const status = type === 'email.bounced' ? 'bounced' : 'complained';
          await store.updateSubscriberByEmail(to, { status });
          if (messageId) await store.updateDeliveryByMessageId(messageId, { status });
        }
        return { ok: true };
      },
    ],
  ];

  return async function handle(req: Request): Promise<Response> {
    const origin = req.headers.get('origin') ?? '';
    const cors: Record<string, string> = {
      'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
      'Access-Control-Allow-Headers': 'authorization, content-type, apikey, x-client-info',
      'Access-Control-Max-Age': '600',
      Vary: 'Origin',
    };
    if (origin && allowedOrigins().has(origin)) cors['Access-Control-Allow-Origin'] = origin;
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    const path = new URL(req.url).pathname.replace(/^.*?\/newsletter(?=\/|$)/, '') || '/';
    try {
      for (const [method, pattern, route] of routes) {
        const match = pattern.exec(path);
        if (!match || method !== req.method) continue;
        const params = match.slice(1).map((part) => {
          try {
            return decodeURIComponent(part);
          } catch {
            return '';
          }
        });
        const result = await route(req, params);
        if (result instanceof Response) {
          const headers = new Headers(result.headers);
          for (const [k, v] of Object.entries(cors)) headers.set(k, v);
          return new Response(result.body, { status: result.status, headers });
        }
        return Response.json(result, { headers: cors });
      }
      return Response.json({ detail: 'Not found' }, { status: 404, headers: cors });
    } catch (err) {
      if (err instanceof HttpError) {
        return Response.json({ detail: err.message }, { status: err.status, headers: cors });
      }
      console.error('newsletter request failed', err);
      return Response.json(
        { detail: 'Προέκυψε εσωτερικό σφάλμα. Δοκίμασε ξανά αργότερα.' },
        { status: 500, headers: cors }
      );
    }
  };
}
