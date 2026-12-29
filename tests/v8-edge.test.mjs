import {fileURLToPath} from 'node:url';
import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
test('job discovery verifies caller identity and role, preserves source link and never forwards user JWT',async()=>{
 const previousFetch=globalThis.fetch,previousDeno=globalThis.Deno;let serve;let role='RECRUITER',providerHits=0;const calls=[];
 const base='https://project.example.test',guid='https://himalayas.app/companies/example/jobs/java';
 const job={guid,title:'Java Engineer',companyName:'Test',applicationLink:guid+'?utm_source=api',expiryDate:Math.floor(Date.now()/1000)+3600};
 globalThis.Deno={env:{get:k=>({SUPABASE_URL:base,SUPABASE_PUBLISHABLE_KEYS:'{"default":"public-key"}'})[k]},serve:f=>{serve=f}};
 globalThis.fetch=async(url,opts)=>{calls.push({url:String(url),headers:opts?.headers});if(String(url)===base+'/auth/v1/user'){return opts.headers.Authorization==='Bearer invalid.jwt.token'?Response.json({}, {status:401}):Response.json({id:'test-account'});}
 if(String(url).startsWith(base+'/rest/v1/hf_profiles?'))return Response.json([{role,recruiter_requested:false}]);
 assert.equal(new URL(url).origin,'https://himalayas.app');assert.equal(opts.headers.Authorization,undefined);providerHits++;
 return Response.json(String(url).includes('/search')?{jobs:[job]}:{job});
 };
 try{
 const bundle=await build({entryPoints:[fileURLToPath(new URL('../supabase/functions/hireflow-job-discovery/index.ts',import.meta.url))],bundle:true,write:false,format:'esm',platform:'neutral',logLevel:'silent'});
 await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
 const request=(token,body={action:'search',q:'Java',country:'IN',page:1})=>serve(new Request('https://function.example.test',{method:'POST',headers:token?{Authorization:'Bearer '+token}:{},body:JSON.stringify(body)}));
 assert.equal((await request(null)).status,401);assert.equal(calls.length,0);
 assert.equal((await request('invalid.jwt.token')).status,401);
 assert.equal((await request('valid.jwt.token')).status,403);assert.equal(providerHits,0);
 role='CANDIDATE';const good=await request('valid.jwt.token');assert.equal(good.status,200);assert.equal((await good.json()).jobs[0].applicationLink,job.applicationLink);
 assert.equal(providerHits,1);assert.equal((await request('valid.jwt.token')).status,200);assert.equal(providerHits,1);
 assert.equal((await request('valid.jwt.token',{action:'check',guid:'https://evil.test/'})).status,400);
 assert.equal((await (await request('valid.jwt.token',{action:'check',guid})).json()).job.guid,guid);
 }finally{globalThis.fetch=previousFetch;if(previousDeno===undefined)delete globalThis.Deno;else globalThis.Deno=previousDeno;}
});
