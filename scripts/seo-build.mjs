import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homeContent, publicGuides, guidePath, guideCta } from '../src/seo-content.js';

export const defaultSiteUrl = 'https://hireflow-sahil-ali.compassionatehorn32.chatgpt.site';
// Public Google Search Console ownership marker, scoped to the approved Site origin.
const defaultGoogleVerification = 'cbcS-zeUF7BVYWqYc0LF9BORQP6mNen_MjmHH7f8vtQ';
export function siteOrigin(input=defaultSiteUrl) {
  const u = new URL(input);
  if (u.protocol !== 'https:' || u.username || u.password || u.search || u.hash || u.pathname !== '/' || u.port) throw new Error('SEO_SITE_URL must be a public HTTPS origin, without a path, credentials or port');
  return u.origin;
}
const escape = value => String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;");
const json = data => JSON.stringify(data).replaceAll('<','\\u003c');
const favicon = '/seo-assets/favicon.png';
const ogImage = '/seo-assets/hireflow-social.png';
const siteName = 'HireFlow';
const abs = (origin,path) => new URL(path,origin).href;

function schemaFor(origin,guide) {
  const website = {'@type':'WebSite','@id':abs(origin,'/#website'),url:abs(origin,'/'),name:siteName,description:homeContent.description,inLanguage:'en'};
  if (!guide) return {'@context':'https://schema.org','@graph':[website,{'@type':'WebApplication','@id':abs(origin,'/#application'),name:siteName,url:abs(origin,'/'),description:homeContent.description,applicationCategory:'BusinessApplication',operatingSystem:'Web browser',inLanguage:'en',isPartOf:{'@id':website['@id']}}]};
  const pageUrl=abs(origin,guidePath(guide));
  const breadcrumb={'@type':'BreadcrumbList','@id':pageUrl+'#breadcrumb',itemListElement:[{'@type':'ListItem',position:1,name:'Home',item:abs(origin,'/')},{'@type':'ListItem',position:2,name:guide.heading,item:pageUrl}]};
  return {'@context':'https://schema.org','@graph':[website,{'@type':'WebPage','@id':pageUrl+'#page',url:pageUrl,name:guide.heading,description:guide.description,isPartOf:{'@id':website['@id']},inLanguage:'en',breadcrumb:{'@id':breadcrumb['@id']}},breadcrumb]};
}
export function headMarkup(origin,guide=null,verification='') {
  const data=guide??homeContent, url=abs(origin,guide?guidePath(guide):'/'), image=abs(origin,ogImage);
  if (verification && !/^[A-Za-z0-9_-]{10,200}$/.test(verification)) throw new Error('GOOGLE_SITE_VERIFICATION is not a valid verification token');
  return [
    '<title>'+escape(data.title)+'</title>',
    '<meta name="description" content="'+escape(data.description)+'">',
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    '<link rel="canonical" href="'+escape(url)+'">',
    '<link rel="icon" type="image/png" sizes="64x64" href="'+favicon+'">',
    '<link rel="alternate icon" href="/favicon.ico">',
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="HireFlow">',
    '<meta property="og:locale" content="en_IN">',
    '<meta property="og:title" content="'+escape(data.title)+'">',
    '<meta property="og:description" content="'+escape(data.description)+'">',
    '<meta property="og:url" content="'+escape(url)+'">',
    '<meta property="og:image" content="'+escape(image)+'">',
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:image:alt" content="HireFlow recruitment and job discovery platform, purple brand graphic">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="'+escape(data.title)+'">',
    '<meta name="twitter:description" content="'+escape(data.description)+'">',
    '<meta name="twitter:image" content="'+escape(image)+'">',
    '<meta name="twitter:image:alt" content="HireFlow recruitment and job discovery platform">',
    !guide&&verification?'<meta name="google-site-verification" content="'+escape(verification)+'">':'',
    '<script type="application/ld+json">'+json(schemaFor(origin,guide))+'</script>'
  ].filter(Boolean).join('\n');
}
function brand(){return '<a class="seo-brand" href="/" aria-label="HireFlow home"><img src="'+favicon+'" width="38" height="38" alt=""><span>hire<span class="seo-accent">flow.</span></span></a>'}
function cards(guides=publicGuides){return '<div class="seo-cards">'+guides.map(g=>'<a class="seo-card" href="'+guidePath(g)+'"><span class="seo-category">'+escape(g.category)+'</span><h3>'+escape(g.heading)+'</h3><p>'+escape(g.cardDescription)+'</p><span class="seo-card-link">Read guide</span></a>').join('')+'</div>'}
function nav(){return '<header class="seo-header">'+brand()+'<nav aria-label="Primary navigation"><a href="/#features">Features</a><a href="/#career-guides">Career guides</a><a class="seo-nav-cta" href="/?portal=candidate">Candidate login</a></nav></header>'}
function footer(){return '<footer class="seo-footer">'+brand()+'<span>© HireFlow · Built by <a href="https://sahilportfolios.netlify.app/" rel="noopener noreferrer">Sahil Ali</a></span><a href="/?portal=recruiter">Recruiter portal</a></footer>'}
export function homeMarkup(){
  return '<div class="seo-fallback seo-page">'+nav()+'<main><section class="seo-home-hero"><div class="seo-category">JOB DISCOVERY &amp; RECRUITMENT</div><h1>'+escape(homeContent.headline)+'</h1><p>'+escape(homeContent.intro)+'</p><div class="seo-actions"><a class="seo-button" href="/?portal=candidate&amp;view=jobs">Explore candidate workspace</a><a class="seo-button secondary" href="/?portal=recruiter">Recruiter login</a></div></section><section class="seo-home-features" id="features"><h2>Everything you need to hire well.</h2><p>Find live external remote opportunities, compare resume skill terms, manage jobs and applications, coordinate interviews and track recruitment decisions. Candidate and recruiter workspaces require sign-in.</p></section><section id="career-guides" class="seo-guide-section"><h2>'+escape(homeContent.libraryTitle)+'</h2><p>'+escape(homeContent.libraryIntro)+'</p>'+cards()+'</section></main>'+footer()+'</div>';
}
export function guideMarkup(origin,guide){
  const sections=guide.sections.map((s,i)=>'<section id="section-'+(i+1)+'" class="seo-article-section"><h2>'+escape(s.heading)+'</h2><p>'+escape(s.body)+'</p><ul>'+s.points.map(p=>'<li>'+escape(p)+'</li>').join('')+'</ul></section>').join('');
  const toc=guide.sections.map((s,i)=>'<a href="#section-'+(i+1)+'">'+escape(s.heading)+'</a>').join('');
  const others=publicGuides.filter(g=>g.slug!==guide.slug);
  return '<!doctype html>\n<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#151328">\n'+headMarkup(origin,guide)+'\n<link rel="stylesheet" href="/seo-assets/guides.css"></head><body class="seo-page">'+nav()+'<main class="seo-main"><nav class="seo-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span>'+escape(guide.heading)+'</span></nav><article><header class="seo-article-hero"><span class="seo-category">'+escape(guide.category)+'</span><h1>'+escape(guide.heading)+'</h1><p>'+escape(guide.intro)+'</p><a class="seo-button" href="'+escape(guideCta(guide))+'">'+escape(guide.cta)+'</a></header><div class="seo-article-grid"><div class="seo-article-body">'+sections+'<aside class="seo-note">'+escape(guide.note)+'</aside><div class="seo-end"><h2>Put your next step into action</h2><a class="seo-button" href="'+escape(guideCta(guide))+'">'+escape(guide.cta)+'</a></div></div><aside class="seo-toc" aria-label="On this page"><h2>On this page</h2>'+toc+'<div class="seo-toc-divider"></div><a href="/#career-guides">All career and hiring guides</a></aside></div></article><section class="seo-related"><h2>Related guides</h2>'+cards(others)+'</section></main>'+footer()+'</body></html>';
}
export function sitemapMarkup(origin) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+['/',...publicGuides.map(guidePath)].map(p=>'  <url><loc>'+escape(abs(origin,p))+'</loc></url>').join('\n')+'\n</urlset>\n';
}
export function robotsMarkup(origin){return 'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: '+abs(origin,'/sitemap.xml')+'\n'}
function replaceMarker(html,name,content){
  const start='<!-- '+name+':start -->',end='<!-- '+name+':end -->';
  if(!html.includes(start)||!html.includes(end))throw new Error('Missing '+name+' build markers in index.html');
  return html.slice(0,html.indexOf(start))+content+html.slice(html.indexOf(end)+end.length);
}
export async function generateSeo(dist='dist',{origin=defaultSiteUrl,verification}={}){
  origin=siteOrigin(origin);
  verification ??= origin===defaultSiteUrl ? defaultGoogleVerification : '';
  const folder=resolve(dist);
  await mkdir(folder,{recursive:true});
  const indexPath=resolve(folder,'index.html');
  let index=await readFile(indexPath,'utf8');
  index=replaceMarker(index,'seo-head',headMarkup(origin,null,verification));
  index=replaceMarker(index,'seo-home',homeMarkup());
  await writeFile(indexPath,index);
  for(const guide of publicGuides) await writeFile(resolve(folder,guide.slug+'.html'),guideMarkup(origin,guide));
  await writeFile(resolve(folder,'sitemap.xml'),sitemapMarkup(origin));
  await writeFile(resolve(folder,'robots.txt'),robotsMarkup(origin));
  const notFound='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex, follow"><title>Page not found | HireFlow</title><link rel="stylesheet" href="/seo-assets/guides.css"></head><body class="seo-page">'+nav()+'<main class="seo-main"><section class="seo-article-hero"><h1>Page not found</h1><p>That page may have moved. Return to HireFlow or browse the career guides.</p><a class="seo-button" href="/">Back to HireFlow</a></section></main>'+footer()+'</body></html>';
  await writeFile(resolve(folder,'404.html'),notFound);
  return {origin,pages:1+publicGuides.length};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const result=await generateSeo('dist',{origin:process.env.SEO_SITE_URL||defaultSiteUrl,verification:process.env.GOOGLE_SITE_VERIFICATION});
 console.log('SEO: generated '+result.pages+' indexable HTML pages, sitemap.xml, robots.txt and 404.html for '+result.origin);
}
