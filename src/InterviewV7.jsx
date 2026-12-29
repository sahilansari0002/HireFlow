import React,{useMemo,useState} from 'react';
import {CalendarDays,Clock,MapPin,Video,Phone,Users,Plus,ChevronLeft,ChevronRight,ExternalLink,CheckCircle2,CalendarClock,MessageSquare,X,LockKeyhole,LayoutList} from 'lucide-react';
import {SUPABASE} from './supabase';
import {DEMO,api} from './data';
import {localDateInput,localZone,displayInterviewTime,interviewTypes,interviewModes,feedbackOutcomes,normalizeInterview,validateFeedback} from './interview-details';
import {safeWebsite} from './profile-details';
const enhanced=SUPABASE||DEMO;
const defaultDate=()=>localDateInput(Date.now()+24*3600000);
const statuses=['All','Scheduled','Completed','Cancelled'];
const dateKey=d=>localDateInput(d).slice(0,10);
const titleFor=(data,i)=>data.jobs.find(j=>j.id===i.jobId)?.title||'Interview';
const iconFor=m=>m==='Offline'?MapPin:m==='Telephonic'?Phone:Video;
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function Btn({children,onClick,kind='secondary',type='button',disabled=false}){return <button type={type} className={'button '+kind} onClick={onClick} disabled={disabled}>{children}</button>}
function InterviewStatus({status}){return <span className={'v7-interview-status '+status.toLowerCase()}>{status}</span>}
export function InterviewForm({data,value,busy,onSubmit,onClose}){
 const editing=!!value;
 const [mode,setMode]=useState(interviewModes.includes(value?.mode)?value.mode:'Online'),[type,setType]=useState(interviewTypes.includes(value?.type)?value.type:'Technical interview'),[date,setDate]=useState(value?localDateInput(value.date):defaultDate()),[duration,setDuration]=useState(value?.durationMinutes||30),[error,setError]=useState('');
 const timezone=localZone();
 const end=new Date(+new Date(date)+Number(duration)*60000);
 const endText=Number.isFinite(+end)?end.toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';
 const eligible=data.applications.filter(a=>['Shortlisted','Interview'].includes(a.stage));
 const submit=async e=>{e.preventDefault();setError('');try{
  const f=Object.fromEntries(new FormData(e.currentTarget));
  const details=enhanced?normalizeInterview({...f,applicationId:editing?value.applicationId:f.applicationId,date,timezone,mode,type,durationMinutes:duration}):{applicationId:Number(f.applicationId),date,type,link:f.link||''};
  await onSubmit(details);
 }catch(e){setError(e.message)}};
 return <form className="v7-interview-form" onSubmit={submit}>
 {editing?<div className="application-job-summary"><CalendarClock size={22}/><div><strong>{value.candidate}</strong><p>{titleFor(data,value)}</p></div></div>:<Field label="Candidate application"><select name="applicationId" required defaultValue=""><option value="">Choose shortlisted candidate</option>{eligible.map(a=><option key={a.id} value={a.id}>{a.candidate} · {data.jobs.find(j=>j.id===a.jobId)?.title}</option>)}</select></Field>}
 <div className="form-grid"><Field label="Interview round"><select name="type" value={type} onChange={e=>setType(e.target.value)}>{interviewTypes.map(t=><option key={t}>{t}</option>)}</select></Field>{enhanced&&<Field label="Round number"><input type="number" name="roundNumber" min={1} max={20} defaultValue={value?.roundNumber||1} required/></Field>}</div>
 <div className="form-grid"><Field label="Start date and time"><input type="datetime-local" name="date" value={date} onChange={e=>setDate(e.target.value)} required/></Field>{enhanced&&<Field label="Duration (minutes)"><input type="number" min={15} max={180} step={5} value={duration} onChange={e=>setDuration(e.target.value)} required/></Field>}</div>
 {enhanced&&<div className="v7-time-summary"><Clock size={18}/><div><b>{endText?'Ends '+endText:'Select a date and duration'}</b><p>Timezone: {timezone}. Candidates see the time in their device timezone.</p></div></div>}
 {enhanced&&<><Field label="Interview mode"><select name="mode" value={mode} onChange={e=>setMode(e.target.value)}>{interviewModes.map(m=><option key={m}>{m}</option>)}</select></Field>{mode==='Online'&&<div className="form-grid"><Field label="Meeting platform"><select name="platform" defaultValue={value?.platform||''}><option value="">Select platform</option><option>Google Meet</option><option>Zoom</option><option>Microsoft Teams</option><option>Other</option></select></Field><Field label="Meeting URL (optional)"><input name="link" type="url" maxLength={500} defaultValue={value?.link||''} placeholder="https://"/></Field></div>}
 {mode==='Offline'&&<Field label="Office / interview location *"><textarea name="location" required rows={2} maxLength={500} defaultValue={value?.location||''} placeholder="Office address, floor, reception details"/></Field>}
 {mode==='Telephonic'&&<p className="muted">Add the call arrangement in candidate instructions. Do not share unnecessary personal information.</p>}
 <Field label="Interview panel / interviewer"><input name="panel" maxLength={500} defaultValue={value?.panel||''} placeholder="e.g. Jordan, Engineering Manager; Maya, HR"/></Field>
 <Field label="Candidate instructions"><textarea name="instructions" rows={3} maxLength={2000} defaultValue={value?.instructions||''} placeholder="Preparation, documents, joining steps or practical instructions"/></Field>
 </>}
 {!enhanced&&<Field label="Meeting URL (optional)"><input name="link" type="url"/></Field>}
 {error&&<p className="application-form-error" role="alert">{error}</p>}
 <div className="modal-actions"><Btn disabled={busy} onClick={onClose}>Cancel</Btn><Btn type="submit" kind="primary" disabled={busy||(!editing&&!eligible.length)}>{busy?'Saving…':editing?'Save rescheduled interview':'Schedule interview'}</Btn></div></form>;
}
function CalendarView({interviews,selected,setSelected}){
 const [month,setMonth]=useState(()=>{const d=new Date();return new Date(d.getFullYear(),d.getMonth(),1)});
 const cells=useMemo(()=>{const start=new Date(month);start.setDate(1-((start.getDay()+6)%7));return Array.from({length:42},(_,idx)=>{const date=new Date(start);date.setDate(start.getDate()+idx);return date;});},[month]);
 const move=n=>setMonth(m=>new Date(m.getFullYear(),m.getMonth()+n,1));
 const counts=useMemo(()=>interviews.reduce((a,i)=>{const key=dateKey(i.date);a[key]=(a[key]||0)+1;return a;},{}),[interviews]);
 return <section className="card v7-calendar"><div className="card-heading"><h2>{month.toLocaleString(undefined,{month:'long',year:'numeric'})}</h2><div className="v7-calendar-nav"><button type="button" className="icon-btn" onClick={()=>move(-1)} aria-label="Previous month"><ChevronLeft size={20}/></button><button type="button" className="icon-btn" onClick={()=>move(1)} aria-label="Next month"><ChevronRight size={20}/></button></div></div><div className="v7-calendar-grid">{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d=><span className="v7-calendar-weekday" key={d}>{d}</span>)}{cells.map(d=>{const k=dateKey(d),n=counts[k]||0;return <button key={k} type="button" onClick={()=>setSelected(selected===k?'':k)} aria-label={d.toLocaleDateString()+', '+n+' interviews'} aria-pressed={selected===k} className={(d.getMonth()===month.getMonth()?'':'outside ')+(selected===k?'selected ':'')+(k===dateKey(new Date())?'today':'')}><span>{d.getDate()}</span>{n>0&&<small>{n}</small>}</button>})}</div>{selected&&<button type="button" className="link" onClick={()=>setSelected('')}>Show all dates</button>}</section>;
}
export default function InterviewCenter({data,open}){
 const recruiter=data.user.role==='RECRUITER',[status,setStatus]=useState('All'),[view,setView]=useState('list'),[selected,setSelected]=useState('');
 const sorted=[...data.interviews].sort((a,b)=>new Date(a.date)-new Date(b.date));
 const visible=sorted.filter(i=>(status==='All'||i.status===status)&&(!selected||dateKey(i.date)===selected));
 return <><div className="page-heading"><div><h1>Interviews</h1><p>{recruiter?'Schedule rounds, coordinate your panel and record private feedback.':'View interview rounds, meeting information and preparation instructions.'}</p></div>{recruiter&&<Btn kind="primary" onClick={()=>open('interview')}><Plus size={18}/> Schedule interview</Btn>}</div>
 <div className="v7-interview-stats">{[['Scheduled','Scheduled'],['Completed','Completed'],['Cancelled','Cancelled']].map(([label,s])=><button type="button" key={s} className={'card v7-interview-stat '+(status===s?'selected':'')} onClick={()=>setStatus(status===s?'All':s)}><span><CalendarDays size={17}/> {label}</span><b>{sorted.filter(i=>i.status===s).length}</b></button>)}</div>
 <div className="v7-interview-toolbar"><div className="v7-filter-tabs" aria-label="Filter by interview status">{statuses.map(s=><button type="button" key={s} className={status===s?'selected':''} aria-pressed={status===s} onClick={()=>setStatus(s)}>{s}</button>)}</div><div className="v7-filter-tabs" aria-label="Interview view"><button type="button" className={view==='list'?'selected':''} onClick={()=>{setView('list');setSelected('')}}><LayoutList size={17}/> List</button><button type="button" className={view==='calendar'?'selected':''} onClick={()=>setView('calendar')}><CalendarDays size={17}/> Calendar</button></div></div>
 <div className={view==='calendar'?'v7-calendar-layout':''}>{view==='calendar'&&<CalendarView interviews={sorted.filter(i=>status==='All'||i.status===status)} selected={selected} setSelected={setSelected}/>}
 <div className="v7-interview-list">{visible.length?visible.map(i=>{const ModeIcon=iconFor(i.mode),link=safeWebsite(i.link);return <article className="card v7-interview-card" key={i.id}>
 <div className="v7-interview-card-top"><div className="date-block"><b>{new Date(i.date).getDate()}</b><small>{new Date(i.date).toLocaleDateString(undefined,{month:'short'})}</small></div><InterviewStatus status={i.status}/></div>
 <span className="v7-round">Round {i.roundNumber||1} · {i.type}</span><h2>{recruiter?i.candidate:titleFor(data,i)}</h2><p className="muted">{recruiter?titleFor(data,i):data.jobs.find(j=>j.id===i.jobId)?.company||'Employer'}</p>
 <div className="v7-interview-meta"><span><Clock size={17}/>{displayInterviewTime(i)}</span><span><ModeIcon size={17}/>{i.mode&&i.mode!=='Unspecified'?i.mode:'Mode not specified'}{i.platform?' · '+i.platform:''}</span>{i.panel&&<span><Users size={17}/>{i.panel}</span>}</div>
 <div className="v7-interview-card-bottom"><Btn onClick={()=>open('interviewDetail',i)}>View details</Btn>{i.status==='Scheduled'&&link&&<a className="button primary" href={link} target="_blank" rel="noopener noreferrer">Join <ExternalLink size={15}/></a>}</div>
 </article>}):<div className="card v7-interview-empty"><CalendarDays size={32}/><h2>No matching interviews</h2><p>{selected?'Choose another calendar date or show all dates.':'Interview schedules appear here.'}</p>{selected&&<Btn onClick={()=>setSelected('')}>Show all dates</Btn>}</div>}</div></div></>;
}
export function InterviewDetail({data,value,open,mutate,busy}){
 const i=data.interviews.find(x=>x.id===value.id)||value,recruiter=data.user.role==='RECRUITER',link=safeWebsite(i.link),ModeIcon=iconFor(i.mode),feedback=(data.interviewFeedback||[]).find(f=>Number(f.interview_id??f.interviewId)===i.id);
 const mayComplete=+new Date(i.date)<=Date.now();
 return <div className="v7-interview-detail"><div className="v7-interview-card-top"><h3>{titleFor(data,i)}</h3><InterviewStatus status={i.status}/></div>
 <div className="v7-detail-grid"><div><small>Candidate</small><b>{i.candidate}</b></div><div><small>Round</small><b>{i.roundNumber||1} · {i.type}</b></div><div><small>Schedule (your local time)</small><b>{displayInterviewTime(i)}</b></div><div><small>Original scheduling timezone</small><b>{i.timezone||'UTC'}</b></div><div><small>Mode / platform</small><b><ModeIcon size={16}/> {i.mode||'Unspecified'} {i.platform||''}</b></div><div><small>Interviewer / panel</small><b>{i.panel||'Not provided'}</b></div></div>
 {i.location&&<section><h3><MapPin size={18}/> Location</h3><p>{i.location}</p></section>}{i.instructions&&<section><h3>Candidate instructions</h3><p>{i.instructions}</p></section>}
 {i.status==='Scheduled'&&link&&<a className="button primary" href={link} target="_blank" rel="noopener noreferrer">Open meeting <ExternalLink size={16}/></a>}
 {recruiter&&enhanced&&<><div className="v7-interview-detail-actions">{i.status==='Scheduled'&&<><Btn disabled={busy} onClick={()=>open('interview',i)}><CalendarClock size={18}/> Reschedule</Btn><Btn disabled={busy} onClick={()=>{if(window.confirm('Cancel this interview? The candidate will see its cancelled status.'))mutate(()=>api.interviewStatus(i.id,'Cancelled'),'Interview cancelled.')}}><X size={18}/> Cancel interview</Btn><Btn kind="primary" disabled={busy||!mayComplete} onClick={()=>mutate(()=>api.interviewStatus(i.id,'Completed'),'Interview marked completed.')}><CheckCircle2 size={18}/> Mark completed</Btn></>}</div>
 {i.status==='Completed'&&<section className="v7-feedback"><h3><LockKeyhole size={18}/> Recruiter-only feedback</h3><p className="muted">Not visible to applicants. Record job-relevant observations; applicant stages are not changed automatically.</p><form key={feedback?.updated_at||i.id} onSubmit={e=>{e.preventDefault();try{const f=validateFeedback(Object.fromEntries(new FormData(e.currentTarget)));mutate(()=>api.interviewFeedback(i.id,f),'Private feedback saved.')}catch(e){window.alert(e.message)}}}>
 <Field label="Interview result"><select name="outcome" defaultValue={feedback?.outcome||'Pending'}>{feedbackOutcomes.map(o=><option key={o}>{o}</option>)}</select></Field><Field label="Feedback notes"><textarea name="notes" maxLength={3000} rows={4} defaultValue={feedback?.notes||''} placeholder="Relevant technical or communication observations and follow-up"/></Field><Btn kind="primary" type="submit" disabled={busy}><MessageSquare size={17}/> Save feedback</Btn></form></section>}
 </>}
 </div>;
}
