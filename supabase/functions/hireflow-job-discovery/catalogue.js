// Fixed public queries only. One search page per domain, bounded by the provider's
// documented 20-result page limit. Do not use resume text or account metadata here.
import {providerRequest} from './provider.js';
export const domains=[
 {id:'software',label:'Software development',query:'software engineer',target:10,pattern:/\b(software (engineer|developer|development)|full[ -]?stack|front[ -]?end|back[ -]?end|web develop(?:er|ment)|mobile develop(?:er|ment)|java developer|android developer|application develop(?:er|ment)|programmer|software testing|qa engineer)\b/i},
 {id:'ai',label:'AI & machine learning',query:'machine learning',target:5,pattern:/\b(machine learning|artificial intelligence|ai engineer|ai researcher|deep learning|nlp engineer|computer vision|ml engineer|mlops)\b/i},
 {id:'data',label:'Data science & analytics',query:'data analyst',target:5,pattern:/\b(data (analyst|analytics|science|scientist|engineer|engineering)|business intelligence|analytics engineer|bi analyst|statistician)\b/i},
 {id:'cloud',label:'Cloud & DevOps',query:'devops',target:5,pattern:/\b(devops|cloud (engineer|architect|computing|infrastructure)|site reliability|platform engineer|infrastructure engineer|sre)\b/i},
 {id:'security',label:'Cybersecurity',query:'security',target:5,pattern:/\b(cyber[ -]?security|security (engineer|analyst|architect|operations|specialist)|information security|penetration test(?:er|ing)|application security|soc analyst|infosec)\b/i},
 {id:'design',label:'UI/UX & graphic design',query:'designer',target:5,pattern:/\b(designer|graphic design|product design|user experience|ui[ /-]ux|ux design|ui design|visual design|design research)\b/i},
 {id:'marketing',label:'Digital marketing',query:'marketing',target:5,pattern:/\b(marketing|seo|social media|content strategist|growth marketer|paid media|copywriter|brand manager)\b/i},
 {id:'finance',label:'Finance & accounting',query:'accountant',target:5,pattern:/\b(accountant|accounting|finance|financial (analyst|planning|controller|manager)|bookkeeper|payroll|auditor|treasury|controller)\b/i},
 {id:'hr',label:'Human resources',query:'recruiter',target:5,pattern:/\b(recruiter|recruiting|recruitment|talent acquisition|human resources|hr (manager|specialist|business partner|generalist)|people operations)\b/i},
 {id:'sales',label:'Sales & business development',query:'sales',target:5,pattern:/\b(sales|business development|account executive|account manager|partnerships manager|revenue operations)\b/i},
 {id:'support',label:'Customer support',query:'customer support',target:5,pattern:/\b(customer (support|service|success|experience)|technical support|help desk|support (specialist|engineer|representative))\b/i}
];
export const catalogueTarget=domains.reduce((sum,d)=>sum+d.target,0);
export const catalogueCountries=['','IN','US','GB','AE','CA','DE','AU'];
export function catalogueRequest(input){
 if(!input||input.action!=='catalogue'||!catalogueCountries.includes(input.country))throw Error('Invalid catalogue filters');
 return {action:'catalogue',country:input.country};
}
export function domainMatches(job,domain){
 // Prefer the title; categories are provider labels, not inferred from incidental
 // words in the full description. Titles that match another domain remain eligible
 // for that domain in the balancing step.
 const normalize=value=>String(value).replace(/[-‐‑–—_]+/g,' ');
 const title=normalize(job?.title||'');
 const titleMatches=domains.filter(d=>d.pattern.test(title));
 return titleMatches.length?titleMatches.some(d=>d.id===domain.id):domain.pattern.test(normalize((job?.categories||[]).join(' | ')));
}
export function balanceCatalogue(batches,now=Date.now()){
 const candidates=new Map();
 for(const batch of batches)for(const job of batch.jobs||[]){
  if(!job?.guid||!(Date.parse(job.expiresAt)>now))continue;
  if(!candidates.has(job.guid))candidates.set(job.guid,job);
 }
 const groups=domains.map(domain=>({id:domain.id,target:domain.target,jobs:[]}));
 const seen=new Set();
 const pools=domains.map(d=>[...candidates.values()].filter(j=>domainMatches(j,d)).sort((a,b)=>(Date.parse(b.updatedAt)||0)-(Date.parse(a.updatedAt)||0)));
 // Reserve each domain's target first; round-robin gives small domains a fair
 // chance at multi-domain jobs. Fill unused capacity from other domains only
 // afterward, never counting a listing twice or inventing one.
 const next=(i)=>{const job=pools[i].find(j=>!seen.has(j.guid));if(!job)return false;seen.add(job.guid);groups[i].jobs.push(job);return true;};
 for(let pass=0;pass<10;pass++)for(let i=0;i<groups.length;i++)if(groups[i].jobs.length<groups[i].target)next(i);
 while(seen.size<catalogueTarget){let added=false;for(let i=0;i<groups.length&&seen.size<catalogueTarget;i++)added=next(i)||added;if(!added)break;}
 return groups;
}
export async function fetchCatalogue(country,load,{now=Date.now,concurrency=3}={}){
 const batches=[];let limited=false;
 for(let i=0;i<domains.length&&!limited;i+=concurrency){
  const results=await Promise.all(domains.slice(i,i+concurrency).map(async domain=>{
   try{
    const request=providerRequest({action:'search',q:domain.query,country,page:1});
    return {id:domain.id,jobs:(await load(request)).jobs,failed:false};
   }catch(error){return {id:domain.id,jobs:[],failed:true,limited:error?.status===429};}
  }));
  batches.push(...results);limited=results.some(r=>r.limited);
 }
 const groups=balanceCatalogue(batches,now());
 const failedDomains=domains.filter(d=>!batches.some(b=>b.id===d.id&&!b.failed)).map(d=>d.id);
 return {groups,total:groups.reduce((sum,g)=>sum+g.jobs.length,0),target:catalogueTarget,fetchedAt:new Date(now()).toISOString(),partial:failedDomains.length>0,failedDomains,rateLimited:limited};
}
export function pruneCatalogue(value,now=Date.now()){
 const groups=value.groups.map(group=>({...group,jobs:group.jobs.filter(j=>Date.parse(j.expiresAt)>now)}));
 return {...value,groups,total:groups.reduce((sum,g)=>sum+g.jobs.length,0)};
}
