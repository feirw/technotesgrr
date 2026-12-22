// deno test supabase/functions/newsletter
import { assert, assertEquals, assertStringIncludes } from 'jsr:@std/assert@1';
import { createHandler, GENERIC_SIGNUP_MESSAGE, type OutgoingEmail } from './handler.ts';
import { hashToken, signForTest, verifyResendSignature } from './lib.ts';
import type {
  Campaign,
  ClaimedDelivery,
  DeliveryStatus,
  Store,
  Subscriber,
  SubscriberStatus,
  Token,
} from './store.ts';

type Delivery = {
  id: string;
  campaign_id: string;
  subscriber_id: string;
  status: DeliveryStatus;
  attempts: number;
  provider_message_id: string | null;
  error_detail: string | null;
};

class MemoryStore implements Store {
  subscribers: Array<Subscriber & Record<string, unknown>> = [];
  tokens: Array<Token & { token_hash: string }> = [];
  campaigns: Campaign[] = [];
  deliveries: Delivery[] = [];
  private seq = 0;
  id() {
    this.seq++;
    return `00000000-0000-4000-8000-${String(this.seq).padStart(12, '0')}`;
  }
  findSubscriberByEmail(email: string) {
    return Promise.resolve(this.subscribers.find((s) => s.email === email) ?? null);
  }
  getSubscriber(id: string) {
    return Promise.resolve(this.subscribers.find((s) => s.id === id) ?? null);
  }
  insertSubscriber(row: Record<string, unknown>) {
    const sub = { id: this.id(), first_name: null, ...row } as Subscriber & Record<string, unknown>;
    this.subscribers.push(sub);
    return Promise.resolve(sub);
  }
  updateSubscriber(id: string, patch: Record<string, unknown>) {
    const sub = this.subscribers.find((s) => s.id === id);
    if (sub) Object.assign(sub, patch);
    return Promise.resolve();
  }
  updateSubscriberByEmail(email: string, patch: Record<string, unknown>) {
    const sub = this.subscribers.find((s) => s.email === email);
    if (sub) Object.assign(sub, patch);
    return Promise.resolve();
  }
  listActiveSubscribers() {
    return Promise.resolve(
      this.subscribers.filter((s) => s.status === 'active').map(({ id, email }) => ({ id, email }))
    );
  }
  countSubscribers(status: SubscriberStatus) {
    return Promise.resolve(this.subscribers.filter((s) => s.status === status).length);
  }
  insertTokens(rows: Array<Record<string, unknown>>) {
    for (const row of rows) {
      this.tokens.push({
        id: this.id(),
        used_at: null,
        created_at: new Date().toISOString(),
        ...row,
      } as Token & { token_hash: string });
    }
    return Promise.resolve();
  }
  findToken(hash: string, purpose: string) {
    return Promise.resolve(
      this.tokens.find((t) => t.token_hash === hash && t.purpose === purpose) ?? null
    );
  }
  latestTokenAt(subscriberId: string, purpose: string) {
    const rows = this.tokens.filter((t) => t.subscriber_id === subscriberId && t.purpose === purpose);
    return Promise.resolve(rows.length ? rows[rows.length - 1].created_at : null);
  }
  markTokenUsed(id: string) {
    const token = this.tokens.find((t) => t.id === id);
    if (token) token.used_at = new Date().toISOString();
    return Promise.resolve();
  }
  listCampaigns() {
    return Promise.resolve([...this.campaigns]);
  }
  getCampaign(id: string) {
    return Promise.resolve(this.campaigns.find((c) => c.id === id) ?? null);
  }
  insertCampaign(row: Record<string, unknown>) {
    const campaign = { id: this.id(), scheduled_at: null, sent_at: null, ...row } as Campaign;
    this.campaigns.push(campaign);
    return Promise.resolve(campaign);
  }
  updateCampaign(id: string, patch: Record<string, unknown>, onlyIf?: Campaign['status'][]) {
    const campaign = this.campaigns.find((c) => c.id === id);
    if (!campaign || (onlyIf && !onlyIf.includes(campaign.status))) return Promise.resolve(null);
    Object.assign(campaign, patch);
    return Promise.resolve(campaign);
  }
  dueScheduledCampaignIds(nowIso: string) {
    return Promise.resolve(
      this.campaigns
        .filter((c) => c.status === 'scheduled' && c.scheduled_at && c.scheduled_at <= nowIso)
        .map((c) => c.id)
    );
  }
  sendingCampaignIds() {
    return Promise.resolve(this.campaigns.filter((c) => c.status === 'sending').map((c) => c.id));
  }
  enqueueDeliveries(
    rows: Array<{ campaign_id: string; subscriber_id: string; status: DeliveryStatus; error_detail?: string | null }>
  ) {
    for (const row of rows) {
      if (this.deliveries.some((d) => d.campaign_id === row.campaign_id && d.subscriber_id === row.subscriber_id)) {
        continue;
      }
      this.deliveries.push({
        id: this.id(),
        attempts: 0,
        provider_message_id: null,
        error_detail: row.error_detail ?? null,
        ...row,
      });
    }
    return Promise.resolve();
  }
  claimDeliveries(limit: number) {
    const sending = new Set(this.campaigns.filter((c) => c.status === 'sending').map((c) => c.id));
    const picked = this.deliveries
      .filter((d) => sending.has(d.campaign_id) && d.status === 'queued')
      .slice(0, limit);
    return Promise.resolve(
      picked.map((d): ClaimedDelivery => {
        d.status = 'sending';
        d.attempts++;
        const sub = this.subscribers.find((s) => s.id === d.subscriber_id)!;
        return {
          delivery_id: d.id,
          campaign_id: d.campaign_id,
          subscriber_id: d.subscriber_id,
          email: sub.email,
          first_name: sub.first_name,
          attempts: d.attempts,
        };
      })
    );
  }
  updateDelivery(id: string, patch: Record<string, unknown>) {
    const delivery = this.deliveries.find((d) => d.id === id);
    if (delivery) Object.assign(delivery, patch);
    return Promise.resolve();
  }
  updateDeliveryByMessageId(messageId: string, patch: Record<string, unknown>) {
    for (const d of this.deliveries) if (d.provider_message_id === messageId) Object.assign(d, patch);
    return Promise.resolve();
  }
  countOpenDeliveries(campaignId: string) {
    return Promise.resolve(
      this.deliveries.filter(
        (d) => d.campaign_id === campaignId && (d.status === 'queued' || d.status === 'sending')
      ).length
    );
  }
  deliveryStatuses() {
    return Promise.resolve(this.deliveries.map(({ campaign_id, status }) => ({ campaign_id, status })));
  }
}

