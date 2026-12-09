-- Migration: members-only reads ask for a member profile; function, grant
-- and bucket hygiene; key headers of the purge-order-documents cron job.
--
-- Safe to apply any time, before or after the release that ships with it:
-- website-staging first, then production. One transaction: when a check at
-- the end fails, nothing is changed. Safe to run again.
--
-- 1. public.is_member(): true when the signed-in account has a
--    public.profiles row, which is what a member is since
--    20261026191101_explicit_membership.sql. The members-only read rules
--    below said "signed in" (`TO authenticated USING (true)`, or
--    `auth.uid() IS NOT NULL`); they now say "member". Every member has a
--    profile and the website, the admin and the app read with the member's
--    own session, so members keep exactly what they had; an account without
--    a profile gets what a visitor gets. Each policy keeps its name, command,
--    roles and the rest of its expression (ALTER POLICY changes only the
--    expression, and stops the migration if the policy is missing):
--      rehearsals         "Signed-in users read rehearsals" (20261026192437)
--      programs, groups   "Enable read access for all users" (staging/01_schema.sql)
--      files              "Authenticated users can read files" (idem)
--      folders            "Authenticated users can read folders" (idem)
--      drive_folders      "Allow authenticated read access to drive folders" (idem)
--      drive_index_nodes  "Authenticated users read live drive index nodes" (20261026181137)
--      site_documents     "Site documents: read published" (20261008233000)
--      event_documents    "Event documents: read with the event" (20261011200000)
--      member_groups      "Member groups: read" (20261123185221), groups open to members
--      storage.objects    "Authenticated users can read program files" and
--                         "Authenticated users can view profile pictures"
--                         (staging/02_auth_storage.sql), "Bug screenshots:
--                         members upload to their folder" (20261008090000)
--    can_see_event() (events, event audiences): an event without an audience
--    is for members, or for everyone when public. register_push_device()
--    refuses an account without a profile with 42501, as it refuses a
--    signed-out caller.
--    anon may execute is_member() (it returns false for anon): the
--    site_documents and event_documents policies also serve visitors, and a
--    policy may only call functions its role can execute.
--    Unchanged: profiles and its policies, the visitors' policies (public
--    events, public documents), the directory functions.
--
-- 2. Cron job purge-order-documents (20261022142528): its key headers come
--    from edge_function_auth_headers(), like the jobs 20261008223000
--    rewrote, so it keeps working once the Vault secret anon_key holds the
--    publishable key (supabase/api-keys.md, step 5). Same in-place rewrite
--    as 20261008223000 (only the Authorization header goes; schedule, URL,
--    body and x-internal-secret stay) and the same final check.
--
-- 3. Functions:
--    - search_path pinned where there was none: '' when the body names its
--      schemas or no table, `public, pg_temp` when it uses unqualified
--      names; SECURITY DEFINER functions set to `public` alone get
--      `public, pg_temp`.
--    - dropped, unused (no trigger, policy, function or code calls them):
--      is_admin_or_superadmin() (its body named a column profiles does not
--      have), handle_new_bug_report() (no trigger; notify_bug_report_push()
--      replaced it), create_bug_message_notification() and
--      create_bug_status_notification() (no trigger; create_message_
--      notification() and create_status_update_notification() do this).
--    - EXECUTE revoked from PUBLIC, anon and authenticated on the trigger
--      functions (a trigger runs its function whatever the grants) and on
--      get_next_receipt_number() (service role only). is_admin() and
--      normalize_order_phone() keep authenticated and service_role only:
--      no policy or function that anon reaches calls them.
--
-- 4. Table grants: anon keeps no privilege on tables it never uses (RLS
--    already refused it everything there); authenticated keeps only the
--    commands a policy allows, without TRUNCATE, REFERENCES or TRIGGER.
--
-- 5. Bucket limits: ca-documents PDF and Word up to 20 MB (the admin's
--    /api/upload sends PDFs up to 5 MB); profile-pictures JPEG, PNG, WebP,
--    GIF and AVIF up to 5 MB (PROFILE_PICTURE_RULE,
--    packages/domain/src/utils/profilePicture.ts). Existing files stay.
--
-- 6. Bug reports: at most 20 per author in 24 hours (BEFORE INSERT trigger).
--
-- Checks: the block at the end of this file raises (and nothing is
-- applied) when the result is not as intended.
--
-- Rollback (by part; nothing here drops data):
--   1. ALTER POLICY each policy back to the expression in the file named
--      above; can_see_event() and register_push_device() from
--      20261123185221 and 20261008090000; DROP FUNCTION public.is_member().
--   2. the rollback block of 20261008223000 (it covers this job too).
--   3. ALTER FUNCTION … RESET search_path; GRANT EXECUTE … TO PUBLIC; the
--      dropped bodies are in supabase/staging/01_schema.sql.
--   4. GRANT the revoked privileges back (they were Supabase's defaults).
--   5. UPDATE storage.buckets SET file_size_limit = NULL,
--      allowed_mime_types = NULL WHERE id = 'profile-pictures'; for
--      ca-documents, file_size_limit = NULL (production had PDF and Word
--      and no size limit on 2026-10-26).
--   6. DROP TRIGGER bug_reports_daily_limit ON public.bug_reports;
--      DROP FUNCTION public.bug_reports_daily_limit().

begin;

-- 1. Members-only reads -------------------------------------------------------

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid())
  );
