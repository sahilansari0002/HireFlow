import test from 'node:test';
import assert from 'node:assert/strict';
import {detectResumeSkills,suggestedKeywords,remoteSearchRequest,matchRemoteListing,rankRemoteListings,validRemoteListing,disclosedSalary} from '../src/remote-resume-match.js';
import {himalayasRecord} from '../src/external-jobs.js';
const now=Date.parse('2026-12-27T00:00:00Z');
function job(slug,fields={}){
 const guid='https://himalayas.app/companies/example/jobs/'+slug;
 return {guid,applicationLink:guid+'?utm_source=api',title:'Example opening',company:'Fixture company',expiresAt:new Date(now+3600000).toISOString(),categories:[],excerpt:'',...fields};
}
test('resume skill detection uses aliases and word boundaries, without counting overlapping aliases twice',()=>{
 const skills=detectResumeSkills('JavaScript, Spring-Boot, React Native, PostgreSQL, SQL Server, C++, C#, CI/CD, Node.js and Docker. Julia and Go to market. Example@domain.test');
 for(const skill of ['JavaScript','Spring Boot','React Native','PostgreSQL','SQL Server','C++','C#','CI/CD','Node.js','Docker'])assert.ok(skills.includes(skill),skill);
 for(const skill of ['Java','React','SQL','Golang'])assert.ok(!skills.includes(skill),skill);
 assert.deepEqual(detectResumeSkills(''),[]);
 assert.ok(detectResumeSkills('Experienced with JS and Java').includes('Java'));
 assert.deepEqual(detectResumeSkills('Java, JAVA, Java'),['Java']);
});
test('search suggestions and request fields exclude resume fragments and unrelated personal information',()=>{
 const privateText='Name: Example Person\nPhone +91 99999 99999\nEmail example@example.test\nJava, Spring Boot, PostgreSQL and Git.';
 const skills=detectResumeSkills(privateText);
 const suggestions=suggestedKeywords([...skills,'example@example.test',privateText]);
 assert.ok(suggestions.includes('Java'));
 assert.ok(suggestions.includes('Spring Boot'));
 assert.ok(suggestions.length<=8);
 assert.ok(!suggestions.join(' ').includes('Example Person'));
 const request=remoteSearchRequest({q:suggestions[0],country:'IN',seniority:'Entry-level',employment:'Full Time',page:1,resume:privateText,score:78,skills});
 assert.deepEqual(Object.keys(request).sort(),['country','employment','page','q','seniority']);
 assert.ok(!JSON.stringify(request).includes('99999'));
 assert.throws(()=>remoteSearchRequest({q:'a'.repeat(101)}));
 assert.throws(()=>remoteSearchRequest({q:'Java',country:'IND'}));
 assert.throws(()=>remoteSearchRequest({q:'Java',page:26}));
 assert.throws(()=>remoteSearchRequest({q:'Java',employment:'Freelance'}));
});
test('match estimates count distinct recognized listing signals and label limited evidence unavailable',()=>{
 const skills=detectResumeSkills('Java, spring boot, postgres and Git experience');
 const strong=matchRemoteListing(job('strong',{title:'Java software engineer',categories:['Spring-Boot','PostgreSQL','Git'],excerpt:'Spring Boot and Java development'}),skills);
 assert.equal(strong.score,100);assert.equal(strong.signals.length,4);assert.deepEqual(strong.missing,[]);
 const partial=matchRemoteListing(job('partial',{title:'Java API engineer',categories:['Java','Spring-Boot','Docker','Kubernetes'],excerpt:'Experience with Java and Docker'}),skills);
 assert.equal(partial.score,50);assert.deepEqual(partial.missing,['Docker','Kubernetes']);
 assert.equal(matchRemoteListing(job('limited',{title:'Java developer'}),skills).score,null);
 assert.equal(matchRemoteListing(job('unknown'),skills).score,null);
 assert.equal(matchRemoteListing(job('unknown-resume',{title:'Java and Docker'}),[]).score,null);
 assert.equal(matchRemoteListing(job('unrelated',{title:'Python and Django'}),skills).score,0);
});
test('ranking excludes expired, duplicate, untrusted links and does not turn unknown skills into fake scores',()=>{
 const skills=detectResumeSkills('Java Spring Boot and PostgreSQL');
 const top=job('top',{title:'Java Spring Boot engineer',currency:'USD',minSalary:45000,categories:['PostgreSQL']});
 const partial=job('partial',{title:'Java and Docker engineer'});
 const none=job('none',{title:'Python and Django engineer',currency:'USD',maxSalary:100000});
 const unknown=job('unknown');
 const invalid=job('invalid',{applicationLink:'https://himalayas.app.evil.test/jobs/invalid'});
 const expired=job('expired',{expiresAt:new Date(now-1).toISOString()});
 const ranked=rankRemoteListings([unknown,partial,none,top,top,invalid,expired],skills,{now});
 assert.deepEqual(ranked.map(r=>r.job.guid),[top,partial,none,unknown].map(j=>j.guid));
 assert.equal(ranked[0].score,100);assert.equal(ranked[1].score,50);assert.equal(ranked[2].score,0);assert.equal(ranked[3].score,null);
 assert.deepEqual(rankRemoteListings([partial,none,top],skills,{now,salaryOnly:true}).map(r=>r.job.guid),[top.guid,none.guid]);
 assert.equal(validRemoteListing(job('fake',{applicationLink:'javascript:alert(1)'}),now),false);
 assert.equal(validRemoteListing(job('other',{applicationLink:top.applicationLink}),now),false);
 assert.equal(validRemoteListing({...top,expiresAt:'invalid'},now),false);
 assert.equal(disclosedSalary({currency:'USD',minSalary:null,maxSalary:null}),false);
});
test('saving a remote recommendation creates only the original V8 tracker fields, not match data',()=>{
 const remote=job('job',{expiresAt:new Date(Date.now()+60000).toISOString(),title:'Java and Docker'});
 const item=matchRemoteListing(remote,['Java']);
 const saved=himalayasRecord({...remote,score:item.score,matched:item.matched,missing:item.missing,resume:'private'});
 assert.deepEqual(Object.keys(saved).sort(),['source','external_ref','title','company','application_url','expires_at'].sort());
 assert.equal(saved.application_url,remote.applicationLink);
});
