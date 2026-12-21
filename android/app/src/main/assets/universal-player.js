/* NordShield — user-operated HTML5 media panel (no network, no privileged bridge). */
(()=>{
 'use strict';
 if(window!==window.top||!/^https?:$/.test(location.protocol)||globalThis.__nsPlayer)return;
 let host=null,ui=null,target=null,timer=null,large=false,fill=false,zoom=100,styled=null,saved=[],backdrop=null,restoreControls=null;
 const doc=document;
 const media=()=>[...doc.querySelectorAll('video,audio')].filter(m=>m.isConnected&&(m.readyState>0||m.currentSrc||m.src||m.querySelector('source')));
 function getMedia(){
  const score=m=>{const r=m.getBoundingClientRect();return (!m.paused&&!m.ended?1e10:0)+(m.readyState>0?1e8:0)+(m.tagName==='VIDEO'?Math.max(0,r.width)*Math.max(0,r.height):1);};
  const all=media();return all.sort((a,b)=>score(b)-score(a))[0]||null;
 }
 function current(){if(target&&target.isConnected&&media().includes(target))return target;restore();target=getMedia();return target;}
 function snapshot(){const m=current();return m?{present:true,playing:!m.paused&&!m.ended,video:m.tagName==='VIDEO',duration:Number.isFinite(m.duration)?Math.max(0,m.duration):null,time:Number.isFinite(m.currentTime)?Math.max(0,m.currentTime):0}:{present:false,playing:false,video:false,duration:null,time:0};}
 function command(c){const m=current();if(!m)return false;
  try{
   if(c==='pause'||c==='stop'){for(const el of media())el.pause();return true;}
   if(c==='play'){Promise.resolve(m.play()).catch(()=>{});return true;}
   if(c==='toggle'){if(m.paused||m.ended)Promise.resolve(m.play()).catch(()=>{});else m.pause();return true;}
  }catch{}return false;
 }
 function seek(delta){const m=current();if(!m||!Number.isFinite(m.duration)||m.duration<=0)return;try{m.currentTime=Math.max(0,Math.min(m.duration-.02,m.currentTime+delta));}catch{}}
 function restore(){
  if(styled){for(const [k,old,priority,applied] of saved){if(styled.style.getPropertyValue(k)===applied){if(old)styled.style.setProperty(k,old,priority);else styled.style.removeProperty(k);}}styled=null;saved=[];}
  if(backdrop){backdrop.remove();backdrop=null;}
  large=false;fill=false;zoom=100;
  if(host){host.style.setProperty('width','min(360px, calc(100vw - 24px))','important');host.style.setProperty('right','12px','important');host.style.setProperty('left','auto','important');}
 }
 function applyStyle(el,k,v){
  el.style.setProperty(k,v,'important');const entry=saved.find(item=>item[0]===k);
  if(entry)entry[3]=el.style.getPropertyValue(k);
 }
 function fitVideo(m){
  if(!m||m.tagName!=='VIDEO'||!doc.body)return false;
  styled=m;
  const props={position:'fixed',inset:'0',width:'100vw',height:'100vh','max-width':'none','max-height':'none',margin:'0',transform:'none','z-index':'2147483645','object-fit':'contain',background:'#000','pointer-events':'auto'};
  saved=Object.keys(props).map(k=>[k,m.style.getPropertyValue(k),m.style.getPropertyPriority(k),'']);
  backdrop=doc.createElement('div');backdrop.style.cssText='position:fixed!important;inset:0!important;background:#000!important;z-index:2147483644!important;pointer-events:none!important';doc.body.appendChild(backdrop);
  for(const [k,v] of Object.entries(props))applyStyle(m,k,v);
  return true;
 }
 function enlarge(){
  const m=current();if(!m||!host)return false;
  if(large){restore();update();return true;}
  large=true;fill=false;zoom=100;
  host.style.setProperty('width','min(620px, calc(100vw - 24px))','important');host.style.setProperty('right','12px','important');
  if(m.tagName==='VIDEO')fitVideo(m);
  update();return true;
 }
 // Native host uses this only when fullscreen/PiP was explicitly requested by the user.
 function theaterOnly(on){
  if(!on){restore();return true;}
  close();target=getMedia();if(!target||target.tagName!=='VIDEO')return false;
  large=true;return fitVideo(target);
 }
 function armBackground(){
  const active=getMedia();
  if(!active||active.paused||active.ended)return {present:!!active,playing:false,video:active?.tagName==='VIDEO'};
  if(target!==active){restore();target=active;}return snapshot();
 }
 function backgroundSnapshot(){
  const active=getMedia();
  if(active&&!active.paused&&!active.ended&&active!==target){restore();target=active;}
  return snapshot();
 }
 function cycleZoom(){if(!styled||!large)return;zoom=({100:125,125:150,150:200,200:100})[zoom]||100;applyStyle(styled,'transform',zoom===100?'none':'scale('+(zoom/100)+')');update();}
 function toggleFit(){if(!styled||!large)return;fill=!fill;applyStyle(styled,'object-fit',fill?'cover':'contain');update();}
 async function fullscreen(){
  const m=current();if(!m||m.tagName!=='VIDEO')return 'missing';
  restore();try{
   if(doc.fullscreenElement){await doc.exitFullscreen();return 'closed';}
   const youtube=/^(?:[a-z0-9-]+\.)*youtube\.com$/i.test(location.hostname);
   const p=youtube?m.closest('#movie_player,.html5-video-player'):null;
   const node=p||m;
   if(!p&&!m.controls){m.controls=true;restoreControls=m;}
   if(node.requestFullscreen)await node.requestFullscreen();else if(m.webkitEnterFullscreen)m.webkitEnterFullscreen();else throw Error('unsupported');
   return 'native';
  }catch{if(restoreControls){restoreControls.controls=false;restoreControls=null;}if(ui)ui.status.textContent='Natywny pełny ekran niedostępny.';return 'denied';}
 }
 async function fullscreenFromToolbar(){
  if(doc.fullscreenElement)return 'native';
  if(!current()?.tagName||current().tagName!=='VIDEO')return 'missing';
  const result=await fullscreen();
  if(result==='denied')return theaterOnly(true)?'fallback':'missing';
  return result;
 }
 async function pip(){const m=current();if(!m||m.tagName!=='VIDEO')return;try{if(doc.pictureInPictureElement)await doc.exitPictureInPicture();else if(m.requestPictureInPicture)await m.requestPictureInPicture();}catch{if(ui)ui.status.textContent='Miniplayer niedostępny dla tego filmu.';}}
 const clock=t=>{if(!Number.isFinite(t))return '–:–';t=Math.max(0,Math.floor(t));return Math.floor(t/60)+':'+String(t%60).padStart(2,'0');};
 function close(){restore();if(host)host.remove();host=null;ui=null;if(timer){clearInterval(timer);timer=null;}target=null;}
 function update(){
  if(!host||!ui)return;
  if(!host.isConnected){close();return;}
  const m=current(),s=snapshot();
  ui.name.textContent=s.video?'Odtwarzacz wideo':'Odtwarzacz audio';
  ui.status.textContent=!s.present?'Nie znaleziono aktywnego odtwarzacza.':s.playing?'Odtwarzanie':'Pauza';
  ui.play.textContent=s.playing?'⏸ Pauza':'▶ Odtwórz';ui.play.disabled=!s.present;
  ui.large.textContent=large?'Pomniejsz':'Powiększ';ui.large.disabled=!s.present;
  ui.fit.hidden=!s.video||!large;ui.fit.textContent=fill?'Dopasuj':'Wypełnij';ui.zoom.hidden=!s.video||!large;ui.zoom.textContent='Zoom '+zoom+'%';
  ui.full.hidden=!s.video;ui.pip.hidden=!s.video||!doc.pictureInPictureEnabled||!m?.requestPictureInPicture;
  ui.pos.textContent=clock(s.time)+' / '+clock(s.duration);
  ui.progress.disabled=!(s.duration>0);ui.progress.max=String(s.duration||1);
  if(!ui.drag)ui.progress.value=String(Math.min(s.time,s.duration||1));
  ui.back.disabled=ui.forward.disabled=!(s.duration>0);
 }
 function open(){
  if(host&&host.isConnected){close();return 'closed';}
  target=getMedia();if(!target||!doc.body)return 'missing';
  host=doc.createElement('div');host.style.cssText='all:initial!important;position:fixed!important;bottom:14px!important;right:12px!important;width:min(360px,calc(100vw - 24px))!important;max-height:calc(100vh - 28px)!important;z-index:2147483647!important;pointer-events:auto!important;display:block!important;';
  const shadow=host.attachShadow({mode:'closed'}),sheet=doc.createElement('style');sheet.textContent=':host{color-scheme:dark}*{box-sizing:border-box}section{font:13px system-ui,sans-serif;background:#101b26;color:#eaf4fb;border:1px solid #477568;border-radius:14px;padding:12px;box-shadow:0 6px 26px #0009;max-height:calc(100vh - 28px);overflow:auto}header,.row{display:flex;align-items:center;gap:6px;flex-wrap:wrap}header{justify-content:space-between;margin-bottom:8px}strong{font-size:15px}p{margin:4px 0;color:#a6bbc9}button{font:600 12px system-ui;background:#1f3540;color:#eaf4fb;border:1px solid #3c5962;border-radius:8px;padding:9px 10px;cursor:pointer}button:disabled{opacity:.42}button[hidden]{display:none}button.primary{background:#58dcb9;color:#09291f}input{width:100%;accent-color:#58dcb9;margin:6px 0}';
  shadow.appendChild(sheet);const panel=doc.createElement('section'),header=doc.createElement('header'),name=doc.createElement('strong');
  function button(label,fn,cls){const b=doc.createElement('button');b.type='button';b.textContent=label;if(cls)b.className=cls;b.addEventListener('click',e=>{if(e.isTrusted)fn();});return b;}
  const closeBtn=button('✕ Zamknij',close);header.append(name,closeBtn);panel.appendChild(header);
  const status=doc.createElement('p'),pos=doc.createElement('p'),progress=doc.createElement('input');progress.type='range';progress.min='0';progress.step='0.1';progress.setAttribute('aria-label','Pozycja odtwarzania');panel.append(status,pos,progress);
  const row=doc.createElement('div');row.className='row';const back=button('−10 s',()=>seek(-10)),play=button('▶ Odtwórz',()=>command('toggle'),'primary'),forward=button('+10 s',()=>seek(10)),big=button('Powiększ',enlarge),fit=button('Wypełnij',toggleFit),zoomBtn=button('Zoom 100%',cycleZoom),full=button('Pełny ekran',fullscreen),mini=button('Miniokno',pip);
  row.append(back,play,forward,big,fit,zoomBtn,full,mini);panel.appendChild(row);shadow.appendChild(panel);doc.body.appendChild(host);
  ui={name,status,pos,progress,back,play,forward,large:big,fit,zoom:zoomBtn,full,pip:mini,drag:false};
  progress.addEventListener('input',e=>{if(e.isTrusted&&ui){ui.drag=true;ui.pos.textContent=clock(Number(progress.value));}});
  progress.addEventListener('change',e=>{if(e.isTrusted&&ui){const m=current();if(m&&Number.isFinite(m.duration))try{m.currentTime=Math.max(0,Math.min(m.duration,Number(progress.value)));}catch{}ui.drag=false;}});
  progress.addEventListener('pointercancel',()=>{if(ui)ui.drag=false;});
  timer=setInterval(update,500);update();return 'opened';
 }
 doc.addEventListener('fullscreenchange',()=>{if(!doc.fullscreenElement&&restoreControls){restoreControls.controls=false;restoreControls=null;}});
 window.addEventListener('pagehide',()=>{close();if(restoreControls){restoreControls.controls=false;restoreControls=null;}});
 globalThis.__nsPlayer={open,snapshot,armBackground,backgroundSnapshot,fullscreenFromToolbar,theaterOnly,command,close};
})();
