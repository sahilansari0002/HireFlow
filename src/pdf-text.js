import {getDocument,GlobalWorkerOptions} from 'pdfjs-dist/build/pdf.mjs';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {validateResumeFile} from './application-details';
GlobalWorkerOptions.workerSrc=workerUrl;
const assets=import.meta.env.BASE_URL+'pdfjs/';
export async function extractPdfText(file){
 await validateResumeFile(file);
 let task;
 try{
  task=getDocument({data:new Uint8Array(await file.arrayBuffer()),cMapUrl:assets+'cmaps/',cMapPacked:true,standardFontDataUrl:assets+'standard_fonts/',wasmUrl:assets+'wasm/',iccUrl:assets+'iccs/',enableXfa:false,maxImageSize:16000000});
  const doc=await task.promise,parts=[];
  if(doc.numPages>30)throw Error('Choose a resume with at most 30 pages, or paste its text.');
  for(let i=1;i<=doc.numPages;i++){const page=await doc.getPage(i);try{const content=await page.getTextContent();parts.push(content.items.map(item=>typeof item.str==='string'?item.str+(item.hasEOL?'\n':' '):'').join(''));}finally{page.cleanup();}}
  const text=parts.join('\n\n').trim().slice(0,100000);
  if(text.length<8)throw Error('No selectable text was found. Scanned PDFs need manual text entry.');
  return {text,pages:doc.numPages};
 }catch(e){if(e.name==='PasswordException')throw Error('Choose an unlocked PDF or paste its text.');throw e;}
 finally{if(task)await task.destroy().catch(()=>{});}
}
