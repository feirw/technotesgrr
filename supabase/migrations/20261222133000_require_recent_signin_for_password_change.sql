-- SEC-001: a stolen session must not be enough to change the password hash.
--
-- Supabase Auth updates auth.users directly, so this trigger is the database
-- check that still runs when a client skips the account form and calls
-- PUT /auth/v1/user. A password change is accepted only when the user signed
-- in recently. The account form already signs in again with the current
-- password immediately before the update, and password recovery updates
-- last_sign_in_at when the email link is consumed.
--
-- Token refresh does not move last_sign_in_at, so an old stolen session stays
-- outside the window.
--
-- This migration is intentionally not applied by the audit fix. Review it,
-- then apply it on the Auth project. Also enable Auth "Require current
-- password when changing password": that setting rejects a password update
-- that does not include the current password, which this trigger cannot see.

create function public.enforce_recent_signin_for_password_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.encrypted_password is distinct from old.encrypted_password then
    if old.last_sign_in_at is null
       or old.last_sign_in_at < now() - interval '10 minutes' then
      raise exception 'reauth_required'
        using errcode = '28000';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_recent_signin_for_password_change()
  from public, anon, authenticated;

create trigger enforce_recent_signin_for_password_change
  before update on auth.users
  for each row
  execute function public.enforce_recent_signin_for_password_change();

-- Rollback (run only to undo this migration; do not run it as part of apply):
-- drop trigger if exists enforce_recent_signin_for_password_change on auth.users;
-- drop function if exists public.enforce_recent_signin_for_password_change();
