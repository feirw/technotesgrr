// Πρόσβαση στη βάση. Το interface επιτρέπει στα tests να δουλεύουν χωρίς πραγματική βάση.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

export type SubscriberStatus = 'pending' | 'active' | 'unsubscribed' | 'bounced' | 'complained';

export type Subscriber = {
  id: string;
  email: string;
  first_name: string | null;
  status: SubscriberStatus;
};

export type Token = {
  id: string;
  subscriber_id: string;
  purpose: 'confirm' | 'unsubscribe';
  expires_at: string;
  used_at: string | null;
  created_at: string;
};

export type Campaign = {
  id: string;
  subject: string;
  preheader: string;
  content: Record<string, unknown>;
  status: 'draft' | 'scheduled' | 'sending' | 'sent' | 'cancelled';
  scheduled_at: string | null;
  sent_at: string | null;
  created_at?: string;
};

export type ClaimedDelivery = {
  delivery_id: string;
  campaign_id: string;
  subscriber_id: string;
  email: string;
  first_name: string | null;
  attempts: number;
};

export type DeliveryStatus =
  | 'queued'
  | 'sending'
  | 'sent'
  | 'delivered'
  | 'bounced'
  | 'complained'
  | 'failed'
  | 'skipped';

export interface Store {
  findSubscriberByEmail(email: string): Promise<Subscriber | null>;
  getSubscriber(id: string): Promise<Subscriber | null>;
  insertSubscriber(row: Record<string, unknown>): Promise<Subscriber>;
  updateSubscriber(id: string, patch: Record<string, unknown>): Promise<void>;
  updateSubscriberByEmail(email: string, patch: Record<string, unknown>): Promise<void>;
  listActiveSubscribers(): Promise<Array<{ id: string; email: string }>>;
  countSubscribers(status: SubscriberStatus): Promise<number>;

  insertTokens(rows: Array<Record<string, unknown>>): Promise<void>;
  findToken(hash: string, purpose: string): Promise<Token | null>;
  latestTokenAt(subscriberId: string, purpose: string): Promise<string | null>;
  markTokenUsed(id: string): Promise<void>;

  listCampaigns(): Promise<Campaign[]>;
  getCampaign(id: string): Promise<Campaign | null>;
  insertCampaign(row: Record<string, unknown>): Promise<Campaign>;
  /** Ενημερώνει μόνο αν η καμπάνια είναι σε μία από τις καταστάσεις `onlyIf`. Επιστρέφει τη γραμμή ή null. */
  updateCampaign(
    id: string,
    patch: Record<string, unknown>,
    onlyIf?: Campaign['status'][]
  ): Promise<Campaign | null>;
  dueScheduledCampaignIds(nowIso: string): Promise<string[]>;
  sendingCampaignIds(): Promise<string[]>;

  enqueueDeliveries(rows: Array<{ campaign_id: string; subscriber_id: string; status: DeliveryStatus; error_detail?: string | null }>): Promise<void>;
  claimDeliveries(limit: number): Promise<ClaimedDelivery[]>;
  updateDelivery(id: string, patch: Record<string, unknown>): Promise<void>;
  updateDeliveryByMessageId(messageId: string, patch: Record<string, unknown>): Promise<void>;
  countOpenDeliveries(campaignId: string): Promise<number>;
  deliveryStatuses(): Promise<Array<{ campaign_id: string; status: DeliveryStatus }>>;
}

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`db: ${result.error.message}`);
  return result.data;
}

function list<T>(result: { data: T[] | null; error: { message: string } | null }): T[] {
  return check(result) ?? [];
}

function one<T>(result: { data: T | null; error: { message: string } | null }): T {
  const row = check(result);
  if (row == null) throw new Error('db: no row returned');
  return row;
}

const PAGE = 1000;

