-- Migration: anniversary memories are stored by the website's server only
--
-- APPLY ONLY AFTER the website release in which
-- /api/anniversary/submit-memory stores memories with the service role is
-- live in production (and, for staging, deployed on dev.lebontemperament.com).
-- Before that, the memories form on /40-ans stores memories with the
-- visitor's own session and would fail. website-staging first, then
-- production. Safe to run again.
--
-- Before (20261008110000_privacy_retention_purges.sql and Supabase's default
-- grants): policy "Allow anon insert on anniversary_memories" FOR INSERT TO
-- public WITH CHECK (is_approved IS NOT TRUE AND is_featured IS NOT TRUE);
-- anon and authenticated hold every table privilege; no length limit.
--
-- After:
--   - the INSERT policy is dropped; anon and authenticated lose INSERT. The
--     website's route validates, rate-limits and inserts with the service
--     role (new memories still start pending: the route sets is_approved and
--     is_featured to false). No app reads or writes this table.
--   - anon also loses UPDATE, DELETE, TRUNCATE, REFERENCES and TRIGGER (no
--     policy gives it any of these); authenticated loses TRUNCATE,
--     REFERENCES and TRIGGER. SELECT stays for both: row-level security
--     shows rows to admins only, and the website's admin preview listens to
--     this table over Realtime. Admins keep reading, approving, featuring
--     and deleting memories with their session.
--   - new and updated rows: name at most 100 characters, message at most
--     5000, email at most 320 (the route refuses longer values first:
--     apps/website/lib/formLengths.ts). NOT VALID: existing rows are not
--     checked now, but an existing row over a limit cannot be approved until
--     it is shortened or deleted; the NOTICE below counts them (expected 0).
--
-- Rollback (emergency only; restores the visitors' direct insert):
--   create policy "Allow anon insert on anniversary_memories"
--     on public.anniversary_memories for insert
--     with check (is_approved is not true and is_featured is not true);
--   grant insert on public.anniversary_memories to anon, authenticated;
--   alter table public.anniversary_memories
--     drop constraint anniversary_memories_lengths;

begin;

drop policy if exists "Allow anon insert on anniversary_memories" on public.anniversary_memories;

revoke insert, update, delete, truncate, references, trigger
  on table public.anniversary_memories from anon;
revoke insert, truncate, references, trigger
  on table public.anniversary_memories from authenticated;

DO $$
DECLARE
  _over bigint;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.anniversary_memories'::regclass
       AND conname = 'anniversary_memories_lengths'
  ) THEN
    ALTER TABLE public.anniversary_memories
      ADD CONSTRAINT anniversary_memories_lengths CHECK (
        length(name) <= 100
        AND length(message) <= 5000
        AND (email IS NULL OR length(email) <= 320)
      ) NOT VALID;
  END IF;

  SELECT count(*) INTO _over
    FROM public.anniversary_memories
   WHERE length(name) > 100 OR length(message) > 5000 OR length(email) > 320;
  RAISE NOTICE 'anniversary_memories rows over the length limits: % (expected 0)', _over;
END;
$$;

-- Checks: stop (and undo everything) if the result is not as intended.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
     WHERE schemaname = 'public' AND tablename = 'anniversary_memories' AND cmd IN ('INSERT', 'ALL')
  ) THEN
    RAISE EXCEPTION 'anniversary_memories still has an INSERT policy';
  END IF;
  IF has_table_privilege('anon', 'public.anniversary_memories', 'INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
     OR has_table_privilege('authenticated', 'public.anniversary_memories', 'INSERT,TRUNCATE,REFERENCES,TRIGGER')
     OR NOT has_table_privilege('authenticated', 'public.anniversary_memories', 'SELECT')
     OR NOT has_table_privilege('authenticated', 'public.anniversary_memories', 'UPDATE')
     OR NOT has_table_privilege('authenticated', 'public.anniversary_memories', 'DELETE') THEN
    RAISE EXCEPTION 'anniversary_memories grants not as intended';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
     WHERE conrelid = 'public.anniversary_memories'::regclass
       AND conname = 'anniversary_memories_lengths'
  ) THEN
    RAISE EXCEPTION 'anniversary_memories_lengths missing';
  END IF;
END;
$$;

commit;
