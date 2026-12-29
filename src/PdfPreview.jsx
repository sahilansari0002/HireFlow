import React,{useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Minus,Plus,Maximize2,Minimize2,X,FileText} from 'lucide-react';
import {getDocument,GlobalWorkerOptions,AnnotationMode} from 'pdfjs-dist/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {api} from './data';
GlobalWorkerOptions.workerSrc=workerUrl;
const assets=import.meta.env.BASE_URL+'pdfjs/';

// Only render authenticated PDF bytes on canvas. No public URL, iframe,
// links, scripting manager, or browser download/print toolbar.
export default function PdfPreview({application,version,onClose}){
 const [doc,setDoc]=useState(null),[page,setPage]=useState(1),[zoom,setZoom]=useState(1),[width,setWidth]=useState(680),[loading,setLoading]=useState(true),[error,setError]=useState(''),[expanded,setExpanded]=useState(false);
 const container=useRef(null),viewportEl=useRef(null),host=useRef(null);
 useEffect(()=>{
  let active=true,task;
  setDoc(null);setLoading(true);setError('');setPage(1);setZoom(1);
  (async()=>{
   try{
    const blob=await api.downloadResume(application);
    if(!active)return;
    if(blob.size>5*1024*1024)throw Error('The resume exceeds the supported PDF size.');
    const bytes=new Uint8Array(await blob.arrayBuffer());if(!active)return;
    task=getDocument({data:bytes,cMapUrl:assets+'cmaps/',cMapPacked:true,standardFontDataUrl:assets+'standard_fonts/',wasmUrl:assets+'wasm/',iccUrl:assets+'iccs/',enableXfa:false,maxImageSize:16000000,canvasMaxAreaInBytes:64000000,useSystemFonts:true});
    const pdf=await task.promise;
    if(active){setDoc(pdf);setLoading(false);}
   }catch(e){if(active){setError(e?.name==='PasswordException'?'This PDF is password-protected. Ask the candidate to upload an unlocked PDF.':'Could not preview this PDF. It may be damaged or unavailable.');setLoading(false);}}
  })();
  return()=>{active=false;if(task)task.destroy().catch(()=>{});};
 },[application.id,application.candidateId,version]);
 useEffect(()=>{
  if(!viewportEl.current)return;
  const observer=new ResizeObserver(entries=>setWidth(Math.max(200,entries[0].contentRect.width-24)));
  observer.observe(viewportEl.current);return()=>observer.disconnect();
 },[]);
 useEffect(()=>{
  if(!doc||!host.current)return;
  let active=true,task,canvas;
  setLoading(true);setError('');
  (async()=>{
   try{
    const p=await doc.getPage(page);if(!active)return;
    const intrinsic=p.getViewport({scale:1});
    const scale=Math.min((Math.min(width,1200)/intrinsic.width)*zoom,1600/Math.max(intrinsic.width,intrinsic.height));
    const view=p.getViewport({scale});
    const deviceScale=Math.min(window.devicePixelRatio||1,2);
    const renderView=p.getViewport({scale:scale*deviceScale});
    canvas=document.createElement('canvas');canvas.width=Math.ceil(renderView.width);canvas.height=Math.ceil(renderView.height);
    canvas.style.width=Math.ceil(view.width)+'px';canvas.style.height=Math.ceil(view.height)+'px';
    canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Resume page '+page);
    task=p.render({canvas,viewport:renderView,annotationMode:AnnotationMode.DISABLE});
    await task.promise;if(!active)return;
    host.current?.replaceChildren(canvas);setLoading(false);
   }catch(e){if(active&&e?.name!=='RenderingCancelledException'){setError('This page could not be rendered. Try another page.');setLoading(false);}}
  })();
  return()=>{active=false;task?.cancel();};
 },[doc,page,zoom,width]);
 useEffect(()=>{
  const onFull=()=>{if(!document.fullscreenElement)setExpanded(false)};
  document.addEventListener('fullscreenchange',onFull);
  const onKey=e=>{if(e.key==='Escape'&&expanded&&!document.fullscreenElement)setExpanded(false)};
  document.addEventListener('keydown',onKey);
  return()=>{document.removeEventListener('fullscreenchange',onFull);document.removeEventListener('keydown',onKey);};
 },[expanded]);
 const toggleFull=async()=>{
  if(expanded){if(document.fullscreenElement===container.current)await document.exitFullscreen().catch(()=>{});setExpanded(false);return;}
  setExpanded(true);
  try{await container.current?.requestFullscreen?.()}catch{/* CSS expanded mode is the fallback */}
 };
 return <section className={'pdf-preview '+(expanded?'pdf-expanded':'')} ref={container} aria-label="Private resume preview">
  <div className="pdf-toolbar"><div className="pdf-title"><FileText size={17}/><b>Resume preview</b></div><div className="pdf-controls">
   <button type="button" className="icon-btn" title="Previous page" aria-label="Previous page" disabled={!doc||page<=1} onClick={()=>setPage(p=>p-1)}><ChevronLeft size={18}/></button>
   <span className="pdf-page-count">{page} / {doc?.numPages||'–'}</span>
   <button type="button" className="icon-btn" title="Next page" aria-label="Next page" disabled={!doc||page>=doc.numPages} onClick={()=>setPage(p=>p+1)}><ChevronRight size={18}/></button>
   <span className="pdf-separator"/>
   <button type="button" className="icon-btn" title="Zoom out" aria-label="Zoom out" disabled={!doc||zoom<=.5} onClick={()=>setZoom(z=>Math.max(.5,z-.25))}><Minus size={17}/></button>
   <button type="button" className="pdf-zoom" title="Reset zoom" onClick={()=>setZoom(1)}>{Math.round(zoom*100)}%</button>
   <button type="button" className="icon-btn" title="Zoom in" aria-label="Zoom in" disabled={!doc||zoom>=1.75} onClick={()=>setZoom(z=>Math.min(1.75,z+.25))}><Plus size={17}/></button>
   <button type="button" className="icon-btn" aria-label={expanded?'Exit full screen':'Full screen'} onClick={toggleFull}>{expanded?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</button>
   <button type="button" className="icon-btn" title="Close preview" aria-label="Close resume preview" onClick={onClose}><X size={19}/></button>
  </div></div>
  <div className="pdf-viewport" ref={viewportEl}>
   {loading&&<p role="status" className="pdf-status">Rendering secure preview…</p>}
   {error&&<p role="alert" className="pdf-status">{error}</p>}
   <div ref={host} className="pdf-canvas-host" hidden={!!error}/>
  </div>
 </section>;
}
