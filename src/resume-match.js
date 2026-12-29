// Deterministic candidate-side keyword analysis. Never persists a score or
// sends resume text to a service. A match is a text mention, not proof of skill.
const groups=[
 ['java',['java']],['javascript',['javascript','js','ecmascript']],['typescript',['typescript','ts']],['spring boot',['spring boot','springboot']],['spring framework',['spring framework','spring mvc']],['react',['react','react.js','reactjs']],['node.js',['node.js','nodejs','node js']],['postgresql',['postgresql','postgres','psql']],['rest',['rest','rest api','restful api','restful']],['sql',['sql','structured query language']],['c++',['c++','cpp']],['c#',['c#','c sharp']],['.net',['.net','dotnet']],['kubernetes',['kubernetes','k8s']],['aws',['aws','amazon web services']],['gcp',['gcp','google cloud platform','google cloud']],['ci/cd',['ci/cd','continuous integration','continuous delivery','continuous deployment']],['git',['git']],['html',['html','html5']],['css',['css','css3']],['mysql',['mysql','my sql']],['mongodb',['mongodb','mongo db']],['machine learning',['machine learning','ml']],['python',['python']],['docker',['docker']]
];
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const aliases=term=>{const t=norm(term),g=groups.find(([,terms])=>terms.includes(t));return g?g[1]:[t];};
function pattern(skill){return new RegExp('(^|[^a-z0-9_])(?:'+aliases(skill).map(escape).sort((a,b)=>b.length-a.length).join('|')+')(?=$|[^a-z0-9_])','i');}
export function analyzeResume(job,resume){
 const raw=String(resume||'').trim().slice(0,100000);if(raw.length<8)throw Error('Add resume text before analyzing.');
 const required=[],seen=new Set();
 for(const label of String(job.skills||'').split(/[,;\n]+/).map(v=>v.trim()).filter(Boolean)){const key=aliases(label)[0];if(!seen.has(key)){required.push(label);seen.add(key);}}
 const lines=raw.split(/\n|[•]/).map(x=>x.trim()).filter(Boolean);
 const details=required.map(skill=>{const rx=pattern(skill);const line=lines.find(l=>rx.test(norm(l)));const found=!!line||rx.test(norm(raw));return {skill,found,evidence:line?line.slice(0,180):null};});
 const matched=details.filter(d=>d.found),missing=details.filter(d=>!d.found);
 const score=required.length?Math.round(matched.length/required.length*100):null;
 const tips=[];
 if(missing.length)tips.push('If you have experience with '+missing.slice(0,4).map(d=>d.skill).join(', ')+', describe a real project or achievement using those skills. Do not add skills you have not used.');
 if(!/\b(projects?|experience|internship|work history)\b/i.test(raw))tips.push('Use clear Projects or Experience headings to help readers locate relevant work.');
 if(!/\b\d+\s*%|\b\d+\+?\s+(users|requests|projects|tests|clients|applications)\b/i.test(raw))tips.push('When accurate, quantify outcomes such as response time, test coverage or project scope.');
 if(!tips.length)tips.push('Tailor the strongest relevant projects and outcomes to this job description.');
 return {score,required:required.length,matched,missing,tips,title:job.title};
}
