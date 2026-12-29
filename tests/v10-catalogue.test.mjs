import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {domains,catalogueTarget,catalogueRequest,balanceCatalogue,fetchCatalogue,pruneCatalogue} from '../supabase/functions/hireflow-job-discovery/catalogue.js';
import {safeJob} from '../supabase/functions/hireflow-job-discovery/provider.js';
import {catalogueJobs,filterCatalogue} from '../src/job-catalogue.js';
import {rankRemoteListings} from '../src/remote-resume-match.js';
import {himalayasRecord} from '../src/external-jobs.js';
const titles=['Java Software Engineer','Machine Learning Engineer','Data Analyst','DevOps Engineer','Security Engineer','Product Designer','Marketing Manager','Accountant','Recruiter','Sales Executive','Customer Support Specialist'];
const now=Date.now();
function raw(domain,index,extra={}){
 const i=domains.findIndex(d=>d.id===domain), guid='https://himalayas.app/companies/test-company/jobs/'+domain+'-'+index;
 return {guid,applicationLink:guid+'?utm_source=api',title:titles[i]||'Unclassified position',companyName:'Test fixture',expiryDate:Math.floor(now/1000)+3600,pubDate:Math.floor(now/1000)-index,employmentType:index===0?'Intern':'Full Time',seniority:index===0?['Entry-level']:['Mid-level'],locationRestrictions:['India'],timezoneRestrictions:[],categories:[],excerpt:'Java, Spring Boot and PostgreSQL',currency:'USD',minSalary:index===0?5000:null,maxSalary:null,...extra};
}
const batch=(d,count)=>({id:d.id,jobs:Array.from({length:count},(_,i)=>safeJob(raw(d.id,i),now))});
test('balances 60 unique valid vacancies across all eleven domains and preserves original links',()=>{
 assert.equal(catalogueTarget,60);
 const batches=domains.map(d=>batch(d,20));
 batches[0].jobs.push(batches[1].jobs[0],{...batches[0].jobs[0],guid:'expired',expiresAt:new Date(now-1).toISOString()});
 const groups=balanceCatalogue(batches,now);
 assert.equal(groups.length,11);
 for(const group of groups)assert.equal(group.jobs.length,domains.find(d=>d.id===group.id).target);
 const jobs=catalogueJobs({groups},now);
 assert.equal(jobs.length,60);assert.equal(new Set(jobs.map(j=>j.guid)).size,60);
 assert.ok(jobs.every(j=>j.applicationLink===j.guid+'?utm_source=api'));
 assert.equal(pruneCatalogue({groups,total:60},now+3601000).total,0);
});
test('shortfalls are honest, extra available jobs refill capacity, and unrelated titles are not counted',()=>{
 const batches=domains.map((d,i)=>batch(d,i===0?20:i===1?0:2));
 batches[0].jobs.push(safeJob(raw('unknown',1,{title:'Office cleaner',excerpt:'software engineer'}),now));
 const groups=balanceCatalogue(batches,now),jobs=catalogueJobs({groups},now);
 assert.equal(jobs.length,38);assert.equal(groups[1].jobs.length,0);assert.ok(jobs.every(j=>j.title!=='Office cleaner'));
});
test('catalogue filters and matching stay local, saving retains only the original tracker fields',()=>{
 const jobs=catalogueJobs({groups:balanceCatalogue(domains.map(d=>batch(d,6)),now)},now);
 const list=filterCatalogue(jobs,{domain:'software',keyword:'Java',seniority:'Entry-level',employment:'Intern',salaryOnly:true,now});
 assert.equal(list.length,1);
 const match=rankRemoteListings(list,['Java','Spring Boot','PostgreSQL'],{now});
 assert.equal(match[0].score,100);
 assert.deepEqual(Object.keys(himalayasRecord(list[0])).sort(),['application_url','company','expires_at','external_ref','source','title']);
 assert.equal(catalogueJobs({groups:[{id:'software',jobs:[{...list[0],applicationLink:'https://evil.test'}]}]},now).length,0);
 assert.deepEqual(catalogueRequest({action:'catalogue',country:'IN',resume:'PRIVATE'}),{action:'catalogue',country:'IN'});
 assert.throws(()=>catalogueRequest({action:'catalogue',country:'https://evil.test'}));
});
test('provider failures yield labelled partial results, stop later batches on 429 and bound concurrency',async()=>{
 let active=0,peak=0,calls=0;
 const result=await fetchCatalogue('IN',async request=>{
  active++;peak=Math.max(peak,active);calls++;
  const q=new URL(request.url).searchParams.get('q'),d=domains.find(d=>d.query===q);
  await new Promise(r=>setTimeout(r,1));active--;
  if(d.id==='data')throw Object.assign(Error('limited'),{status:429});
  return {jobs:batch(d,5).jobs};
 },{now:()=>now});
 assert.equal(calls,3);assert.equal(peak,3);assert.equal(result.total,10);assert.equal(result.partial,true);assert.equal(result.rateLimited,true);assert.equal(result.failedDomains.length,9);
});
test('edge catalogue authenticates candidates, shares cached work, fixes provider query inputs and never forwards a user token',async()=>{
 const previousFetch=globalThis.fetch,previousDeno=globalThis.Deno;let serve,role='RECRUITER',hits=0,mode='normal';
 const base='https://project.example.test';
 globalThis.Deno={env:{get:k=>({SUPABASE_URL:base,SUPABASE_PUBLISHABLE_KEYS:'{"default":"public-key"}'})[k]},serve:f=>{serve=f}};
 globalThis.fetch=async(url,opts)=>{
  if(String(url)===base+'/auth/v1/user')return Response.json({id:'test-account'});
  if(String(url).startsWith(base+'/rest/v1/hf_profiles?'))return Response.json([{role,recruiter_requested:false}]);
  const u=new URL(url);assert.equal(u.origin,'https://himalayas.app');assert.equal(u.pathname,'/jobs/api/search');assert.equal(opts.headers.Authorization,undefined);
  assert.equal(u.searchParams.get('page'),'1');assert.equal(u.searchParams.get('ai_training'),'hide');
  const d=domains.find(d=>d.query===u.searchParams.get('q'));assert.ok(d);assert.ok(['IN','US'].includes(u.searchParams.get('country')));hits++;
  if(mode==='limited')return Response.json({}, {status:429,headers:{'Retry-After':'60'}});
  return Response.json({jobs:Array.from({length:20},(_,i)=>raw(d.id,i))});
 };
 try{
  const bundle=await build({entryPoints:[fileURLToPath(new URL('../supabase/functions/hireflow-job-discovery/index.ts',import.meta.url))],bundle:true,write:false,format:'esm',platform:'neutral',logLevel:'silent'});
  await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
  const request=(token,body={action:'catalogue',country:'IN',resume:'PRIVATE resume',url:'https://evil.test'})=>serve(new Request('https://function.example.test',{method:'POST',headers:token?{Authorization:'Bearer '+token}:{},body:JSON.stringify(body)}));
  assert.equal((await request(null)).status,401);assert.equal((await request('valid.jwt.token')).status,403);assert.equal(hits,0);
  role='CANDIDATE';
  assert.equal((await request('valid.jwt.token',{action:'catalogue',country:'INVALID'})).status,400);
  const results=await Promise.all([request('valid.jwt.token'),request('valid.jwt.token')]);
  for(const res of results){assert.equal(res.status,200);const result=await res.json();assert.equal(result.total,60);assert.equal(result.partial,false);}
  assert.equal(hits,11);
  assert.equal((await request('valid.jwt.token')).status,200);assert.equal(hits,11);
  mode='limited';
  const limited=await request('valid.jwt.token',{action:'catalogue',country:'US'});
  assert.equal(limited.status,429);assert.ok(hits<=14);
  const count=hits;assert.equal((await request('valid.jwt.token',{action:'catalogue',country:'US'})).status,429);assert.equal(hits,count);
 }finally{globalThis.fetch=previousFetch;if(previousDeno===undefined)delete globalThis.Deno;else globalThis.Deno=previousDeno;}
});
