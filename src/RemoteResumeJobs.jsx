import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Globe2,Search,Bookmark,ExternalLink,BriefcaseBusiness,MapPin,Clock,RefreshCw,ChevronLeft,ChevronRight,CheckCircle2,Target,Lightbulb} from 'lucide-react';
import {SUPABASE,externalJobApi} from './supabase';
import {himalayasRecord,salaryText} from './external-jobs';
import {remoteCountries,remoteSeniorities,remoteEmployment,remoteSearchRequest,suggestedKeywords,rankRemoteListings,disclosedSalary,validRemoteListing,matchRemoteListing} from './remote-resume-match';

import {catalogueJobs,filterCatalogue} from './job-catalogue';

const defaults={country:'IN',seniority:'',employment:''};
const date=value=>new Date(value).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'});
function Field({label,children}){return <label className="field"><span>{label}</span>{children}</label>}
function JobMatchCard({item,onSave,saving,saved,canSave}){
 const {job,score,signals,matched,missing}=item;
 let level=score===null?'unknown':score>=75?'strong':score>=50?'partial':'low';
 return <article className="card v9-job">
  <div className="v9-job-top"><span className="v8-job-icon"><BriefcaseBusiness size={22}/></span><div><h3>{job.title}</h3><p>{job.company}</p></div><span className="v8-source">Himalayas</span></div>
  <div className="v9-job-meta"><span><MapPin size={16}/>{Array.isArray(job.locations)&&job.locations.length?job.locations.join(', '):'Check location eligibility'}</span><span><Clock size={16}/>{job.employment||'Employment not specified'}</span></div>
  {Array.isArray(job.seniority)&&job.seniority.length>0&&<p className="v9-seniority">{job.seniority.join(' · ')}</p>}
  <strong className="v9-salary">{disclosedSalary(job)?salaryText(job):'Salary not disclosed'}</strong>
  <div className={'v9-score v9-score-'+level}>
   <div className="v9-score-heading"><div><b>Estimated skill match</b><small>{signals.length?matched.length+' of '+signals.length+' detected listing signals mentioned':'No recognized listing skills'}</small></div><strong>{score===null?'N/A':score+'%'}</strong></div>
   {score!==null?<div className="v9-track" role="progressbar" aria-label="Estimated skill match" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score}><span style={{width:score+'%'}}/></div>:<p>Not enough recognized skill data for a percentage.</p>}
  </div>
  {matched.length>0&&<div className="v9-skill-group"><h4><CheckCircle2 size={15}/> Matched mentions</h4><div className="tags">{matched.map(skill=><span className="matched" key={skill}>{skill}</span>)}</div></div>}
  {missing.length>0&&<div className="v9-skill-group"><h4><Target size={15}/> Skills not mentioned</h4><div className="tags">{missing.map(skill=><span className="missing" key={skill}>{skill}</span>)}</div></div>}
  {job.excerpt&&<details className="v9-listing-excerpt"><summary>Listing excerpt</summary><p>{job.excerpt}</p></details>}
  <small className="muted">Listed until {date(job.expiresAt)}{Array.isArray(job.timezones)&&job.timezones.length?' · Check time-zone eligibility':''}</small>
  <div className="v8-actions"><a className="button secondary v8-link" href={job.applicationLink} target="_blank" rel="noopener noreferrer">Apply on Himalayas <ExternalLink size={15}/></a><button type="button" className="button primary" disabled={!canSave||saving||saved} onClick={()=>onSave(job)}><Bookmark size={16}/>{saved?'Saved':saving?'Saving…':'Save job'}</button></div>
 </article>;
}
export default function RemoteResumeJobs({resumeSkills,hasResume,notify,selectedListing,clearListing}){
 const [filters,setFilters]=useState(defaults),[query,setQuery]=useState(null),[applied,setApplied]=useState(null);
 const [list,setList]=useState([]),[more,setMore]=useState(false),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [saved,setSaved]=useState(new Set()),[trackerLoading,setTrackerLoading]=useState(false),[trackerError,setTrackerError]=useState(''),[saving,setSaving]=useState('');
 const [catalogueInfo,setCatalogueInfo]=useState(null),[cataloguePage,setCataloguePage]=useState(1);
 const [salaryOnly,setSalaryOnly]=useState(false),[sort,setSort]=useState('match'),[now,setNow]=useState(Date.now);
 const mounted=useRef(false),requestId=useRef(0),saveLock=useRef(false),trackerId=useRef(0);
 const suggestions=useMemo(()=>suggestedKeywords(resumeSkills),[resumeSkills]);
 const keyword=query===null?(suggestions[0]||''):query;
 useEffect(()=>{mounted.current=true;const timer=setInterval(()=>setNow(Date.now()),30000);return()=>{mounted.current=false;requestId.current++;trackerId.current++;clearInterval(timer)}},[]);
 async function loadTracker(){
  if(!SUPABASE)return;const id=++trackerId.current;setTrackerLoading(true);setTrackerError('');
  try{
   const rows=await externalJobApi.list();
   if(mounted.current&&id===trackerId.current)setSaved(new Set((rows||[]).filter(row=>row.source==='Himalayas').map(row=>row.external_ref)));
  }catch(e){if(mounted.current&&id===trackerId.current)setTrackerError(e.message||'Unable to load saved jobs.');}
  finally{if(mounted.current&&id===trackerId.current)setTrackerLoading(false);}
 }
 useEffect(()=>{if(hasResume)loadTracker()},[hasResume]);
 useEffect(()=>{if(!hasResume){requestId.current++;setQuery(null);setList([]);setApplied(null);setCatalogueInfo(null);setMore(false);setError('');setLoading(false);}},[hasResume]);
 async function search(input){
  if(!SUPABASE||!hasResume)return;
  const id=++requestId.current;setError('');setLoading(true);setMore(false);setList([]);setCatalogueInfo(null);
  try{
   const searchFilters=remoteSearchRequest(input);setApplied(searchFilters);
   const response=await externalJobApi.search(searchFilters);
   if(mounted.current&&id===requestId.current){
    if(!Array.isArray(response?.jobs))throw Error('The job provider returned an invalid response.');
    setNow(Date.now());setList(response.jobs);setMore(response.hasMore===true);
   }
  }catch(e){if(mounted.current&&id===requestId.current)setError(e.message||'Unable to search remote jobs.')}
  finally{if(mounted.current&&id===requestId.current)setLoading(false);}
 }
 async function matchCatalogue(input){
  if(!SUPABASE||!hasResume)return;
  const id=++requestId.current;setError('');setLoading(true);setMore(false);setList([]);setCataloguePage(1);setCatalogueInfo(null);
  const {country,seniority,employment}=input;
  setApplied({country,seniority,employment,catalogue:true,page:1});
  try{
   const result=await externalJobApi.catalogue(country);
   if(!Array.isArray(result?.groups))throw Error('The catalogue is not available yet.');
   if(mounted.current&&id===requestId.current){
    const time=Date.now();const jobs=catalogueJobs(result,time);
    setNow(time);setList(filterCatalogue(jobs,{seniority,employment,now:time}));
    setCatalogueInfo({total:jobs.length,partial:!!result.partial});
   }
  }catch(e){if(mounted.current&&id===requestId.current)setError(e.message||'Unable to load the catalogue.');}
  finally{if(mounted.current&&id===requestId.current)setLoading(false);}
 }
 async function save(job){
  if(!SUPABASE||saveLock.current||saved.has(job.guid)||trackerError||trackerLoading)return;
  saveLock.current=true;setSaving(job.guid);
  try{
   // No resume text or match result is included in the V8 tracker record.
   await externalJobApi.save(himalayasRecord(job));
   if(mounted.current){setSaved(old=>new Set([...old,job.guid]));notify('Added to your external job tracker.');}
  }catch(e){if(mounted.current){notify(e.message||'Unable to save this job.',true);loadTracker();}}
  finally{saveLock.current=false;if(mounted.current)setSaving('');}
 }
 const ranked=useMemo(()=>rankRemoteListings(list,resumeSkills,{salaryOnly,now}),[list,resumeSkills,salaryOnly,now]);
 const visible=sort==='provider'?[...ranked].sort((a,b)=>a.index-b.index):ranked;
 const pageCount=Math.max(1,Math.ceil(visible.length/12)),currentPage=Math.min(cataloguePage,pageCount);
 const rendered=applied?.catalogue?visible.slice((currentPage-1)*12,currentPage*12):visible;
 const good=ranked.filter(r=>r.score!==null&&r.score>=75).length;
 const gaps=useMemo(()=>{
  const count=new Map();
  for(const row of ranked.filter(r=>r.matched.length>0).slice(0,12))for(const skill of row.missing)count.set(skill,(count.get(skill)||0)+1);
  return [...count.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,6);
 },[ranked]);
 const searchDisabled=!SUPABASE||!hasResume||loading;
 return <section className="v9-remote" aria-label="Remote job recommendations">
  <div className="v9-section-head"><div className="v9-section-icon"><Globe2 size={23}/></div><div><h2>Remote jobs from <a href="https://himalayas.app/jobs" target="_blank" rel="noopener noreferrer">Himalayas</a></h2><p>Search real remote listings, then rank the current results using your resume on this device.</p></div></div>
  {!SUPABASE&&<div className="v8-note">Local preview: resume analysis works here. Live recommendations and saved jobs require a signed-in candidate in the connected Supabase workspace.</div>}
  {selectedListing&&<section className="v10-focused" aria-label="Selected catalogue listing"><div className="v10-focused-title"><div><h3>Selected catalogue job</h3><p>{selectedListing.title} · {selectedListing.company}</p></div><button className="button secondary" type="button" onClick={clearListing}>Clear selection</button></div>{!validRemoteListing(selectedListing,now)?<div className="v8-note">This listing is no longer available. Browse the current catalogue for other roles.</div>:!hasResume?<div className="v8-note">Upload or paste your resume above to see the estimated skill match for this listing.</div>:<JobMatchCard item={{job:selectedListing,...matchRemoteListing(selectedListing,resumeSkills)}} onSave={save} saved={saved.has(selectedListing.guid)} saving={saving===selectedListing.guid} canSave={SUPABASE&&!trackerLoading&&!trackerError&&!saving}/>}</section>}
  <form className="card v9-search" onSubmit={e=>{e.preventDefault();search({...filters,q:keyword,page:1});}}>
   <div className="v9-search-fields">
    <Field label="Role or skill keyword"><input value={keyword} maxLength={100} placeholder="e.g. Java Developer" onChange={e=>setQuery(e.target.value)}/></Field>
    <Field label="Eligible from"><select value={filters.country} onChange={e=>setFilters({...filters,country:e.target.value})}>{remoteCountries.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></Field>
    <Field label="Experience"><select value={filters.seniority} onChange={e=>setFilters({...filters,seniority:e.target.value})}><option value="">Any experience</option>{remoteSeniorities.map(value=><option key={value}>{value}</option>)}</select></Field>
    <Field label="Employment"><select value={filters.employment} onChange={e=>setFilters({...filters,employment:e.target.value})}><option value="">Any type</option>{remoteEmployment.map(value=><option key={value}>{value}</option>)}</select></Field>
   </div>
   {suggestions.length>0&&<div className="v9-quick-search"><span>Suggested keywords</span><div>{suggestions.map(skill=><button className={'v9-keyword '+(keyword===skill?'chosen':'')} type="button" key={skill} aria-pressed={keyword===skill} onClick={()=>setQuery(skill)}>{skill}</button>)}</div></div>}
   <div className="v9-search-footer"><small>Only the keyword and filters you submit leave this page. Avoid entering private information in the search field.</small><button className="button primary" type="submit" disabled={searchDisabled}>{loading?<RefreshCw size={18}/>:<Search size={18}/>} {loading?'Finding jobs…':'Find matching jobs'}</button></div>
   <div className="v10-match-all"><button className="button secondary" type="button" disabled={searchDisabled} onClick={()=>matchCatalogue(filters)}><Target size={17}/> Match across all domains</button><small>Compare up to 60 current catalogue jobs using your selected location, experience and type. No resume text or score is sent.</small></div>
  </form>
  {trackerError&&<div className="v8-note" role="status">Saving jobs is temporarily unavailable. <button type="button" className="button secondary" onClick={loadTracker}><RefreshCw size={15}/> Retry tracker</button></div>}
  {error&&<div className="v8-error" role="alert">{error}{applied&&<button type="button" className="button secondary" disabled={loading||!hasResume} onClick={()=>applied.catalogue?matchCatalogue(applied):search(applied)}><RefreshCw size={15}/> Retry search</button>}</div>}
  {loading?<div className="card v9-remote-empty" role="status"><RefreshCw className="v9-spin" size={29}/><h3>Searching remote opportunities</h3><p>Matching the returned listings with your detected skills.</p></div>:
   !hasResume?<div className="card v9-remote-empty"><Bookmark size={30}/><h3>Start with your resume</h3><p>Upload a PDF or paste your resume above to unlock matching.</p></div>:
   !applied?<div className="card v9-remote-empty"><Search size={30}/><h3>{SUPABASE?'Ready to find your next role':'Ready for live search when connected'}</h3><p>{SUPABASE?'Choose a suggested keyword or enter a target role, then find matching jobs.':'Your identified skills are available above. Sign in to the connected workspace to see real listings.'}</p></div>:
   !error&&<>
    {catalogueInfo?.partial&&<div className="v8-note">Some domains were unavailable. Matching uses only the live results received.</div>}
    <div className="v9-results-toolbar"><div><strong>{visible.length} {visible.length===1?'listing':'listings'} {applied.catalogue?' across catalogue':' on this page'}</strong><p>{good>0?good+' with at least 75% keyword coverage · ':''}{applied.catalogue?'Catalogue · '+(catalogueInfo?.total||0)+' active jobs before filters':'Page '+applied.page}{applied.q?' · '+applied.q:''}</p></div><div className="v9-view-controls"><label className="v9-salary-toggle"><input type="checkbox" checked={salaryOnly} onChange={e=>{setSalaryOnly(e.target.checked);setCataloguePage(1)}}/> Salary disclosed</label><label><span className="v9-sr">Sort results</span><select value={sort} onChange={e=>{setSort(e.target.value);setCataloguePage(1)}}><option value="match">Best estimated match</option><option value="provider">Provider order</option></select></label></div></div>
    <p className="v9-method">Scores use only recognized skill mentions in listing titles, categories and excerpts. They are not employer ATS scores, and do not account for experience, qualifications, or eligibility. {applied.catalogue?'Results are ranked across the current multi-domain catalogue.':'Results are ranked within the current search page.'}</p>
    {gaps.length>0&&<div className="v9-gap-card"><Lightbulb size={23}/><div><h3>Skills worth exploring</h3><p>Common skill signals not mentioned in your resume, among up to 12 listings with at least one matched skill. Add them to your resume only if you actually have that experience.</p><div className="v9-gap-tags">{gaps.map(([skill,count])=><span key={skill}>{skill} <b>{count} {count===1?'job':'jobs'}</b></span>)}</div></div></div>}
    {visible.length>0?<div className="v9-job-grid">{rendered.map(item=><JobMatchCard key={item.job.guid} item={item} onSave={save} saved={saved.has(item.job.guid)} saving={saving===item.job.guid} canSave={SUPABASE&&!trackerError&&!trackerLoading&&!saving}/>)}</div>:<div className="card v9-remote-empty"><Search size={30}/><h3>No active listings with these filters</h3><p>{salaryOnly?'Uncheck Salary disclosed to see more of the current page.':'Try another skill, broader location or experience level.'}</p></div>}
    {applied.catalogue?(pageCount>1&&<div className="v8-pagination v10-pagination"><span>Page {currentPage} of {pageCount}</span><button className="button secondary" disabled={currentPage===1} onClick={()=>setCataloguePage(currentPage-1)}><ChevronLeft size={17}/> Previous</button><button className="button secondary" disabled={currentPage>=pageCount} onClick={()=>setCataloguePage(currentPage+1)}>Next <ChevronRight size={17}/></button></div>):<div className="v8-pagination"><button className="button secondary" disabled={applied.page===1||loading} onClick={()=>search({...applied,page:applied.page-1})}><ChevronLeft size={17}/> Previous</button><button className="button secondary" disabled={!more||applied.page>=25||loading} onClick={()=>search({...applied,page:applied.page+1})}>Next <ChevronRight size={17}/></button></div>}
   </>}
 </section>;
}
