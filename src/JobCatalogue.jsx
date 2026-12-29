import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Globe2,Search,Bookmark,ExternalLink,MapPin,RefreshCw,Clock,Sparkles,BriefcaseBusiness,Code2,Brain,ChartNoAxesCombined,Cloud,ShieldCheck,Palette,Megaphone,Wallet,Users,TrendingUp,Headphones,ChevronLeft,ChevronRight,Layers3} from 'lucide-react';
import {SUPABASE,externalJobApi} from './supabase';
import {domains,catalogueTarget,catalogueJobs,filterCatalogue} from './job-catalogue';
import {remoteCountries,remoteSeniorities,remoteEmployment} from './remote-resume-match';
import {himalayasRecord,salaryText} from './external-jobs';
const icons={software:Code2,ai:Brain,data:ChartNoAxesCombined,cloud:Cloud,security:ShieldCheck,design:Palette,marketing:Megaphone,finance:Wallet,hr:Users,sales:TrendingUp,support:Headphones};
const pageSize=12;
const date=v=>new Date(v).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
const label=id=>domains.find(d=>d.id===id)?.label||'Other';
export default function JobCatalogue({saved,save,busy,trackerError,trackerLoading,onMatch,notify}){
 const [country,setCountry]=useState(''),[applied,setApplied]=useState(''),[payload,setPayload]=useState(null),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [domain,setDomain]=useState(''),[keyword,setKeyword]=useState(''),[seniority,setSeniority]=useState(''),[employment,setEmployment]=useState(''),[salaryOnly,setSalaryOnly]=useState(false),[sort,setSort]=useState('domain'),[page,setPage]=useState(1),[now,setNow]=useState(Date.now);
 const req=useRef(0),mounted=useRef(false);
 async function load(value){
  if(!SUPABASE)return;
  const id=++req.current;setLoading(true);setError('');setPayload(null);setPage(1);setApplied(value);
  try{
   const result=await externalJobApi.catalogue(value);
   if(!Array.isArray(result?.groups))throw Error('The catalogue is not available. Update the job discovery function and try again.');
   if(mounted.current&&id===req.current){setPayload(result);setNow(Date.now());}
  }catch(e){if(mounted.current&&id===req.current)setError(e.message||'Unable to load the job catalogue.');}
  finally{if(mounted.current&&id===req.current)setLoading(false);}
 }
 useEffect(()=>{mounted.current=true;load('');const timer=setInterval(()=>setNow(Date.now()),30000);return()=>{mounted.current=false;req.current++;clearInterval(timer)}},[]);
 const jobs=useMemo(()=>catalogueJobs(payload,now),[payload,now]);
 const counts=useMemo(()=>Object.fromEntries(domains.map(d=>[d.id,jobs.filter(j=>j.domain===d.id).length])),[jobs]);
 const filtered=useMemo(()=>filterCatalogue(jobs,{domain,keyword,seniority,employment,salaryOnly,sort,now}),[jobs,domain,keyword,seniority,employment,salaryOnly,sort,now]);
 const pages=Math.max(1,Math.ceil(filtered.length/pageSize)),shownPage=Math.min(page,pages),visible=filtered.slice((shownPage-1)*pageSize,shownPage*pageSize);
 const reset=()=>{setDomain('');setKeyword('');setSeniority('');setEmployment('');setSalaryOnly(false);setSort('domain');setPage(1)};
 const chooseDomain=value=>{setDomain(value);setPage(1)};
 const countryLabel=remoteCountries.find(([v])=>v===applied)?.[1];
 return <div className="v10-catalogue">
 <section className="card v10-hero"><div className="v10-hero-main"><div className="v10-live"><Globe2 size={16}/> External job catalogue</div><h2>Explore every career path.</h2><p>Discover up to {catalogueTarget} current remote openings across 11 domains, directly from <a href="https://himalayas.app/jobs" target="_blank" rel="noopener noreferrer">Himalayas</a>.</p><div className="v10-hero-stats"><div><strong>{payload?jobs.length:'–'}</strong><small>Active jobs</small></div><div><strong>{payload?Object.values(counts).filter(n=>n>0).length:'11'}</strong><small>{payload?'Domains available':'Career domains'}</small></div><div><strong>{payload?jobs.filter(j=>j.seniority.includes('Entry-level')||j.employment==='Intern').length:'–'}</strong><small>Entry-level / intern</small></div></div></div><div className="v10-orbit" aria-hidden="true"><div className="v10-orbit-ring"/><div className="v10-orbit-ring"/><div className="v10-orbit-ring"/><Globe2 size={70}/><span className="v10-orbit-bubble one"><Code2/></span><span className="v10-orbit-bubble two"><Palette/></span><span className="v10-orbit-bubble three"><TrendingUp/></span></div></section>
 <form className="card v10-location" onSubmit={e=>{e.preventDefault();load(country);}}>
  <label className="field"><span>Eligible from</span><select value={country} onChange={e=>setCountry(e.target.value)}>{remoteCountries.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
  <button type="submit" className="button primary" disabled={!SUPABASE||loading}><RefreshCw size={17} className={loading?'v9-spin':''}/>{loading?'Loading jobs…':country===applied?'Refresh catalogue':'Load catalogue'}</button><small>All locations includes country-restricted listings. Check eligibility before applying.</small>
 </form>
 <section className="v10-domain-section" aria-label="Career domains"><div className="v10-heading"><div><h3>Browse by domain</h3><p>Choose a career area to narrow the live catalogue.</p></div><button type="button" className={'button secondary '+(domain===''?'v10-selected':'')} onClick={()=>chooseDomain('')} aria-pressed={domain===''}><Layers3 size={17}/> All domains</button></div>
 <div className="v10-domains">{domains.map(d=>{const Icon=icons[d.id];return <button type="button" key={d.id} className={'card v10-domain '+(domain===d.id?'v10-selected':'')} aria-pressed={domain===d.id} onClick={()=>chooseDomain(d.id)}><span className="v10-domain-icon"><Icon size={21}/></span><span className="v10-domain-copy"><b>{d.label}</b><small>{payload?counts[d.id]+' live '+(counts[d.id]===1?'job':'jobs'):'Target '+d.target}</small></span>{payload&&<span className="v10-domain-number">{counts[d.id]}</span>}</button>})}</div></section>
 <div className="card v10-filters">
  <label className="field"><span>Search loaded jobs</span><input value={keyword} onChange={e=>{setKeyword(e.target.value);setPage(1)}} maxLength={120} placeholder="Title, company or skill"/></label>
  <label className="field"><span>Experience</span><select value={seniority} onChange={e=>{setSeniority(e.target.value);setPage(1)}}><option value="">Any experience</option>{remoteSeniorities.map(v=><option key={v}>{v}</option>)}</select></label>
  <label className="field"><span>Employment type</span><select value={employment} onChange={e=>{setEmployment(e.target.value);setPage(1)}}><option value="">Any type</option>{remoteEmployment.map(v=><option key={v}>{v}</option>)}</select></label>
  <label className="field"><span>Sort by</span><select value={sort} onChange={e=>{setSort(e.target.value);setPage(1)}}><option value="domain">Career domain</option><option value="recent">Recently updated</option></select></label>
  <label className="v10-check"><input type="checkbox" checked={salaryOnly} onChange={e=>{setSalaryOnly(e.target.checked);setPage(1)}}/> Salary disclosed</label><button type="button" className="button secondary" onClick={reset}>Clear filters</button>
 </div>
 {trackerError&&<div className="v8-note">Job saving is temporarily unavailable. Open My external tracker to retry.</div>}
 {error&&<div role="alert" className="v8-error">{error}<button className="button secondary" onClick={()=>load(applied)}><RefreshCw size={16}/> Retry</button></div>}
 {loading?<div className="card v8-empty" role="status"><RefreshCw className="v9-spin" size={28}/><h3>Finding jobs across 11 domains</h3><p>This may take a few moments while the provider responds.</p></div>:!SUPABASE?<div className="card v8-empty"><Globe2 size={28}/><h3>Live catalogue requires a candidate login</h3><p>Connect to the deployed Supabase workspace to see real openings. No sample jobs are presented as live listings.</p></div>:payload&&<>
  {payload.partial&&<div className="v8-note" role="status">Some domains could not be fetched{payload.rateLimited?' due to provider limits':''}. These are the available results; try refreshing later.</div>}
  {jobs.length<50&&<div className="v8-note">The provider currently returned {jobs.length} qualifying active jobs for this catalogue. The goal is at least 50 when available; closed, duplicate or unclassified listings are not counted.</div>}
  <div className="v10-heading v10-results"><div><h3>{domain?label(domain):'All career opportunities'}</h3><p>{filtered.length} of {jobs.length} active jobs · {countryLabel}{payload.fetchedAt?' · Fetched '+new Date(payload.fetchedAt).toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'}):''}</p></div><small>Applications are completed on Himalayas.</small></div>
  {visible.length? <div className="v8-job-grid">{visible.map(job=>{const Icon=icons[job.domain]||BriefcaseBusiness;const isSaved=saved.has('Himalayas:'+job.guid);return <article className="card v8-job v10-job" key={job.guid}><div className="v10-job-category"><span><Icon size={15}/>{label(job.domain)}</span><span className="v8-source">Himalayas</span></div><div><h3>{job.title}</h3><p className="muted">{job.company}</p></div><div className="v8-meta"><span><MapPin size={15}/>{job.locations.length?job.locations.join(', '):'Worldwide location (check time zone)'}</span><span><Clock size={15}/>{job.employment||'Type not disclosed'}</span></div><b className="v8-salary">{salaryText(job)}</b>{job.excerpt&&<p className="v8-excerpt">{job.excerpt}</p>}<div className="tags">{[...new Set([...job.seniority,...job.categories])].slice(0,5).map(v=><span className={v==='Entry-level'?'matched':''} key={v}>{v}</span>)}</div><small className="muted">Listed until {date(job.expiresAt)}{job.timezones.length?' · Check time-zone eligibility':''}</small><div className="v10-job-actions"><a className="button primary v8-link" href={job.applicationLink} target="_blank" rel="noopener noreferrer">View & apply <ExternalLink size={15}/></a><button type="button" className="button secondary" disabled={!!busy||!!trackerError||trackerLoading||isSaved} onClick={()=>{try{save(himalayasRecord(job))}catch(e){notify(e.message,true)}}}><Bookmark size={16}/>{isSaved?'Saved':'Save'}</button><button type="button" className="button secondary v10-match-button" onClick={()=>onMatch(job)}><Sparkles size={16}/> Match my resume</button></div></article>})}</div>:<div className="card v8-empty"><Search size={28}/><h3>No jobs match these filters</h3><p>Try another career domain, clear filters or load a different location.</p><button className="button secondary" type="button" onClick={reset}>Clear filters</button></div>}
  {pages>1&&<div className="v8-pagination v10-pagination"><span>Page {shownPage} of {pages}</span><button type="button" className="button secondary" disabled={shownPage<=1} onClick={()=>setPage(shownPage-1)}><ChevronLeft size={16}/> Previous</button><button type="button" className="button secondary" disabled={shownPage>=pages} onClick={()=>setPage(shownPage+1)}>Next <ChevronRight size={16}/></button></div>}
 </>}
 </div>
}
