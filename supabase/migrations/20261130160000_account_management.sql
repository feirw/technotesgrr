-- Account management: support reports, active sessions, personal data export, account deletion.
--
-- Everything here is keyed on auth.uid(): a signed-in user can only see or change their own rows.
-- The functions are SECURITY DEFINER because they read or delete rows in the `auth` schema, which
-- the API roles cannot touch directly. Each one checks auth.uid() first and has a fixed search_path.

-- ---------------------------------------------------------------------------------------------
-- 1) Support reports (problems and bugs sent from the account page)
-- ---------------------------------------------------------------------------------------------

create table public.support_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('problem', 'bug')),
  message text not null check (char_length(btrim(message)) between 10 and 2000),
  page_url text check (page_url is null or char_length(page_url) <= 300),
  user_agent text check (user_agent is null or char_length(user_agent) <= 300),
  created_at timestamptz not null default now()
);

create index support_reports_user_id_idx on public.support_reports (user_id, created_at desc);

comment on table public.support_reports is
  'Problem and bug reports sent by signed-in users. Read them in the Supabase dashboard.';

alter table public.support_reports enable row level security;

create policy "Users can read their own reports"
  on public.support_reports for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own reports"
  on public.support_reports for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

revoke all on public.support_reports from anon, authenticated;
grant select, insert on public.support_reports to authenticated;

-- At most 5 reports per user per hour, so the table cannot be flooded from one account.
create function public.limit_support_reports()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    select count(*)
    from public.support_reports r
    where r.user_id = new.user_id
      and r.created_at > now() - interval '1 hour'
  ) >= 5 then
    raise exception 'rate_limited';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_support_reports() from public, anon, authenticated;

create trigger support_reports_rate_limit
  before insert on public.support_reports
  for each row execute function public.limit_support_reports();

-- ---------------------------------------------------------------------------------------------
-- 2) Active sessions
-- ---------------------------------------------------------------------------------------------

create function public.my_sessions()
returns table (
  id uuid,
  created_at timestamptz,
  last_active_at timestamptz,
  user_agent text,
  ip text,
  is_current boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    s.id,
    s.created_at,
    coalesce(s.refreshed_at at time zone 'utc', s.updated_at, s.created_at) as last_active_at,
    s.user_agent,
    host(s.ip) as ip,
    s.id::text = (select auth.jwt() ->> 'session_id') as is_current
  from auth.sessions s
  where s.user_id = (select auth.uid())
    and (s.not_after is null or s.not_after > now())
  order by 6 desc, 3 desc;
$$;

create function public.revoke_my_session(p_session_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_deleted integer;
begin
  if (select auth.uid()) is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  -- Refresh tokens are removed with the session (ON DELETE CASCADE), so it cannot be renewed.
  delete from auth.sessions where id = p_session_id and user_id = (select auth.uid());
  get diagnostics v_deleted = row_count;
  return v_deleted > 0;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3) Personal data export
-- ---------------------------------------------------------------------------------------------

create function public.export_my_data()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  return jsonb_build_object(
    'exported_at', now(),
    'account', (
      select jsonb_build_object(
        'id', u.id,
        'email', u.email,
        'pending_new_email', nullif(u.email_change, ''),
        'created_at', u.created_at,
        'email_confirmed_at', u.email_confirmed_at,
        'last_sign_in_at', u.last_sign_in_at,
        'sign_in_methods', (
          select coalesce(jsonb_agg(i.provider order by i.provider), '[]'::jsonb)
          from auth.identities i
          where i.user_id = u.id
        )
      )
      from auth.users u
      where u.id = v_uid
    ),
    'profile', (select to_jsonb(p) from public.profiles p where p.id = v_uid),
    'progress', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('key', up.key, 'data', up.data, 'updated_at', up.updated_at)
          order by up.key
        ),
        '[]'::jsonb
      )
      from public.user_progress up
      where up.user_id = v_uid
    ),
    'support_reports', (
      select coalesce(jsonb_agg(to_jsonb(r) - 'user_id' order by r.created_at), '[]'::jsonb)
      from public.support_reports r
      where r.user_id = v_uid
    ),
    'sessions', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object(
            'created_at', s.created_at,
            'user_agent', s.user_agent,
            'ip', host(s.ip)
          )
          order by s.created_at
        ),
        '[]'::jsonb
      )
      from auth.sessions s
      where s.user_id = v_uid
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 4) Account deletion
-- ---------------------------------------------------------------------------------------------

-- Deleting the auth.users row removes everything that belongs to the account: profiles,
-- user_progress, support_reports, identities, sessions and refresh tokens all reference it with
-- ON DELETE CASCADE.
--
-- Re-authentication is bound to the SESSION that makes the call, not to the user: that session must
-- have been created (a sign-in, not a token refresh) within the last 10 minutes. An old or stolen
-- session therefore cannot delete the account, even if the real user signs in elsewhere meanwhile.
-- The app signs in again with the password on a fresh session and calls this function with it.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_session_id uuid := nullif((select auth.jwt() ->> 'session_id'), '')::uuid;
  v_session_created timestamptz;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select s.created_at into v_session_created
  from auth.sessions s
  where s.id = v_session_id and s.user_id = v_uid;

  if v_session_created is null or v_session_created < now() - interval '10 minutes' then
    raise exception 'reauth_required';
  end if;

  delete from auth.users where id = v_uid;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 5) Permissions: only signed-in users can call the account functions
-- ---------------------------------------------------------------------------------------------

revoke execute on function public.my_sessions() from public, anon;
revoke execute on function public.revoke_my_session(uuid) from public, anon;
revoke execute on function public.export_my_data() from public, anon;
revoke execute on function public.delete_my_account() from public, anon;

grant execute on function public.my_sessions() to authenticated;
grant execute on function public.revoke_my_session(uuid) to authenticated;
grant execute on function public.export_my_data() to authenticated;
grant execute on function public.delete_my_account() to authenticated;
