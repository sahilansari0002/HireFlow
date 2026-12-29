import {providerRequest,normalizeSearch,safeJob} from './provider.js';
import {catalogueRequest,fetchCatalogue,pruneCatalogue} from './catalogue.js';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{...cors,'Cache-Control':'no-store'}});
const cache=new Map<string,{until:number,value:unknown}>();
const catalogues=new Map<string,{until:number,value:any}>();
let catalogueFlight:{country:string,promise:Promise<any>}|null=null;
let providerCooldown=0;
function providerHeaders(){
 const headers:Record<string,string>={Accept:'application/json'};
 const apiKey=Deno.env.get('HIMALAYAS_API_KEY');if(apiKey)headers.Authorization='Bearer '+apiKey;
 return headers;
}
async function loadProvider(request:{url:string,action:string}){
 const now=Date.now(),old=cache.get(request.url);
 if(old&&old.until>now){
  const val=old.value as Record<string,any>;
  if(request.action==='check')return Date.parse(val.job?.expiresAt)>now?val:{closed:true};
  return {...val,jobs:val.jobs.filter((j:any)=>Date.parse(j.expiresAt)>now)};
 }
 if(now<providerCooldown)throw Object.assign(Error('Rate limited'),{status:429});
 const remote=await fetch(request.url,{headers:providerHeaders(),redirect:'error',signal:AbortSignal.timeout(8000)});
 if(request.action==='check'&&(remote.status===404||remote.status===410))return {closed:true};
 if(remote.status===429){
  const retry=Number(remote.headers.get('Retry-After'));
  providerCooldown=Date.now()+Math.max(60,Number.isFinite(retry)?Math.min(retry,900):60)*1000;
  throw Object.assign(Error('Rate limited'),{status:429});
 }
 if(!remote.ok)throw Object.assign(Error('Provider unavailable'),{status:502});
 const body=await remote.json(),single=request.action==='check'?safeJob(body.job):null;
 const value=request.action==='search'?normalizeSearch(body):{job:single,closed:!single};
 if(cache.size>=60)cache.delete(cache.keys().next().value!);
 cache.set(request.url,{until:now+(request.action==='check'?120000:600000),value});
 return value;
}
async function getCatalogue(country:string){
 const old=catalogues.get(country);
 if(old&&old.until>Date.now())return pruneCatalogue(old.value);
 if(catalogueFlight){
  if(catalogueFlight.country===country)return pruneCatalogue(await catalogueFlight.promise);
  throw Object.assign(Error('Catalogue is busy'),{status:429});
 }
 if(Date.now()<providerCooldown)throw Object.assign(Error('Rate limited'),{status:429});
 const promise=fetchCatalogue(country,loadProvider).then(result=>{
  if(result.total===0&&result.partial)throw Object.assign(Error('Provider unavailable'),{status:result.rateLimited?429:502});
  catalogues.set(country,{until:Date.now()+(result.partial?120000:600000),value:result});
  return result;
 });
 catalogueFlight={country,promise};
 try{
  return pruneCatalogue(await promise);
 }finally{catalogueFlight=null;}
}
const rate=new Map<string,{until:number,count:number}>();
function take(subject:string){const now=Date.now();for(const [id,item] of rate)if(item.until<=now)rate.delete(id);
  if(rate.size>=3000&&!rate.has(subject))return false;
  const item=rate.get(subject)||{until:now+60000,count:0};if(item.count>=10)return false;item.count++;rate.set(subject,item);return true;}
function publicKey(){try{return JSON.parse(Deno.env.get('SUPABASE_PUBLISHABLE_KEYS')||'{}').default||Deno.env.get('SUPABASE_ANON_KEY')||'';}catch{return Deno.env.get('SUPABASE_ANON_KEY')||'';}}
Deno.serve(async(req)=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  if(req.method!=='POST')return reply({error:'Method not allowed'},405);
  const auth=req.headers.get('Authorization')||'';
  if(!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth))return reply({error:'Sign in as a candidate first.'},401);
  const base=Deno.env.get('SUPABASE_URL'),key=publicKey();
  if(!base||!key)return reply({error:'Job discovery is not configured.'},503);
  try{
    const headers={Authorization:auth,apikey:key};
    // Validate the real session with Supabase Auth, then check the protected role in the database.
    const who=await fetch(base+'/auth/v1/user',{headers,signal:AbortSignal.timeout(5000)});
    if(!who.ok)return reply({error:'Please sign in again.'},401);
    const user=await who.json();
    const p=await fetch(base+'/rest/v1/hf_profiles?select=role,recruiter_requested&id=eq.'+encodeURIComponent(user.id),{headers,signal:AbortSignal.timeout(5000)});
    if(!p.ok)return reply({error:'Could not verify your account.'},503);
    const profiles=await p.json();
    if(profiles[0]?.role!=='CANDIDATE'||profiles[0]?.recruiter_requested!==false)return reply({error:'Candidate account required.'},403);
    if(!take(user.id))return reply({error:'Too many requests. Please wait a minute.'},429);
    const raw=await req.text();
    if(raw.length>3000)return reply({error:'Request is too large.'},413);
    let request;
    try{
      const input=JSON.parse(raw);
      request=input?.action==='catalogue'?catalogueRequest(input):providerRequest(input);
    }catch{return reply({error:'Invalid job search or job reference.'},400);}
    try{
      if(request.action==='catalogue')return reply(await getCatalogue(request.country));
      return reply(await loadProvider(request));
    }catch(error){
      const status=(error as {status?:number})?.status;
      if(status===429)return reply({error:'Job provider is busy or rate limited. Please try again in a minute.'},429);
      return reply({error:'Job provider is temporarily unavailable.'},502);
    }
  }catch{return reply({error:'Unable to load external jobs right now. Please try again.'},503);}
});
