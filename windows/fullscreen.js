'use strict';
// Fullscreen is not permission to record the screen or enter it automatically.
function isPage(value){
 try{const u=new URL(value);return (u.protocol==='https:'||u.protocol==='http:')&&!!u.hostname&&!u.username&&!u.password;}catch{return false;}
}
function allowFullscreen({permission,requester,active,panel,topUrl,requestUrl}){
 return permission==='fullscreen'&&requester!=null&&requester===active&&panel==='web'&&isPage(topUrl)&&isPage(requestUrl||topUrl);
}
function getViewBounds(width,height,full){
 const w=Math.max(0,Math.floor(width)),h=Math.max(0,Math.floor(height));
 return full?{x:0,y:0,width:w,height:h}:{x:0,y:112,width:w,height:Math.max(0,h-140)};
}
module.exports={allowFullscreen,getViewBounds};
