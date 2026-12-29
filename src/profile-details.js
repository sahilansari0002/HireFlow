export const profileFields=['name','headline','location','skills','company','education','experience','certifications','achievements','linkedin_url','github_url','portfolio_url','designation','company_email','company_website','company_about'];
const caps={name:120,headline:160,location:120,skills:1200,company:120,education:2000,experience:3000,certifications:2000,achievements:2000,linkedin_url:500,github_url:500,portfolio_url:500,designation:120,company_email:254,company_website:500,company_about:2000};
export function safeWebsite(value){
 try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&!/\s/.test(value)?u.href:'';}catch{return '';}
}
export function validateProfile(data,recruiter){
 const fields={};
 for(const k of profileFields){if(Object.hasOwn(data,k)){const v=String(data[k]??'').trim();if(v.length>caps[k])throw Error(k.replaceAll('_',' ')+' is too long.');if((k.endsWith('_url')||k==='company_website')&&v&&!safeWebsite(v))throw Error('Enter a valid HTTP or HTTPS URL.');if(k==='company_email'&&v&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))throw Error('Enter a valid optional company email.');fields[k]=v;}}
 if(Object.hasOwn(fields,'name')&&!fields.name)throw Error('Enter your full name.');
 if(recruiter&&(!fields.company||!fields.designation||(fields.company_about||'').length<10))throw Error('Company, designation and at least 10 characters about the company are required.');
 return fields;
}
export function profileCompletion(user,photo){
 const fields=(user.role==='RECRUITER'||user.recruiter_requested===true)?['name','company','designation','company_about','company_email','company_website','linkedin_url']:['name','headline','location','education','experience','skills','certifications','achievements','linkedin_url','github_url','portfolio_url'];
 const total=fields.length+1,filled=fields.filter(k=>String(user[k]||'').trim()).length+Number(!!photo);
 return {score:Math.round(filled/total*100),filled,total};
}
// Decode and re-encode only raster images. This strips metadata and prevents
// SVG/HTML uploads. The actual file size and MIME are enforced by Storage too.
export async function prepareImage(file,{proof=false}={}){
 if(!file||file.size<12||file.size>10*1024*1024)throw Error('Choose a JPEG, PNG or WebP image up to 10 MiB.');
 const a=new Uint8Array(await file.slice(0,12).arrayBuffer());
 const jpeg=a[0]===255&&a[1]===216&&a[2]===255, png=a[0]===137&&a[1]===80&&a[2]===78&&a[3]===71&&a[4]===13&&a[5]===10, webp=String.fromCharCode(...a.slice(0,4))==='RIFF'&&String.fromCharCode(...a.slice(8,12))==='WEBP';
 if(!jpeg&&!png&&!webp)throw Error('Only JPEG, PNG and WebP images are accepted.');
 let bitmap;try{bitmap=await createImageBitmap(file);}catch{throw Error('This image could not be decoded.');}
 try{
  if(!bitmap.width||!bitmap.height||bitmap.width*bitmap.height>50000000)throw Error('Choose an image smaller than 50 megapixels.');
  const max=proof?2000:600;const scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',proof ? .92 : .86));
  if(!blob||blob.size>(proof?5:2)*1024*1024)throw Error('Image exceeds the supported size. Choose a smaller image.');
  return blob;
 }finally{bitmap.close();}
}
