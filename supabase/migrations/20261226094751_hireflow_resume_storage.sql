-- The private hireflow-resumes bucket is declared in supabase/config.jsonc.
-- No existing tables, profiles or applications are modified.
-- Files are scoped to an existing application:
--   <candidate UUID>/<application ID>/resume.pdf
-- Reuse hf_applications RLS (candidate owns the application, or recruiter owns its job).
begin;

create policy hf_resume_read on storage.objects
for select to authenticated using (
  bucket_id = 'hireflow-resumes' and
  exists (
    select 1 from public.hf_applications a
    where storage.objects.name = a.candidate_id::text || '/' || a.id::text || '/resume.pdf'
      and (
        a.candidate_id = (select auth.uid()) or
        (a.stage <> 'Withdrawn' and hf_private.hf_owns_job(a.job_id))
      )
  )
);

create policy hf_resume_upload on storage.objects
for insert to authenticated with check (
  bucket_id = 'hireflow-resumes' and
  exists (
    select 1 from public.hf_applications a
    where a.candidate_id = (select auth.uid())
      and not (select hf_private.hf_is_recruiter())
      and a.stage not in ('Hired','Rejected','Withdrawn')
      and storage.objects.name = a.candidate_id::text || '/' || a.id::text || '/resume.pdf'
  )
);

create policy hf_resume_replace on storage.objects
for update to authenticated using (
  bucket_id = 'hireflow-resumes' and
  exists (
    select 1 from public.hf_applications a
    where a.candidate_id = (select auth.uid())
      and not (select hf_private.hf_is_recruiter())
      and a.stage not in ('Hired','Rejected','Withdrawn')
      and storage.objects.name = a.candidate_id::text || '/' || a.id::text || '/resume.pdf'
  )
) with check (
  bucket_id = 'hireflow-resumes' and
  exists (
    select 1 from public.hf_applications a
    where a.candidate_id = (select auth.uid())
      and not (select hf_private.hf_is_recruiter())
      and a.stage not in ('Hired','Rejected','Withdrawn')
      and storage.objects.name = a.candidate_id::text || '/' || a.id::text || '/resume.pdf'
  )
);

-- Candidates can remove their own resume even after a terminal transition.
create policy hf_resume_delete on storage.objects
for delete to authenticated using (
  bucket_id = 'hireflow-resumes' and
  exists (
    select 1 from public.hf_applications a
    where a.candidate_id = (select auth.uid())
      and storage.objects.name = a.candidate_id::text || '/' || a.id::text || '/resume.pdf'
  )
);
commit;
