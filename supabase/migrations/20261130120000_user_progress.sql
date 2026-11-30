-- Progress for each auth user (quiz, flashcards, timer, syllabus, orientation, μηχανογραφικό).
-- The app reads and writes this with the signed-in session. RLS keeps rows private.

create table public.user_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null check (
    key in (
      'quizProgress',
      'flashcardProgress',
      'studyTimer:v1',
      'syllabusProgress:v1',
      'technotesgr_mixanografiko_v3',
      'prosanatolismos_v3'
    )
  ),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

comment on table public.user_progress is 'Per-account study progress. One JSON blob per feature key.';

alter table public.user_progress enable row level security;

create policy "Users can read their own progress"
  on public.user_progress for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can insert their own progress"
  on public.user_progress for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own progress"
  on public.user_progress for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on public.user_progress from anon, authenticated;
grant select, insert, update on public.user_progress to authenticated;

create trigger user_progress_set_updated_at
  before update on public.user_progress
  for each row execute function public.set_updated_at();
