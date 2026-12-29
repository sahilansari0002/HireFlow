export const externalStatuses=['Saved','Applied','Interview','Offer','Rejected','Withdrawn'];
export const isActive=(expiry,now=Date.now())=>!expiry||Date.parse(expiry)>now;
export function linkedinSearch(keywords='',location='India'){
 const url=new URL('https://www.linkedin.com/jobs/search/');
 if(keywords.trim())url.searchParams.set('keywords',keywords.trim());
 if(location.trim())url.searchParams.set('location',location.trim());
 return url.href;
}
export function linkedinRecord({url,title,company=''}){
 let u;try{u=new URL(url.trim())}catch{throw Error('Paste a valid LinkedIn job link.')}
 if(u.protocol!=='https:'||!/^((www|[a-z]{2})\.)?linkedin\.com$/i.test(u.hostname)||u.username||u.password||u.port)throw Error('Use an HTTPS LinkedIn job listing link.');
 const match=u.pathname.match(/^\/jobs\/view\/(?:[a-zA-Z0-9_%.-]+-)?([0-9]+)\/?$/);
 if(!match||match[1].length>30)throw Error('Use a LinkedIn job detail link, not a search or profile link.');
 title=title.trim();company=company.trim();if(!title||title.length>180||company.length>160)throw Error('Enter a job title (1–180 characters) and company (up to 160).');
 return {source:'LinkedIn',external_ref:match[1],title,company,application_url:'https://www.linkedin.com/jobs/view/'+match[1]+'/',expires_at:null};
}
export function himalayasRecord(job){
 if(!job.expiresAt||!isActive(job.expiresAt))throw Error('This listing has expired.');
 return {source:'Himalayas',external_ref:job.guid,title:job.title,company:job.company,application_url:job.applicationLink,expires_at:job.expiresAt};
}
export function salaryText(job){
 if(!job.currency||![job.minSalary,job.maxSalary].some(Number.isFinite))return 'Salary not disclosed';
 let f;try{f=new Intl.NumberFormat('en',{style:'currency',currency:job.currency,maximumFractionDigits:0})}catch{return 'Salary not disclosed';}
 const min=Number.isFinite(job.minSalary),max=Number.isFinite(job.maxSalary);
 return (min&&max?f.format(job.minSalary)+' – '+f.format(job.maxSalary):min?'From '+f.format(job.minSalary):'Up to '+f.format(job.maxSalary))+' / '+({annual:'year',monthly:'month',weekly:'week',hourly:'hour',fortnightly:'fortnight'}[job.salaryPeriod]||'year');
}
export function jobShareUrl(origin,id){
 const url=new URL('/',origin);if(!Number.isSafeInteger(id)||id<=0)throw Error('Invalid job ID');url.searchParams.set('job',String(id));return url.href;
}
export function sharedJobId(url){const v=new URL(url).searchParams.get('job');if(!v||!/^\d+$/.test(v))return null;const id=Number(v);return Number.isSafeInteger(id)&&id>0?id:null;}
