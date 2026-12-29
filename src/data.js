import {SUPABASE,supabaseApi} from './supabase';
import {validateApplicationDetails} from './application-details';
import {intersectInterviews,validateFeedback} from './interview-details';
export const stages=['Applied','Under Review','Shortlisted','Interview','Offer','Hired','Rejected','Withdrawn'];
export const seedJobs=[
{id:1,title:'Senior Product Designer',department:'Design',location:'Bengaluru',type:'Hybrid',salary:'₹18–25 LPA',status:'Published',skills:'Figma, User Research, UI Design',description:'Shape accessible, thoughtful digital products with a collaborative product team.',date:'2026-12-10'},
{id:2,title:'Full Stack Java Developer',department:'Engineering',location:'Hyderabad',type:'Remote',salary:'₹8–15 LPA',status:'Published',skills:'Java, Spring Boot, React, PostgreSQL, REST',description:'Build secure Java services, intuitive React applications and robust APIs.',date:'2026-12-12'},
{id:3,title:'Frontend Engineer',department:'Engineering',location:'Pune',type:'Hybrid',salary:'₹12–18 LPA',status:'Published',skills:'React, TypeScript, CSS, Git',description:'Deliver high-quality, accessible interfaces for customers worldwide.',date:'2026-12-14'},
{id:4,title:'People Operations Manager',department:'People',location:'Mumbai',type:'On-site',salary:'₹15–22 LPA',status:'Published',skills:'Recruitment, HR, Communication',description:'Help create an inclusive culture and support a growing team.',date:'2026-12-17'},
{id:5,title:'Data Analyst',department:'Data',location:'Bengaluru',type:'Remote',salary:'₹9–14 LPA',status:'Draft',skills:'SQL, Python, Excel, Analytics',description:'Turn complex data into actionable business insights.',date:'2026-12-21'}];
const names=['Priya Sharma','Arjun Mehta','Isabella Chen','Aarav Patel','Maya Singh','Noah Williams','Ishita Rao','Rohan Joshi','Zara Khan','Vihaan Shah','Amelia Davis','Kabir Gupta'];
export const seedApps=names.map((candidate,i)=>({id:i+1,candidate,email:candidate.toLowerCase().replace(' ','.')+'@example.test',jobId:[1,2,3,2,1,3,4,2,1,4,3,2][i],stage:['Applied','Shortlisted','Interview','Under Review','Offer','Applied','Shortlisted','Hired','Under Review','Interview','Rejected','Applied'][i],score:[85,96,88,82,91,78,89,92,83,87,70,81][i],date:'2026-12-'+String(15+i).padStart(2,'0')}));
export const seedInterviews=[{id:1,applicationId:3,candidate:'Isabella Chen',jobId:3,date:'2026-12-28T10:30',type:'Technical interview',link:'',status:'Scheduled'},{id:2,applicationId:10,candidate:'Vihaan Shah',jobId:4,date:'2026-12-28T14:00',type:'Hiring manager interview',link:'',status:'Scheduled'},{id:3,applicationId:2,candidate:'Arjun Mehta',jobId:2,date:'2026-12-29T11:00',type:'Technical interview',link:'',status:'Scheduled'}];
export const DEMO=import.meta.env.VITE_DEMO==='true'&&!SUPABASE;
const O='hireflow-demo-v1';
let local=(DEMO?JSON.parse(localStorage.getItem(O)||'null'):null)||{jobs:seedJobs,applications:seedApps,interviews:seedInterviews,saved:[],profile:{name:'Sahil Ali',headline:'Full Stack Java Developer',skills:'Java, Spring Boot, React, PostgreSQL',location:'India'}};
export const demoUsers={recruiter:{name:'Alex Morgan',email:'recruiter@example.test',role:'RECRUITER'},candidate:{name:'Sahil Ali',email:'candidate@example.test',role:'CANDIDATE'}};
let user=demoUsers.recruiter;
function save(){localStorage.setItem(O,JSON.stringify(local));}
function board(){return {...local,jobs:user.role==='CANDIDATE'?local.jobs.filter(j=>j.status==='Published'||local.applications.some(a=>a.jobId===j.id&&a.email===user.email)):local.jobs,user:{...user,...(user.role==='CANDIDATE'?local.profile:(local.recruiterProfile||{}))},applications:user.role==='CANDIDATE'?local.applications.filter(a=>a.email===user.email):local.applications,interviews:user.role==='CANDIDATE'?local.interviews.filter(i=>local.applications.find(a=>a.id===i.applicationId)?.email===user.email):local.interviews,interviewFeedback:user.role==='RECRUITER'?(local.interviewFeedback||[]):[]};}
let csrf;
async function request(path,method='GET',data){
 if(method!=='GET'&&!csrf){csrf=(await request('/csrf')).token;}
 const res=await fetch('/api'+path,{method,credentials:'same-origin',headers:{...(data?{'Content-Type':'application/json'}:{}),...(method!=='GET'?{'X-CSRF-TOKEN':csrf}:{})},...(data?{body:JSON.stringify(data)}:{})});
 if(!res.ok){let msg='Request failed ('+res.status+')';try{const err=await res.json();msg=err.detail||err.message||msg;}catch{}throw new Error(msg);}
 if(res.status===204)return null;return res.json();
}
const legacyApi={
 session:async()=>DEMO?null:request('/me').catch(()=>null),
 enter:async(role)=>{user=demoUsers[role];return board();},
 login:async(data)=>{const u=await request('/login','POST',data);csrf=null;return u;},
 register:async(data)=>{const u=await request('/register','POST',data);csrf=null;return u;},
 logout:async()=>{if(!DEMO){await request('/logout','POST');csrf=null;}},
 board:async()=>DEMO?board():request('/board'),
 jobs:async()=>DEMO?local.jobs.filter(j=>j.status==='Published'):request('/jobs'),
 createJob:async(data)=>{if(!DEMO)return request('/jobs','POST',data);local.jobs.unshift({...data,id:Date.now(),date:new Date().toISOString().slice(0,10)});save();},
 jobStatus:async(id,status)=>{if(!DEMO)return request('/jobs/'+id+'/status','PATCH',{status});local.jobs=local.jobs.map(j=>j.id===id?{...j,status}:j);save();},
 apply:async(id,details)=>{if(!DEMO)return request('/jobs/'+id+'/apply','POST');if(local.applications.some(a=>a.jobId===id&&a.email===user.email))throw Error('You have already applied for this job.');const appId=Date.now();local.applications.unshift({id:appId,candidate:local.profile.name,email:user.email,jobId:id,stage:'Applied',score:null,date:new Date().toISOString().slice(0,10),...(details?validateApplicationDetails(details):{})});save();return appId;},
 move:async(id,stage)=>{if(!DEMO)return request('/applications/'+id+'/stage','PATCH',{stage});const a=local.applications.find(a=>a.id===id);if(user.role==='RECRUITER'&&stage==='Withdrawn'||user.role==='CANDIDATE'&&stage!=='Withdrawn')throw Error('This action is not allowed for your role.');if(!allowed(a.stage,stage))throw Error('That stage change is not allowed.');a.stage=stage;if(['Hired','Rejected','Withdrawn'].includes(stage))local.interviews=local.interviews.map(i=>i.applicationId===a.id&&i.status==='Scheduled'?{...i,status:'Cancelled'}:i);save();},
 schedule:async(data)=>{if(!DEMO)return request('/interviews','POST',data);if(user.role!=='RECRUITER')throw Error('Recruiter access required');const a=local.applications.find(a=>a.id===+data.applicationId);if(!a)throw Error('Select an application.');if(!allowed(a.stage,'Interview')&&a.stage!=='Interview')throw Error('Move candidate to Shortlisted before scheduling.');if(local.interviews.some(i=>i.status==='Scheduled'&&intersectInterviews(i,data)))throw Error('An interview already overlaps that time.');local.interviews.push({...data,applicationId:a.id,candidate:a.candidate,jobId:a.jobId,id:Date.now(),status:'Scheduled'});a.stage='Interview';save();},
 reschedule:async(id,data)=>{if(!DEMO||user.role!=='RECRUITER')throw Error('Recruiter access required');const i=local.interviews.find(i=>i.id===id&&i.status==='Scheduled');if(!i)throw Error('Interview unavailable');if(local.interviews.some(x=>x.id!==id&&x.status==='Scheduled'&&intersectInterviews(x,data)))throw Error('An interview already overlaps that time.');Object.assign(i,data,{applicationId:i.applicationId});save();},
 interviewStatus:async(id,status)=>{if(!DEMO||user.role!=='RECRUITER')throw Error('Recruiter access required');const i=local.interviews.find(i=>i.id===id&&i.status==='Scheduled');if(!i||!['Cancelled','Completed'].includes(status)||(status==='Completed'&&+new Date(i.date)>Date.now()))throw Error('Interview status cannot be changed.');i.status=status;save();},
 interviewFeedback:async(id,fields)=>{if(!DEMO||user.role!=='RECRUITER'||!local.interviews.some(i=>i.id===id&&i.status==='Completed'))throw Error('Complete your own interview first');const f=validateFeedback(fields);local.interviewFeedback=(local.interviewFeedback||[]).filter(x=>x.interview_id!==id);local.interviewFeedback.push({...f,interview_id:id,updated_at:new Date().toISOString()});save();},
 saveJob:async(id)=>{if(!DEMO)return request('/jobs/'+id+'/save','POST');local.saved=local.saved.includes(id)?local.saved.filter(i=>i!==id):[...local.saved,id];save();},
 profile:async(data)=>{if(!DEMO)return request('/profile','PUT',data);if(user.role==='CANDIDATE')local.profile={...local.profile,...data};else local.recruiterProfile={...local.recruiterProfile,...data};save();},
 analyze:async(jobId,resume)=>{if(!DEMO)return request('/resume/analyze','POST',{jobId,resume});return score(local.jobs.find(j=>j.id===jobId).skills,resume);}
};
export function score(skills,resume){const required=skills.split(',').map(s=>s.trim()).filter(Boolean);const matched=required.filter(s=>resume.toLowerCase().includes(s.toLowerCase()));return {score:required.length?Math.round(matched.length/required.length*100):0,matched,missing:required.filter(s=>!matched.includes(s))};}
export function allowed(from,to){if(from===to)return true;if(['Hired','Rejected','Withdrawn'].includes(from))return false;if(to==='Rejected'||to==='Withdrawn')return true;const flow=stages.slice(0,6);return flow.indexOf(to)===flow.indexOf(from)+1;}

export const api=SUPABASE?supabaseApi:legacyApi;
