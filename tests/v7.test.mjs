import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeInterview,intersectInterviews,localDateInput,displayInterviewTime,validateFeedback} from '../src/interview-details.js';
const f={applicationId:3,date:'2031-02-10T11:00:00Z',timezone:'Asia/Kolkata',durationMinutes:45,roundNumber:2,type:'Technical interview',mode:'Online',platform:'Zoom',panel:'Team leader',link:'https://example.test/room',location:'',instructions:'Bring a sample project'};
test('advanced interview validation, local timezone and interval overlap',()=>{
 const x=normalizeInterview(f,{now:Date.parse('2030-01-01')});
 assert.equal(x.date,'2031-02-10T11:00:00.000Z');assert.equal(x.durationMinutes,45);assert.equal(x.timezone,'Asia/Kolkata');
 assert.equal(intersectInterviews(x,{...x,date:'2031-02-10T11:44:00Z'}),true);
 assert.equal(intersectInterviews(x,{...x,date:'2031-02-10T11:45:00Z'}),false);
 assert.throws(()=>normalizeInterview({...f,durationMinutes:5}),/duration/);
 assert.throws(()=>normalizeInterview({...f,mode:'Offline',location:''}),/location/);
 assert.throws(()=>normalizeInterview({...f,link:'javascript:alert(1)'}),/meeting link/);
 assert.throws(()=>normalizeInterview({...f,date:'2000-02-10T11:00:00Z'}),/future/);
 assert.throws(()=>normalizeInterview({...f,timezone:'Fake/Zone'}),/timezone/);
 assert.equal(normalizeInterview({...f,mode:'Telephonic'}).link,'');
 assert.equal(new Date(localDateInput(f.date)).getTime(),Date.parse(f.date));
 assert.match(displayInterviewTime(x,'Asia/Kolkata'),/2031/);
});
test('private recruiter feedback accepts valid outcomes and rejects invalid inputs',()=>{
 assert.deepEqual(validateFeedback({outcome:'Follow-up',notes:'  Review project work  '}),{outcome:'Follow-up',notes:'Review project work'});
 assert.throws(()=>validateFeedback({outcome:'Hire automatically',notes:''}),/Invalid/);
 assert.throws(()=>validateFeedback({outcome:'Passed',notes:'x'.repeat(3001)}),/Invalid/);
});
