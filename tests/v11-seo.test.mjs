import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {homeContent,publicGuides,guidePath,guideCta,parsePortalIntent} from '../src/seo-content.js';
import {defaultSiteUrl,siteOrigin,headMarkup,homeMarkup,guideMarkup,sitemapMarkup,robotsMarkup,generateSeo} from '../scripts/seo-build.mjs';

const origin=defaultSiteUrl;
test('V11: canonical and social metadata are unique, valid and share the selected HTTPS site origin',()=>{
 assert.equal(siteOrigin(origin+'/'),origin);
 for(const bad of ['http://hireflow.example','https://x.example/path','https://user:pass@x.example','https://x.example/?token=secret','https://x.example/#hash'])assert.throws(()=>siteOrigin(bad));
 const titles=new Set(),descriptions=new Set();
 for(const guide of [null,...publicGuides]){
  const data=guide??homeContent;
  const html=headMarkup(origin,guide);
  assert.match(html,/<meta name="robots" content="index, follow, max-image-preview:large">/);
  assert.ok(html.includes('<link rel="canonical" href="'+origin+(guide?guidePath(guide):'/')+'">'));
  assert.ok(html.includes('property="og:url" content="'+origin+(guide?guidePath(guide):'/')+'"'));
  assert.ok(html.includes(origin+'/seo-assets/hireflow-social.png'));
  assert.match(html,/twitter:card" content="summary_large_image"/);
  assert.equal(titles.has(data.title),false);titles.add(data.title);
  assert.equal(descriptions.has(data.description),false);descriptions.add(data.description);
  const graph=JSON.parse(html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/)[1]);
  assert.equal(graph['@context'],'https://schema.org');
  assert.equal(graph['@graph'][0]['@type'],'WebSite');
  assert.ok(!html.includes('JobPosting'));assert.ok(!html.includes('aggregateRating'));
 }
 const alternate=headMarkup('https://example.test',publicGuides[0]);
 assert.ok(alternate.includes('https://example.test/fresher-jobs.html'));assert.ok(!alternate.includes(origin));
 assert.throws(()=>headMarkup(origin,null,'<script>alert(1)</script>'));
 assert.ok(headMarkup(origin,null,'abc123_verification').includes('google-site-verification'));
});
test('V11: public HTML is informative, internally linked, and does not include private records or fake listings',()=>{
 const home=homeMarkup();
 assert.equal((home.match(/<h1>/g)||[]).length,1);
 assert.ok(home.includes(homeContent.headline));
 for(const guide of publicGuides){
  const html=guideMarkup(origin,guide);
  assert.ok(home.includes('href="'+guidePath(guide)+'"'));
  assert.equal((html.match(/<h1>/g)||[]).length,1);
  assert.ok(html.includes(guide.heading));
  assert.equal((html.match(/class="seo-article-section"/g)||[]).length,3);
  assert.ok(html.includes('href="'+guideCta(guide).replaceAll('&','&amp;')+'"'));
  assert.ok(html.includes('aria-label="Breadcrumb"'));
  assert.ok(!html.includes('/src/main.jsx')); // guides work without JS
  assert.ok(!html.includes('service_role'));assert.ok(!html.includes('sb_publishable_'));assert.ok(!html.includes('hf_profiles'));
  for(const related of publicGuides.filter(x=>x!==guide)) assert.ok(html.includes('href="'+guidePath(related)+'"'));
 }
});
test('V11: sitemap lists only genuine canonical public pages; robots allows assets and excludes API crawling',()=>{
 const sitemap=sitemapMarkup(origin), sites=[...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.deepEqual(sites,[origin+'/',...publicGuides.map(g=>origin+guidePath(g))]);
 assert.equal(new Set(sites).size,6);
 assert.ok(sites.every(u=>!u.includes('?')&&!u.includes('404')));
 assert.match(robotsMarkup(origin),/User-agent: \*\nAllow: \/\nDisallow: \/api\//);
 assert.ok(robotsMarkup(origin).includes('Sitemap: '+origin+'/sitemap.xml'));
});
test('V11: guide CTA intent is allowlisted and existing shared job URLs take precedence',()=>{
 assert.deepEqual(parsePortalIntent(origin+'/?portal=candidate&view=jobs'),{role:'candidate',page:'Job discovery'});
 assert.deepEqual(parsePortalIntent(origin+'/?portal=candidate&view=resume'),{role:'candidate',page:'Resume match'});
 assert.deepEqual(parsePortalIntent(origin+'/?portal=recruiter&view=resume'),{role:'recruiter',page:'Overview'});
 assert.deepEqual(parsePortalIntent(origin+'/?portal=candidate&view=https://evil.test'),{role:'candidate',page:'Overview'});
 assert.equal(parsePortalIntent(origin+'/?portal=admin'),null);
 assert.equal(parsePortalIntent(origin+'/?portal=candidate&job=123'),null);
 assert.equal(parsePortalIntent(origin+'/'),null);
});
test('V11: static build emits six indexable pages plus XML, TXT and a noindex 404 without damaging compiled entrypoint',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'hireflow-seo-'));
 try{
  const input='<html><head><!-- seo-head:start --><title>Old</title><!-- seo-head:end --><script src="/assets/build.js" type="module"></script></head><body><div id="root"><!-- seo-home:start -->Loading<!-- seo-home:end --></div></body></html>';
  await writeFile(join(folder,'index.html'),input);
  const result=await generateSeo(folder,{origin:'https://hireflow.example',verification:'some_token_12345'});
  assert.equal(result.pages,6);
  const html=await readFile(join(folder,'index.html'),'utf8');
  assert.ok(html.includes('/assets/build.js'));assert.ok(html.includes(homeContent.headline));assert.ok(html.includes('https://hireflow.example/'));
  assert.ok(!html.includes('<!-- seo-'));assert.ok(html.includes('google-site-verification'));
  for(const guide of publicGuides) assert.ok((await readFile(join(folder,guide.slug+'.html'),'utf8')).includes('<h1>'));
  assert.match(await readFile(join(folder,'404.html'),'utf8'),/noindex, follow/);
  assert.match(await readFile(join(folder,'robots.txt'),'utf8'),/https:\/\/hireflow.example\/sitemap.xml/);
  assert.match(await readFile(join(folder,'sitemap.xml'),'utf8'),/<urlset/);
 }finally{await rm(folder,{recursive:true,force:true})}
});

test('V11: Search Console verification persists on the approved homepage only and does not leak to another origin',async()=>{
 const folder=await mkdtemp(join(tmpdir(),'hireflow-verification-'));
 const input='<html><head><!-- seo-head:start --><title>Old</title><!-- seo-head:end --></head><body><div id="root"><!-- seo-home:start -->Loading<!-- seo-home:end --></div></body></html>';
 const expected='<meta name="google-site-verification" content="cbcS-zeUF7BVYWqYc0LF9BORQP6mNen_MjmHH7f8vtQ">';
 try{
  await writeFile(join(folder,'index.html'),input);
  await generateSeo(folder);
  const html=await readFile(join(folder,'index.html'),'utf8');
  assert.ok(html.split('</head>')[0].includes(expected));
  assert.equal((html.match(/name="google-site-verification"/g)||[]).length,1);
  for(const guide of publicGuides) assert.ok(!(await readFile(join(folder,guide.slug+'.html'),'utf8')).includes('google-site-verification'));
  await writeFile(join(folder,'index.html'),input);
  await generateSeo(folder,{origin:'https://other.example'});
  assert.ok(!(await readFile(join(folder,'index.html'),'utf8')).includes('google-site-verification'));
 }finally{await rm(folder,{recursive:true,force:true})}
});
