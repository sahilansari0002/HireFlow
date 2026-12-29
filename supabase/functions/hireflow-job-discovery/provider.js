// No provider secrets, user details or executable HTML leave this module.
const origin='https://himalayas.app';
const pathPattern=/^\/companies\/[A-Za-z0-9_-]+\/jobs\/[A-Za-z0-9_-]+$/;
const seniorities=['Entry-level','Mid-level','Senior','Manager','Director','Executive'];
const employmentTypes=['Full Time','Part Time','Contractor','Temporary','Intern','Volunteer','Other'];
const clean=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
const arr=(v,n=12)=>Array.isArray(v)?v.filter(x=>typeof x==='string').slice(0,n).map(x=>clean(x,80)).filter(Boolean):[];
export function jobPath(guid){
  if(typeof guid!=='string'||guid.length>500)throw Error('Invalid job reference');
  const u=new URL(guid);
  if(u.origin!==origin||!pathPattern.test(u.pathname)||u.search||u.hash||u.username||u.password)throw Error('Invalid job reference');
  return u.pathname;
}
export function safeJob(job, now=Date.now()){
  try{
    const path=jobPath(job.guid), u=new URL(job.applicationLink);
    if(u.origin!==origin||u.pathname!==path||u.hash||u.username||u.password||job.applicationLink.length>900)return null;
    const expiry=Number(job.expiryDate)*1000;
    if(!Number.isFinite(expiry)||expiry<=now)return null;
    const title=clean(job.title,180),company=clean(job.companyName,160);
    if(!title||!company)return null;
    return {guid:job.guid,title,company,excerpt:clean(job.excerpt,650),applicationLink:job.applicationLink,expiresAt:new Date(expiry).toISOString(),
      updatedAt:Number.isFinite(Number(job.pubDate))&&Number(job.pubDate)>0?new Date(Number(job.pubDate)*1000).toISOString():null,
      employment:clean(job.employmentType,60),seniority:arr(job.seniority),locations:arr(job.locationRestrictions,80),timezones:Array.isArray(job.timezoneRestrictions)?job.timezoneRestrictions.filter(Number.isFinite).slice(0,40):[],
      categories:arr(job.categories,5),currency:/^[A-Z]{3}$/.test(job.currency||'')?job.currency:'',
      minSalary:Number.isFinite(job.minSalary)&&job.minSalary>=0?job.minSalary:null,maxSalary:Number.isFinite(job.maxSalary)&&job.maxSalary>=0?job.maxSalary:null,
      salaryPeriod:['hourly','weekly','fortnightly','monthly','annual'].includes(job.salaryPeriod)?job.salaryPeriod:'annual'};
  }catch{return null;}
}
export function providerRequest(input){
  if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Invalid request');
  if(input.action==='check') return {action:'check',url:origin+'/jobs/api'+jobPath(input.guid)};
  if(input.action!=='search')throw Error('Unknown action');
  if(typeof input.q!=='string'||input.q.length>100||typeof input.country!=='string'||(input.country&&!/^[A-Z]{2}$/.test(input.country))||
    !Number.isInteger(input.page)||input.page<1||input.page>25||
    (input.seniority&&!seniorities.includes(input.seniority))||(input.employment&&!employmentTypes.includes(input.employment)))throw Error('Invalid job search filters');
  const u=new URL(origin+'/jobs/api/search');
  if(input.q.trim())u.searchParams.set('q',input.q.trim());
  if(input.country)u.searchParams.set('country',input.country);
  if(input.seniority)u.searchParams.set('seniority',input.seniority);
  if(input.employment)u.searchParams.set('employment_type',input.employment);
  u.searchParams.set('ai_training','hide');u.searchParams.set('sort','recent');u.searchParams.set('page',String(input.page));
  return {action:'search',url:u.toString()};
}
export function normalizeSearch(payload,now=Date.now()){
  if(!payload||!Array.isArray(payload.jobs))throw Error('Provider response is invalid');
  return {jobs:[...new Map(payload.jobs.map(j=>safeJob(j,now)).filter(Boolean).map(j=>[j.guid,j])).values()],hasMore:payload.jobs.length>0};
}
