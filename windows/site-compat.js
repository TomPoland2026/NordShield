'use strict';
const {domainSet,matches}=require('./core');
function httpsHost(url){
 try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.hostname.toLowerCase().replace(/\.$/,''):'';}catch{return '';}
}
function normalizeSites(value){
 if(!Array.isArray(value))return [];
 const result=[];
 for(const raw of value){
  if(typeof raw!=='string'||/\s/.test(raw))continue;
  const host=raw.toLowerCase().replace(/\.$/,'');
  if(domainSet(host).has(host)&&!result.includes(host))result.push(host);
 }
 return result.slice(0,256);
}
function profileHost(url){return normalizeSites([httpsHost(url)])[0]||'';}
function profileFor(url,sites){
 const host=httpsHost(url);
 if(!host||!Array.isArray(sites))return '';
 return sites.find(s=>typeof s==='string'&&matches(host,new Set([s])))||'';
}
function setProfile(sites,url,enabled){
 const host=profileHost(url);
 const list=normalizeSites(sites);
 if(!host)return list;
 if(enabled)return profileFor(url,list)?list:normalizeSites([...list,host]);
 return list.filter(site=>!matches(host,new Set([site])));
}
function compatibleRequest({topUrl,url,sites,base,custom}){
 const host=httpsHost(url);
 return !!host&&!!profileFor(topUrl,sites)&&!matches(host,base)&&!matches(host,custom);
}
module.exports={httpsHost,profileHost,normalizeSites,profileFor,setProfile,compatibleRequest};
