const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {createHash}=require('node:crypto');
const vm=require('node:vm');
const {youtubeVideoId,isYoutubeAd,sponsorUrl,normalizeSegments,SponsorCache}=require('../media');
const ID='Abcdef12345';
test('Id filmu jest rozpoznawany wyłącznie w prawdziwym YouTube',()=>{
 assert.equal(youtubeVideoId('https://www.youtube.com/watch?v='+ID),ID);
 assert.equal(youtubeVideoId('https://m.youtube.com/shorts/'+ID),ID);
 assert.equal(youtubeVideoId('https://youtube.com.evil.example/watch?v='+ID),'');
 assert.equal(youtubeVideoId('https://www.youtube.com/watch?v=wrong'),'');
 assert.equal(youtubeVideoId('https://www.youtube.com/live/'+ID),'');
});
test('Filtr adresów reklamowych nie blokuje strumieni wideo ani API player',()=>{
 assert(isYoutubeAd('https://www.youtube.com/pagead/conversion'));
 assert(isYoutubeAd('https://www.youtube.com/api/stats/ads?foo=bar'));
 assert(!isYoutubeAd('https://r1.googlevideo.com/videoplayback'));
 assert(!isYoutubeAd('https://www.youtube.com/youtubei/v1/player'));
 assert(!isYoutubeAd('https://youtube.com.bad.example/pagead/conversion'));
});
test('SponsorBlock wysyła tylko prefiks SHA256, dopasowuje dokładny film i kategorie',()=>{
 const u=new URL(sponsorUrl(ID,true));
 assert.equal(u.pathname,'/api/skipSegments/'+createHash('sha256').update(ID).digest('hex').slice(0,4));
 assert(!u.href.includes(ID));assert.deepEqual(JSON.parse(u.searchParams.get('categories')),['sponsor','selfpromo']);
 const data=[{videoID:'ZZZZZZZZZZZ',segments:[{category:'sponsor',segment:[1,9]}]},{videoID:ID,segments:[{category:'sponsor',segment:[11,20],actionType:'skip'},{category:'selfpromo',segment:[21,30]},{category:'sponsor',segment:[-1,2]},{category:'sponsor',segment:[22,24],actionType:'mute'},{category:'intro',segment:[0,1]}]}];
 assert.deepEqual(normalizeSegments(data,ID,false),[{start:11,end:20,category:'sponsor'}]);
 assert.equal(normalizeSegments(data,ID,true).length,2);
});
test('SponsorBlock ogranicza liczbę zapytań i nie przesyła cookies',async()=>{
 let requests=0;const cache=new SponsorCache(async(url,opts)=>{requests++;assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');return new Response(JSON.stringify([{videoID:ID,segments:[{category:'sponsor',segment:[2,8]}]}]),{status:200})});
 const [first,second]=await Promise.all([cache.get(ID,false),cache.get(ID,false)]);
 assert.deepEqual(first,second);assert.equal(first.length,1);await cache.get(ID,false);assert.equal(requests,1);
});
function playerMock() {
 let now=1000,ad=false,btn=null,tick;
 const video={currentTime:12,paused:false,ended:false,seeking:false,duration:100,currentSrc:'ad1',playbackRate:1.25,muted:false};
 const create=()=>({isConnected:false,style:{},textContent:'',children:[],append(...e){this.children.push(...e)},appendChild(e){this.children.push(e);e.isConnected=true},remove(){this.isConnected=false},addEventListener(){}});
 const body=create(),head=create(),player={classList:{contains:s=>ad&&s==='ad-showing'},querySelector:s=>s.startsWith('video')?video:btn};
 const ctx={URL,Date:{now:()=>now},Math,Number,Array,Set,location:new URL('https://www.youtube.com/watch?v='+ID),document:{body,head,documentElement:head,querySelector:s=>s.startsWith('#movie_player')?player:null,createElement:create},setInterval:fn=>{tick=fn;return 1},clearInterval(){},setTimeout(){return 1},clearTimeout(){},addEventListener(){}};
 ctx.window=ctx;ctx.top=ctx;
 vm.createContext(ctx);vm.runInContext(readFileSync(require.resolve('../media-player.js'),'utf8'),ctx);
 return {ctx,video,body,api:ctx.__nsMedia,setAd:v=>ad=v,setButton:v=>btn=v,step:(delta=250)=>{now+=delta;tick();}};
}
test('Odtwarzacz pomija sponsorów, nie przeskakuje w trakcie oznaczonej reklamy',()=>{
 const m=playerMock();m.api.configure({ads:true,sponsors:true});
 assert(m.api.setSegments(ID,[{start:10,end:20,category:'sponsor'}]));
 assert.equal(m.video.currentTime,20);assert.equal(m.api.snapshot().sponsorActions,1);
 m.video.currentTime=12;m.step();assert.equal(m.video.currentTime,12); // no repeated skip after rewind
 m.ctx.location=new URL('https://www.youtube.com/watch?v=ZZZZZZZZZZZ');m.step();assert.equal(m.api.snapshot().id,'ZZZZZZZZZZZ');
 assert.equal(m.api.setSegments(ID,[{start:10,end:20,category:'sponsor'}]),false);
});
test('Odtwarzacz przyspiesza tylko oznaczoną reklamę, przywraca ustawienia po jej końcu',()=>{
 const m=playerMock();m.api.configure({ads:true,sponsors:true});m.setAd(true);m.step();m.step(900);
 assert.equal(m.video.playbackRate,8);assert.equal(m.video.muted,true);assert.equal(m.api.snapshot().adActions,1);
 m.setAd(false);m.step();assert.equal(m.video.playbackRate,1.25);assert.equal(m.video.muted,false);
});
test('Filtr nie uruchamia się na obcych domenach',()=>{
 const ctx={URL,location:new URL('https://evil.example/'),window:null};ctx.window=ctx;ctx.top=ctx;vm.createContext(ctx);
 vm.runInContext(readFileSync(require.resolve('../media-player.js'),'utf8'),ctx);
 assert.equal(ctx.__nsMedia,undefined);
});