class FakeMailer {
  sent: OutgoingEmail[] = [];
  batches: OutgoingEmail[][] = [];
  fail = false;
  send(email: OutgoingEmail) {
    if (this.fail) return Promise.reject(new Error('resend_500'));
    this.sent.push(email);
    return Promise.resolve(`msg_${this.sent.length}`);
  }
  sendBatch(emails: OutgoingEmail[]) {
    if (this.fail) return Promise.reject(new Error('resend_500'));
    this.batches.push(emails);
    return Promise.resolve(emails.map((_, i) => `batch_${this.batches.length}_${i}`));
  }
}

const BASE = 'https://proj.supabase.co/functions/v1/newsletter';
const ADMIN = { Authorization: 'Bearer admin-token' };

function setup(envOverrides: Record<string, string> = {}) {
  const store = new MemoryStore();
  const mailer = new FakeMailer();
  const background: Promise<unknown>[] = [];
  const envValues: Record<string, string> = {
    SUPABASE_URL: 'https://proj.supabase.co',
    PUBLIC_SITE_URL: 'https://www.technotes.gr',
    NEWSLETTER_TOKEN_SECRET: 'token-secret',
    NEWSLETTER_CRON_SECRET: 'cron-secret',
    NEWSLETTER_ADMIN_EMAILS: 'admin@example.test',
    NEWSLETTER_TEST_EMAIL: 'allowed@example.test',
    NEWSLETTER_RESTRICT_RECIPIENTS: 'true',
    RESEND_WEBHOOK_SECRET: 'whsec_' + btoa('webhook-key-0123456789'),
    ...envOverrides,
  };
  const handle = createHandler({
    store,
    mailer,
    env: (name) => envValues[name] ?? '',
    userEmailFromToken: (token) =>
      Promise.resolve(token === 'admin-token' ? 'admin@example.test' : token === 'user-token' ? 'kid@example.test' : null),
    waitUntil: (p) => background.push(p),
    sleep: () => Promise.resolve(),
  });
  const call = (method: string, path: string, body?: unknown, headers: Record<string, string> = {}) =>
    handle(
      new Request(`${BASE}${path}`, {
        method,
        headers: body === undefined ? headers : { 'Content-Type': 'application/json', ...headers },
        body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
      })
    );
  return { store, mailer, call, background };
}

