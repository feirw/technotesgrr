-- Newsletter στο Supabase (Edge Function αντί για Render).
-- Τρέχει μετά το 20261222140000_newsletter.sql.
--
-- 1. Νέα κατάσταση 'sending' στις αποστολές, ώστε κάθε email να «κλειδώνεται» πριν σταλεί.
-- 2. Συνάρτηση που δίνει την επόμενη παρτίδα email χωρίς να τη δίνει και σε δεύτερη κλήση.
-- 3. Cron κάθε λεπτό που καλεί την Edge Function (pg_cron + pg_net, secrets στο Vault).

alter table public.newsletter_deliveries
  drop constraint if exists newsletter_deliveries_status_check;

alter table public.newsletter_deliveries
  add constraint newsletter_deliveries_status_check
  check (status in ('queued', 'sending', 'sent', 'delivered', 'bounced', 'complained', 'failed', 'skipped'));

alter table public.newsletter_deliveries
  add column if not exists attempts integer not null default 0;

create index if not exists newsletter_deliveries_queue_idx
  on public.newsletter_deliveries (campaign_id, status, created_at);

-- Δίνει έως p_limit email που περιμένουν, και τα περνά σε 'sending' με μία κίνηση.
-- SKIP LOCKED: δύο ταυτόχρονες κλήσεις παίρνουν διαφορετικές γραμμές.
-- Ένα email που έμεινε σε 'sending' πάνω από 10 λεπτά (π.χ. έπεσε η function) ξαναμπαίνει στην ουρά.
create function public.newsletter_claim_deliveries(p_limit integer default 50)
returns table (
  delivery_id uuid,
  campaign_id uuid,
  subscriber_id uuid,
  email text,
  first_name text,
  attempts integer
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  return query
  with picked as (
    select d.id
    from public.newsletter_deliveries d
    join public.newsletter_campaigns c on c.id = d.campaign_id
    where c.status = 'sending'
      and (
        d.status = 'queued'
        or (d.status = 'sending' and d.updated_at < now() - interval '10 minutes')
      )
    order by d.created_at
    limit greatest(1, least(p_limit, 100))
    for update of d skip locked
  ),
  updated as (
    update public.newsletter_deliveries d
    set status = 'sending', attempts = d.attempts + 1
    from picked
    where d.id = picked.id
    returning d.id, d.campaign_id, d.subscriber_id, d.attempts
  )
  select u.id, u.campaign_id, u.subscriber_id, s.email, s.first_name, u.attempts
  from updated u
  join public.newsletter_subscribers s on s.id = u.subscriber_id;
end;
$$;

revoke execute on function public.newsletter_claim_deliveries(integer) from public, anon, authenticated;
grant execute on function public.newsletter_claim_deliveries(integer) to service_role;

-- Cron: κάθε λεπτό καλεί την Edge Function, που ξεκινά τις προγραμματισμένες καμπάνιες
-- και στέλνει την επόμενη παρτίδα. Το URL και το secret διαβάζονται από το Vault τη στιγμή
-- που τρέχει το job, οπότε το migration τρέχει και πριν μπουν τα secrets.
--
-- Πριν λειτουργήσει, βάλε στο Vault (SQL Editor):
--   select vault.create_secret('https://<project-ref>.supabase.co', 'newsletter_project_url');
--   select vault.create_secret('<ίδιο με NEWSLETTER_CRON_SECRET>', 'newsletter_cron_secret');
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'newsletter-send',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'newsletter_project_url')
           || '/functions/v1/newsletter/cron',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Newsletter-Cron', (select decrypted_secret from vault.decrypted_secrets where name = 'newsletter_cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000
  )
  where exists (select 1 from vault.decrypted_secrets where name = 'newsletter_cron_secret')
    -- Καλεί τη function μόνο όταν υπάρχει δουλειά, για να μη σπαταλά κλήσεις.
    and exists (
      select 1 from public.newsletter_campaigns
      where status = 'sending' or (status = 'scheduled' and scheduled_at <= now())
    );
  $$
);

-- Rollback:
-- select cron.unschedule('newsletter-send');
-- drop function if exists public.newsletter_claim_deliveries(integer);
-- alter table public.newsletter_deliveries drop column if exists attempts;
-- (και επαναφορά του check χωρίς 'sending', αφού δεν υπάρχουν γραμμές με αυτή την τιμή)
