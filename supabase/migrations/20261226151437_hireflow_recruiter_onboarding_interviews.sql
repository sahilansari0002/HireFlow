-- V7: recruiter registration intent never grants permission; reviewer approval
-- makes the initial role promotion. Existing accounts retain their roles.
begin;
alter table public.hf_profiles add column recruiter_requested boolean not null default false;
-- Existing column-scoped update grant intentionally excludes recruiter_requested and role.
create or replace function hf_private.hf_on_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.hf_profiles(id,email,name,recruiter_requested)
  values (new.id,coalesce(new.email,''),left(coalesce(nullif(btrim(new.raw_user_meta_data->>'name'),''),nullif(split_part(coalesce(new.email,''),'@',1),''),'Candidate'),120),coalesce(new.raw_user_meta_data->>'account_type'='recruiter',false))
  on conflict(id) do nothing;
  return new;
end; $$;
create or replace function hf_private.hf_apply(p_job bigint) returns bigint
language plpgsql security definer set search_path = '' as $$
declare p public.hf_profiles; j public.hf_jobs; new_id bigint;
begin
  select * into p from public.hf_profiles where id=auth.uid() and role='CANDIDATE' and not recruiter_requested;
  if not found then raise exception 'Candidate account required'; end if;
  select * into j from public.hf_jobs where id=p_job and status='Published' for update;
  if not found then raise exception 'Job is not accepting applications'; end if;
  insert into public.hf_applications(job_id,candidate_id,candidate_name,candidate_email)
  values(j.id,p.id,p.name,p.email) returning id into new_id;
  insert into public.hf_stage_history(application_id,actor_id,to_stage) values(new_id,p.id,'Applied');
  return new_id;
exception when unique_violation then raise exception 'You have already applied for this job';
end; $$;
create or replace function hf_private.hf_invalidate_verification() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if (old.role is distinct from new.role and not (old.role='CANDIDATE' and new.role='RECRUITER' and new.recruiter_requested and exists(select 1 from public.hf_recruiter_verifications v where v.recruiter_id=new.id and v.status='Verified'))) or
    (old.name,old.company,old.designation,old.company_email,old.company_website,old.linkedin_url,old.company_about)
    is distinct from
    (new.name,new.company,new.designation,new.company_email,new.company_website,new.linkedin_url,new.company_about)
 then
  update public.hf_recruiter_verifications
   set status='Unverified',review_reason='Profile details changed. Submit a new verification request.',reviewed_at=now(),reviewer_id=null
   where recruiter_id=new.id and status in ('Pending','Verified');
 end if;
 return new;
