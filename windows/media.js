'use strict';
const {createHash}=require('node:crypto');
const ID=/^[A-Za-z0-9_-]{11}$/;
const isYoutubeHost=h=>typeof h==='string'&&/^(?:[a-z0-9-]+\.)*youtube\.com$/i.test(h);
function youtubeVideoId(raw){try{const u=new URL(raw);if(u.protocol!=='https:'||!isYoutubeHost(u.hostname))return '';if(u.pathname==='/watch'){const v=u.searchParams.get('v');return ID.test(v||'')?v:'';}const m=u.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{11})(?:\/|$)/);return m?m[1]:'';}catch{return '';}}
function isYoutubeAd(raw){try{const u=new URL(raw);if(!isYoutubeHost(u.hostname))return false;return /^\/(?:pagead(?:\/|$)|api\/stats\/ads(?:\/|$)|get_midroll_info(?:\/|$))/.test(u.pathname);}catch{return false;}}
function categories(extra){return extra?['sponsor','selfpromo']:['sponsor'];}
function sponsorUrl(id,extra){if(!ID.test(id))throw Error('Nieprawidłowy identyfikator filmu');const hash=createHash('sha256').update(id).digest('hex').slice(0,4);return 'https://sponsor.ajay.app/api/skipSegments/'+hash+'?categories='+encodeURIComponent(JSON.stringify(categories(extra)))+'&actionTypes='+encodeURIComponent('["skip"]');}
function normalizeSegments(payload,id,extra){
 if(!ID.test(id)||!Array.isArray(payload))return [];
 const hit=payload.find(x=>x&&x.videoID===id);if(!hit||!Array.isArray(hit.segments))return [];
 const allow=new Set(categories(extra));
 return hit.segments.slice(0,500).filter(x=>x&&allow.has(x.category)&&(!x.actionType||x.actionType==='skip')&&Array.isArray(x.segment)&&x.segment.length===2&&x.segment.every(Number.isFinite)&&x.segment[0]>=0&&x.segment[1]>x.segment[0]+.15&&x.segment[1]<=86400).map(x=>({start:x.segment[0],end:x.segment[1],category:x.category})).sort((a,b)=>a.start-b.start).slice(0,200);
}
async function boundedJSON(res,max=2*1024*1024){
 if(!res.body)return [];
 const reader=res.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>max)throw Error('Za duża odpowiedź');chunks.push(Buffer.from(value));}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{try{await reader.cancel();}catch{}}
}
class SponsorCache{
 constructor(fetcher){this.fetcher=fetcher;this.cache=new Map();this.inflight=new Map();}
 clear(){this.cache.clear();}
 async get(id,extra){
  const key=id+':'+!!extra,old=this.cache.get(key);
  if(old&&old.expires>Date.now())return old.value;
  if(this.inflight.has(key))return this.inflight.get(key);
  const job=(async()=>{let value=[],ttl=10*60*1000;
   try{const r=await this.fetcher(sponsorUrl(id,extra),{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000),headers:{Accept:'application/json'}});if(r.status===404)value=[];else if(r.ok)value=normalizeSegments(await boundedJSON(r),id,extra);else{ttl=r.status===429?300000:60000;}}catch{ttl=60000;}
   if(this.cache.size>=128)this.cache.delete(this.cache.keys().next().value);
   this.cache.set(key,{value,expires:Date.now()+ttl});return value;
  })();this.inflight.set(key,job);
  try{return await job;}finally{this.inflight.delete(key);}
 }
}
module.exports={youtubeVideoId,isYoutubeHost,isYoutubeAd,sponsorUrl,normalizeSegments,SponsorCache};