function tokenFromUrl(text: string, path: string) {
  const match = new RegExp(`${path}\\?token=([^\\s"<]+)`).exec(text);
  assert(match, `no ${path} link`);
  return decodeURIComponent(match[1]);
}

Deno.test('εγγραφή, επιβεβαίωση και καλωσόρισμα', async () => {
  const { store, mailer, call } = setup();
  const res = await call('POST', '/subscribe', {
    email: ' Allowed@Example.test ',
    first_name: 'Μαρία',
    consent: true,
  });
  assertEquals(res.status, 200);
  assertEquals((await res.json()).message, GENERIC_SIGNUP_MESSAGE);
  assertEquals(store.subscribers[0].email, 'allowed@example.test');
  assertEquals(store.subscribers[0].status, 'pending');
  assertEquals(mailer.sent.length, 1);

  const token = tokenFromUrl(mailer.sent[0].text, '/newsletter/confirm');
  const confirm = await call('POST', '/confirm', { token });
  assertEquals(confirm.status, 200);
  assertEquals(store.subscribers[0].status, 'active');
  assertEquals(mailer.sent.length, 2);
  assertStringIncludes(mailer.sent[1].unsubscribeUrl ?? '', `${BASE}/unsubscribe?token=`);

  const again = await call('POST', '/confirm', { token });
  assertEquals(again.status, 400);
});

Deno.test('ίδια απάντηση για υπάρχον email, χωρίς νέο μήνυμα', async () => {
  const { store, mailer, call } = setup();
  await store.insertSubscriber({ email: 'allowed@example.test', status: 'active' });
  const res = await call('POST', '/subscribe', { email: 'allowed@example.test', consent: true });
  assertEquals((await res.json()).message, GENERIC_SIGNUP_MESSAGE);
  assertEquals(mailer.sent.length, 0);
});

Deno.test('honeypot και έλλειψη συγκατάθεσης', async () => {
  const { store, call } = setup();
  const bot = await call('POST', '/subscribe', { email: 'a@b.gr', consent: true, website: 'x' });
  assertEquals(bot.status, 200);
  assertEquals(store.subscribers.length, 0);
  const noConsent = await call('POST', '/subscribe', { email: 'a@b.gr', consent: false });
  assertEquals(noConsent.status, 400);
});

Deno.test('δεν ξαναστέλνει επιβεβαίωση στο ίδιο email μέσα σε 2 λεπτά', async () => {
  const { mailer, call } = setup();
  await call('POST', '/subscribe', { email: 'allowed@example.test', consent: true });
  await call('POST', '/subscribe', { email: 'allowed@example.test', consent: true });
  assertEquals(mailer.sent.length, 1);
});

Deno.test('με περιορισμό παραληπτών δεν φεύγει email σε τρίτους', async () => {
  const { store, mailer, call } = setup();
  await call('POST', '/subscribe', { email: 'stranger@example.com', consent: true });
  assertEquals(store.subscribers.length, 1);
  assertEquals(mailer.sent.length, 0);
});

Deno.test('διαγραφή με POST, και GET που μόνο ανακατευθύνει', async () => {
  const { store, call } = setup();
  const sub = await store.insertSubscriber({ email: 'allowed@example.test', status: 'active' });
  const token = 'u'.repeat(30);
  await store.insertTokens([
    {
      subscriber_id: sub.id,
      purpose: 'unsubscribe',
      token_hash: await hashToken(token, 'token-secret'),
      expires_at: new Date(Date.now() + 86400000).toISOString(),
    },
  ]);
  const get = await call('GET', `/unsubscribe?token=${token}`);
  assertEquals(get.status, 303);
  assertEquals(get.headers.get('location'), `https://www.technotes.gr/newsletter/unsubscribe?token=${token}`);
  assertEquals(store.subscribers[0].status, 'active');

  // One-click από Gmail: POST με token στο URL και σώμα List-Unsubscribe=One-Click
  const res = await call('POST', `/unsubscribe?token=${token}`, 'List-Unsubscribe=One-Click', {
    'Content-Type': 'application/x-www-form-urlencoded',
  });
  assertEquals(res.status, 200);
  assertEquals(store.subscribers[0].status, 'unsubscribed');
});

