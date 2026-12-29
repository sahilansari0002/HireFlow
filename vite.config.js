import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { cpSync, mkdirSync } from 'node:fs';
// Bundle PDF.js support files locally, never fetch fonts or decoders from a CDN.
const pdfAssets=new URL('./public/pdfjs/',import.meta.url);
mkdirSync(pdfAssets,{recursive:true});
for(const folder of ['cmaps','standard_fonts','wasm','iccs']){
 cpSync(new URL('./node_modules/pdfjs-dist/'+folder+'/',import.meta.url),new URL(folder+'/',pdfAssets),{recursive:true});
}
cpSync(new URL('./node_modules/pdfjs-dist/LICENSE',import.meta.url),new URL('LICENSE',pdfAssets));
export default defineConfig({plugins:[react()],server:{proxy:{'/api':'http://localhost:8080'}}});
