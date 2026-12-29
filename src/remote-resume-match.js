// Candidate-side analysis only. Skills are textual signals, not verified abilities.
// The catalog is intentionally bounded: no names, contact info, demographic attributes,
// experience dates or raw resume fragments are used as search terms.
const catalog=[
 ['Spring Boot','spring boot','springboot'],['Spring Framework','spring framework','spring mvc'],['Java','java'],
 ['JavaScript','javascript','ecmascript','js'],['TypeScript','typescript'],['React Native','react native'],['React','react','react.js','reactjs'],
 ['Angular','angular','angularjs'],['Vue.js','vue.js','vuejs','vue js'],['Next.js','next.js','nextjs','next js'],['Node.js','node.js','nodejs','node js'],
 ['Python','python'],['Django','django'],['Flask','flask'],['FastAPI','fastapi','fast api'],['Kotlin','kotlin'],['Swift','swift'],['Android','android'],
 ['iOS','ios'],['Flutter','flutter'],['Dart','dart'],['C++','c++','cpp'],['C#','c#','c sharp'],['.NET','.net','dotnet','asp.net'],
 ['PHP','php'],['Laravel','laravel'],['Ruby on Rails','ruby on rails','rails'],['Rust','rust'],['Golang','golang','go programming','go language'],
 ['PostgreSQL','postgresql','postgres','psql'],['MySQL','mysql','my sql'],['MongoDB','mongodb','mongo db'],['Redis','redis'],
 ['SQL Server','sql server','mssql'],['SQL','sql','structured query language'],['NoSQL','nosql'],['REST APIs','rest api','rest apis','restful api','restful apis','restful'],
 ['GraphQL','graphql'],['Microservices','microservices','microservice'],['Apache Kafka','apache kafka','kafka'],
 ['Docker','docker'],['Kubernetes','kubernetes','k8s'],['AWS','aws','amazon web services'],['Google Cloud','gcp','google cloud platform','google cloud'],
 ['Azure','azure','microsoft azure'],['Terraform','terraform'],['Linux','linux'],['CI/CD','ci/cd','continuous integration','continuous delivery','continuous deployment'],
 ['Git','git'],['GitHub Actions','github actions'],['Jenkins','jenkins'],['HTML','html','html5'],['CSS','css','css3'],['Tailwind CSS','tailwind css','tailwindcss'],
 ['Selenium','selenium'],['JUnit','junit'],['Playwright','playwright'],['Unit Testing','unit testing','unit tests'],['Automated Testing','test automation','automated testing'],
 ['Machine Learning','machine learning'],['Deep Learning','deep learning'],['Data Analysis','data analysis','data analytics'],
 ['Data Engineering','data engineering'],['Data Science','data science'],['Pandas','pandas'],['NumPy','numpy'],['PyTorch','pytorch'],['TensorFlow','tensorflow'],
 ['Power BI','power bi','powerbi'],['Tableau','tableau'],['Microsoft Excel','microsoft excel','ms excel','excel'],['Cybersecurity','cybersecurity','cyber security'],
 ['Penetration Testing','penetration testing','pentesting'],['Network Security','network security'],['Figma','figma'],['UI/UX','ui/ux','ux design','ui design','user experience design','user interface design'],
 ['Graphic Design','graphic design'],['Adobe Photoshop','adobe photoshop','photoshop'],['Video Editing','video editing'],['Adobe Premiere Pro','adobe premiere pro','premiere pro'],
 ['Project Management','project management'],['Product Management','product management'],['Agile','agile'],['Scrum','scrum'],['Business Analysis','business analysis'],
 ['Customer Support','customer support','customer service'],['Salesforce','salesforce'],['Technical Writing','technical writing'],['Content Writing','content writing','copywriting'],
 ['SEO','seo','search engine optimization'],['Digital Marketing','digital marketing'],['Google Analytics','google analytics','ga4'],['Financial Analysis','financial analysis'],
 ['Accounting','accounting','bookkeeping'],['Recruitment','recruitment','talent acquisition'],['Data Entry','data entry']
];
const cleanText=value=>String(value??'').normalize('NFKC').replace(/[\u2010-\u2015-]/g,' ').replace(/\s+/g,' ').trim().toLowerCase();
const escape=value=>value.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
const patterns=catalog.map(([label,...aliases])=>({label,pattern:new RegExp('(^|[^a-z0-9_])(?:'+[...new Set([label,...aliases].map(cleanText))].map(escape).sort((a,b)=>b.length-a.length).join('|')+')(?=$|[^a-z0-9_])','gi')}));
function detected(value){
 const text=cleanText(value);
 // Prefer the longest overlapping alias (e.g. React Native, not React as a
 // second independent mention; SQL Server is not double-counted as SQL).
 const hits=[];
 for(const {label,pattern} of patterns){
  pattern.lastIndex=0;
  for(const match of text.matchAll(pattern)){
   const start=match.index+match[1].length,end=match.index+match[0].length;
   hits.push({label,start,end});
  }
 }
 hits.sort((a,b)=>(b.end-b.start)-(a.end-a.start)||a.start-b.start);
 const occupied=new Uint8Array(text.length),labels=new Set();
 for(const hit of hits){
  if(occupied.subarray(hit.start,hit.end).some(Boolean))continue;
  occupied.fill(1,hit.start,hit.end);labels.add(hit.label);
 }
 return catalog.map(([label])=>label).filter(label=>labels.has(label));
}
export function detectResumeSkills(resume){
 const text=String(resume??'').trim().slice(0,100000);
 return text.length>=8?detected(text):[];
}
const specific=new Set(['Java','Spring Boot','Spring Framework','JavaScript','TypeScript','React Native','React','Angular','Vue.js','Next.js','Node.js','Python','Django','Kotlin','Swift','Android','Flutter','C++','C#','.NET','PHP','Golang','PostgreSQL','Data Analysis','Data Engineering','Data Science','Machine Learning','Cybersecurity','Figma','UI/UX','Graphic Design','Video Editing','Project Management','Product Management','Customer Support','Technical Writing','SEO','Digital Marketing','Accounting','Recruitment']);
export function suggestedKeywords(skills){
 const approved=new Set(catalog.map(([label])=>label));
 const unique=[...new Set(Array.isArray(skills)?skills:[])].filter(skill=>approved.has(skill));
 return [...unique.filter(s=>specific.has(s)),...unique.filter(s=>!specific.has(s))].slice(0,8);
}
export const remoteCountries=[['IN','India'],['','All eligible locations'],['US','United States'],['GB','United Kingdom'],['AE','United Arab Emirates'],['CA','Canada'],['DE','Germany'],['AU','Australia']];
export const remoteSeniorities=['Entry-level','Mid-level','Senior','Manager','Director','Executive'];
export const remoteEmployment=['Full Time','Part Time','Contractor','Temporary','Intern','Volunteer','Other'];
export function remoteSearchRequest(input){
 // Explicitly allowlist the provider request. Resume text, match score, skill
 // list and any other caller-supplied fields can never be forwarded.
 const {q='',country='IN',seniority='',employment='',page=1}=input;
 if(typeof q!=='string'||q.length>100||!remoteCountries.some(([c])=>c===country)||seniority&&!remoteSeniorities.includes(seniority)||employment&&!remoteEmployment.includes(employment)||!Number.isInteger(page)||page<1||page>25)throw Error('Choose valid job search filters.');
 return {q:q.trim(),country,seniority,employment,page};
}
export function validRemoteListing(job,now=Date.now()){
 if(!job||typeof job.guid!=='string'||typeof job.applicationLink!=='string'||typeof job.title!=='string'||!job.title.trim()||typeof job.company!=='string'||!job.company.trim()||job.guid.length>500||job.applicationLink.length>900||!(Date.parse(job.expiresAt)>now))return false;
 try{
  const ref=new URL(job.guid),link=new URL(job.applicationLink);
  return ref.origin==='https://himalayas.app'&&job.guid===ref.origin+ref.pathname&&/^\/companies\/[A-Za-z0-9_-]+\/jobs\/[A-Za-z0-9_-]+$/.test(ref.pathname)&&link.origin===ref.origin&&link.pathname===ref.pathname&&job.applicationLink.split('?')[0]===job.guid&&!link.hash&&!link.username&&!link.password;
 }catch{return false;}
}
export function disclosedSalary(job){
 return typeof job.currency==='string'&&/^[A-Z]{3}$/.test(job.currency)&&[job.minSalary,job.maxSalary].some(n=>Number.isFinite(n)&&n>=0);
}
export function matchRemoteListing(job,resumeSkills){
 // Public listing title, categories and excerpt only. We never infer a
 // complete employer requirements list from a partial result.
 const signals=detected([job.title,...(Array.isArray(job.categories)?job.categories:[]),job.excerpt].filter(s=>typeof s==='string').map(s=>s.slice(0,1000)).join(' | '));
 const resume=new Set(resumeSkills);
 const matched=signals.filter(s=>resume.has(s)),missing=signals.filter(s=>!resume.has(s));
 const score=signals.length>=2&&resume.size>0?Math.round(matched.length/signals.length*100):null;
 return {score,signals,matched,missing};
}
export function rankRemoteListings(jobs,resumeSkills,{salaryOnly=false,now=Date.now()}={}){
 const seen=new Set();
 return (Array.isArray(jobs)?jobs:[]).filter(job=>{
  if(!validRemoteListing(job,now)||seen.has(job.guid)||salaryOnly&&!disclosedSalary(job))return false;
  seen.add(job.guid);return true;
 }).map((job,index)=>({job,...matchRemoteListing(job,resumeSkills),index}))
 .sort((a,b)=>(b.score??-1)-(a.score??-1)||b.matched.length-a.matched.length||a.index-b.index);
}
