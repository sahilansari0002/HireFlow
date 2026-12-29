import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeResume} from '../src/resume-match.js';
import {validateProfile,safeWebsite,profileCompletion} from '../src/profile-details.js';
test('resume scoring uses word boundaries, aliases, duplicates and missing skills',()=>{
 const r=analyzeResume({title:'Java developer',skills:'Java, React, React.js, Spring Boot, PostgreSQL, REST,C++'},'Projects: JavaScript, ReactJS, springboot, postgres, RESTful API, C++.');
 assert.equal(r.required,6);assert.equal(r.score,83);assert.deepEqual(r.missing.map(x=>x.skill),['Java']);assert.ok(r.matched.some(x=>x.skill==='Spring Boot'&&x.evidence));assert.ok(r.tips.length);
 assert.equal(analyzeResume({title:'Unknown',skills:''},'Candidate resume').score,null);
 assert.throws(()=>analyzeResume({skills:'Java'},''));
});
test('profile validation allows optional company email and disallows unsafe links and privilege fields',()=>{
 const f=validateProfile({name:' Sample ',company:'Test',designation:'Manager',company_about:'We build test products',company_email:'',role:'ADMIN',linkedin_url:'https://example.test'},true);
 assert.equal(f.name,'Sample');assert.equal(f.company_email,'');assert.equal(f.role,undefined);
 assert.throws(()=>validateProfile({...f,company_email:'wrong'},true));
 assert.throws(()=>validateProfile({...f,company_about:'short'},true));
 assert.throws(()=>validateProfile({...f,linkedin_url:'javascript:alert(1)'},true));
 assert.equal(safeWebsite('https://u:p@example.test'),'');
 assert.equal(profileCompletion({role:'CANDIDATE',name:'Sample'},null).filled,1);
});