export function supabaseStore(db: SupabaseClient): Store {
  const subs = () => db.from('newsletter_subscribers');
  const tokens = () => db.from('newsletter_tokens');
  const campaigns = () => db.from('newsletter_campaigns');
  const deliveries = () => db.from('newsletter_deliveries');

  return {
    async findSubscriberByEmail(email) {
      return check(await subs().select('*').eq('email', email).maybeSingle());
    },
    async getSubscriber(id) {
      return check(await subs().select('*').eq('id', id).maybeSingle());
    },
    async insertSubscriber(row) {
      return one(await subs().insert(row).select('*').single());
    },
    async updateSubscriber(id, patch) {
      check(await subs().update(patch).eq('id', id));
    },
    async updateSubscriberByEmail(email, patch) {
      check(await subs().update(patch).eq('email', email));
    },
    async listActiveSubscribers() {
      const out: Array<{ id: string; email: string }> = [];
      for (let from = 0; ; from += PAGE) {
        const page = list(
          await subs()
            .select('id,email')
            .eq('status', 'active')
            .order('created_at')
            .range(from, from + PAGE - 1)
        );
        out.push(...page);
        if (page.length < PAGE) return out;
      }
    },
    async countSubscribers(status) {
      const result = await subs().select('id', { count: 'exact', head: true }).eq('status', status);
      if (result.error) throw new Error(`db: ${result.error.message}`);
      return result.count ?? 0;
    },

    async insertTokens(rows) {
      if (rows.length) check(await tokens().insert(rows));
    },
    async findToken(hash, purpose) {
      return check(
        await tokens().select('*').eq('token_hash', hash).eq('purpose', purpose).maybeSingle()
      );
    },
    async latestTokenAt(subscriberId, purpose) {
      const rows = list(
        await tokens()
          .select('created_at')
          .eq('subscriber_id', subscriberId)
          .eq('purpose', purpose)
          .order('created_at', { ascending: false })
          .limit(1)
      );
      return rows[0]?.created_at ?? null;
    },
    async markTokenUsed(id) {
      check(await tokens().update({ used_at: new Date().toISOString() }).eq('id', id));
    },

    async listCampaigns() {
      return list(await campaigns().select('*').order('created_at', { ascending: false }));
    },
    async getCampaign(id) {
      return check(await campaigns().select('*').eq('id', id).maybeSingle());
    },
    async insertCampaign(row) {
      return one(await campaigns().insert(row).select('*').single());
    },
    async updateCampaign(id, patch, onlyIf) {
      let query = campaigns().update(patch).eq('id', id);
      if (onlyIf?.length) query = query.in('status', onlyIf);
      const rows = list(await query.select('*'));
      return rows[0] ?? null;
    },
    async dueScheduledCampaignIds(nowIso) {
      const rows = list(
        await campaigns().select('id').eq('status', 'scheduled').lte('scheduled_at', nowIso)
      );
      return rows.map((r: { id: string }) => r.id);
    },
    async sendingCampaignIds() {
      const rows = list(await campaigns().select('id').eq('status', 'sending'));
      return rows.map((r: { id: string }) => r.id);
    },

    async enqueueDeliveries(rows) {
      for (let i = 0; i < rows.length; i += 500) {
        check(
          await deliveries().upsert(rows.slice(i, i + 500), {
            onConflict: 'campaign_id,subscriber_id',
            ignoreDuplicates: true,
          })
        );
      }
    },
    async claimDeliveries(limit) {
      return list(await db.rpc('newsletter_claim_deliveries', { p_limit: limit }));
    },
    async updateDelivery(id, patch) {
      check(await deliveries().update(patch).eq('id', id));
    },
    async updateDeliveryByMessageId(messageId, patch) {
      check(await deliveries().update(patch).eq('provider_message_id', messageId));
    },
    async countOpenDeliveries(campaignId) {
      const result = await deliveries()
        .select('id', { count: 'exact', head: true })
        .eq('campaign_id', campaignId)
        .in('status', ['queued', 'sending']);
      if (result.error) throw new Error(`db: ${result.error.message}`);
      return result.count ?? 0;
    },
    async deliveryStatuses() {
      const out: Array<{ campaign_id: string; status: DeliveryStatus }> = [];
      for (let from = 0; ; from += PAGE) {
        const page = list(
          await deliveries()
            .select('campaign_id,status')
            .order('created_at')
            .range(from, from + PAGE - 1)
        );
        out.push(...page);
        if (page.length < PAGE) return out;
      }
    },
  };
}
