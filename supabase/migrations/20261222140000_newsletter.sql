-- Newsletter: subscribers, hashed tokens, campaigns, deliveries.
-- Apply only after review. Do not run this on production from the agent.
--
-- The subscriber list is never readable by anon or authenticated clients.
-- The FastAPI server uses the service role, which bypasses RLS.

create table public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  first_name text,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'unsubscribed', 'bounced', 'complained')),
  consent_at timestamptz,
  consent_text_version text,
  signup_source text,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint newsletter_subscribers_email_normalized
    check (email = lower(btrim(email)) and char_length(email) between 3 and 254),
  constraint newsletter_subscribers_first_name_len
    check (first_name is null or char_length(first_name) between 1 and 80),
  constraint newsletter_subscribers_email_key unique (email)
);

comment on table public.newsletter_subscribers is
  'Newsletter signups. pending until the confirm button is used. Not exposed to the Data API.';

create table public.newsletter_tokens (
  id uuid primary key default gen_random_uuid(),
  subscriber_id uuid not null references public.newsletter_subscribers (id) on delete cascade,
  purpose text not null check (purpose in ('confirm', 'unsubscribe')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index newsletter_tokens_subscriber_purpose_idx
  on public.newsletter_tokens (subscriber_id, purpose);

create table public.newsletter_campaigns (
  id uuid primary key default gen_random_uuid(),
  subject text not null check (char_length(btrim(subject)) between 1 and 180),
  preheader text not null default '' check (char_length(preheader) <= 180),
  content jsonb not null default '{}'::jsonb,
  status text not null default 'draft'
    check (status in ('draft', 'scheduled', 'sending', 'sent', 'cancelled')),
  scheduled_at timestamptz,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.newsletter_deliveries (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.newsletter_campaigns (id) on delete cascade,
  subscriber_id uuid not null references public.newsletter_subscribers (id) on delete cascade,
  status text not null default 'queued'
    check (status in ('queued', 'sent', 'delivered', 'bounced', 'complained', 'failed', 'skipped')),
  provider_message_id text,
  error_detail text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint newsletter_deliveries_campaign_subscriber_key unique (campaign_id, subscriber_id)
);

create index newsletter_deliveries_provider_message_id_idx
  on public.newsletter_deliveries (provider_message_id)
  where provider_message_id is not null;

create function public.newsletter_set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.newsletter_set_updated_at() from public, anon, authenticated;

create trigger newsletter_subscribers_set_updated_at
  before update on public.newsletter_subscribers
  for each row execute function public.newsletter_set_updated_at();

create trigger newsletter_campaigns_set_updated_at
  before update on public.newsletter_campaigns
  for each row execute function public.newsletter_set_updated_at();

create trigger newsletter_deliveries_set_updated_at
  before update on public.newsletter_deliveries
  for each row execute function public.newsletter_set_updated_at();

alter table public.newsletter_subscribers enable row level security;
alter table public.newsletter_tokens enable row level security;
alter table public.newsletter_campaigns enable row level security;
alter table public.newsletter_deliveries enable row level security;

revoke all on table public.newsletter_subscribers from public, anon, authenticated;
revoke all on table public.newsletter_tokens from public, anon, authenticated;
revoke all on table public.newsletter_campaigns from public, anon, authenticated;
revoke all on table public.newsletter_deliveries from public, anon, authenticated;

-- No policies for anon/authenticated: the list stays closed.
-- service_role bypasses RLS and is used only by the backend.

-- Rollback (run only to undo this migration):
-- drop trigger if exists newsletter_deliveries_set_updated_at on public.newsletter_deliveries;
-- drop trigger if exists newsletter_campaigns_set_updated_at on public.newsletter_campaigns;
-- drop trigger if exists newsletter_subscribers_set_updated_at on public.newsletter_subscribers;
-- drop function if exists public.newsletter_set_updated_at();
-- drop table if exists public.newsletter_deliveries;
-- drop table if exists public.newsletter_campaigns;
-- drop table if exists public.newsletter_tokens;
-- drop table if exists public.newsletter_subscribers;
