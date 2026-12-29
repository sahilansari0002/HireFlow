import {safeWebsite} from './profile-details.js';
export const interviewTypes=['HR interview','Technical interview','Hiring manager interview','Final interview'];
export const interviewModes=['Online','Offline','Telephonic'];
export const feedbackOutcomes=['Pending','Passed','Not selected','Follow-up'];
export const localZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC';
export const localDateInput=value=>{const d=new Date(value);if(!Number.isFinite(d.valueOf()))return '';const n=x=>String(x).padStart(2,'0');return `${d.getFullYear()}-${n(d.getMonth()+1)}-${n(d.getDate())}T${n(d.getHours())}:${n(d.getMinutes())}`;};
export function normalizeInterview(fields,{now=Date.now()}={}){
 const date=new Date(fields.date);
 if(!Number.isFinite(date.valueOf())||date.valueOf()<=now)throw Error('Choose a future interview time.');
 if(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(fields.date)&&localDateInput(date)!==fields.date)throw Error('This local time does not exist. Choose another time.');
 const applicationId=Number(fields.applicationId),durationMinutes=Number(fields.durationMinutes),roundNumber=Number(fields.roundNumber);
 if(!Number.isSafeInteger(applicationId)||applicationId<1)throw Error('Choose a candidate application.');
 if(!Number.isInteger(durationMinutes)||durationMinutes<15||durationMinutes>180)throw Error('Choose a duration from 15 to 180 minutes.');
 if(!Number.isInteger(roundNumber)||roundNumber<1||roundNumber>20)throw Error('Round number must be 1–20.');
 const timezone=fields.timezone||localZone();
 try{new Intl.DateTimeFormat('en',{timeZone:timezone}).format(date);}catch{throw Error('Choose a supported timezone.');}
 const type=String(fields.type||''),mode=String(fields.mode||'');
 if(!interviewTypes.includes(type)||!interviewModes.includes(mode))throw Error('Select a valid interview type and mode.');
 const out={applicationId,date:date.toISOString(),timezone,durationMinutes,roundNumber,type,mode};
 for(const [key,limit] of Object.entries({link:500,platform:120,panel:500,location:500,instructions:2000})){out[key]=String(fields[key]||'').trim();if(out[key].length>limit)throw Error(key+' is too long.');}
 if(out.link&&!safeWebsite(out.link))throw Error('Enter a valid HTTP or HTTPS meeting link.');
 if(mode==='Offline'&&!out.location)throw Error('Enter the office or interview location.');
 if(mode!=='Online'){out.link='';out.platform='';}
 if(mode!=='Offline')out.location='';
 return out;
}
export function intersectInterviews(a,b){
 const startA=+new Date(a.date),startB=+new Date(b.date),endA=startA+Number(a.durationMinutes||30)*60000,endB=startB+Number(b.durationMinutes||30)*60000;
 return startA<endB&&startB<endA;
}
export function displayInterviewTime(i,zone=localZone()){
 const date=new Date(i.date),end=new Date(date.valueOf()+Number(i.durationMinutes||30)*60000);
 if(!Number.isFinite(date.valueOf()))return 'Time unavailable';
 try{
 const day=new Intl.DateTimeFormat(undefined,{timeZone:zone,weekday:'short',day:'numeric',month:'short',year:'numeric'}).format(date);
 const f=new Intl.DateTimeFormat(undefined,{timeZone:zone,hour:'numeric',minute:'2-digit'});
 const zoneName=new Intl.DateTimeFormat(undefined,{timeZone:zone,timeZoneName:'short'}).formatToParts(date).find(p=>p.type==='timeZoneName')?.value||zone;
 return `${day} · ${f.format(date)}–${f.format(end)} ${zoneName}`;
 }catch{return date.toLocaleString();}
}
export function validateFeedback(data){
 const outcome=String(data.outcome||''),notes=String(data.notes||'').trim();
 if(!feedbackOutcomes.includes(outcome)||notes.length>3000)throw Error('Invalid feedback. Notes must be at most 3,000 characters.');
 return {outcome,notes};
}