$$;

revoke all on function public.is_member() from public, anon, authenticated;
grant execute on function public.is_member() to anon, authenticated, service_role;

comment on function public.is_member() is
  'True when the signed-in account has a profiles row (a member). Used by the members-only read policies; false for visitors and for accounts without a profile.';

alter policy "Signed-in users read rehearsals" on public.rehearsals
  using ((select public.is_member()));

alter policy "Enable read access for all users" on public.programs
  using ((select public.is_member()));

alter policy "Enable read access for all users" on public.groups
  using ((select public.is_member()));

alter policy "Authenticated users can read files" on public.files
  using ((select public.is_member()));

alter policy "Authenticated users can read folders" on public.folders
  using ((select public.is_member()));

alter policy "Allow authenticated read access to drive folders" on public.drive_folders
  using ((select public.is_member()));

alter policy "Authenticated users read live drive index nodes" on public.drive_index_nodes
  using (
    removed_at is null
    and (select public.is_member())
    and (root_slug <> 'racine' or public.is_admin())
  );

alter policy "Site documents: read published" on public.site_documents
  using (
    status = 'published'
    and (visibility = 'public' or (select public.is_member()))
  );

alter policy "Event documents: read with the event" on public.event_documents
  using (
    exists (
      select 1 from public.events e
      where e.id = event_documents.event_id
      and (e.is_public or (select public.is_member()))
    )
  );

alter policy "Member groups: read" on public.member_groups
  using (
    (visibility = 'members' and (select public.is_member()))
    or (select public.is_admin())
    or public.is_in_group(id)
  );

alter policy "Authenticated users can read program files" on storage.objects
  using (bucket_id = 'programs' and (select public.is_member()));

alter policy "Authenticated users can view profile pictures" on storage.objects
  using (bucket_id = 'profile-pictures' and (select public.is_member()));

alter policy "Bug screenshots: members upload to their folder" on storage.objects
  with check (
    bucket_id = 'bug-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
    and (select public.is_member())
  );