Deno.test('η διαχείριση θέλει σύνδεση και email διαχειριστή', async () => {
  const { call } = setup();
  assertEquals((await call('GET', '/admin/campaigns')).status, 401);
  assertEquals((await call('GET', '/admin/campaigns', undefined, { Authorization: 'Bearer user-token' })).status, 403);
  assertEquals((await call('GET', '/admin/campaigns', undefined, ADMIN)).status, 200);
});

Deno.test('το id καμπάνιας πρέπει να είναι UUID', async () => {
  const { call } = setup();
  const res = await call('POST', '/admin/campaigns/x%26status=eq.sent/preview', undefined, ADMIN);
  assertEquals(res.status, 404);
});

Deno.test('πλήρης αποστολή καμπάνιας σε παρτίδες, χωρίς διπλά', async () => {
  const { store, mailer, call, background } = setup({ NEWSLETTER_RESTRICT_RECIPIENTS: 'false' });
  for (let i = 0; i < 120; i++) {
    await store.insertSubscriber({ email: `s${i}@example.com`, status: 'active' });
  }
  await store.insertSubscriber({ email: 'gone@example.com', status: 'unsubscribed' });
  const created = await (
    await call('POST', '/admin/campaigns', { subject: 'Θέμα', preheader: '', content: { intro: 'Γεια' } }, ADMIN)
  ).json();

  const wrongCount = await call('POST', `/admin/campaigns/${created.id}/send`, { confirm: true, expected_recipients: 5 }, ADMIN);
  assertEquals(wrongCount.status, 400);

  const res = await call('POST', `/admin/campaigns/${created.id}/send`, { confirm: true, expected_recipients: 120 }, ADMIN);
  assertEquals(res.status, 200);
  await Promise.all(background);

  // Δεύτερο πάτημα: απορρίπτεται, δεν ξαναμπαίνει στην ουρά.
  const twice = await call('POST', `/admin/campaigns/${created.id}/send`, { confirm: true, expected_recipients: 120 }, ADMIN);
  assertEquals(twice.status, 400);

  // Η πρώτη εκτέλεση στέλνει έως 4 x 50, άρα όλα τα 120.
  const recipients = mailer.batches.flat().map((m) => m.to);
  assertEquals(recipients.length, 120);
  assertEquals(new Set(recipients).size, 120);
  assert(!recipients.includes('gone@example.com'));
  assert(mailer.batches.every((b) => b.length <= 50));
  assert(mailer.batches.flat().every((m) => m.unsubscribeUrl?.startsWith(`${BASE}/unsubscribe?token=`)));
  assertEquals(store.campaigns[0].status, 'sent');

  const cron = await call('POST', '/cron', {}, { 'X-Newsletter-Cron': 'cron-secret' });
  assertEquals(cron.status, 200);
  assertEquals(mailer.batches.flat().length, 120);
});

Deno.test('αποτυχία Resend: ξαναδοκιμάζει και μετά από 3 φορές σταματά', async () => {
  const { store, mailer, call, background } = setup();
  await store.insertSubscriber({ email: 'allowed@example.test', status: 'active' });
  const created = await (await call('POST', '/admin/campaigns', { subject: 'Θέμα' }, ADMIN)).json();
  mailer.fail = true;
  await call('POST', `/admin/campaigns/${created.id}/send`, { confirm: true, expected_recipients: 1 }, ADMIN);
  await Promise.all(background);
  // Στην πρώτη εκτέλεση γίνονται έως 4 γύροι, άρα φτάνει τις 3 προσπάθειες.
  assertEquals(store.deliveries[0].status, 'failed');
  assertEquals(store.deliveries[0].attempts, 3);
  assertEquals(store.campaigns[0].status, 'sent');
});

