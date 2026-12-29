import React,{useState,useEffect,useRef} from 'react';
import {ArrowLeft,BriefcaseBusiness,CheckCircle2,ShieldCheck,UserRound,Workflow,LoaderCircle,LockKeyhole,CalendarDays,X} from 'lucide-react';
import {SUPABASE} from './supabase';
import {DEMO} from './data';
export function LoadingScreen({message='Opening HireFlow…',inline=false}){return <div className={inline?'v7-inline-loader':'v7-loading-screen'} role="status" aria-live="polite"><div className="v7-loading-logo"><Workflow size={34}/><span className="v7-loading-orbit"/></div><strong>hire<span>flow</span>.</strong><div className="v7-loading-track"><i/></div><p>{message}</p></div>}
export default function AuthV7({auth,setAuth,close,login,busy,error,enter}){
 const {role='candidate',action='login'}=auth,recruiter=role==='recruiter',register=action==='register';
 const [showPassword,setShowPassword]=useState(false);
 const dialog=useRef(null),closeRef=useRef(close),busyRef=useRef(busy);
 closeRef.current=close; busyRef.current=busy;
 useEffect(()=>{
   const previous=document.activeElement,overflow=document.body.style.overflow;
   document.body.style.overflow='hidden';dialog.current?.querySelector('button:not([disabled])')?.focus();
   const keys=e=>{
     if(e.key==='Escape'&&!busyRef.current){e.preventDefault();closeRef.current();return}
     if(e.key==='Tab'){const items=[...dialog.current?.querySelectorAll('button:not([disabled]),input:not([disabled]),a[href]')||[]].filter(el=>el.getClientRects().length);if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&(document.activeElement===first||!dialog.current?.contains(document.activeElement))){e.preventDefault();last.focus()}else if(!e.shiftKey&&(document.activeElement===last||!dialog.current?.contains(document.activeElement))){e.preventDefault();first.focus()}}
   };
   document.addEventListener('keydown',keys);
   return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',keys);previous?.focus?.()};
 },[]);
 const change=(r,a)=>{setShowPassword(false);setAuth({role:r,action:a});};
 return <div ref={dialog} className="v7-auth-overlay" role="dialog" aria-modal="true" aria-label={recruiter?'Recruiter portal':'Candidate portal'}>
 <div className="v7-auth-shell">
 <aside className="v7-auth-visual"><div className="v7-auth-brand"><Workflow/> hire<span>flow.</span></div><div className="v7-auth-orb" aria-hidden="true"><i/><i/><i/><span/><b/></div><div className="v7-auth-story"><span className="eyebrow"><LockKeyhole size={16}/> Secure workspace</span><h2>{recruiter?'Build your next great team.':'Find the work that fits you.'}</h2><p>{recruiter?'Verified recruiter access, a clear hiring pipeline and organized interviews.':'Discover jobs, build your profile and track every application.'}</p><div><CheckCircle2 size={19}/> {recruiter?'Manual company review':'Private application information'}</div><div><CalendarDays size={19}/> Interview schedules in one place</div></div></aside>
 <main className="v7-auth-content"><button className="icon-btn v7-auth-close" type="button" disabled={busy} aria-label="Close sign-in" onClick={close}><X size={22}/></button>
 <div className="v7-auth-tabs" aria-label="Select portal"><button type="button" className={!recruiter?'selected':''} aria-pressed={!recruiter} disabled={busy} onClick={()=>change('candidate','login')}><UserRound size={19}/> Candidate</button><button type="button" className={recruiter?'selected':''} aria-pressed={recruiter} disabled={busy} onClick={()=>change('recruiter','login')}><BriefcaseBusiness size={19}/> Recruiter</button></div>
 <h1>{register?recruiter?'Create recruiter account':'Create candidate account':recruiter?'Recruiter login':'Candidate login'}</h1><p className="muted">{register&&recruiter?'Create your sign-in, confirm email and complete company verification.':register?'Create your HireFlow account.':recruiter?'Sign in to manage hiring or finish your verification.':'Sign in to manage your job applications.'}</p>
 {DEMO?<div className="v7-demo-auth"><p>This local preview uses fictional accounts. No real account or ID is collected.</p><button className="button primary" disabled={busy} onClick={()=>{close();enter(role)}}>Explore {role} demo</button>{recruiter&&<div className="verification-notice"><ShieldCheck size={18}/> Live recruiter registration requires email confirmation and a manual employee ID review.</div>}<p className="muted">{register?'Already have an account?':'New to HireFlow?'} <button className="link" type="button" onClick={()=>change(role,register?'login':'register')}>{register?'Sign in':'Create account'}</button></p></div>:<form key={role+action} onSubmit={e=>{e.preventDefault();login(auth,Object.fromEntries(new FormData(e.currentTarget)))}}>
 {register&&<label className="field"><span>Full name</span><input name="name" required maxLength={120} autoComplete="name" placeholder="Your full name"/></label>}
 <label className="field"><span>Email address</span><input name="email" type="email" required autoComplete="email" placeholder="you@example.com"/></label>
 <label className="field"><span>Password</span><div className="v7-password"><input name="password" type={showPassword?'text':'password'} required minLength={register?8:1} autoComplete={register?'new-password':'current-password'}/><button type="button" className="link" onClick={()=>setShowPassword(v=>!v)}>{showPassword?'Hide':'Show'}</button></div></label>
 {register&&recruiter&&<div className="verification-notice"><ShieldCheck size={20}/><p>After email confirmation, enter company details and upload a redacted company-issued employee badge. Job posting stays locked until approved. Government IDs are not accepted.</p></div>}
 {error&&<p className="application-form-error" role="alert">{error}</p>}
 <button className="button primary v7-auth-submit" type="submit" disabled={busy}>{busy?<><LoaderCircle size={19} className="v7-spin"/> Please wait…</>:register?'Create account':'Sign in'}</button>
 <p className="muted">{register?'Already have an account?':'New to HireFlow?'} <button type="button" className="link" disabled={busy||(!SUPABASE&&recruiter&&!register)} onClick={()=>change(role,register?'login':'register')}>{register?'Sign in':'Create account'}</button></p>
 {!SUPABASE&&recruiter&&<p className="demo-note">Standalone Java supports existing recruiter login only. Recruiter registration and verification require the connected Supabase mode.</p>}
 </form>}
 <button type="button" className="link v7-back-link" disabled={busy} onClick={close}><ArrowLeft size={16}/> Back to website</button>
 </main></div></div>;
}
