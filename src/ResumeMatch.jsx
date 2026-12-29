import React,{useMemo,useState} from 'react';
import {Sparkles,FileText,Upload,CheckCircle2,Target,BookOpen,ShieldCheck,X,Lightbulb,Globe2,BriefcaseBusiness} from 'lucide-react';
import {analyzeResume} from './resume-match';
import {api} from './data';
import {SUPABASE} from './supabase';
import RemoteResumeJobs from './RemoteResumeJobs';
import {detectResumeSkills} from './remote-resume-match';

export default function ResumeMatch({data,notify,selectedListing,clearListing}){
 const jobs=data.jobs.filter(j=>j.status==='Published');
 const [jobId,setJobId]=useState(jobs[0]?.id||''),[resume,setResume]=useState(''),[result,setResult]=useState(null),[source,setSource]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [mode,setMode]=useState('remote');
 const resumeSkills=useMemo(()=>detectResumeSkills(resume),[resume]);
 const hasResume=resume.trim().length>=8;
 const job=jobs.find(j=>j.id===Number(jobId));
 const clear=()=>{setResume('');setResult(null);setSource('');setError('');};
 const loadPdf=async(fileOrPromise,label)=>{
  setBusy(true);setError('');setResult(null);
  try{const file=await fileOrPromise;const {extractPdfText}=await import('./pdf-text');const value=await extractPdfText(file);setResume(value.text);setSource(label+' · '+value.pages+' page'+(value.pages===1?'':'s'));}
  catch(e){setError(e.message||'Unable to read PDF. Paste its text instead.');}
  finally{setBusy(false);}
 };
 const chosenPdf=e=>{const file=e.target.files?.[0];if(file)loadPdf(file,file.name);e.target.value='';};
 const fromApplication=async(a)=>{await loadPdf(api.downloadResume(a).then(b=>new File([b],'resume.pdf',{type:'application/pdf'})),'Application resume');};
 const submit=e=>{e.preventDefault();if(mode!=='internal')return;setError('');try{if(!job)throw Error('Select a published job.');setResult(analyzeResume(job,resume));}catch(e){setError(e.message)}};
 return <>
  <div className="page-heading"><div><h1>Resume skill match <Sparkles size={25}/></h1><p>Compare your resume with HireFlow openings and live remote opportunities.</p></div></div>
  <div className="match-private"><ShieldCheck size={20}/><div><b>Private analysis</b><p>Your resume is analyzed on this device. The remote job provider receives only the search keyword and filters you submit, never your resume or score.</p></div></div>
  <div className="v9-match-tabs" role="tablist" aria-label="Resume matching mode">
   <button type="button" id="v9-tab-remote" role="tab" aria-selected={mode==='remote'} aria-controls="v9-match-panel" onClick={()=>setMode('remote')}><Globe2 size={18}/> Remote job matches</button>
   <button type="button" id="v9-tab-internal" role="tab" aria-selected={mode==='internal'} aria-controls="v9-match-panel" onClick={()=>setMode('internal')}><BriefcaseBusiness size={18}/> HireFlow jobs</button>
  </div>
  <div role="tabpanel" id="v9-match-panel" aria-labelledby={mode==='remote'?'v9-tab-remote':'v9-tab-internal'}>
  <div className="v6-match-grid">
   <section className="card panel v6-match-input">
    <div className="card-heading"><div><h2>{mode==='remote'?'Your resume':'Analyze your resume'}</h2><p>{mode==='remote'?'Upload or paste your resume to detect skill mentions.':'Select a position and provide your resume.'}</p></div><Target size={24}/></div>
    <form onSubmit={submit}>
     {mode==='internal'&&<label className="field"><span>Target role</span><select value={jobId} required onChange={e=>{setJobId(e.target.value);setResult(null);}}><option value="" disabled>Select a published job</option>{jobs.map(j=><option key={j.id} value={j.id}>{j.title}</option>)}</select></label>}
     {mode==='internal'&&job&&<div className="match-job"><b>{job.title}</b><p>{job.company||job.department} · {job.location} · {job.type}</p><div className="tags">{job.skills.split(/[,;\n]/).map((s,i)=><span key={i}>{s.trim()}</span>)}</div><details><summary>View job description</summary><p>{job.description}</p></details></div>}
     <label className="match-upload"><Upload size={22}/><div><strong>Choose a PDF resume</strong><small>PDF up to 5 MiB · text-based, up to 30 pages</small></div><input aria-label="Upload PDF resume" type="file" accept=".pdf,application/pdf" disabled={busy} onChange={chosenPdf}/></label>
     {SUPABASE&&data.applications.length>0&&<label className="field"><span>Or use a resume from your application</span><select aria-label="Use application resume" disabled={busy} value="" onChange={e=>{const a=data.applications.find(x=>x.id===Number(e.target.value));if(a)fromApplication(a);}}><option value="">Choose an application</option>{data.applications.map(a=><option key={a.id} value={a.id}>{data.jobs.find(j=>j.id===a.jobId)?.title||'Application'} · {a.stage}</option>)}</select></label>}
     {source&&<div className="match-source"><FileText size={16}/><span>{source}</span><button type="button" className="icon-btn" onClick={clear} disabled={busy} aria-label="Clear resume"><X size={16}/></button></div>}
     <label className="field"><span>Resume text (editable)</span><textarea placeholder="Paste your resume, or extract text from a PDF above. Scanned PDFs can be entered manually." value={resume} required minLength={8} maxLength={100000} rows={9} disabled={busy} onChange={e=>{setResume(e.target.value);setResult(null);}}/></label>
     <div className="match-foot"><small>{resume.length.toLocaleString()} / 100,000 characters</small><button type="button" className="button ghost" onClick={clear} disabled={busy}>Clear</button></div>
     {error&&<p role="alert" className="application-form-error">{error}</p>}
     {mode==='internal'?<button type="submit" className="button primary" disabled={busy||!job||!hasResume}><Sparkles size={18}/>{busy?'Reading PDF…':'Analyze skill match'}</button>:busy?<p role="status" className="muted">Reading PDF…</p>:null}
    </form>
   </section>
   {mode==='remote'?<section className="card panel v9-detected">
    <div className="card-heading"><div><h2>Detected skill mentions</h2><p>Updated automatically as you edit your resume.</p></div><Sparkles size={23}/></div>
    {hasResume?<><div className="v9-detected-count"><strong>{resumeSkills.length}</strong><div><b>Recognized skills</b><p>{resumeSkills.length?'Used to compare with public listing details.':'No supported skill terms were detected yet.'}</p></div></div>
     {resumeSkills.length>0?<div className="tags">{resumeSkills.map(skill=><span className="matched" key={skill}>{skill}</span>)}</div>:<p className="muted">Check the extracted text or add accurate skill names. You can still search remote jobs, but the match percentage will be unavailable.</p>}
     <div className="v9-detected-note"><ShieldCheck size={19}/><span>Skill mentions are not proof of experience. The keyword dictionary may miss specialized or unfamiliar skills. Your text and calculated scores stay in this page.</span></div>
    </>:<div className="v6-match-empty"><span><FileText size={36}/></span><h3>Discover your skill profile</h3><p>Choose a text-based PDF or paste your resume to see the skills recognized by the local matcher.</p></div>}
   </section>:<section className="card panel v6-match-result">
    <div className="card-heading"><div><h2>Match insights</h2><p>Keyword coverage, not a hiring decision.</p></div><Sparkles size={23}/></div>
    {result?<><div className="match-overview"><div className="donut" style={{background:'conic-gradient(var(--primary) '+(result.score||0)+'%,var(--border) 0)'}}><div><strong>{result.score===null?'N/A':result.score+'%'}</strong><small>Skill match</small></div></div><div><b>{result.title}</b><p>{result.matched.length} of {result.required} listed skills mentioned</p><p className="muted">Each listed skill has equal weight. Similar spellings are recognized.</p></div></div>
     <div className="match-stat-grid"><div><CheckCircle2 size={20}/><strong>{result.matched.length}</strong><small>Matched skills</small></div><div><Target size={20}/><strong>{result.missing.length}</strong><small>Skill gaps</small></div></div>
     <h3><CheckCircle2 size={18}/> Matched skills</h3>{result.matched.length?<div className="match-evidence">{result.matched.map(d=><div key={d.skill}><b>{d.skill}</b><p>{d.evidence?'“'+d.evidence+'”':'Mention found in resume text'}</p></div>)}</div>:<p className="muted">No listed skill mentions were detected.</p>}
     <h3><BookOpen size={18}/> Skills to explore</h3><div className="tags">{result.missing.length?result.missing.map(s=><span className="missing" key={s.skill}>{s.skill}</span>):<span className="matched">All listed skills mentioned</span>}</div>
     <h3><Lightbulb size={18}/> Resume improvement suggestions</h3><ul className="match-tips">{result.tips.map(s=><li key={s}>{s}</li>)}</ul><p className="muted">This tool may miss synonyms or context. A mention does not prove competence. It is not an ATS score, does not rank applicants, and never affects application status.</p>
    </>:<div className="v6-match-empty"><span><FileText size={36}/></span><h3>Ready to analyze</h3><p>Upload or paste your resume and choose a role. Your matching skills, evidence and gaps will appear here.</p></div>}
   </section>}
  </div>
  {mode==='remote'&&<RemoteResumeJobs resumeSkills={resumeSkills} hasResume={hasResume&&!busy} notify={notify} selectedListing={selectedListing} clearListing={clearListing}/>}
  </div>
 </>;
}
