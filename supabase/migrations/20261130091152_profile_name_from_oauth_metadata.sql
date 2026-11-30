-- Google and Apple put the user's name in raw_user_meta_data as "full_name" (email signups use "name").
-- Use whichever is present so OAuth users get a proper display_name instead of the email prefix.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, terms_accepted_at)
  values (
    new.id,
    left(
      coalesce(
        nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
        nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
        split_part(coalesce(new.email, ''), '@', 1)
      ),
      100
    ),
    case when new.raw_user_meta_data ->> 'terms_accepted' = 'true' then now() end
  );
  return new;
end;
$$;

-- create or replace keeps the existing grants, but state the intent explicitly.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
