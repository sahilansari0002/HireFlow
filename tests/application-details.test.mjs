import test from 'node:test';
import assert from 'node:assert/strict';
import {validateApplicationDetails,validateResumeFile} from '../src/application-details.js';
const valid={whyHire:'  I can write reliable Java services.  ',experienceSummary:'Spring Boot and React projects.',availability:'Immediately',salaryExpectation:'',portfolioUrl:'https://example.test/portfolio'};
test('questionnaire validates and trims text',()=>{
 assert.equal(validateApplicationDetails(valid).whyHire,'I can write reliable Java services.');
 assert.equal(validateApplicationDetails({...valid,portfolioUrl:''}).portfolioUrl,'');
 for(const patch of [{whyHire:'short'},{experienceSummary:' '},{availability:'invalid'},{salaryExpectation:'x'.repeat(121)},{portfolioUrl:'javascript:alert(1)'},{portfolioUrl:'https://user:password@example.test'},{portfolioUrl:'https://example.test/a b'}])assert.throws(()=>validateApplicationDetails({...valid,...patch}));
});
test('PDF upload requires a PDF header and limits size to 5 MiB',async()=>{
 await validateResumeFile(new File(['%PDF-1.7'], 'resume.pdf',{type:'application/pdf'}));
 for(const file of [new File(['not a pdf'],'resume.pdf'),new File(['%PDF-1.7'],'resume.txt'),new File([new Uint8Array(5*1024*1024+1)],'resume.pdf')])await assert.rejects(()=>validateResumeFile(file));
});
