const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');const vm=require('node:vm');
const {votesUrl,normalizeVotes,DislikeCache}=require('../dislikes');
const ID='Abcdef12345',NEXT='ZZZZZZZZZZZ';
test('RYD tylko poprawny ID i stały HTTPS endpoint',()=>{
 const u=new URL(votesUrl(ID));assert.equal(u.origin,'https://returnyoutubedislikeapi.com');assert.equal(u.pathname,'/votes');assert.equal(u.searchParams.get('videoId'),ID);
 assert.throws(()=>votesUrl('https://example.test'));assert.throws(()=>votesUrl(ID+'?extra=1'));
});
test('RYD waliduje ID, status usunięcia i liczbę; brak nie oznacza zera',()=>{
 assert.deepEqual(normalizeVotes({id:ID,dislikes:123,deleted:false},ID),{dislikes:123});
 assert.deepEqual(normalizeVotes({id:ID,dislikes:0},ID),{dislikes:0});
 for(const x of [{id:NEXT,dislikes:1},{id:ID,dislikes:-1},{id:ID,dislikes:'12'},{id:ID,dislikes:1.2},{id:ID,dislikes:10,deleted:true},{id:ID}])assert.equal(normalizeVotes(x,ID),null);
});
test('RYD cache deduplikuje, używa tylko odczytu bez cookies, nie przekierowuje',async()=>{
 let calls=0;const c=new DislikeCache(async(u,o)=>{calls++;assert.equal(o.credentials,'omit');assert.equal(o.redirect,'error');assert.equal(new URL(u).searchParams.get('videoId'),ID);return new Response(JSON.stringify({id:ID,dislikes:1}),{status:200});});
 const [a,b]=await Promise.all([c.get(ID),c.get(ID)]);assert.deepEqual(a,{dislikes:1});assert.deepEqual(b,a);await c.get(ID);assert.equal(calls,1);
});
test('RYD limity: 429 wstrzymuje następne zapytania i nie wyświetla fałszywego wyniku',async()=>{
 let calls=0,now=1000;const c=new DislikeCache(async()=>{calls++;return new Response('limit',{status:429});},()=>now);
 assert.equal(await c.get(ID),null);assert.equal(await c.get(NEXT),null);assert.equal(calls,1);now+=600001;await c.get(NEXT);assert.equal(calls,2);
});
test('RYD limit lokalny 25 zapytań na minutę',async()=>{
 let calls=0;const c=new DislikeCache(async()=>{calls++;return new Response(null,{status:404});},()=>1000);
 for(let i=0;i<30;i++)await c.get('AAAAAAAAA'+String(i).padStart(2,'0'));assert.equal(calls,25);
});
function mock(){
 let now=1000,tick;
 const element=(tag)=>({tag,style:{},textContent:'',isConnected:false,children:[],parentElement:null,appendChild(e){this.children.push(e);e.parentElement=this;e.isConnected=true;},insertBefore(e){this.appendChild(e);},append(...children){for(const x of children)this.appendChild(x);},remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.isConnected=false;this.parentElement=null;},setAttribute(k,v){this[k]=v;},addEventListener(){},getClientRects(){return [1];}});
 const body=element('body'),head=element('head'),buttons=element('div'),native=element('button');buttons.appendChild(native);
 const document={body,head,documentElement:head,createElement:element,querySelector:s=>s==='ytd-watch-metadata #segmented-dislike-button'?native:null};
 const ctx={URL,Date:{now:()=>now},Math,Number,Array,Set,location:new URL('https://www.youtube.com/watch?v='+ID),document,setInterval:fn=>{tick=fn;return 1},clearInterval(){},setTimeout(){return 1},clearTimeout(){},addEventListener(){}};
 ctx.window=ctx;ctx.top=ctx;vm.createContext(ctx);vm.runInContext(readFileSync(require.resolve('../media-player.js'),'utf8'),ctx);
 return {ctx,api:ctx.__nsMedia,buttons,native,head,step:()=>{now+=1000;tick();}};
}
test('Licznik pojawia się obok łapki, nie zmienia głosu i usuwa stary wynik na SPA',()=>{
 const m=mock();m.api.configure({dislikes:true});assert.equal(m.buttons.children.length,2);
 assert(m.api.setDislikes(ID,{dislikes:1234}));const n=m.buttons.children.find(x=>x.id==='nordshield-ryd');
 assert(n.textContent.includes('1'));assert(n.textContent.includes('234'));assert.equal(n.href,'https://www.returnyoutubedislike.com/');assert.equal(m.native.textContent,'');
 m.ctx.location=new URL('https://www.youtube.com/watch?v='+NEXT);m.step();
 assert.equal(m.api.setDislikes(ID,{dislikes:999}),false);assert(!m.buttons.children.some(x=>x.textContent.includes('234')));
 m.api.setDislikes(NEXT,null);assert(m.buttons.children.some(x=>x.textContent.includes('brak danych')));
 m.api.configure({dislikes:false});assert.equal(m.buttons.children.length,1);
});
test('Tryb skupienia tylko opcjonalnie ukrywa sekcje Shorts i komentarze',()=>{
 const m=mock();m.api.configure({hideShorts:true,hideComments:true});
 assert(m.head.children.some(x=>x.textContent.includes('ytd-reel-shelf-renderer')&&x.textContent.includes('ytd-comments#comments')));
 m.api.configure({hideShorts:false,hideComments:false});assert.equal(m.head.children.length,0);
});
