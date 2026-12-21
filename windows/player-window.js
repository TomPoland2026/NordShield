'use strict';
const {httpsHost}=require('./site-compat');
const WINDOW_TTL=20000;
function eligibleUrl(url){return url==='about:blank'||!!httpsHost(url);}
function canOpenOnce({grant,topUrl,target,active,now=Date.now()}){
 return !!grant&&active===true&&now<grant.expires&&grant.from===topUrl&&!!httpsHost(topUrl)&&eligibleUrl(target);
}
module.exports={WINDOW_TTL,eligibleUrl,canOpenOnce};
