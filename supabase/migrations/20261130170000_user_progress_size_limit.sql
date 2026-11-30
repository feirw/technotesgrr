-- Caps a single progress blob at 2 MiB.
--
-- Without a limit, any signed-in user can store an arbitrarily large JSON document in their own row
-- (a 3 MB blob was accepted during the authentication audit), which lets one account fill the
-- database. Real progress data is a few hundred KB at most, so 2 MiB leaves a large margin.
--
-- The constraint is NOT VALID on purpose: it is enforced for every new insert and update, but the
-- migration never fails because of rows that already exist.

alter table public.user_progress
  add constraint user_progress_data_size_check
  check (octet_length(data::text) <= 2097152) not valid;
