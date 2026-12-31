import React,{useEffect,useRef} from 'react';

// Decorative WebGL scene. The dashboard and all controls stay ordinary DOM.
// The static CSS atmosphere remains visible if WebGL is disabled.
export default function OrbitalScene(){
 const mount=useRef(null);
 useEffect(()=>{
  const el=mount.current;if(!el||navigator.connection?.saveData||window.matchMedia('(max-width: 760px), (prefers-reduced-motion: reduce)').matches)return;
  let cancelled=false,dispose;
  // Keep the visible CSS atmosphere while deferring the non-essential WebGL bundle.
  // No scheduling or rendering competes with the initial interactive UI.
  const loadScene=()=>{if(cancelled)return;import('three').then(THREE=>{
   if(cancelled)return;
   let renderer;
   try{renderer=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}catch{return;}
   renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
   el.appendChild(renderer.domElement);
   const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(38,1,.1,110);camera.position.set(0,0,17);
   const rig=new THREE.Group();scene.add(rig);
   const sculpture=new THREE.Group();sculpture.position.set(4.4,.7,-.7);rig.add(sculpture);
   // Segmented, metallic-purple ribbon forms the dimensional "flow" shape.
   const knotGeo=new THREE.TorusKnotGeometry(2.05,.43,192,24,2,3);
   const knotMat=new THREE.MeshPhysicalMaterial({color:0x7657ee,metalness:.69,roughness:.24,clearcoat:1,clearcoatRoughness:.16,emissive:0x23125c,emissiveIntensity:.75});
   const knot=new THREE.Mesh(knotGeo,knotMat);knot.rotation.set(.32,.2,-.5);sculpture.add(knot);
   const wireGeo=new THREE.TorusGeometry(3.65,.012,8,150);
   const ringMat=new THREE.MeshBasicMaterial({color:0x8570fa,transparent:true,opacity:.55});
   const rings=[];
   for(let i=0;i<3;i++){const ring=new THREE.Mesh(wireGeo,ringMat);ring.rotation.set(.5+i*.8,.6-i*.8,i*.6);sculpture.add(ring);rings.push(ring);}
   const bubbleGeo=new THREE.SphereGeometry(.24,24,16);
   const bubbleMat=new THREE.MeshPhysicalMaterial({color:0xb0a1ff,metalness:.45,roughness:.19,clearcoat:1,emissive:0x4e2ca3,emissiveIntensity:.9});
   const bubbles=[];
   for(let i=0;i<7;i++){const b=new THREE.Mesh(bubbleGeo,bubbleMat);const t=i*2.399;b.position.set(Math.cos(t)*3.75,Math.sin(t)*2.7,Math.sin(t*.7)*1.4);b.scale.setScalar(.35+(i%3)*.38);sculpture.add(b);bubbles.push(b);}
   const particleCount=160,positions=new Float32Array(particleCount*3);
   // Stable deterministic positions keep the background consistent across loads.
   for(let i=0;i<particleCount;i++){const f=Math.sin(i*928.21+5)*10000;const a=Math.sin(i*142.7+19)*10000;const c=Math.sin(i*982.4+1)*10000;positions[i*3]=(f-Math.floor(f)-.5)*23;positions[i*3+1]=(a-Math.floor(a)-.5)*11;positions[i*3+2]=-5+(c-Math.floor(c))*7;}
   const particleGeometry=new THREE.BufferGeometry();particleGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
   const particleMaterial=new THREE.PointsMaterial({color:0xbab8ff,size:.034,transparent:true,opacity:.6});const stars=new THREE.Points(particleGeometry,particleMaterial);scene.add(stars);
   scene.add(new THREE.AmbientLight(0x756bf9,1.35));
   const key=new THREE.PointLight(0xc7baff,260,28,2);key.position.set(2,5,6);scene.add(key);
   const blue=new THREE.PointLight(0x5168ff,200,24,2);blue.position.set(8,-3,5);scene.add(blue);
   const cyan=new THREE.PointLight(0x37d7e1,120,20,2);cyan.position.set(8,4,-2);scene.add(cyan);
   const fill=new THREE.DirectionalLight(0xeceaff,2.3);fill.position.set(-8,5,6);scene.add(fill);
   const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
   let width=0,height=0,frame=0,visible=true,mx=0,my=0;
   function resize(){width=el.clientWidth;height=el.clientHeight;if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.z=width<760?21:17;sculpture.position.set(width<760?0:4.6,width<760?-2.4:.60,-.7);camera.updateProjectionMatrix();renderer.render(scene,camera);}
   function pointer(e){if(reduced.matches)return;mx=(e.clientX/window.innerWidth-.5)*.4;my=(e.clientY/window.innerHeight-.5)*.25;}
   const observer=new ResizeObserver(resize);observer.observe(el);resize();
   const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;syncLoop();});intersection.observe(el);
   window.addEventListener('pointermove',pointer,{passive:true});
   const start=performance.now();
   function render(now){frame=0;if(cancelled||!visible||document.hidden||reduced.matches)return;frame=requestAnimationFrame(render);if(!width||!height)return;const t=(now-start)*.001;knot.rotation.y=.25+t*.13;knot.rotation.x=.34+Math.sin(t*.28)*.16;knot.rotation.z=-.5+Math.sin(t*.19)*.13;sculpture.rotation.x+=(my-sculpture.rotation.x)*.035;sculpture.rotation.y+=(mx-sculpture.rotation.y)*.035;for(let i=0;i<rings.length;i++)rings[i].rotation.z=t*.06*(i%2?-1:1)+i*.6;for(let i=0;i<bubbles.length;i++)bubbles[i].position.z=Math.sin(t*.6+i)*.8;stars.rotation.y=t*.006;renderer.render(scene,camera);}
   function syncLoop(){if(cancelled||!visible||document.hidden||reduced.matches){if(frame)cancelAnimationFrame(frame);frame=0;}else if(!frame)frame=requestAnimationFrame(render);}
   document.addEventListener('visibilitychange',syncLoop);reduced.addEventListener?.('change',syncLoop);syncLoop();
   dispose=()=>{if(frame)cancelAnimationFrame(frame);observer.disconnect();intersection.disconnect();document.removeEventListener('visibilitychange',syncLoop);reduced.removeEventListener?.('change',syncLoop);window.removeEventListener('pointermove',pointer);scene.traverse(obj=>{if(obj.geometry)obj.geometry.dispose();if(obj.material)obj.material.dispose();});renderer.dispose();renderer.domElement.remove();};
  }).catch(()=>{});};
  const hasIdle=typeof window.requestIdleCallback==='function';
  const scheduled=hasIdle?window.requestIdleCallback(loadScene,{timeout:2500}):window.setTimeout(loadScene,850);
  return()=>{cancelled=true;if(hasIdle)window.cancelIdleCallback(scheduled);else window.clearTimeout(scheduled);dispose?.();};
 },[]);
 return <div className="orbital-backdrop" aria-hidden="true"><div className="orbital-glow"/><div className="orbital-grid"/><div className="orbital-canvas" ref={mount}/></div>;
}
