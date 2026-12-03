-- Lets a signed-in user delete their own progress rows, and stops the Data API
-- from calling the updated_at trigger function directly.
--
-- Triggers still run set_updated_at as the table owner. This revoke only
-- removes the function from the public, anon and authenticated roles.

create policy "Users can delete their own progress"
  on public.user_progress
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

grant delete on table public.user_progress to authenticated;

revoke execute on function public.set_updated_at() from public, anon, authenticated;
