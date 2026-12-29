import React,{useEffect,useState} from 'react';
import {BadgeCheck,Building2,Camera,CheckCircle2,FileImage,FileText,LockKeyhole,ShieldCheck,Trash2,Upload,UserRound,Sun,Moon,AlertCircle} from 'lucide-react';
import {api,DEMO} from './data';
import {SUPABASE} from './supabase';
import {prepareImage,profileCompletion,validateProfile,safeWebsite} from './profile-details';

const acceptedImages="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp";
const initials=name=>String(name||'HF').split(' ').map(s=>s[0]).join('').slice(0,2).toUpperCase();
export function ProfileAvatar({name,photo,size=36}){return <span className="avatar v6-avatar" style={{width:size,height:size,background:'#e8deff'}}>{photo?<img src={photo} alt="" onError={e=>e.currentTarget.style.visibility='hidden'}/>:initials(name)}</span>}
export function VerifiedBadge(){return <span className="verified-recruiter" title="Company proof reviewed by a HireFlow administrator; not a guarantee of legitimacy"><BadgeCheck size={16}/> Verified recruiter</span>}
function Status({value}){return <span className={'v6-status '+String(value||'Unverified').toLowerCase()}>{value==='Verified'?<BadgeCheck size={16}/>:<ShieldCheck size={15}/>} {value||'Unverified'}</span>}
function Field({label,name,value='',type='text',maxLength=120,required=false,rows,placeholder}){return <label className="field"><span>{label}</span>{rows?<textarea name={name} defaultValue={value} required={required} rows={rows} maxLength={maxLength} placeholder={placeholder}/>:<input name={name} type={type} defaultValue={value} maxLength={maxLength} required={required} placeholder={placeholder}/>}</label>}
function Btn({children,onClick,type='button',kind='secondary',disabled=false}){return <button type={type} className={'button '+kind} disabled={disabled} onClick={onClick}>{children}</button>}

function VerificationPanel({user,record,refresh,notify}){
 const [file,setFile]=useState(null),[redacted,setRedacted]=useState(false),[busy,setBusy]=useState(false),[removed,setRemoved]=useState(false),[error,setError]=useState('');
 useEffect(()=>{setRemoved(false);setFile(null);setRedacted(false);setError('');},[record?.request_id,record?.status]);
 const status=record?.status||'Unverified',canSubmit=!['Pending','Verified'].includes(status);
 const complete=user.company?.trim().length>=2&&user.designation?.trim().length>=2&&user.company_about?.trim().length>=10;
 const action=async(fn)=>{setBusy(true);setError('');try{await fn();await refresh();}catch(e){setError(e.message||'Could not complete the action.');}finally{setBusy(false);}};
 const submit=()=>action(async()=>{if(!file||!redacted)throw Error('Choose a redacted employee ID and confirm the instructions.');const blob=await prepareImage(file,{proof:true});await api.submitVerification(user,blob,record);notify('Verification request submitted. An administrator will review it.');setFile(null);setRedacted(false);});
 return <section className="card panel v6-verification">
  <div className="card-heading"><div><h2><ShieldCheck size={21}/> Recruiter verification</h2><p>Request a manual review of your company affiliation.</p></div><Status value={status}/></div>
  {!SUPABASE?<p className="muted">Verification documents are accepted only in the connected HireFlow workspace, not in the demo or standalone Java mode.</p>:<>
    <div className="v6-status-panel"><b>{status==='Verified'?'Your employer details were reviewed':status==='Pending'?'Waiting for administrator review':status==='Rejected'?'Your request was not approved':'Verify your company affiliation'}</b><p>{status==='Verified'?'Matching job listings can display a verified recruiter badge. This is a manual review, not a guarantee of legitimacy.':status==='Pending'?'Your profile and submitted proof are awaiting review. You can withdraw your request below.':'Save your company details first, then submit a company-issued employee ID.'}</p>{record?.review_reason&&<p><strong>Review note:</strong> {record.review_reason}</p>}{record?.submitted_at&&<small>Submitted {new Date(record.submitted_at).toLocaleDateString()}</small>}</div>
    {canSubmit&&<><div className="verification-notice"><LockKeyhole size={20}/><div><b>Protect your identity</b><p>Upload only a company-issued employee badge with your name and company visible. Cover employee numbers, QR codes, addresses and other unnecessary details. Do not upload Aadhaar, PAN, passports or other government IDs. Only you and authorized reviewers can access the pending proof.</p></div></div>
      {!complete&&<p className="application-form-error">Save company name, designation and about-company details before requesting verification.</p>}
      {complete&&<><label className="field"><span>Redacted employee ID photo</span><input type="file" accept={acceptedImages} disabled={busy} onChange={e=>{setFile(e.target.files?.[0]||null);setError('')}}/></label><label className="v6-check"><input type="checkbox" checked={redacted} onChange={e=>setRedacted(e.target.checked)}/><span>I confirm this is a redacted company-issued employee ID, not a government ID.</span></label><Btn kind="primary" disabled={busy||!file||!redacted} onClick={submit}><Upload size={17}/>{busy?'Submitting…':'Submit for verification'}</Btn></>}
    </>}
    {status==='Pending'&&<Btn disabled={busy} onClick={()=>{if(!window.confirm('Withdraw this request and remove the uploaded proof?'))return;action(async()=>{await api.cancelVerification(record);try{await api.removeProof(record);notify('Request withdrawn and proof removed.')}catch{notify('Request withdrawn. Use Remove proof to retry deletion.',true)}});}}>Withdraw request</Btn>}
    {record&&status!=='Pending'&&!removed&&<div className="proof-removal"><div><b>Remove previously uploaded proof</b><p>After a review, you can delete the ID image while keeping the review record. The next request requires new proof.</p></div><Btn disabled={busy} onClick={()=>{if(!window.confirm('Remove this previously uploaded proof?'))return;action(async()=>{await api.removeProof(record);setRemoved(true);notify('Proof removed.');});}}><Trash2 size={16}/> Remove proof</Btn></div>}
    {error&&<p role="alert" className="application-form-error">{error}</p>}
  </>}
 </section>;
}

