const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../app/src/main/assets/android-fullscreen.js'),'utf8');
function fixture({videos=[],frames=[],protocol='https:'}={}){
 const events={};
 function element(tag,{width=360,height=230,left=0,top=0,display='block',playing=false,controls=false}={}){
  const values=new Map();
  return {tagName:tag,isConnected:true,display,readyState:4,currentSrc:'blob:video',paused:!playing,ended:false,controls,
   style:{getPropertyValue:k=>values.get(k)?.[0]||'',getPropertyPriority:k=>values.get(k)?.[1]||'',setProperty:(k,v,p)=>values.set(k,[v,p]),removeProperty:k=>values.delete(k)},
   getBoundingClientRect:()=>({width,height,left,top,right:left+width,bottom:top+height})};
 }
 const html=element('HTML'),body=element('BODY');body.parentElement=html;
 const wrapper=element('DIV');wrapper.parentElement=body;wrapper.style.setProperty('transform','translateZ(0)','');
 const video=videos.map(x=>element('VIDEO',x)),frame=frames.map(x=>element('IFRAME',x));
 for(const el of [...video,...frame])el.parentElement=wrapper;
 const doc={documentElement:html,querySelectorAll:s=>s==='video'?video:frame};
 const ctx={document:doc,location:{protocol},innerWidth:400,innerHeight:700,getComputedStyle(el){return {display:el.display,visibility:'visible',opacity:'1',position:'static',getPropertyValue:k=>el.style.getPropertyValue(k)}},addEventListener:(k,fn)=>events[k]=fn};
 ctx.window=ctx;ctx.top=ctx;vm.createContext(ctx);vm.runInContext(source,ctx);
 return {api:ctx.__nsAndroidFullscreen,video,frame,wrapper,event:k=>events[k]?.()};
}
test('fits visible playing video and restores original styles/controls without reparenting',()=>{
 const f=fixture({videos:[{}, {playing:true}]});const v=f.video[1];
 v.style.setProperty('width','80%','');assert.equal(f.api.enter(),'video');
 assert.equal(v.style.getPropertyValue('width'),'100vw');assert.equal(v.controls,true);
 assert.equal(f.wrapper.style.getPropertyValue('transform'),'none');assert.equal(v.parentElement,f.wrapper);
 assert.equal(f.video[0].style.getPropertyValue('width'),'');
 f.api.exit();assert.equal(v.style.getPropertyValue('width'),'80%');assert.equal(v.controls,false);
 assert.equal(f.wrapper.style.getPropertyValue('transform'),'translateZ(0)');assert.equal(f.wrapper.style.getPropertyPriority('transform'),'');
});
test('fits dominant embedded player frame without accessing its document',()=>{
 const f=fixture({frames:[{width:300,height:210},{width:100,height:40}]});
 Object.defineProperty(f.frame[0],'contentDocument',{get(){throw Error('cross-origin read');}});
 assert.equal(f.api.enter(),'frame');assert.equal(f.frame[0].style.getPropertyValue('height'),'100vh');
 assert.equal(f.frame[1].style.getPropertyValue('height'),'');f.event('pagehide');assert.equal(f.frame[0].style.getPropertyValue('height'),'');
});
test('does not select small, invisible, off-screen or ambiguous frames',()=>{
 for(const frames of [[{width:100,height:100}],[{display:'none'}],[{left:1000}],[{},{}]]){
  const f=fixture({frames});assert.equal(f.api.enter(),'page');assert(f.frame.every(el=>!el.style.getPropertyValue('width')));
 }
});
test('leaves existing native controls and subsequent site style changes alone',()=>{
 const f=fixture({videos:[{playing:true,controls:true}]});const v=f.video[0];
 f.api.enter();v.style.setProperty('width','329px','');f.api.exit();
 assert.equal(v.style.getPropertyValue('width'),'329px');assert.equal(v.controls,true);
});
test('repeat enter/exit is reversible and non-web pages are ignored',()=>{
 const f=fixture({videos:[{playing:true}]});f.api.enter();f.api.enter();f.api.exit();f.api.exit();
 assert.equal(f.video[0].style.getPropertyValue('width'),'');assert.equal(f.video[0].controls,false);
 assert.equal(fixture({protocol:'file:'}).api,undefined);
});
