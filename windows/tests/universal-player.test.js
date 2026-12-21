const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const source=fs.readFileSync(require.resolve('../universal-player.js'),'utf8');
function fixture(items=[],url='https://media.example.test/'){
 const eventMap=new Map();let timer=null,shadow;
 const style=()=>{const map=new Map();return {getPropertyValue:k=>map.get(k)?.[0]||'',getPropertyPriority:k=>map.get(k)?.[1]||'',setProperty:(k,v,p)=>map.set(k,[v,p]),removeProperty:k=>map.delete(k)};};
 function el(tag){return {tagName:tag.toUpperCase(),children:[],isConnected:true,style:style(),events:{},append(...nodes){for(const node of nodes)this.appendChild(node)},appendChild(node){this.children.push(node);node.isConnected=true;node.parent=this;},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this);this.isConnected=false;},attachShadow(){shadow=el('shadow');return shadow;},setAttribute(){},addEventListener(k,f){this.events[k]=f;},getBoundingClientRect(){return {width:640,height:360}},querySelector(){return null;},closest(){return null;}};}
 const body=el('body');const media=items.map(({tag='video',playing=false,...more})=>{const e=el(tag);Object.assign(e,{readyState:4,currentSrc:'blob:test',paused:!playing,ended:false,duration:100,currentTime:20,controls:false,play(){this.paused=false;return Promise.resolve();},pause(){this.paused=true;},...more});return e;});
 const doc={body,fullscreenElement:null,pictureInPictureEnabled:false,querySelectorAll:()=>media,createElement:el,addEventListener:(k,fn)=>eventMap.set(k,fn)};
 const ctx={document:doc,location:new URL(url),setInterval:fn=>{timer=fn;return 1},clearInterval(){timer=null;},addEventListener(){},Promise,Number,Array,Math,URL};ctx.window=ctx;ctx.top=ctx;
 vm.createContext(ctx);vm.runInContext(source,ctx);
 const flat=n=>n?[n,...n.children.flatMap(flat)]:[];
 return {ctx,api:ctx.__nsPlayer,media,body,doc,click(label,trusted=true){const node=flat(shadow).find(n=>n.tagName==='BUTTON'&&n.textContent===label);assert(node,label);node.events.click({isTrusted:trusted});},get(label){return flat(shadow).find(n=>n.textContent===label)},event:k=>eventMap.get(k)?.(),tick:()=>timer?.()};
}
test('Rozpoznaje grające audio i nie uruchamia odtwarzania samoczynnie',()=>{
 const f=fixture([{tag:'video'},{tag:'audio',playing:true}]);
 assert.equal(f.api.snapshot().video,false);assert.equal(f.api.snapshot().playing,true);
 assert.equal(f.api.open(),'opened');assert.equal(f.media[0].paused,true);
 assert.equal(f.api.command('pause'),true);assert.equal(f.media[1].paused,true);
 f.api.command('play');assert.equal(f.media[1].paused,false);
 f.api.close();
});
test('Powiększenie obrazu, wypełnienie i przywrócenie istniejącego stylu',()=>{
 const f=fixture([{playing:true}]);const v=f.media[0];v.style.setProperty('position','absolute','');v.style.setProperty('object-fit','scale-down','');
 assert.equal(f.api.open(),'opened');f.click('Powiększ');
 assert.equal(v.style.getPropertyValue('position'),'fixed');assert.equal(v.style.getPropertyValue('object-fit'),'contain');
 f.click('Wypełnij');assert.equal(v.style.getPropertyValue('object-fit'),'cover');f.click('Zoom 100%');assert.equal(v.style.getPropertyValue('transform'),'scale(1.25)');f.click('Zoom 125%');assert.equal(v.style.getPropertyValue('transform'),'scale(1.5)');
 f.click('Pomniejsz');assert.equal(v.style.getPropertyValue('position'),'absolute');assert.equal(v.style.getPropertyValue('object-fit'),'scale-down');assert.equal(v.style.getPropertyValue('width'),'');
 f.api.close();assert.equal(f.body.children.length,0);
});
test('Panel audio powiększa się bez zmiany położenia dźwięku',()=>{
 const f=fixture([{tag:'audio',playing:true}]);f.api.open();f.click('Powiększ');assert.equal(f.media[0].style.getPropertyValue('position'),'');assert.equal(f.body.children.length,1);f.api.close();
});
test('Przewijanie wyłącznie po kliknięciu użytkownika, w granicach filmu',()=>{
 const f=fixture([{playing:true}]);const v=f.media[0];f.api.open();f.click('+10 s',false);assert.equal(v.currentTime,20);
 f.click('+10 s');assert.equal(v.currentTime,30);v.currentTime=1;f.click('−10 s');assert.equal(v.currentTime,0);
 v.duration=Infinity;v.currentTime=20;f.click('+10 s');assert.equal(v.currentTime,20);f.api.close();
});
test('Pełny ekran korzysta z natywnego API; kontrolki przywracane po wyjściu',async()=>{
 const f=fixture([{playing:true}]);const v=f.media[0];let entered=0;v.requestFullscreen=async()=>{entered++;f.doc.fullscreenElement=v;};
 f.api.open();f.click('Pełny ekran');assert.equal(entered,1);assert.equal(v.controls,true);
 f.doc.fullscreenElement=null;f.event('fullscreenchange');assert.equal(v.controls,false);f.api.close();
});
test('Nieotwarty odtwarzacz i nieprawidłowy protokół nie startują panelu',()=>{
 const f=fixture();assert.equal(f.api.open(),'missing');assert.equal(f.api.command('play'),false);assert.equal(f.body.children.length,0);
 const blocked=fixture([{playing:true}],'file:///example');assert.equal(blocked.api,undefined);
});
test('Po usunięciu filmu z DOM przywraca style i nie obsługuje starego elementu',()=>{
 const f=fixture([{playing:true},{tag:'audio'}]);f.api.open();f.click('Powiększ');f.media[0].isConnected=false;f.tick();assert.equal(f.media[0].style.getPropertyValue('position'),'');assert.equal(f.api.snapshot().video,false);f.api.close();
});
test('Przycisk F11 ma rezerwowy tryb powiększenia, gdy API fullscreen jest odrzucone',async()=>{
 const f=fixture([{playing:true}]);const v=f.media[0];v.requestFullscreen=async()=>{throw Error('rejected');};
 assert.equal(await f.api.fullscreenFromToolbar(),'fallback');
 assert.equal(v.style.getPropertyValue('width'),'100vw');assert.equal(v.controls,false);
 f.api.theaterOnly(false);assert.equal(v.style.getPropertyValue('width'),'');assert.equal(f.body.children.length,0);
});
test('Aktywacja tła wybiera aktualnie grający element zamiast wcześniej wybranego',()=>{
 const f=fixture([{tag:'video',playing:true},{tag:'audio'}]);
 f.api.open();f.media[0].pause();f.media[1].play();
 assert.equal(f.api.armBackground().video,false);assert.equal(f.api.armBackground().playing,true);
 f.media[1].pause();f.media[0].play();assert.equal(f.api.backgroundSnapshot().video,true);
 f.api.close();
});
test('Miniokno nie wymaga istnienia panelu i przywraca styl',()=>{
 const f=fixture([{playing:true}]);const v=f.media[0];
 assert.equal(f.api.theaterOnly(true),true);assert.equal(v.style.getPropertyValue('height'),'100vh');
 f.api.theaterOnly(false);assert.equal(v.style.getPropertyValue('height'),'');assert.equal(f.body.children.length,0);
});
