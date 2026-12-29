import {domains,catalogueTarget,catalogueCountries} from '../supabase/functions/hireflow-job-discovery/catalogue.js';
import {validRemoteListing,disclosedSalary} from './remote-resume-match.js';
export {domains,catalogueTarget,catalogueCountries};
// The view trusts neither provider HTML nor arbitrary links; only validated
// canonical public listing records pass to cards, save or matching.
export function catalogueJobs(payload,now=Date.now()){
 if(!Array.isArray(payload?.groups))return [];
 const seen=new Set(),rows=[];
 for(const domain of domains){
  const group=payload.groups.find(g=>g?.id===domain.id);
  if(!Array.isArray(group?.jobs))continue;
  for(const job of group.jobs){
   if(rows.length>=catalogueTarget||!validRemoteListing(job,now)||seen.has(job.guid))continue;
   if(!['locations','seniority','categories','timezones'].every(k=>Array.isArray(job[k])))continue;
   seen.add(job.guid);rows.push({...job,domain:domain.id});
  }
 }
 return rows;
}
export function filterCatalogue(jobs,{domain='',keyword='',seniority='',employment='',salaryOnly=false,sort='domain',now=Date.now()}={}){
 const search=keyword.trim().toLowerCase();
 const result=jobs.filter(job=>validRemoteListing(job,now)&&(!domain||job.domain===domain)&&(!seniority||job.seniority.includes(seniority))&&(!employment||job.employment===employment)&&(!salaryOnly||disclosedSalary(job))&&(!search||[job.title,job.company,...job.categories,...job.seniority,job.employment,job.excerpt].join(' ').toLowerCase().includes(search)));
 if(sort==='recent')result.sort((a,b)=>(Date.parse(b.updatedAt)||0)-(Date.parse(a.updatedAt)||0));
 return result;
}
