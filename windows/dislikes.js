'use strict';
const ID=/^[A-Za-z0-9_-]{11}$/;
const ENDPOINT='https://returnyoutubedislikeapi.com/votes';
const MAX=64*1024;
function votesUrl(id){if(!ID.test(id||''))throw Error('Nieprawidłowe ID filmu');return ENDPOINT+'?videoId='+encodeURIComponent(id);}
function normalizeVotes(data,id){
 if(!ID.test(id||'')||!data||data.id!==id||data.deleted===true||!Number.isSafeInteger(data.dislikes)||data.dislikes<0)return null;
 return {dislikes:data.dislikes};
}
async function readJson(r){
 if(!r.body)throw Error('Brak odpowiedzi');
 const chunks=[],reader=r.body.getReader();let size=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>MAX)throw Error('Przekroczony limit odpowiedzi');chunks.push(Buffer.from(value));}return JSON.parse(Buffer.concat(chunks).toString('utf8'));}finally{try{await reader.cancel();}catch{}}
}
class DislikeCache{
 constructor(fetcher,clock=()=>Date.now()){this.fetcher=fetcher;this.clock=clock;this.cache=new Map();this.inflight=new Map();this.requests=[];this.backoff=0;}
 clear(){this.cache.clear();}
 async get(id){
  if(!ID.test(id||''))return null;
  const now=this.clock(),cached=this.cache.get(id);
  if(cached&&cached.expires>now)return cached.value;
  if(this.inflight.has(id))return this.inflight.get(id);
  this.requests=this.requests.filter(t=>now-t<86400000);
  if(now<this.backoff||this.requests.filter(t=>now-t<60000).length>=25||this.requests.length>=1000)return null;
  this.requests.push(now);
  const job=(async()=>{let value=null,ttl=1800000;
   try{const r=await this.fetcher(votesUrl(id),{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(9000),headers:{Accept:'application/json'}});
    if(r.ok){value=normalizeVotes(await readJson(r),id);if(!value)ttl=300000;}
    else if(r.status===429){this.backoff=this.clock()+600000;ttl=600000;}
    else ttl=r.status===404?600000:120000;
   }catch{ttl=120000;}
   if(this.cache.size>=256)this.cache.delete(this.cache.keys().next().value);
   this.cache.set(id,{value,expires:this.clock()+ttl});return value;
  })();this.inflight.set(id,job);
  try{return await job;}finally{this.inflight.delete(id);}
 }
}
module.exports={votesUrl,normalizeVotes,DislikeCache};
