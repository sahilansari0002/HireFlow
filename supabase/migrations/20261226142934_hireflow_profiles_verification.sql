-- V6: extended profiles, profile photos and manual employer verification.
-- Private buckets are declared in config.jsonc; no live configuration is changed here.
begin;
alter table public.hf_profiles
 add column education text not null default '' check (char_length(education)<=2000),
 add column experience text not null default '' check (char_length(experience)<=3000),
 add column certifications text not null default '' check (char_length(certifications)<=2000),
 add column achievements text not null default '' check (char_length(achievements)<=2000),
 add column linkedin_url text not null default '' check (char_length(linkedin_url)<=500 and (linkedin_url='' or linkedin_url ~ '^https?://[^[:space:]]+$')),
 add column github_url text not null default '' check (char_length(github_url)<=500 and (github_url='' or github_url ~ '^https?://[^[:space:]]+$')),
 add column portfolio_url text not null default '' check (char_length(portfolio_url)<=500 and (portfolio_url='' or portfolio_url ~ '^https?://[^[:space:]]+$')),
 add column designation text not null default '' check (char_length(designation)<=120),
 add column company_email text not null default '' check (char_length(company_email)<=254 and (company_email='' or company_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')),
 add column company_website text not null default '' check (char_length(company_website)<=500 and (company_website='' or company_website ~ '^https?://[^[:space:]]+$')),
 add column company_about text not null default '' check (char_length(company_about)<=2000);
grant update(education,experience,certifications,achievements,linkedin_url,github_url,portfolio_url,designation,company_email,company_website,company_about) on public.hf_profiles to authenticated;

-- Provision reviewers explicitly using the project owner's SQL console. No user
-- metadata or browser field can grant administrator rights. The list starts empty.
create table hf_private.hf_verification_admins (
 user_id uuid primary key references public.hf_profiles(id) on delete cascade
);
alter table hf_private.hf_verification_admins enable row level security;
revoke all on hf_private.hf_verification_admins from public,anon,authenticated;

create function hf_private.hf_is_verification_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from hf_private.hf_verification_admins where user_id=auth.uid())
$$;
revoke all on function hf_private.hf_is_verification_admin() from public,anon,authenticated;
grant execute on function hf_private.hf_is_verification_admin() to authenticated;
create function public.hf_is_verification_admin() returns boolean
language sql stable security invoker set search_path='' as $$
 select hf_private.hf_is_verification_admin()
$$;
revoke all on function public.hf_is_verification_admin() from public,anon,authenticated;
grant execute on function public.hf_is_verification_admin() to authenticated;

create table public.hf_recruiter_verifications (
 recruiter_id uuid primary key references public.hf_profiles(id) on delete cascade,
 request_id uuid not null unique,
 proof_path text not null,
 status text not null check(status in ('Pending','Verified','Rejected','Unverified')),
 full_name text not null, company text not null, designation text not null,
 company_email text not null default '', company_website text not null default '',
 linkedin_url text not null default '', company_about text not null,
 submitted_at timestamptz not null default now(),
 reviewed_at timestamptz, reviewer_id uuid references public.hf_profiles(id) on delete set null,
 review_reason text not null default '' check(char_length(review_reason)<=1000),
 check(proof_path=recruiter_id::text || '/' || request_id::text || '.jpg')
);
create index hf_verification_status_idx on public.hf_recruiter_verifications(status,submitted_at desc);
create index hf_verification_reviewer_idx on public.hf_recruiter_verifications(reviewer_id);
alter table public.hf_recruiter_verifications enable row level security;
revoke all on public.hf_recruiter_verifications from public,anon,authenticated;
grant select on public.hf_recruiter_verifications to authenticated;
create policy hf_verification_read on public.hf_recruiter_verifications for select to authenticated
 using (recruiter_id=(select auth.uid()) or (select hf_private.hf_is_verification_admin()));

-- Changing employer-identifying fields invalidates a pending or approved request.
-- Snapshots remain for review history; the old proof must not be used to re-verify.
create function hf_private.hf_invalidate_verification() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.role is distinct from new.role or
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
revoke all on function hf_private.hf_invalidate_verification() from public,anon,authenticated;
create trigger hf_profile_material_change after update on public.hf_profiles
 for each row execute function hf_private.hf_invalidate_verification();

-- A private, immutable upload is required before submitting. No client may set
-- the verification status directly. Reviewers cannot approve their own account.
create function hf_private.hf_submit_verification(p_request uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare p public.hf_profiles; object_path text; prior public.hf_recruiter_verifications;
begin
 if auth.uid() is null or p_request is null then raise exception 'Sign in required'; end if;
 select * into p from public.hf_profiles where id=auth.uid() for update;
 if not found or p.role<>'RECRUITER' then raise exception 'Recruiter account required'; end if;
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
revoke all on function hf_private.hf_submit_verification(uuid) from public,anon,authenticated;
grant execute on function hf_private.hf_submit_verification(uuid) to authenticated;
create function public.hf_submit_verification(p_request uuid) returns uuid
language sql security invoker set search_path='' as $$ select hf_private.hf_submit_verification(p_request) $$;
revoke all on function public.hf_submit_verification(uuid) from public,anon,authenticated;
grant execute on function public.hf_submit_verification(uuid) to authenticated;

create function hf_private.hf_review_verification(p_request uuid,p_decision text,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
declare reason text:=btrim(coalesce(p_reason,''));
begin
 if auth.uid() is null or not hf_private.hf_is_verification_admin() then raise exception 'Administrator access required'; end if;
 if p_decision not in ('Verified','Rejected') or p_decision is null then raise exception 'Invalid decision'; end if;
 if char_length(reason)>1000 or (p_decision='Rejected' and char_length(reason)<5) then raise exception 'Provide a short review reason'; end if;
 update public.hf_recruiter_verifications v set status=p_decision,review_reason=reason,reviewed_at=now(),reviewer_id=auth.uid()
 where v.request_id=p_request and v.status='Pending' and v.recruiter_id<>auth.uid()
 and (p_decision='Rejected' or exists(select 1 from storage.objects o where o.bucket_id='hireflow-verification' and o.name=v.proof_path));
 if not found then raise exception 'Request is unavailable or cannot be self-reviewed'; end if;
end; $$;
revoke all on function hf_private.hf_review_verification(uuid,text,text) from public,anon,authenticated;
grant execute on function hf_private.hf_review_verification(uuid,text,text) to authenticated;
create function public.hf_review_verification(p_request uuid,p_decision text,p_reason text) returns void
language sql security invoker set search_path='' as $$ select hf_private.hf_review_verification(p_request,p_decision,p_reason) $$;
revoke all on function public.hf_review_verification(uuid,text,text) from public,anon,authenticated;
grant execute on function public.hf_review_verification(uuid,text,text) to authenticated;

-- Recruiter can withdraw a pending request and then delete its proof.
create function hf_private.hf_cancel_verification(p_request uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 update public.hf_recruiter_verifications set status='Unverified',review_reason='Verification withdrawn by recruiter.',reviewed_at=now(),reviewer_id=null
 where request_id=p_request and recruiter_id=auth.uid() and status='Pending';
 if not found then raise exception 'Pending request is unavailable'; end if;
end; $$;
revoke all on function hf_private.hf_cancel_verification(uuid) from public,anon,authenticated;
grant execute on function hf_private.hf_cancel_verification(uuid) to authenticated;
create function public.hf_cancel_verification(p_request uuid) returns void
language sql security invoker set search_path='' as $$ select hf_private.hf_cancel_verification(p_request) $$;
revoke all on function public.hf_cancel_verification(uuid) from public,anon,authenticated;
grant execute on function public.hf_cancel_verification(uuid) to authenticated;

-- Expose only a verified-job boolean signal, never verification records or PII
-- to applicants. Respect the existing job visibility rules, and the company
-- snapshot so an old listing for a different employer cannot inherit a badge.
create function hf_private.hf_verified_jobs() returns setof bigint
language sql stable security definer set search_path='' as $$
 select j.id from public.hf_jobs j join public.hf_recruiter_verifications v on v.recruiter_id=j.owner_id
 where auth.uid() is not null and v.status='Verified' and j.company=v.company
   and ((hf_private.hf_is_recruiter() and j.owner_id=auth.uid())
     or (not hf_private.hf_is_recruiter() and (j.status='Published' or hf_private.hf_has_application(j.id))))
$$;
revoke all on function hf_private.hf_verified_jobs() from public,anon,authenticated;
grant execute on function hf_private.hf_verified_jobs() to authenticated;
create function public.hf_verified_jobs() returns setof bigint
language sql stable security invoker set search_path='' as $$ select * from hf_private.hf_verified_jobs() $$;
revoke all on function public.hf_verified_jobs() from public,anon,authenticated;
grant execute on function public.hf_verified_jobs() to authenticated;

-- Own profile photo only. No profile-wide/public bucket listing.
create policy hf_avatar_read on storage.objects for select to authenticated
 using(bucket_id='hireflow-avatars' and name=(select auth.uid())::text || '/avatar.jpg');
create policy hf_avatar_insert on storage.objects for insert to authenticated
 with check(bucket_id='hireflow-avatars' and name=(select auth.uid())::text || '/avatar.jpg');
create policy hf_avatar_update on storage.objects for update to authenticated
 using(bucket_id='hireflow-avatars' and name=(select auth.uid())::text || '/avatar.jpg')
 with check(bucket_id='hireflow-avatars' and name=(select auth.uid())::text || '/avatar.jpg');
create policy hf_avatar_delete on storage.objects for delete to authenticated
 using(bucket_id='hireflow-avatars' and name=(select auth.uid())::text || '/avatar.jpg');

-- Proofs are immutable unique files and not public. Admin access is limited to
-- currently pending requests. Owner can delete after review or invalidation.
create policy hf_proof_read on storage.objects for select to authenticated using(
 bucket_id='hireflow-verification' and (
  split_part(name,'/',1)=(select auth.uid())::text
  or ((select hf_private.hf_is_verification_admin()) and exists(
   select 1 from public.hf_recruiter_verifications v where v.proof_path=storage.objects.name and v.status='Pending'))
 ));
create policy hf_proof_insert on storage.objects for insert to authenticated with check(
 bucket_id='hireflow-verification' and (select hf_private.hf_is_recruiter())
 and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}[.]jpg$')
);
create policy hf_proof_delete on storage.objects for delete to authenticated using(
 bucket_id='hireflow-verification' and split_part(name,'/',1)=(select auth.uid())::text
 and not exists(select 1 from public.hf_recruiter_verifications v where v.proof_path=storage.objects.name and v.status='Pending')
);
commit;
