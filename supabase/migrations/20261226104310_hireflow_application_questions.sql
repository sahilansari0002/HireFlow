-- Add candidate-provided application answers without changing existing records.
-- Existing applications are kept and their empty answers are shown as Not provided.
begin;
alter table public.hf_applications
  add column why_hire text not null default '' check (char_length(why_hire) <= 2000),
  add column experience_summary text not null default '' check (char_length(experience_summary) <= 2000),
  add column availability text not null default '' check (availability in ('','Immediately','Within 15 days','Within 30 days','Within 60 days','More than 60 days')),
  add column salary_expectation text not null default '' check (char_length(salary_expectation) <= 120),
  add column portfolio_url text not null default '' check (char_length(portfolio_url) <= 500 and (portfolio_url='' or portfolio_url ~ '^https?://[^[:space:]]+$'));

-- RLS and the existing application table SELECT grant continue to restrict all answers
-- to their applicant and their owning recruiter. No direct update grant is added.
-- Reuse the existing authorization-checked apply function and audit history;
-- application insertion and answers are one atomic transaction.
create function hf_private.hf_apply_with_details(
 p_job bigint, p_why text, p_experience text, p_availability text,
 p_salary text, p_portfolio text
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
 new_id bigint;
 why text := btrim(coalesce(p_why,''));
 experience text := btrim(coalesce(p_experience,''));
 available text := btrim(coalesce(p_availability,''));
 salary text := btrim(coalesce(p_salary,''));
 portfolio text := btrim(coalesce(p_portfolio,''));
begin
 if auth.uid() is null then raise exception 'Sign in required'; end if;
 if char_length(why) not between 10 and 2000 then raise exception 'Explain why you are a good fit (10–2000 characters)'; end if;
 if char_length(experience) not between 10 and 2000 then raise exception 'Describe your relevant experience (10–2000 characters)'; end if;
 if available not in ('Immediately','Within 15 days','Within 30 days','Within 60 days','More than 60 days') then raise exception 'Select your availability'; end if;
 if char_length(salary)>120 then raise exception 'Salary expectation is too long'; end if;
 if char_length(portfolio)>500 or (portfolio<>'' and portfolio !~ '^https?://[^[:space:]]+$') then raise exception 'Enter a valid website URL'; end if;
 new_id := hf_private.hf_apply(p_job);
 update public.hf_applications
 set why_hire=why, experience_summary=experience, availability=available,
     salary_expectation=salary, portfolio_url=portfolio
 where id=new_id and candidate_id=auth.uid();
 if not found then raise exception 'Application could not be saved'; end if;
 return new_id;
end; $$;
revoke all on function hf_private.hf_apply_with_details(bigint,text,text,text,text,text) from public,anon,authenticated;
grant execute on function hf_private.hf_apply_with_details(bigint,text,text,text,text,text) to authenticated;

create function public.hf_apply_with_details(
 p_job bigint, p_why text, p_experience text, p_availability text,
 p_salary text, p_portfolio text
) returns bigint language sql security invoker set search_path = '' as $$
 select hf_private.hf_apply_with_details(p_job,p_why,p_experience,p_availability,p_salary,p_portfolio)
$$;
revoke all on function public.hf_apply_with_details(bigint,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.hf_apply_with_details(bigint,text,text,text,text,text) to authenticated;
commit;
