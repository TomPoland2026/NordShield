/* Explicit, reversible fullscreen fit. No new windows, network or cross-origin script access. */
(()=>{
 'use strict';
 if(window!==window.top||!/^https?:$/.test(location.protocol)||globalThis.__nsAndroidFullscreen)return;
 let touched=[],video=null,controls=false;
 const doc=document;
 const rect=el=>el.getBoundingClientRect();
 const area=el=>{
  const r=rect(el);const cs=getComputedStyle(el);
  if(!el.isConnected||cs.display==='none'||cs.visibility==='hidden'||Number(cs.opacity)===0)return 0;
  return Math.max(0,Math.min(innerWidth,r.right)-Math.max(0,r.left))*Math.max(0,Math.min(innerHeight,r.bottom)-Math.max(0,r.top));
 };
 function set(el,key,value){
  const old=el.style.getPropertyValue(key),priority=el.style.getPropertyPriority(key);
  el.style.setProperty(key,value,'important');
  touched.push([el,key,old,priority,el.style.getPropertyValue(key)]);
 }
 function exit(){
  for(const [el,key,old,priority,applied] of touched.reverse()){
   if(el.style.getPropertyValue(key)!==applied||el.style.getPropertyPriority(key)!=='important')continue;
   if(old)el.style.setProperty(key,old,priority);else el.style.removeProperty(key);
  }
  touched=[];
  if(video&&video.controls&&!controls)video.controls=false;
  video=null;
  return true;
 }
 function choose(){
  const videos=[...doc.querySelectorAll('video')].filter(v=>v.isConnected&&area(v)>0&&(v.readyState>0||v.currentSrc||v.src||v.querySelector('source')));
  videos.sort((a,b)=>Number(!b.paused&&!b.ended)-Number(!a.paused&&!a.ended)||area(b)-area(a));
  if(videos[0])return videos[0];
  // Never read from the embedded document; enlarge only its visible outer frame.
  // Avoid guessing when there are two similarly sized frames, or only small banners.
  const frames=[...doc.querySelectorAll('iframe')].filter(f=>{
   const r=rect(f);return r.width>=Math.min(200,innerWidth*.5)&&r.height>=120&&area(f)>=innerWidth*innerHeight*.09;
  }).sort((a,b)=>area(b)-area(a));
  return frames[0]&&(!frames[1]||area(frames[0])>=area(frames[1])*1.5)?frames[0]:null;
 }
 function enter(){
  exit();
  const el=choose();if(!el)return 'page';
  if(el.tagName==='VIDEO'){video=el;controls=el.controls;el.controls=true;}
  // CSS fixed positioning can be trapped by transformed or clipped ancestors.
  // Retain every original inline declaration; do not move the element or reload the iframe.
  for(let a=el.parentElement;a&&a!==doc.documentElement;a=a.parentElement){
   const cs=getComputedStyle(a);
   for(const [key,value] of Object.entries({transform:'none',perspective:'none',filter:'none','backdrop-filter':'none',contain:'none','will-change':'auto','clip-path':'none',overflow:'visible','content-visibility':'visible'})){
    if(cs.getPropertyValue(key)&&cs.getPropertyValue(key)!==value)set(a,key,value);
   }
   if(cs.position==='static')set(a,'position','relative');
   set(a,'z-index','2147483645');
  }
  for(const [key,value] of Object.entries({position:'fixed',inset:'0',width:'100vw',height:'100vh','min-width':'0','min-height':'0','max-width':'none','max-height':'none',margin:'0',padding:'0',border:'0',transform:'none','z-index':'2147483646','object-fit':'contain',background:'#000','box-sizing':'border-box','pointer-events':'auto'}))set(el,key,value);
  return el.tagName==='VIDEO'?'video':'frame';
 }
 window.addEventListener('pagehide',exit);
 globalThis.__nsAndroidFullscreen={enter,exit};
})();
