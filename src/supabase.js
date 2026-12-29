import { createClient } from '@supabase/supabase-js';
import { hostedConfig } from './hosted-config';
import {validateApplicationDetails,validateResumeFile} from './application-details';
import {profileFields} from './profile-details';
import {validateFeedback} from './interview-details';

const KEY='hireflow-supabase-config-v1';
export function validateConfig(url,key){
  let parsed;
  try{parsed=new URL(url.trim())}catch{throw new Error('Enter a valid Supabase project URL.')}
  if(parsed.protocol!=='https:'||!(/^[a-z0-9-]+\.supabase\.co$/i.test(parsed.hostname))||parsed.pathname!=='/'||parsed.port||parsed.search||parsed.hash||parsed.username||parsed.password)throw new Error('Use the HTTPS project URL ending in .supabase.co.');
  let publicKey=key.trim();
  if(!publicKey.startsWith('sb_publishable_')){
    try{const payload=JSON.parse(atob(publicKey.split('.')[1].replaceAll('-','+').replaceAll('_','/')));if(payload.role!=='anon')throw Error();}
    catch{throw new Error('Use only the public publishable or legacy anon key. Never a service-role or secret key.')}
  }
  return {url:parsed.origin,key:publicKey};
}
let stored;
try{stored=JSON.parse(localStorage.getItem(KEY)||'null')}catch{}
const envConfig=import.meta.env.VITE_SUPABASE_URL&&import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?{url:import.meta.env.VITE_SUPABASE_URL,key:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}:null;
// Only the hosted static build uses the managed project by default.
const defaultConfig=envConfig||(import.meta.env.VITE_HOSTED_SUPABASE==='true'?hostedConfig:null);
let config=null;
try{
  if(defaultConfig)config=validateConfig(defaultConfig.url,defaultConfig.key);
  else if(stored)config=validateConfig(stored.url,stored.key);
}catch{}
export const SUPABASE=!!config;
export const managedConfig=!!defaultConfig;
export const canConnect=import.meta.env.VITE_DEMO==='true'&&!managedConfig;
export const getConfig=()=>config;
export function saveConfig(url,key){localStorage.setItem(KEY,JSON.stringify(validateConfig(url,key)));}
export function clearConfig(){localStorage.removeItem(KEY);}
export const JAVA_GATEWAY=SUPABASE&&import.meta.env.VITE_HIREFLOW_JAVA_API==='true';
const supabase=config?createClient(config.url,config.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}):null;
async function checked(request){const {data,error}=await request;if(error)throw Error(error.message);return data;}
async function javaCall(path,method='GET',body){
  const {data,error}=await supabase.auth.getSession();
  if(error||!data?.session?.access_token)throw Error('Sign in to your HireFlow workspace.');
  const res=await fetch('/api/shared'+path,{method,headers:{Authorization:'Bearer '+data.session.access_token,...(body!==undefined?{'Content-Type':'application/json'}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  if(!res.ok){let message='Java API request failed ('+res.status+')';try{const e=await res.json();message=e.detail||e.message||message;}catch{}throw Error(message);}
  if(res.status===204)return null;return res.json();
}
async function profile(){
 if(JAVA_GATEWAY)return javaCall('/profile');
 const result=await checked(supabase.auth.getUser());if(!result?.user)throw Error('Sign in to your HireFlow workspace.');
 return checked(supabase.from('hf_profiles').select('*').eq('id',result.user.id).single());
}
const rpc=(name,args={})=>checked(supabase.rpc(name,args));
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function avatarPath(id){if(!uuid.test(id||''))throw Error('Account unavailable.');return id+'/avatar.jpg';}
function proofPath(id,requestId){if(!uuid.test(id||'')||!uuid.test(requestId||''))throw Error('Verification unavailable.');return id+'/'+requestId+'.jpg';}
async function verificationState(user){
 const [admin,own,verified]=await Promise.all([
  JAVA_GATEWAY?javaCall('/verification/admin'):rpc('hf_is_verification_admin'),
  (user.role==='RECRUITER'||user.recruiter_requested===true)?(JAVA_GATEWAY?javaCall('/verification/own'):checked(supabase.from('hf_recruiter_verifications').select('*').eq('recruiter_id',user.id).maybeSingle())):null,
  JAVA_GATEWAY?javaCall('/verification/jobs'):rpc('hf_verified_jobs')
 ]);
 return {verificationAdmin:admin===true,verification:own||null,verifiedJobs:new Set((verified||[]).map(Number))};
}
function job(j){return {...j,id:Number(j.id),date:j.created_on};}
function application(a){return {id:Number(a.id),jobId:Number(a.job_id),candidate:a.candidate_name,candidateId:a.candidate_id,email:a.candidate_email,stage:a.stage,score:a.score,date:a.created_on,whyHire:a.why_hire||'',experienceSummary:a.experience_summary||'',availability:a.availability||'',salaryExpectation:a.salary_expectation||'',portfolioUrl:a.portfolio_url||''};}
function interview(i){return {id:Number(i.id),applicationId:Number(i.application_id),jobId:Number(i.job_id),candidate:i.candidate_name,date:i.scheduled_at,type:i.type,link:i.link,status:i.status,durationMinutes:i.duration_minutes||30,roundNumber:i.round_number||1,timezone:i.timezone||'UTC',mode:i.mode||'Unspecified',platform:i.platform||'',panel:i.panel||'',location:i.location||'',instructions:i.instructions||'',updatedAt:i.updated_at};}
function resumeFolder(a){
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a.candidateId||'')||!Number.isSafeInteger(a.id)||a.id<=0)throw Error('Application is unavailable.');
  return a.candidateId+'/'+a.id;
}
export const supabaseApi={
 session:async()=>{try{const {data}=await supabase.auth.getSession();if(!data?.session)return null;return await profile();}catch{return null}},
 login:async({email,password})=>{await checked(supabase.auth.signInWithPassword({email,password}));return profile();},
 register:async({name,email,password,accountType='candidate'})=>{const result=await checked(supabase.auth.signUp({email,password,options:{data:{name,account_type:accountType==='recruiter'?'recruiter':'candidate'},emailRedirectTo:window.location.origin}}));return result.session?profile():{confirmationRequired:true};},
 logout:async()=>{await checked(supabase.auth.signOut());},
 board:async()=>{
  const user=await profile();
  if(user.recruiter_requested===true&&user.role!=='RECRUITER'){
   const v=await verificationState(user);
   return {user,verification:v.verification,verificationAdmin:false,jobs:[],applications:[],interviews:[],saved:[],interviewFeedback:[]};
  }
  if(JAVA_GATEWAY){const b=await javaCall('/board');const v=await verificationState(b.user);return {user:b.user,verification:v.verification,verificationAdmin:v.verificationAdmin,jobs:b.jobs.map(j=>({...job(j),verifiedRecruiter:v.verifiedJobs.has(Number(j.id))})),applications:b.applications.map(application),interviews:b.interviews.map(interview),saved:b.saved.map(x=>Number(x.job_id)),interviewFeedback:b.interviewFeedback||[]};}
  const [jobs,apps,interviews,saved,v,feedback]=await Promise.all([
   checked(supabase.from('hf_jobs').select('*').order('id',{ascending:false})),
   checked(supabase.from('hf_applications').select('*').order('id',{ascending:false})),
   checked(supabase.from('hf_interviews').select('*').order('scheduled_at')),
   checked(supabase.from('hf_saved_jobs').select('job_id')),
   verificationState(user),
   user.role==='RECRUITER'?checked(supabase.from('hf_interview_feedback').select('*')):[]
  ]);
  return {user,verification:v.verification,verificationAdmin:v.verificationAdmin,jobs:jobs.map(j=>({...job(j),verifiedRecruiter:v.verifiedJobs.has(Number(j.id))})),applications:apps.map(application),interviews:interviews.map(interview),saved:saved.map(s=>Number(s.job_id)),interviewFeedback:feedback};
 },
 jobs:async()=> (await (JAVA_GATEWAY?javaCall('/jobs'):checked(supabase.from('hf_jobs').select('*').eq('status','Published')))).map(job),
 createJob:async(data)=>{if(JAVA_GATEWAY)return javaCall('/jobs','POST',data);const user=await profile();const {title,department,location,type,salary,status,skills,description}=data;await checked(supabase.from('hf_jobs').insert({title,department,location,type,salary,status,skills,description,company:user.company||'Independent employer'}));},
 jobStatus:async(id,status)=>{if(JAVA_GATEWAY)return javaCall('/jobs/'+id+'/status','PATCH',{status});await checked(supabase.from('hf_jobs').update({status}).eq('id',id).select('id').single());},
 apply:async(id,details)=>{
  if(!details)return JAVA_GATEWAY?javaCall('/jobs/'+id+'/apply','POST'):checked(supabase.rpc('hf_apply',{p_job:id}));
  const f=validateApplicationDetails(details);
  if(JAVA_GATEWAY)return javaCall('/jobs/'+id+'/apply','POST',f);
  return checked(supabase.rpc('hf_apply_with_details',{p_job:id,p_why:f.whyHire,p_experience:f.experienceSummary,p_availability:f.availability,p_salary:f.salaryExpectation,p_portfolio:f.portfolioUrl}));
 },
 move:async(id,stage)=>JAVA_GATEWAY?javaCall('/applications/'+id+'/stage','PATCH',{stage}):checked(supabase.rpc('hf_move',{p_application:id,p_stage:stage})),
 schedule:async(f)=>JAVA_GATEWAY?javaCall('/interviews/v7','POST',f):rpc('hf_save_interview',{p_application:f.applicationId,p_interview:null,p_details:f}),
 reschedule:async(id,f)=>JAVA_GATEWAY?javaCall('/interviews/'+id+'/schedule','PATCH',f):rpc('hf_save_interview',{p_application:null,p_interview:id,p_details:f}),
 interviewStatus:async(id,status)=>JAVA_GATEWAY?javaCall('/interviews/'+id+'/status','PATCH',{status}):rpc('hf_interview_status',{p_interview:id,p_status:status}),
 interviewFeedback:async(id,fields)=>{const f=validateFeedback(fields);return JAVA_GATEWAY?javaCall('/interviews/'+id+'/feedback','PUT',f):rpc('hf_save_interview_feedback',{p_interview:id,p_outcome:f.outcome,p_notes:f.notes});},
 saveJob:async(id)=>{if(JAVA_GATEWAY)return javaCall('/jobs/'+id+'/save','POST');const user=await profile();const saved=await checked(supabase.from('hf_saved_jobs').select('job_id').eq('candidate_id',user.id).eq('job_id',id).maybeSingle());if(saved)await checked(supabase.from('hf_saved_jobs').delete().eq('candidate_id',user.id).eq('job_id',id));else await checked(supabase.from('hf_saved_jobs').insert({job_id:id}));},
 profile:async(data)=>{if(JAVA_GATEWAY)return javaCall('/profile','PUT',data);const user=await profile();const fields=Object.fromEntries(Object.entries(data).filter(([k])=>profileFields.includes(k)));await checked(supabase.from('hf_profiles').update(fields).eq('id',user.id).select('id').single());},
 analyze:async(jobId,resume)=>{if(JAVA_GATEWAY)return javaCall('/resume/analyze','POST',{jobId,resume});const j=await checked(supabase.from('hf_jobs').select('skills').eq('id',jobId).single());const required=j.skills.split(',').map(s=>s.trim()).filter(Boolean);const matched=required.filter(s=>resume.toLowerCase().includes(s.toLowerCase()));return {score:required.length?Math.round(matched.length/required.length*100):0,matched,missing:required.filter(s=>!matched.includes(s))};},
 avatar:async(id)=>{const path=avatarPath(id);const files=await checked(supabase.storage.from('hireflow-avatars').list(id,{search:'avatar.jpg',limit:2}));return files.some(v=>v.name==='avatar.jpg')?checked(supabase.storage.from('hireflow-avatars').download(path)):null;},
 uploadAvatar:async(id,blob)=>checked(supabase.storage.from('hireflow-avatars').upload(avatarPath(id),blob,{contentType:'image/jpeg',upsert:true,cacheControl:'0'})),
 removeAvatar:async(id)=>checked(supabase.storage.from('hireflow-avatars').remove([avatarPath(id)])),
 submitVerification:async(user,blob,prior)=>{
  const id=crypto.randomUUID(),path=proofPath(user.id,id),bucket=supabase.storage.from('hireflow-verification');
  await checked(bucket.upload(path,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'0'}));
  try{if(JAVA_GATEWAY)await javaCall('/verification/submit','POST',{requestId:id});else await rpc('hf_submit_verification',{p_request:id});}
  catch(e){try{await checked(bucket.remove([path]));}catch{}throw e;}
  // Superseded proof cleanup after a successful new request.
  if(prior?.request_id&&prior.request_id!==id){try{await checked(bucket.remove([proofPath(user.id,prior.request_id)]));}catch{}}
  return id;
 },
 cancelVerification:async(v)=>JAVA_GATEWAY?javaCall('/verification/cancel','POST',{requestId:v.request_id}):rpc('hf_cancel_verification',{p_request:v.request_id}),
 removeProof:async(v)=>checked(supabase.storage.from('hireflow-verification').remove([proofPath(v.recruiter_id,v.request_id)])),
 proof:async(v)=>checked(supabase.storage.from('hireflow-verification').download(proofPath(v.recruiter_id,v.request_id))),
 verificationQueue:async()=>JAVA_GATEWAY?javaCall('/verification/queue'):checked(supabase.from('hf_recruiter_verifications').select('*').eq('status','Pending').order('submitted_at',{ascending:true}).limit(100)),
 reviewVerification:async(v,decision,reason)=>JAVA_GATEWAY?javaCall('/verification/review','POST',{requestId:v.request_id,decision,reason}):rpc('hf_review_verification',{p_request:v.request_id,p_decision:decision,p_reason:reason}),
 resumeInfo:async(a)=>{
  const folder=resumeFolder(a);
  const files=await checked(supabase.storage.from('hireflow-resumes').list(folder,{search:'resume.pdf',limit:10}));
  return files.find(f=>f.name==='resume.pdf')||null;
 },
 uploadResume:async(a,file)=>{
  await validateResumeFile(file);
  return checked(supabase.storage.from('hireflow-resumes').upload(resumeFolder(a)+'/resume.pdf',file,{contentType:'application/pdf',upsert:true}));
 },
 downloadResume:async(a)=>checked(supabase.storage.from('hireflow-resumes').download(resumeFolder(a)+'/resume.pdf')),
 removeResume:async(a)=>checked(supabase.storage.from('hireflow-resumes').remove([resumeFolder(a)+'/resume.pdf'])),
 subscribe:(onChange,onStatus)=>{
  let debounce;
  const channel=supabase.channel('hireflow-'+Math.random().toString(36).slice(2));
  // Only subscribe to INSERT/UPDATE (Realtime DELETE events are not filtered by RLS).
  const update=()=>{clearTimeout(debounce);debounce=setTimeout(onChange,200);};
  for(const table of ['hf_jobs','hf_applications','hf_interviews','hf_saved_jobs','hf_profiles'])for(const event of ['INSERT','UPDATE'])channel.on('postgres_changes',{event,schema:'public',table},update);
  channel.subscribe(status=>{onStatus(status==='SUBSCRIBED'?'live':status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'?'offline':'connecting');if(status==='SUBSCRIBED')update();});
  // Refresh after tab focus and periodically to detect deletes or rows that
  // stopped satisfying a read policy, which don't emit authorized updates.
  window.addEventListener('focus',update);
  const timer=setInterval(()=>{if(!document.hidden)update();},60000);
  return ()=>{clearTimeout(debounce);clearInterval(timer);window.removeEventListener('focus',update);supabase.removeChannel(channel);};
 }
};

// External jobs are independent of the core board and never become HireFlow applications.
async function discoveryCall(input){
 const session=await checked(supabase.auth.getSession());
 if(!session?.session?.access_token)throw Error('Sign in as a candidate first.');
 const res=await fetch(config.url+'/functions/v1/hireflow-job-discovery',{method:'POST',headers:{apikey:config.key,Authorization:'Bearer '+session.session.access_token,'Content-Type':'application/json'},body:JSON.stringify(input)});
 let result;try{result=await res.json()}catch{}
 if(!res.ok||!result)throw Error(result?.error||'External job discovery is not available yet.');
 return result;
}
export const externalJobApi={
 catalogue:country=>discoveryCall({country,action:'catalogue'}),
 search:filters=>discoveryCall({...filters,action:'search'}),
 check:guid=>discoveryCall({guid,action:'check'}),
 list:()=>checked(supabase.from('hf_external_jobs').select('*').order('created_at',{ascending:false})),
 save:row=>checked(supabase.from('hf_external_jobs').insert(row).select().single()),
 status:(id,status)=>checked(supabase.from('hf_external_jobs').update({status}).eq('id',id).select().single()),
 remove:id=>checked(supabase.from('hf_external_jobs').delete().eq('id',id))
};