end; $$;
create or replace function hf_private.hf_submit_verification(p_request uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare p public.hf_profiles; object_path text; prior public.hf_recruiter_verifications;
begin
 if auth.uid() is null or p_request is null then raise exception 'Sign in required'; end if;
 select * into p from public.hf_profiles where id=auth.uid() for update;
 if not found or not (p.role='RECRUITER' or p.recruiter_requested) then raise exception 'Recruiter account required'; end if;
 if not exists(select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null) then raise exception 'Confirm your account email first'; end if;
 if char_length(btrim(p.company)) not between 2 and 120 or char_length(btrim(p.designation))<2 or char_length(btrim(p.company_about))<10
 then raise exception 'Save your company, designation and about-company details first'; end if;
 select * into prior from public.hf_recruiter_verifications where recruiter_id=p.id for update;
 if found and prior.status in ('Pending','Verified') then raise exception 'An active verification already exists'; end if;
 if found and prior.request_id=p_request then raise exception 'Upload a new employee ID for each request'; end if;
 object_path:=p.id::text || '/' || p_request::text || '.jpg';
 if not exists(select 1 from storage.objects where bucket_id='hireflow-verification' and name=object_path)
 then raise exception 'Upload a redacted company-issued employee ID first'; end if;
 insert into public.hf_recruiter_verifications(recruiter_id,request_id,proof_path,status,full_name,company,designation,company_email,company_website,linkedin_url,company_about)
 values(p.id,p_request,object_path,'Pending',p.name,p.company,p.designation,p.company_email,p.company_website,p.linkedin_url,p.company_about)
 on conflict(recruiter_id) do update set request_id=excluded.request_id,proof_path=excluded.proof_path,status='Pending',
 full_name=excluded.full_name,company=excluded.company,designation=excluded.designation,company_email=excluded.company_email,
 company_website=excluded.company_website,linkedin_url=excluded.linkedin_url,company_about=excluded.company_about,
 submitted_at=now(),reviewed_at=null,reviewer_id=null,review_reason='';
 return p_request;
end; $$;
create or replace function hf_private.hf_review_verification(p_request uuid,p_decision text,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare reason text:=btrim(coalesce(p_reason,'')); target_id uuid; p public.hf_profiles;
begin
 if auth.uid() is null or not hf_private.hf_is_verification_admin() then raise exception 'Administrator access required'; end if;
 if p_decision not in ('Verified','Rejected') or p_decision is null then raise exception 'Invalid decision'; end if;
 if char_length(reason)>1000 or (p_decision='Rejected' and char_length(reason)<5) then raise exception 'Provide a short review reason'; end if;
 select recruiter_id into target_id from public.hf_recruiter_verifications where request_id=p_request;
 if target_id is null or target_id=auth.uid() then raise exception 'Request is unavailable or cannot be self-reviewed'; end if;
 -- Lock profile before request, matching submission and profile edits.
 select * into p from public.hf_profiles where id=target_id for update;
 if not found or not (p.role='RECRUITER' or p.recruiter_requested) then raise exception 'Request is unavailable'; end if;
 if p_decision='Verified' and not exists(select 1 from auth.users u where u.id=p.id and u.email_confirmed_at is not null) then raise exception 'Recruiter must confirm their sign-in email'; end if;
 update public.hf_recruiter_verifications v set status=p_decision,review_reason=reason,reviewed_at=now(),reviewer_id=auth.uid()
 where v.request_id=p_request and v.status='Pending' and v.recruiter_id<>auth.uid()
 and (p_decision='Rejected' or exists(select 1 from storage.objects o where o.bucket_id='hireflow-verification' and o.name=v.proof_path));
 if not found then raise exception 'Request is unavailable or cannot be self-reviewed'; end if;
 -- The row is already Verified. The profile trigger preserves that decision
 -- only on this narrowly scoped Candidate -> Recruiter promotion.
 if p_decision='Verified' and p.role='CANDIDATE' and p.recruiter_requested then
  update public.hf_profiles set role='RECRUITER' where id=p.id;
 end if;
end; $$;
-- A pending recruiter may upload only their own immutable verification proof.
create function hf_private.hf_can_request_recruiter_verification() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.hf_profiles p join auth.users u on u.id=p.id
 where p.id=auth.uid() and u.email_confirmed_at is not null and (p.role='RECRUITER' or p.recruiter_requested))
$$;
revoke all on function hf_private.hf_can_request_recruiter_verification() from public,anon,authenticated;
grant execute on function hf_private.hf_can_request_recruiter_verification() to authenticated;
alter policy hf_proof_insert on storage.objects with check(
 bucket_id='hireflow-verification' and (select hf_private.hf_can_request_recruiter_verification())
 and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]jpg$'));
-- Keep new recruiter job publishing linked to current verification. Existing
-- owner-provisioned recruiter accounts (recruiter_requested=false) are unchanged.
create function hf_private.hf_recruiter_can_publish(p_company text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.hf_profiles p where p.id=auth.uid() and p.role='RECRUITER' and
 (not p.recruiter_requested or exists(select 1 from public.hf_recruiter_verifications v where v.recruiter_id=p.id and v.status='Verified' and v.company=p.company and p.company=p_company)))
$$;
revoke all on function hf_private.hf_recruiter_can_publish(text) from public,anon,authenticated;
grant execute on function hf_private.hf_recruiter_can_publish(text) to authenticated;
alter policy hf_jobs_create on public.hf_jobs with check(
 (select hf_private.hf_is_recruiter()) and owner_id=(select auth.uid()) and
 (status<>'Published' or (select hf_private.hf_recruiter_can_publish(company))));
alter policy hf_jobs_update on public.hf_jobs with check(
 (select hf_private.hf_is_recruiter()) and owner_id=(select auth.uid()) and
 (status<>'Published' or (select hf_private.hf_recruiter_can_publish(company))));

-- Older interviews retain their current timestamps, statuses and links.
alter table public.hf_interviews
 add column duration_minutes integer not null default 30 check(duration_minutes between 15 and 180),
 add column timezone text not null default 'UTC' check(char_length(timezone) between 1 and 100),
 add column round_number integer not null default 1 check(round_number between 1 and 20),
 add column mode text not null default 'Unspecified' check(mode in ('Online','Offline','Telephonic','Unspecified')),
 add column platform text not null default '' check(char_length(platform)<=120),
 add column panel text not null default '' check(char_length(panel)<=500),
 add column location text not null default '' check(char_length(location)<=500),
 add column instructions text not null default '' check(char_length(instructions)<=2000),
 add column updated_at timestamptz not null default now();
-- The previous unique constraint prevented reusing cancelled slots, and did not
-- detect overlaps. Duration-aware guarded RPCs serialize both participants.
alter table public.hf_interviews drop constraint hf_interviews_recruiter_id_scheduled_at_key;
create index hf_interview_active_recruiter_idx on public.hf_interviews(recruiter_id,scheduled_at) where status='Scheduled';
create index hf_interview_active_candidate_idx on public.hf_interviews(candidate_id,scheduled_at) where status='Scheduled';

-- Recruiter-only notes are deliberately separated from candidate-visible
-- interview rows and not published to Realtime.
create table public.hf_interview_feedback (
 interview_id bigint primary key references public.hf_interviews(id) on delete cascade,
 reviewer_id uuid not null references public.hf_profiles(id) on delete cascade,
 outcome text not null default 'Pending' check(outcome in ('Pending','Passed','Not selected','Follow-up')),
 notes text not null default '' check(char_length(notes)<=3000),
 updated_at timestamptz not null default now()
);
create index hf_interview_feedback_reviewer_idx on public.hf_interview_feedback(reviewer_id);
alter table public.hf_interview_feedback enable row level security;
revoke all on public.hf_interview_feedback from public,anon,authenticated;
grant select on public.hf_interview_feedback to authenticated;
create policy hf_interview_feedback_read on public.hf_interview_feedback for select to authenticated
 using(reviewer_id=(select auth.uid()) and (select hf_private.hf_is_recruiter()));

-- New schedule/reschedule entrypoint. The old RPC delegates here to ensure the
-- old frontend cannot bypass conflict validation during database-first rollout.
create function hf_private.hf_save_interview(p_application bigint,p_interview bigint,p_details jsonb) returns bigint
language plpgsql security definer set search_path='' as $$
declare a public.hf_applications; i public.hf_interviews; new_id bigint;
 start_time timestamptz; duration integer; zone text; round_no integer; interview_type text;
 interview_mode text; meeting_platform text; people text; place text; prep text; meeting_link text;
begin
 if auth.uid() is null or not hf_private.hf_is_recruiter() then raise exception 'Recruiter account required'; end if;
 if jsonb_typeof(p_details) is distinct from 'object' then raise exception 'Interview details required'; end if;
 if p_interview is not null then
  -- Identify the application without locking the interview yet, so lock order
  -- remains application -> participants -> interview for schedule/reschedule.
  select * into i from public.hf_interviews where id=p_interview and recruiter_id=auth.uid();
  if not found then raise exception 'Interview unavailable'; end if;
  p_application:=i.application_id;
 end if;
 select * into a from public.hf_applications where id=p_application for update;
 if not found or not hf_private.hf_owns_job(a.job_id) then raise exception 'Application is unavailable'; end if;
 if a.stage not in ('Shortlisted','Interview') then raise exception 'Shortlist the candidate before scheduling'; end if;
 -- Deterministic participant lock order prevents overlapping schedules for
 -- the recruiter or candidate, including across different job owners.
 perform id from public.hf_profiles where id in (auth.uid(),a.candidate_id) order by id for update;
 if p_interview is not null then
  select * into i from public.hf_interviews where id=p_interview and recruiter_id=auth.uid() and status='Scheduled' for update;
  if not found then raise exception 'Only scheduled interviews can be rescheduled'; end if;
 end if;
 if coalesce(p_details->>'date','') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$' then raise exception 'Choose an interview date with timezone offset'; end if;
 start_time:=(p_details->>'date')::timestamptz;
 duration:=coalesce((p_details->>'durationMinutes')::integer,30);
 zone:=coalesce(nullif(p_details->>'timezone',''),'UTC');
 round_no:=coalesce((p_details->>'roundNumber')::integer,1);
 interview_type:=btrim(coalesce(p_details->>'type',''));
 interview_mode:=coalesce(nullif(p_details->>'mode',''),'Unspecified');
 meeting_platform:=btrim(coalesce(p_details->>'platform',''));
 people:=btrim(coalesce(p_details->>'panel',''));
 place:=btrim(coalesce(p_details->>'location',''));
 prep:=btrim(coalesce(p_details->>'instructions',''));
 meeting_link:=btrim(coalesce(p_details->>'link',''));
 if start_time<=now() or not isfinite(start_time) then raise exception 'Choose a future interview time'; end if;
 if duration not between 15 and 180 or round_no not between 1 and 20 then raise exception 'Invalid interview duration or round'; end if;
 if char_length(zone)>100 or not exists(select 1 from pg_catalog.pg_timezone_names where name=zone) then raise exception 'Invalid interview timezone'; end if;
 if char_length(interview_type) not between 1 and 100 or interview_mode not in ('Online','Offline','Telephonic','Unspecified') then raise exception 'Invalid interview type or mode'; end if;
 if char_length(meeting_platform)>120 or char_length(people)>500 or char_length(place)>500 or char_length(prep)>2000 then raise exception 'Interview details are too long'; end if;
 if interview_mode='Offline' and place='' then raise exception 'Enter an interview location'; end if;
 if char_length(meeting_link)>500 or (meeting_link<>'' and meeting_link !~ '^https?://[^[:space:]@]+[^[:space:]]*$') then raise exception 'Enter a valid meeting URL'; end if;
 if exists(select 1 from public.hf_interviews x where x.status='Scheduled' and (x.recruiter_id=auth.uid() or x.candidate_id=a.candidate_id)
  and (p_interview is null or x.id<>p_interview)
  and x.scheduled_at < start_time+make_interval(mins=>duration)
  and start_time < x.scheduled_at+make_interval(mins=>x.duration_minutes))
 then raise exception 'An interview participant already has a conflicting schedule. Choose another time.'; end if;
 if p_interview is null then
  insert into public.hf_interviews(application_id,job_id,candidate_id,candidate_name,recruiter_id,scheduled_at,type,link,duration_minutes,timezone,round_number,mode,platform,panel,location,instructions)
   values(a.id,a.job_id,a.candidate_id,a.candidate_name,auth.uid(),start_time,interview_type,meeting_link,duration,zone,round_no,interview_mode,meeting_platform,people,place,prep) returning id into new_id;
  if a.stage='Shortlisted' then perform hf_private.hf_move(a.id,'Interview'); end if;
 else
  update public.hf_interviews set scheduled_at=start_time,type=interview_type,link=meeting_link,duration_minutes=duration,timezone=zone,round_number=round_no,
   mode=interview_mode,platform=meeting_platform,panel=people,location=place,instructions=prep,updated_at=now() where id=p_interview returning id into new_id;
 end if;
 return new_id;
end; $$;
revoke all on function hf_private.hf_save_interview(bigint,bigint,jsonb) from public,anon,authenticated;
grant execute on function hf_private.hf_save_interview(bigint,bigint,jsonb) to authenticated;
create function public.hf_save_interview(p_application bigint,p_interview bigint,p_details jsonb) returns bigint
language sql security invoker set search_path='' as $$ select hf_private.hf_save_interview(p_application,p_interview,p_details) $$;
revoke all on function public.hf_save_interview(bigint,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.hf_save_interview(bigint,bigint,jsonb) to authenticated;

create or replace function hf_private.hf_schedule(p_application bigint,p_date timestamptz,p_type text,p_link text default '') returns bigint
language sql security definer set search_path='' as $$
 select hf_private.hf_save_interview(p_application,null,jsonb_build_object('date',to_char(p_date at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),'type',p_type,'link',p_link,'mode','Unspecified'))
$$;

create function hf_private.hf_interview_status(p_interview bigint,p_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not hf_private.hf_is_recruiter() then raise exception 'Recruiter account required'; end if;
 if p_status is null or p_status not in ('Cancelled','Completed') then raise exception 'Invalid interview status'; end if;
 update public.hf_interviews set status=p_status,updated_at=now() where id=p_interview and recruiter_id=auth.uid()
 and status='Scheduled' and (p_status='Cancelled' or scheduled_at<=now());
 if not found then raise exception 'Only scheduled interviews can be cancelled or completed after their start'; end if;
end; $$;
revoke all on function hf_private.hf_interview_status(bigint,text) from public,anon,authenticated;
grant execute on function hf_private.hf_interview_status(bigint,text) to authenticated;
create function public.hf_interview_status(p_interview bigint,p_status text) returns void
language sql security invoker set search_path='' as $$ select hf_private.hf_interview_status(p_interview,p_status) $$;
revoke all on function public.hf_interview_status(bigint,text) from public,anon,authenticated;
grant execute on function public.hf_interview_status(bigint,text) to authenticated;

create function hf_private.hf_save_interview_feedback(p_interview bigint,p_outcome text,p_notes text) returns void
language plpgsql security definer set search_path='' as $$
declare notes_text text:=btrim(coalesce(p_notes,''));
begin
 if auth.uid() is null or not hf_private.hf_is_recruiter() then raise exception 'Recruiter account required'; end if;
 if p_outcome is null or p_outcome not in ('Pending','Passed','Not selected','Follow-up') or char_length(notes_text)>3000 then raise exception 'Invalid interview feedback'; end if;
 if not exists(select 1 from public.hf_interviews where id=p_interview and recruiter_id=auth.uid() and status='Completed') then raise exception 'Complete your own interview before recording feedback'; end if;
 insert into public.hf_interview_feedback(interview_id,reviewer_id,outcome,notes) values(p_interview,auth.uid(),p_outcome,notes_text)
 on conflict(interview_id) do update set outcome=excluded.outcome,notes=excluded.notes,updated_at=now();
end; $$;
revoke all on function hf_private.hf_save_interview_feedback(bigint,text,text) from public,anon,authenticated;
grant execute on function hf_private.hf_save_interview_feedback(bigint,text,text) to authenticated;
create function public.hf_save_interview_feedback(p_interview bigint,p_outcome text,p_notes text) returns void
language sql security invoker set search_path='' as $$ select hf_private.hf_save_interview_feedback(p_interview,p_outcome,p_notes) $$;
revoke all on function public.hf_save_interview_feedback(bigint,text,text) from public,anon,authenticated;
grant execute on function public.hf_save_interview_feedback(bigint,text,text) to authenticated;
-- On terminal application stages, future/scheduled rounds are no longer active.
create function hf_private.hf_close_interviews() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.stage in ('Hired','Rejected','Withdrawn') and old.stage<>new.stage then
  update public.hf_interviews set status='Cancelled',updated_at=now() where application_id=new.id and status='Scheduled';
 end if;
 return new;
end; $$;
revoke all on function hf_private.hf_close_interviews() from public,anon,authenticated;
create trigger hf_application_close_interviews after update of stage on public.hf_applications
 for each row execute function hf_private.hf_close_interviews();
commit;