export default function ProfileV6({data,photo,onPhoto,refresh,notify,theme,toggleTheme,page}){
 const u=data.user,recruiter=u.role==='RECRUITER'||u.recruiter_requested===true,extended=SUPABASE||DEMO;
 const [saving,setSaving]=useState(false),[photoBusy,setPhotoBusy]=useState(false),[error,setError]=useState('');
 const completion=profileCompletion(u,photo);
 async function save(e){e.preventDefault();setSaving(true);setError('');try{const form=Object.fromEntries(new FormData(e.target));const f=validateProfile(form,recruiter&&extended);await api.profile(f);await refresh();notify('Profile saved.');}catch(e){setError(e.message);}finally{setSaving(false);}}
 async function choosePhoto(e){const f=e.target.files?.[0];e.target.value='';if(!f)return;setPhotoBusy(true);try{const blob=await prepareImage(f);if(SUPABASE)await api.uploadAvatar(u.id,blob);onPhoto(blob);notify('Profile photo updated.');}catch(e){notify(e.message,true);}finally{setPhotoBusy(false);}}
 async function removePhoto(){setPhotoBusy(true);try{if(SUPABASE)await api.removeAvatar(u.id);onPhoto(null);notify('Profile photo removed.');}catch(e){notify(e.message,true);}finally{setPhotoBusy(false);}}
 if(page==='Settings')return <><div className="page-heading"><div><h1>Settings</h1><p>Manage your workspace preferences.</p></div></div><section className="card panel"><div className="setting-row"><div><b>Appearance</b><p>Switch between light and dark mode.</p></div><Btn onClick={toggleTheme}>{theme==='dark'?<Sun size={18}/>:<Moon size={18}/>} {theme==='dark'?'Light mode':'Dark mode'}</Btn></div><hr/><p>To update your personal information, select Profile in the sidebar.</p></section></>;
 return <>
  <div className="page-heading"><div><h1>Profile</h1><p>Manage your professional information and identity.</p></div></div>
  <div className="profile-v6-header card">
   <div className="profile-v6-person"><ProfileAvatar name={u.name} photo={photo} size={88}/><div><h2>{u.name} {recruiter&&data.verification?.status==='Verified'&&<BadgeCheck size={21} className="verified-blue"/>}</h2><p>{recruiter?u.designation||'Recruiter':u.headline||'Candidate'}</p><small>{u.email}</small>{recruiter&&<div><Status value={data.verification?.status}/></div>}</div></div>
   <div className="profile-photo-actions">{extended&&<><label className="button secondary photo-picker"><Camera size={17}/>{photoBusy?'Processing…':photo?'Change photo':'Set profile photo'}<input type="file" accept={acceptedImages} disabled={photoBusy} onChange={choosePhoto} aria-label="Set profile photo"/></label>{photo&&<Btn disabled={photoBusy} onClick={removePhoto}><Trash2 size={16}/> Remove</Btn>}</>}<small>Photo visible in your own workspace. JPEG, PNG or WebP.</small></div>
  </div>
  <div className="v6-profile-grid">
   <section className="card panel profile-panel v6-profile-form">
    <div className="card-heading"><div><h2>{recruiter?'Professional and company details':'Professional details'}</h2><p>Keep your profile up to date.</p></div><UserRound size={22}/></div>
    <form onSubmit={save}>
      <Field label="Full name *" name="name" required value={u.name}/>
      {recruiter?extended&&<>
        <div className="form-grid"><Field label="Company name *" name="company" required value={u.company}/><Field label="Designation *" name="designation" required value={u.designation}/></div>
        <Field label="About the company *" name="company_about" value={u.company_about} required rows={4} maxLength={2000} placeholder="What the organization does and your recruiting role"/>
        <div className="form-grid"><Field label="Company email (optional)" name="company_email" type="email" value={u.company_email} maxLength={254}/><Field label="Company website (optional)" name="company_website" type="url" value={u.company_website} maxLength={500}/></div>
        <Field label="LinkedIn profile (optional)" name="linkedin_url" type="url" value={u.linkedin_url} maxLength={500}/>
        {['Pending','Verified'].includes(data.verification?.status)&&<p className="verification-notice"><AlertCircle size={18}/> Changing employer-identifying details invalidates your current verification.</p>}
        <p className="muted">Company email is optional and self-reported; only manual review grants the badge.</p>
      </>:<>
        <Field label="Professional headline" name="headline" value={u.headline} maxLength={160}/><Field label="Location" name="location" value={u.location}/>
        <Field label="Technical skills" name="skills" value={u.skills} rows={3} maxLength={1200}/>
        {extended&&<><Field label="Education and qualifications" name="education" value={u.education} rows={3} maxLength={2000}/><Field label="Work experience and internships" name="experience" value={u.experience} rows={4} maxLength={3000}/><Field label="Certifications" name="certifications" value={u.certifications} rows={3} maxLength={2000}/><Field label="Achievements" name="achievements" value={u.achievements} rows={3} maxLength={2000}/><Field label="LinkedIn URL" name="linkedin_url" type="url" value={u.linkedin_url} maxLength={500}/><Field label="GitHub URL" name="github_url" type="url" value={u.github_url} maxLength={500}/><Field label="Portfolio URL" name="portfolio_url" type="url" value={u.portfolio_url} maxLength={500}/></>}
      </>}
      {error&&<p className="application-form-error" role="alert">{error}</p>}
      <Btn type="submit" kind="primary" disabled={saving}><CheckCircle2 size={17}/>{saving?'Saving…':'Save profile'}</Btn>
    </form>
   </section>
   <div className="v6-profile-aside">
     {extended&&<section className="card panel"><div className="card-heading"><div><h2>Profile completion</h2><p>{completion.filled} of {completion.total} fields completed</p></div><strong className="completion-number">{completion.score}%</strong></div><div className="completion-track"><div style={{width:completion.score+'%'}}/></div><p className="muted">Optional details improve your profile. A complete profile does not verify your identity.</p></section>}
     {recruiter&&<VerificationPanel user={u} record={data.verification} refresh={refresh} notify={notify}/>}
     {!recruiter&&<section className="card panel"><h2><ShieldCheck size={20}/> Your information</h2><p>Profile details and photo are private to your account. Only submitted applications and their resumes are shared with the associated recruiter.</p></section>}
   </div>
  </div>
 </>;
}
