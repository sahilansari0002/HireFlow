export const availabilityOptions=['Immediately','Within 15 days','Within 30 days','Within 60 days','More than 60 days'];
export function validateApplicationDetails(input){
 const f={whyHire:String(input.whyHire||'').trim(),experienceSummary:String(input.experienceSummary||'').trim(),availability:String(input.availability||'').trim(),salaryExpectation:String(input.salaryExpectation||'').trim(),portfolioUrl:String(input.portfolioUrl||'').trim()};
 if(f.whyHire.length<10||f.whyHire.length>2000)throw Error('Explain why you are a good fit (10–2000 characters).');
 if(f.experienceSummary.length<10||f.experienceSummary.length>2000)throw Error('Describe your relevant experience (10–2000 characters).');
 if(!availabilityOptions.includes(f.availability))throw Error('Select your availability.');
 if(f.salaryExpectation.length>120)throw Error('Salary expectation is too long.');
 if(f.portfolioUrl){
  try{const u=new URL(f.portfolioUrl);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||f.portfolioUrl.length>500||/\s/.test(f.portfolioUrl))throw Error();}
  catch{throw Error('Enter a valid HTTP or HTTPS portfolio URL.');}
 }
 return f;
}
export async function validateResumeFile(file){
 if(!file||!file.name.toLowerCase().endsWith('.pdf')||file.size>5*1024*1024||file.size<5||await file.slice(0,5).text()!=='%PDF-')throw Error('Choose a PDF document up to 5 MiB.');
}
