-- V8: candidate-owned personal external job tracker, separate from HireFlow applications.
create table public.hf_external_jobs (
  id uuid primary key default gen_random_uuid(),
  candidate_id uuid not null default auth.uid() references public.hf_profiles(id) on delete cascade,
  source text not null check(source in ('Himalayas','LinkedIn')),
  external_ref text not null check(char_length(external_ref) between 1 and 500),
  title text not null check(char_length(trim(title)) between 1 and 180),
  company text not null default '' check(char_length(company)<=160),
  application_url text not null check(char_length(application_url) between 1 and 900),
  expires_at timestamptz,
  status text not null default 'Saved' check(status in ('Saved','Applied','Interview','Offer','Rejected','Withdrawn')),
  created_at timestamptz not null default now(),
  unique(candidate_id,source,external_ref),
  constraint hf_external_source_link check (
    (source='Himalayas' and external_ref ~ '^https://himalayas[.]app/companies/[a-zA-Z0-9_-]+/jobs/[a-zA-Z0-9_-]+$'
      and application_url ~ '^https://himalayas[.]app/companies/[a-zA-Z0-9_-]+/jobs/[a-zA-Z0-9_-]+([?][^[:space:]#]*)?$'
      and split_part(application_url,'?',1)=external_ref and expires_at is not null)
    or (source='LinkedIn' and external_ref ~ '^[0-9]+$'
      and application_url='https://www.linkedin.com/jobs/view/'||external_ref||'/' and expires_at is null)
  )
);
alter table public.hf_external_jobs enable row level security;
revoke all on public.hf_external_jobs from public,anon,authenticated;
grant select,delete on public.hf_external_jobs to authenticated;
grant insert(source,external_ref,title,company,application_url,expires_at) on public.hf_external_jobs to authenticated;
grant update(status) on public.hf_external_jobs to authenticated;
create policy hf_external_jobs_read on public.hf_external_jobs for select to authenticated using(
  candidate_id=(select auth.uid()) and exists(select 1 from public.hf_profiles p where p.id=(select auth.uid()) and p.role='CANDIDATE' and not p.recruiter_requested));
create policy hf_external_jobs_insert on public.hf_external_jobs for insert to authenticated with check(
  candidate_id=(select auth.uid()) and exists(select 1 from public.hf_profiles p where p.id=(select auth.uid()) and p.role='CANDIDATE' and not p.recruiter_requested)
  and (source='LinkedIn' or expires_at>now()));
create policy hf_external_jobs_update on public.hf_external_jobs for update to authenticated using(
  candidate_id=(select auth.uid()) and exists(select 1 from public.hf_profiles p where p.id=(select auth.uid()) and p.role='CANDIDATE' and not p.recruiter_requested))
  with check(candidate_id=(select auth.uid()) and exists(select 1 from public.hf_profiles p where p.id=(select auth.uid()) and p.role='CANDIDATE' and not p.recruiter_requested));
create policy hf_external_jobs_delete on public.hf_external_jobs for delete to authenticated using(
  candidate_id=(select auth.uid()) and exists(select 1 from public.hf_profiles p where p.id=(select auth.uid()) and p.role='CANDIDATE' and not p.recruiter_requested));
-- Personal state only. No recruiter access, no public data, no publication of external job listings.