Deno.test('προγραμματισμός: μόνο μέλλον, ακύρωση, και εκκίνηση από το cron', async () => {
  const { store, mailer, call } = setup();
  await store.insertSubscriber({ email: 'allowed@example.test', status: 'active' });
  const created = await (await call('POST', '/admin/campaigns', { subject: 'Θέμα' }, ADMIN)).json();

  const past = await call('POST', `/admin/campaigns/${created.id}/schedule`, {
    subject: 'Θέμα',
    scheduled_at: new Date(Date.now() - 3600000).toISOString(),
  }, ADMIN);
  assertEquals(past.status, 400);

  const future = new Date(Date.now() + 3600000).toISOString();
  assertEquals((await call('POST', `/admin/campaigns/${created.id}/schedule`, { subject: 'Θέμα', scheduled_at: future }, ADMIN)).status, 200);
  assertEquals(store.campaigns[0].status, 'scheduled');

  assertEquals((await call('POST', `/admin/campaigns/${created.id}/unschedule`, undefined, ADMIN)).status, 200);
  assertEquals(store.campaigns[0].status, 'draft');

  // Ξανά προγραμματισμός, και «περνάει η ώρα».
  await call('POST', `/admin/campaigns/${created.id}/schedule`, { subject: 'Θέμα', scheduled_at: future }, ADMIN);
  store.campaigns[0].scheduled_at = new Date(Date.now() - 1000).toISOString();
  assertEquals((await call('POST', '/cron', {}, { 'X-Newsletter-Cron': 'wrong' })).status, 401);
  const cron = await call('POST', '/cron', {}, { 'X-Newsletter-Cron': 'cron-secret' });
  assertEquals((await cron.json()).started, 1);
  assertEquals(mailer.batches.flat().length, 1);
  assertEquals(store.campaigns[0].status, 'sent');
});

Deno.test('webhook: έλεγχος υπογραφής, bounce και delivered', async () => {
  const { store, call } = setup();
  const sub = await store.insertSubscriber({ email: 'kid@example.com', status: 'active' });
  store.deliveries.push({
    id: 'd1',
    campaign_id: 'c1',
    subscriber_id: sub.id,
    status: 'sent',
    attempts: 1,
    provider_message_id: 'msg_9',
    error_detail: null,
  });
  assertEquals((await call('POST', '/webhooks/resend', '{}')).status, 401);

  const secret = 'whsec_' + btoa('webhook-key-0123456789');
  const send = async (payload: string) => {
    const ts = String(Math.floor(Date.now() / 1000));
    return call('POST', '/webhooks/resend', payload, {
      'Content-Type': 'application/json',
      'svix-id': 'evt_1',
      'svix-timestamp': ts,
      'svix-signature': await signForTest(secret, 'evt_1', ts, payload),
    });
  };
  assertEquals((await send('{"type":"email.delivered","data":{"email_id":"msg_9"}}')).status, 200);
  assertEquals(store.deliveries[0].status, 'delivered');
  assertEquals((await send('{"type":"email.bounced","data":{"email_id":"msg_9","to":["Kid@example.com"]}}')).status, 200);
  assertEquals(store.subscribers[0].status, 'bounced');
});

Deno.test('παλιά υπογραφή webhook απορρίπτεται', async () => {
  const secret = 'whsec_' + btoa('k');
  const old = String(Math.floor(Date.now() / 1000) - 3600);
  const headers = new Headers({
    'svix-id': 'evt',
    'svix-timestamp': old,
    'svix-signature': await signForTest(secret, 'evt', old, '{}'),
  });
  assertEquals(await verifyResendSignature(secret, headers, '{}'), false);
});

Deno.test('CORS μόνο για το site', async () => {
  const { call } = setup();
  const ok = await call('OPTIONS', '/subscribe', undefined, { Origin: 'https://www.technotes.gr' });
  assertEquals(ok.status, 204);
  assertEquals(ok.headers.get('access-control-allow-origin'), 'https://www.technotes.gr');
  const other = await call('OPTIONS', '/subscribe', undefined, { Origin: 'https://evil.example' });
  assertEquals(other.headers.get('access-control-allow-origin'), null);
});

Deno.test('το email καμπάνιας δεν δέχεται javascript: συνδέσμους', async () => {
  const { store, call } = setup();
  const campaign = await store.insertCampaign({
    subject: 'Θέμα',
    preheader: '',
    status: 'draft',
    content: { items: [{ title: 'x', body: 'y', url: 'javascript:alert(1)' }], intro: '<b>hi</b>' },
  });
  const preview = await (await call('POST', `/admin/campaigns/${campaign.id}/preview`, undefined, ADMIN)).json();
  assert(!preview.html.includes('javascript:'));
  assertStringIncludes(preview.html, '&lt;b&gt;hi&lt;/b&gt;');
});
