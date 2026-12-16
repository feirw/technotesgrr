-- Planner 2027 follows the signed-in account.
-- Months, Panellinies and habits each store one JSON blob.
-- Syllabus stays on the existing key syllabusProgress:v1.
-- Run this on the Technotes auth project before the planner can sync.

do $$
declare
  cname text;
begin
  select c.conname
    into cname
  from pg_constraint c
  where c.conrelid = 'public.user_progress'::regclass
    and c.contype = 'c'
    and pg_get_constraintdef(c.oid) ilike '%quizProgress%';

  if cname is not null then
    execute format('alter table public.user_progress drop constraint %I', cname);
  end if;
end $$;

alter table public.user_progress
  add constraint user_progress_key_check
  check (
    key in (
      'quizProgress',
      'flashcardProgress',
      'studyTimer:v1',
      'syllabusProgress:v1',
      'technotesgr_mixanografiko_v3',
      'prosanatolismos_v3',
      'planner2027:months:v1',
      'planner2027:panellinies:v1',
      'planner2027:habits:v1'
    )
  );
