/* NordShield — site-local media controls. No network access or privileged bridge. */
(()=> {
 'use strict';
 if (window !== window.top || !/^(?:[a-z0-9-]+\.)*youtube\.com$/i.test(location.hostname) || location.protocol !== 'https:' || globalThis.__nsMedia) return;
 const DOC=Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
 const selectors=[
  'ytd-promoted-sparkles-web-renderer','ytd-display-ad-renderer','ytd-ad-slot-renderer','ytd-in-feed-ad-layout-renderer','ytd-search-pyv-renderer','ytd-promoted-video-renderer','ytd-companion-slot-renderer',
  'ytm-promoted-sparkles-web-renderer','ytm-ad-slot-renderer','ytm-companion-ad-renderer','ytm-promoted-video-renderer',
  '#player-ads','ytd-banner-promo-renderer','.ytp-ad-overlay-image','.ytp-ad-text-overlay'
 ];
 const focusShorts=['ytd-reel-shelf-renderer','ytm-reel-shelf-renderer','ytd-rich-shelf-renderer[is-shorts]','ytd-guide-entry-renderer:has(a[href="/shorts"])','ytm-pivot-bar-item-renderer:has(a[href^="/shorts"])','ytd-rich-item-renderer:has(a[href^="/shorts/"])','ytm-video-with-context-renderer:has(a[href^="/shorts/"])'];
 const focusComments=['ytd-comments#comments','ytm-comment-section-renderer','ytm-comments-entry-point-header-renderer','ytm-comment-section-entry-point-renderer','ytd-engagement-panel-section-list-renderer[target-id="engagement-panel-comments-section"]'];
 const skipSelectors=['button.ytp-ad-skip-button-modern','button.ytp-skip-ad-button','button.ytp-ad-skip-button','.ytp-ad-skip-button-modern button','.ytp-ad-skip-button-container button','.ytp-ad-overlay-close-button'];
 let config={ads:false,sponsors:false,selfpromo:false,dislikes:false,hideShorts:false,hideComments:false},videoId='',segments=[],seen=new Set(),docStyle=null,adState=null,adSince=0,lastSkipClick=0,adActions=0,sponsorActions=0,notice=null,noticeTimer=null,dislikeData=undefined,dislikeNode=null,dislikeHost=null,dislikeRendered='',lastDislikeLayout=0,styleText='';
 const validId=x=>typeof x==='string'&&/^[A-Za-z0-9_-]{11}$/.test(x);
 function id(){try{const u=new URL(location.href);if(u.pathname==='/watch'){const v=u.searchParams.get('v');return validId(v)?v:'';}const m=u.pathname.match(/^\/shorts\/([A-Za-z0-9_-]{11})(?:\/|$)/);return m?m[1]:'';}catch{return '';}}
 function removeNotice(){if(notice){notice.remove();notice=null;}if(noticeTimer){clearTimeout(noticeTimer);noticeTimer=null;}}
 function restoreAd(){if(adState){try{adState.video.playbackRate=adState.rate;adState.video.muted=adState.muted;}catch{}adState=null;}adSince=0;}
 function refreshId(){const v=id();if(v!==videoId){restoreAd();videoId=v;segments=[];seen.clear();removeNotice();dislikeData=undefined;removeDislike();lastDislikeLayout=0;}return v;}
 function cosmetic(){
  const rules=[...(config.ads?selectors:[]),...(config.hideShorts?focusShorts:[]),...(config.hideComments?focusComments:[])];
  const css=rules.map(x=>x+'{display:none!important;visibility:hidden!important}').join('\n');
  if(css){if(!docStyle||!docStyle.isConnected){docStyle=document.createElement('style');(document.head||document.documentElement).appendChild(docStyle);styleText='';}if(styleText!==css){docStyle.textContent=css;styleText=css;}}
  else if(docStyle){docStyle.remove();docStyle=null;styleText='';}
 }
 function removeDislike(){if(dislikeNode)dislikeNode.remove();dislikeNode=null;dislikeHost=null;dislikeRendered='';}
 function dislikeTick(now){
  if(!config.dislikes||!videoId){removeDislike();return;}
  if(!document.body||now-lastDislikeLayout<800)return;
  lastDislikeLayout=now;
  let native=null,container=null;
  const nativeSelectors=location.pathname.startsWith('/shorts/')?['ytd-reel-video-renderer[is-active] #dislike-button','ytd-reel-video-renderer[is-active] dislike-button-view-model','ytm-reel-player-overlay-renderer dislike-button-view-model']:['ytd-watch-metadata #segmented-dislike-button','ytd-watch-metadata dislike-button-view-model','#segmented-dislike-button','ytm-slim-video-action-bar-renderer dislike-button-view-model'];
  for(const s of nativeSelectors){const n=document.querySelector(s);if(n&&n.parentElement&&n.getClientRects().length){native=n;container=n.parentElement;break;}}
  if(!container&&!location.pathname.startsWith('/shorts/')){
   for(const s of ['ytd-watch-metadata #actions','ytm-slim-video-action-bar-renderer','ytm-watch-metadata','ytd-watch-metadata','#below']){const n=document.querySelector(s);if(n&&n.getClientRects().length){container=n;break;}}
  }
  const fallback=!container;if(fallback)container=document.body;
  const label=dislikeData===undefined?'👎 RYD: pobieranie…':dislikeData===null?'👎 RYD: brak danych':'👎 ≈ '+dislikeData.dislikes.toLocaleString('pl-PL')+' · RYD';
  if(!dislikeNode||!dislikeNode.isConnected||dislikeHost!==container){
   removeDislike();const a=document.createElement('a');a.id='nordshield-ryd';a.href='https://www.returnyoutubedislike.com/';a.rel='noopener noreferrer';a.title='Return YouTube Dislike — szacunek społeczności, nie oficjalny licznik YouTube. Kliknij, aby poznać źródło.';
   a.style.cssText='display:inline-flex!important;align-items:center;justify-content:center;flex:none;gap:4px;padding:7px 10px;margin:4px;border:1px solid #637a72;border-radius:20px;background:#1a3029;color:#ecfff5;text-decoration:none;white-space:nowrap;font:600 12px system-ui,sans-serif;max-width:96vw;'+(fallback?'position:fixed;right:12px;bottom:76px;z-index:2147483645;box-shadow:0 4px 14px #0006;':'');
   if(native&&container.insertBefore)container.insertBefore(a,native.nextSibling);else container.appendChild(a);dislikeNode=a;dislikeHost=container;
  }
  if(dislikeRendered!==label){dislikeNode.textContent=label;dislikeNode.setAttribute('aria-label',label+' — szacunkowe dane Return YouTube Dislike');dislikeRendered=label;}
 }
 function setDislikes(expected,data){
  if(!config.dislikes||refreshId()!==expected)return false;
  dislikeData=data&&Number.isSafeInteger(data.dislikes)&&data.dislikes>=0?{dislikes:data.dislikes}:null;
  lastDislikeLayout=0;dislikeTick(Date.now());return true;
 }
 function currentPlayer(){return document.querySelector('#movie_player')||document.querySelector('.html5-video-player');}
 function mainVideo(player){if(player){const v=player.querySelector('video.html5-main-video')||player.querySelector('video');if(v)return v;}return document.querySelector('video.html5-main-video')||document.querySelector('video');}
 function adVisible(player){return !!(player&&(player.classList.contains('ad-showing')||player.classList.contains('ad-interrupting')));}
 function clickSkip(player,now){
  if(now-lastSkipClick<1200)return false;
  for(const s of skipSelectors){const button=(player||document).querySelector(s);if(button&&!button.disabled&&button.getAttribute('aria-disabled')!=='true'&&button.getClientRects().length){button.click();lastSkipClick=now;adActions++;return true;}}
  return false;
 }
 function adTick(player,v,now){
  if(!config.ads||!adVisible(player)||!v){restoreAd();return false;}
  if(adState&&(adState.video!==v||adState.src!==v.currentSrc)){restoreAd();}
  if(!adSince)adSince=now;
  if(clickSkip(player,now))return true;
  // Do not seek to the end of a shared media stream. Only accelerate clearly marked,
  // finite ad playback after the marker has remained present; restore user settings promptly.
  if(now-adSince>750&&!v.paused&&!v.ended&&Number.isFinite(v.duration)&&v.duration>0&&v.duration<=180){
   if(!adState){adState={video:v,src:v.currentSrc,rate:v.playbackRate,muted:v.muted};adActions++;}
   try{v.muted=true;v.playbackRate=Math.max(8,adState.rate);}catch{}
  }
  return true;
 }
 function showUndo(v,segment){
  removeNotice();if(!document.body)return;
  const n=document.createElement('div');n.style.cssText='position:fixed;left:16px;bottom:80px;z-index:2147483647;display:flex;align-items:center;gap:12px;padding:10px 12px;border:1px solid #477d6c;background:#102d27;color:#e3fff5;border-radius:10px;font:13px system-ui,sans-serif;box-shadow:0 6px 24px #0008;max-width:calc(100vw - 32px);pointer-events:auto;';
  const t=document.createElement('span');t.textContent=segment.category==='sponsor'?'Pominięto sponsora':'Pominięto autopromocję';
  const b=document.createElement('button');b.textContent='Cofnij';b.style.cssText='background:#58dcb9;color:#09291f;border:0;border-radius:6px;padding:6px 9px;font-weight:600;cursor:pointer';b.addEventListener('click',()=>{if(id()===videoId){try{v.currentTime=segment.start;}catch{}}removeNotice();});n.append(t,b);document.body.appendChild(n);notice=n;noticeTimer=setTimeout(removeNotice,6000);
 }
 function sponsorTick(v){
  if(!config.sponsors||!videoId||!v||v.paused||v.ended||!Number.isFinite(v.duration)||v.duration<=0||v.seeking)return;
  const time=v.currentTime;
  const s=segments.find(x=>!seen.has(x.key)&&x.start<=time&&time<x.end-.15&&x.end<=v.duration+.25);
  if(!s)return;
  try{
   const end=Math.min(s.end,v.duration-.03);
   if(end<=time+.12){seen.add(s.key);return;}
   v.currentTime=end;seen.add(s.key);sponsorActions++;showUndo(v,s);
  }catch{}
 }
 function tick(){try{refreshId();cosmetic();const p=currentPlayer(),v=mainVideo(p),now=Date.now();const playingAd=adTick(p,v,now);if(!playingAd&&!adVisible(p))sponsorTick(v);dislikeTick(now);}catch{}}
 function configure(value){const changed=config.selfpromo!==(value?.selfpromo===true);config={ads:value?.ads===true,sponsors:value?.sponsors===true,selfpromo:value?.selfpromo===true,dislikes:value?.dislikes===true,hideShorts:value?.hideShorts===true,hideComments:value?.hideComments===true};if(!config.dislikes){dislikeData=undefined;removeDislike();}if(changed){segments=[];}if(!config.ads)restoreAd();if(!config.sponsors){segments=[];seen.clear();removeNotice();}tick();}
 function setSegments(expected,list){
  if(!config.sponsors||refreshId()!==expected||!Array.isArray(list))return false;
  segments=list.slice(0,200).filter(x=>x&&Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.start>=0&&x.end>x.start+.15&&(x.category==='sponsor'||(config.selfpromo&&x.category==='selfpromo'))).map(x=>({...x,key:x.start+':'+x.end+':'+x.category})).sort((a,b)=>a.start-b.start);
  tick();return true;
 }
 const timer=setInterval(tick,250);
 window.addEventListener('pagehide',()=>{restoreAd();removeNotice();removeDislike();});
 globalThis.__nsMedia={configure,setSegments,setDislikes,snapshot:()=>({doc:DOC,id:refreshId(),adActions,sponsorActions}),stop:()=>{clearInterval(timer);restoreAd();removeNotice();removeDislike();if(docStyle)docStyle.remove();delete globalThis.__nsMedia;}};
})();