-- Same as 20261123185221, except the first branch: an event without an
-- audience is for members, and for everyone when it is public (as the
-- visitors' policy "Events: visitors read public events" shows it to anon).
CREATE OR REPLACE FUNCTION public.can_see_event(p_event_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT (
           NOT EXISTS (
             SELECT 1 FROM public.event_audiences a WHERE a.event_id = p_event_id
           )
           AND (
             public.is_member()
             OR EXISTS (
                  SELECT 1 FROM public.events e WHERE e.id = p_event_id AND e.is_public
                )
           )
         )
      OR public.is_admin()
      OR EXISTS (
           SELECT 1
             FROM public.event_audiences a
             JOIN public.member_group_members m ON m.group_id = a.group_id
            WHERE a.event_id = p_event_id
              AND m.profile_id = (SELECT auth.uid())
         );
$$;

REVOKE ALL ON FUNCTION public.can_see_event(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_see_event(uuid) TO authenticated, service_role;

-- Same as 20261008090000, plus the member check.
CREATE OR REPLACE FUNCTION public.register_push_device(p_token text, p_platform text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN
    RAISE EXCEPTION 'Not signed in' USING ERRCODE = '42501';
  END IF;
  IF NOT public.is_member() THEN
    RAISE EXCEPTION 'No member profile' USING ERRCODE = '42501';
  END IF;
  IF p_token IS NULL OR length(p_token) < 20 OR length(p_token) > 4096 THEN
    RAISE EXCEPTION 'Invalid token' USING ERRCODE = '22023';
  END IF;
  IF p_platform IS NULL OR p_platform NOT IN ('android', 'ios') THEN
    RAISE EXCEPTION 'Invalid platform' USING ERRCODE = '22023';
  END IF;

  -- A phone belongs to whoever signed in on it last.
  INSERT INTO public.push_devices (token, user_id, platform)
  VALUES (p_token, _uid, p_platform)
  ON CONFLICT (token) DO UPDATE
    SET user_id = EXCLUDED.user_id,
        platform = EXCLUDED.platform,
        last_seen_at = now();
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.register_push_device(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.register_push_device(text, text) TO authenticated;

-- 2. purge-order-documents: key headers from the helper (as 20261008223000) ---

DO $$
DECLARE
  _bearer constant text :=
    '''Authorization'',\s*''Bearer ''\s*\|\|\s*\(SELECT decrypted_secret FROM vault\.decrypted_secrets WHERE name = ''anon_key''\)\s*,\s*';
  _job record;
  _command text;
BEGIN
  FOR _job IN
    SELECT jobid, jobname, command FROM cron.job
    WHERE command ~ _bearer
  LOOP
    _command := regexp_replace(_job.command, _bearer, '', 'g');
    _command := replace(
      _command,
      'headers := jsonb_build_object(',
      'headers := public.edge_function_auth_headers() || jsonb_build_object('
    );
    PERFORM cron.alter_job(_job.jobid, command := _command);
    RAISE NOTICE 'cron job % now takes its key headers from edge_function_auth_headers()', _job.jobname;
  END LOOP;
END;
$$;

-- 3. Functions -----------------------------------------------------------------

alter function public.is_admin() set search_path = '';
alter function public.get_delivery_by_token(text) set search_path = public, pg_temp;
alter function public.get_next_receipt_number(integer) set search_path = public, pg_temp;
alter function public.create_message_notification() set search_path = public, pg_temp;
alter function public.create_status_update_notification() set search_path = public, pg_temp;
alter function public.handle_updated_at() set search_path = '';
alter function public.update_anniversary_archives_updated_at() set search_path = '';
alter function public.update_ca_updated_at() set search_path = '';
alter function public.update_deliveries_updated_at() set search_path = '';
alter function public.update_updated_at_column() set search_path = '';

-- SECURITY DEFINER functions with `search_path = public` alone (on the
-- replay: can_read_order_document, concert_event_data_write,
-- forget_delivery_device, get_tracking_by_recipient_token, is_superadmin,
-- member_orders, new_delivery_code, notify_push_notification,
-- order_documents_to_purge, purge_expired_delivery_personal_data,
-- purge_expired_order_personal_data, record_content_revision,
-- redeem_delivery_code, rehearsals_mark_calendar_synced,
-- rehearsals_sync_write, the six seller_* functions and sells_for_sale,
-- site_document_object): pg_temp goes last.
DO $$
DECLARE
  _fn regprocedure;
BEGIN
  FOR _fn IN
    SELECT p.oid::regprocedure FROM pg_proc p
     WHERE p.pronamespace = 'public'::regnamespace
       AND p.prosecdef
       AND p.proconfig @> ARRAY['search_path=public']
  LOOP
    EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp', _fn);
  END LOOP;
END;
$$;

-- No trigger, policy or code uses these; DROP without CASCADE stops the
-- migration if anything did.
drop function if exists public.is_admin_or_superadmin();
drop function if exists public.handle_new_bug_report();
drop function if exists public.create_bug_message_notification();
drop function if exists public.create_bug_status_notification();

revoke execute on function
  public.create_message_notification(),
  public.create_status_update_notification(),
  public.erase_reviewed_memory_email(),
  public.handle_new_user(),
  public.handle_updated_at(),
  public.notify_push_notification(),
  public.set_bug_report_resolved_at(),
  public.update_anniversary_archives_updated_at(),
  public.update_ca_updated_at(),
  public.update_deliveries_updated_at(),
  public.update_updated_at_column(),
  public.get_next_receipt_number(integer)
from public, anon, authenticated;
grant execute on function public.get_next_receipt_number(integer) to service_role;

revoke execute on function public.is_admin(), public.normalize_order_phone(text) from public, anon;
grant execute on function public.is_admin(), public.normalize_order_phone(text) to authenticated, service_role;

-- 4. Table grants ----------------------------------------------------------------

revoke all on table
  public.push_devices, public.rehearsal_sync_logs, public.donations,
  public.donors, public.donation_receipt_seq, public.ops_alerts,
  public.drive_sync_runs, public.drive_index_nodes, public.notifications,
  public.bug_reports, public.bug_messages, public.cas, public.deliveries,
  public.delivery_recipients
from anon;

-- No policy for authenticated: written and read by the service role and
-- SECURITY DEFINER functions only.
revoke all on table
  public.push_devices, public.rehearsal_sync_logs, public.donations,
  public.donors, public.donation_receipt_seq
from authenticated;

-- Read-only for authenticated (SELECT policies only).
revoke insert, update, delete, truncate, references, trigger on table
  public.ops_alerts, public.drive_sync_runs, public.drive_index_nodes
from authenticated;

-- INSERT, SELECT and UPDATE policies, no DELETE policy.
revoke delete, truncate, references, trigger on table public.bug_reports
from authenticated;

revoke truncate, references, trigger on table
  public.notifications, public.bug_messages, public.cas, public.deliveries,
  public.delivery_recipients
from authenticated;

-- 5. Bucket limits ---------------------------------------------------------------

update storage.buckets
   set file_size_limit = 20971520, -- 20 MB
       allowed_mime_types = array[
         'application/pdf',
         'application/msword',
         'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
       ]
 where id = 'ca-documents';

update storage.buckets
   set file_size_limit = 5242880, -- 5 MB
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
 where id = 'profile-pictures';

-- 6. Bug reports per author --------------------------------------------------------

create or replace function public.bug_reports_daily_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*)
      from public.bug_reports r
     where r.reported_by = new.reported_by
       and r.created_at > now() - interval '24 hours'
  ) >= 20 then
    raise exception 'At most 20 reports in 24 hours';
  end if;
  return new;
end;
$$;

revoke all on function public.bug_reports_daily_limit() from public, anon, authenticated;

drop trigger if exists bug_reports_daily_limit on public.bug_reports;
create trigger bug_reports_daily_limit
  before insert on public.bug_reports
  for each row execute function public.bug_reports_daily_limit();

-- Checks: stop (and undo everything) if the result is not as intended. -------------

DO $$
DECLARE
  _bad text;
BEGIN
  IF NOT has_function_privilege('anon', 'public.is_member()', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.is_member()', 'EXECUTE')
     OR has_function_privilege('public', 'public.is_member()', 'EXECUTE')
     OR NOT (SELECT prosecdef FROM pg_proc WHERE oid = 'public.is_member()'::regprocedure) THEN
    RAISE EXCEPTION 'is_member(): wrong definition or grants';
  END IF;

  SELECT string_agg(v.t || ' / ' || v.p, ', ') INTO _bad
    FROM (VALUES
      ('public', 'rehearsals', 'Signed-in users read rehearsals'),
      ('public', 'programs', 'Enable read access for all users'),
      ('public', 'groups', 'Enable read access for all users'),
      ('public', 'files', 'Authenticated users can read files'),
      ('public', 'folders', 'Authenticated users can read folders'),
      ('public', 'drive_folders', 'Allow authenticated read access to drive folders'),
      ('public', 'drive_index_nodes', 'Authenticated users read live drive index nodes'),
      ('public', 'site_documents', 'Site documents: read published'),
      ('public', 'event_documents', 'Event documents: read with the event'),
      ('public', 'member_groups', 'Member groups: read'),
      ('storage', 'objects', 'Authenticated users can read program files'),
      ('storage', 'objects', 'Authenticated users can view profile pictures'),
      ('storage', 'objects', 'Bug screenshots: members upload to their folder')
    ) AS v(s, t, p)
   WHERE NOT EXISTS (
     SELECT 1 FROM pg_policies x
      WHERE x.schemaname = v.s AND x.tablename = v.t AND x.policyname = v.p
        AND coalesce(x.qual, '') || coalesce(x.with_check, '') LIKE '%is_member()%'
   );
  IF _bad IS NOT NULL THEN
    RAISE EXCEPTION 'Policies without the member check: %', _bad;
  END IF;

  IF (SELECT prosrc FROM pg_proc WHERE oid = 'public.can_see_event(uuid)'::regprocedure) NOT LIKE '%is_member()%'
     OR (SELECT prosrc FROM pg_proc WHERE oid = 'public.register_push_device(text,text)'::regprocedure) NOT LIKE '%is_member()%' THEN
    RAISE EXCEPTION 'can_see_event() or register_push_device() lacks the member check';
  END IF;

  IF EXISTS (
    SELECT 1 FROM cron.job
    WHERE command LIKE '%''Bearer '' || (SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = ''anon_key'')%'
  ) OR EXISTS (
    SELECT 1 FROM cron.job
    WHERE jobname = 'purge-order-documents'
      AND command NOT LIKE '%public.edge_function_auth_headers() || jsonb_build_object(%'
  ) THEN
    RAISE EXCEPTION 'A cron job still sends the Vault anon_key as a Bearer token: check cron.job by hand';
  END IF;

  SELECT string_agg(p.oid::regprocedure::text, ', ') INTO _bad
    FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace
     AND (
       (p.prosecdef AND NOT EXISTS (
          SELECT 1 FROM unnest(p.proconfig) c
           WHERE c = 'search_path=""' OR c LIKE 'search_path=%pg_temp%'
        ))
       OR p.proname IN ('get_next_receipt_number', 'create_message_notification',
                        'create_status_update_notification', 'handle_updated_at',
                        'update_anniversary_archives_updated_at', 'update_ca_updated_at',
                        'update_deliveries_updated_at', 'update_updated_at_column')
          AND NOT EXISTS (SELECT 1 FROM unnest(p.proconfig) c WHERE c LIKE 'search_path=%')
       OR p.proname IN ('is_admin_or_superadmin', 'handle_new_bug_report',
                        'create_bug_message_notification', 'create_bug_status_notification')
     );
  IF _bad IS NOT NULL THEN
    RAISE EXCEPTION 'Functions not as intended (search_path or dropped): %', _bad;
  END IF;

  SELECT string_agg(f, ', ') INTO _bad
    FROM unnest(ARRAY[
      'public.create_message_notification()', 'public.create_status_update_notification()',
      'public.erase_reviewed_memory_email()', 'public.handle_new_user()',
      'public.handle_updated_at()', 'public.notify_push_notification()',
      'public.set_bug_report_resolved_at()', 'public.update_anniversary_archives_updated_at()',
      'public.update_ca_updated_at()', 'public.update_deliveries_updated_at()',
      'public.update_updated_at_column()', 'public.get_next_receipt_number(integer)',
      'public.bug_reports_daily_limit()'
    ]) f
   WHERE has_function_privilege('anon', f, 'EXECUTE')
      OR has_function_privilege('authenticated', f, 'EXECUTE');
  IF _bad IS NOT NULL
     OR has_function_privilege('anon', 'public.is_admin()', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.is_admin()', 'EXECUTE')
     OR NOT has_function_privilege('authenticated', 'public.normalize_order_phone(text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Function grants not as intended: %', coalesce(_bad, 'is_admin() or normalize_order_phone()');
  END IF;

  SELECT string_agg(t, ', ') INTO _bad
    FROM unnest(ARRAY[
      'public.push_devices', 'public.rehearsal_sync_logs', 'public.donations', 'public.donors',
      'public.donation_receipt_seq', 'public.ops_alerts', 'public.drive_sync_runs',
      'public.drive_index_nodes', 'public.notifications', 'public.bug_reports',
      'public.bug_messages', 'public.cas', 'public.deliveries', 'public.delivery_recipients'
    ]) t
   WHERE has_table_privilege('anon', t, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
      OR has_table_privilege('authenticated', t, 'TRUNCATE,REFERENCES,TRIGGER')
      OR (t IN ('public.push_devices', 'public.rehearsal_sync_logs', 'public.donations',
                'public.donors', 'public.donation_receipt_seq')
          AND has_table_privilege('authenticated', t, 'SELECT,INSERT,UPDATE,DELETE'));
  IF _bad IS NOT NULL THEN
    RAISE EXCEPTION 'Table grants not as intended: %', _bad;
  END IF;

  IF EXISTS (
    SELECT 1 FROM storage.buckets
     WHERE (id = 'ca-documents' AND file_size_limit IS DISTINCT FROM 20971520)
        OR (id = 'profile-pictures' AND file_size_limit IS DISTINCT FROM 5242880)
  ) THEN
    RAISE EXCEPTION 'Bucket limits not set';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
     WHERE tgname = 'bug_reports_daily_limit' AND tgrelid = 'public.bug_reports'::regclass
  ) THEN
    RAISE EXCEPTION 'bug_reports_daily_limit trigger missing';
  END IF;
END;
$$;

commit;
