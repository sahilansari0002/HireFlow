import React,{useState,useEffect} from 'react';
import {ShieldCheck,Workflow,RefreshCw,LogOut,Clock,LockKeyhole,CheckCircle2} from 'lucide-react';
import ProfileV6 from './ProfileV6';
import {api} from './data';
export default function RecruiterOnboarding({data,refresh,notify,leave,theme,toggleTheme}){
 const [photo,setPhoto]=useState(''),[checking,setChecking]=useState(false);
 const status=data.verification?.status||'Unverified';
 useEffect(()=>{let alive=true;api.avatar(data.user.id).then(blob=>{if(alive&&blob)setPhoto(URL.createObjectURL(blob));}).catch(()=>{});return()=>{alive=false;};},[data.user.id]);
 useEffect(()=>()=>{if(photo)URL.revokeObjectURL(photo)},[photo]);
 async function check(){setChecking(true);try{await refresh();notify('Verification status refreshed.');}catch(e){notify(e.message,true);}finally{setChecking(false);}}
 return <div className="v7-onboarding"><header><div className="brand"><span className="logo"><Workflow size={24}/></span><span>hire<span className="brand-accent">flow</span>.</span></div><div className="v7-onboard-actions"><button className="button secondary" onClick={check} disabled={checking}><RefreshCw size={17}/> {checking?'Checking…':'Refresh status'}</button><button className="button ghost" onClick={leave}><LogOut size={17}/> Sign out</button></div></header>
 <main><section className="v7-onboard-banner"><div className="v7-onboard-symbol">{status==='Pending'?<Clock size={35}/>:<ShieldCheck size={35}/>}</div><div><span className="eyebrow">RECRUITER ONBOARDING</span><h1>{status==='Pending'?'Your request is awaiting review':status==='Rejected'?'Update your verification request':'Complete your recruiter profile'}</h1><p>{status==='Pending'?'An authorized reviewer will check your company affiliation. Your recruiter workspace unlocks after approval.':status==='Rejected'?'Read the review note and submit updated company evidence.':'Save your company information and submit a redacted employee badge. Your account has no recruiter permissions yet.'}</p></div></section>
 <div className="v7-onboard-steps"><span className="done"><CheckCircle2 size={18}/> Account created</span><span className={status==='Pending'?'done':''}><ShieldCheck size={18}/> Company verification</span><span><LockKeyhole size={18}/> Recruiter access locked</span></div>
 <ProfileV6 data={data} photo={photo} onPhoto={blob=>setPhoto(blob?URL.createObjectURL(blob):'')} refresh={refresh} notify={notify} theme={theme} toggleTheme={toggleTheme} page="Profile"/>
 </main></div>;
}
