'use strict';
const fs=require('node:fs');
const {domainSet}=require('./core');
const URL='https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts';
const MAX=8*1024*1024,HOUR=3600000;
function parseExtended(input,min=1000){
 if(typeof input!=='string'||Buffer.byteLength(input,'utf8')>MAX)throw Error('Nieprawidłowy rozmiar listy');
 const allowed=[];
 for(const raw of input.split(/\r?\n/)){
  const m=raw.match(/^\s*(0\.0\.0\.0|127\.0\.0\.1)\s+([^#\s]+)/);
  if(!m)continue;
  const h=m[2].toLowerCase().replace(/\.$/,'');
  if(h==='localhost.localdomain'||h.endsWith('.local')||h.endsWith('.localhost'))continue;
  allowed.push(h);
 }
 const result=domainSet(allowed.join('\n'));
 if(result.size<min)throw Error('Lista niepełna lub błędna');
 return result;
}
async function downloadHosts(fetcher){
 const r=await fetcher(URL,{redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(25000),headers:{Accept:'text/plain'}});
 if(!r.ok||!r.body)throw Error('Serwer listy: HTTP '+r.status);
 const reader=r.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.length;if(n>MAX)throw Error('Lista przekracza 8 MB');chunks.push(Buffer.from(value));}
  const text=Buffer.concat(chunks).toString('utf8');return {text,domains:parseExtended(text)};
 }finally{try{await reader.cancel();}catch{}}
}
function persistHosts(target,text){const tmp=target+'.tmp';try{fs.writeFileSync(tmp,text,{mode:0o600});fs.renameSync(tmp,target);}catch(e){try{fs.unlinkSync(tmp)}catch{}throw e;}}
module.exports={parseExtended,downloadHosts,persistHosts,URL,MAX,HOUR};
