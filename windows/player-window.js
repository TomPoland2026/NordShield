'use strict';
const {profileFor}=require('./site-compat');
const WINDOW_TTL=20000;
function eligibleUrl(url){try{if(url==='about:blank')return true;const u=new URL(url);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}}
function canOpenOnce({grant,topUrl,target,sites,active,now=Date.now()}){
 return !!grant&&active===true&&now<grant.expires&&grant.from===topUrl&&!!profileFor(topUrl,sites)&&eligibleUrl(target);
}
module.exports={WINDOW_TTL,eligibleUrl,canOpenOnce};
