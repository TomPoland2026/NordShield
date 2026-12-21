'use strict';
const {matches}=require('./core');
const DEFAULT_SITES=Object.freeze(['ekino.ws','vider.info']);
function httpsHost(url){
 try{const u=new URL(url);return u.protocol==='https:'&&!u.username&&!u.password?u.hostname:'';}catch{return '';}
}
function profileFor(url,sites){
 const host=httpsHost(url);
 if(!host||!Array.isArray(sites))return '';
 return sites.find(s=>typeof s==='string'&&matches(host,new Set([s])))||'';
}
function compatibleRequest({topUrl,url,sites,base,custom}){
 const host=httpsHost(url);
 return !!host&&!!profileFor(topUrl,sites)&&!matches(host,base)&&!matches(host,custom);
}
module.exports={DEFAULT_SITES,profileFor,compatibleRequest};
