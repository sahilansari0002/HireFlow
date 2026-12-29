import test from 'node:test';
import assert from 'node:assert/strict';
import {jobPath,safeJob,providerRequest,normalizeSearch} from '../supabase/functions/hireflow-job-discovery/provider.js';
import {linkedinRecord,linkedinSearch,jobShareUrl,sharedJobId,himalayasRecord,salaryText} from '../src/external-jobs.js';
const ref='https://himalayas.app/companies/example/jobs/software-engineer';
const fixture={guid:ref,applicationLink:ref+'?utm_source=api',title:'Software Engineer',companyName:'Example test company',expiryDate:Math.floor(Date.now()/1000)+3600,locations:[],salaryPeriod:'annual',currency:'USD',minSalary:100000,maxSalary:120000,excerpt:'<script>literal text only</script>'};
test('provider accepts only canonical Himalayas paths, preserves attribution and filters expired or malformed data',()=>{
 const j=safeJob(fixture);assert.equal(j.applicationLink,fixture.applicationLink);assert.equal(j.guid,ref);
 assert.equal(himalayasRecord(j).application_url,fixture.applicationLink);
 assert.match(salaryText(j),/100,000/);
 assert.equal(safeJob({...fixture,expiryDate:1}),null);
 assert.equal(safeJob({...fixture,applicationLink:'https://example.com/x'}),null);
 assert.equal(safeJob({...fixture,applicationLink:ref+'/different'}),null);
 assert.throws(()=>jobPath('https://himalayas.app.evil.test/companies/x/jobs/y'));
 assert.throws(()=>jobPath('https://himalayas.app/companies/x/jobs/y?x=1'));
 assert.equal(normalizeSearch({jobs:[fixture,fixture,{...fixture,expiryDate:1}],offset:0,limit:20,totalCount:21}).jobs.length,1);
 assert.equal(normalizeSearch({jobs:[],offset:20,limit:20,totalCount:21}).hasMore,false);
});
test('provider search validates parameters and builds only fixed API endpoints',()=>{
 const u=new URL(providerRequest({action:'search',q:'Java & Spring',country:'IN',seniority:'Entry-level',employment:'Intern',page:2}).url);
 assert.equal(u.origin,'https://himalayas.app');assert.equal(u.searchParams.get('q'),'Java & Spring');assert.equal(u.searchParams.get('country'),'IN');assert.equal(u.searchParams.get('page'),'2');
 assert.throws(()=>providerRequest({action:'search',q:'',country:'IN',page:0}));
 assert.throws(()=>providerRequest({action:'check',guid:'https://evil.test/'}));
 assert.equal(providerRequest({action:'check',guid:ref}).url,'https://himalayas.app/jobs/api/companies/example/jobs/software-engineer');
});
test('LinkedIn tracker accepts only specific job URLs and strips tracking; sharing has no automatic posting',()=>{
 const row=linkedinRecord({url:'https://in.linkedin.com/jobs/view/java-developer-123456789/?tracking=abc',title:' Java Developer ',company:'Example'});
 assert.equal(row.application_url,'https://www.linkedin.com/jobs/view/123456789/');assert.equal(row.external_ref,'123456789');assert.equal(row.title,'Java Developer');
 for(const url of ['https://linkedin.com.evil.test/jobs/view/123/','https://linkedin.com/jobs/search/?q=java','javascript:alert(1)','https://www.linkedin.com@evil.test/jobs/view/123/'])assert.throws(()=>linkedinRecord({url,title:'Java'}));
 assert.equal(new URL(linkedinSearch('Java & Spring','India')).searchParams.get('keywords'),'Java & Spring');
 assert.equal(sharedJobId(jobShareUrl('https://hireflow.example',77)),77);assert.equal(sharedJobId('https://hireflow.example/?job=1.2'),null);
});
