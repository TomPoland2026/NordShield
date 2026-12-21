'use strict';
const {app,BrowserWindow,WebContentsView,session,ipcMain,dialog,Menu,shell}=require('electron');
const fs=require('node:fs');const path=require('node:path');const {execFile}=require('node:child_process');const {promisify}=require('node:util');const run=promisify(execFile);
const {domainSet,matches,toUrl,proxyConfig,normalizeNextDnsId,dnsConfig}=require('./core');
const {youtubeVideoId,isYoutubeHost,isYoutubeAd,SponsorCache}=require('./media');
const {DislikeCache}=require('./dislikes');
const {allowFullscreen,getViewBounds}=require('./fullscreen');
const {httpsHost,profileHost,normalizeSites,profileFor,setProfile,compatibleRequest}=require('./site-compat');
const {WINDOW_TTL,eligibleUrl,canOpenOnce}=require('./player-window');
const {parseExtended,downloadHosts,persistHosts,HOUR}=require('./list-updater');
const mediaScript=fs.readFileSync(path.join(__dirname,'media-player.js'),'utf8');
const universalScript=fs.readFileSync(path.join(__dirname,'universal-player.js'),'utf8');
app.enableSandbox();
app.commandLine.appendSwitch('force-webrtc-ip-handling-policy','disable_non_proxied_udp');
app.commandLine.appendSwitch('disable-quic');
let extended=new Set(),hostsFile,hostsBusy=false,hostsAttempt=0,hostsTimer,hostsStatus='Lista wbudowana';
let win, ses, options, file, blocked=0, popupBlocked=0, ytActions=0, sponsorSkipped=0, sponsorCache, dislikeCache, mediaTimer, domains, customDomains, tabs=[],active=0,seq=0,panel='home',wgBusy=false,proxyBusy=false,fullTab=0;
const builtin=domainSet(fs.readFileSync(path.join(__dirname,'domains.txt'),'utf8'));
const defaults={adblock:true,extendedOn:true,autoHosts:true,hostsUpdatedAt:0,ytAds:true,popups:true,sponsorBlock:true,selfpromo:false,dislikes:true,hideShorts:false,hideComments:false,backgroundPlay:true,proxyMode:'system',proxyEndpoint:'',dnsMode:'system',nextDnsId:'',custom:'',exceptions:[],videoSites:[],vpnPath:'',bookmarks:[]};
const okay=u=>{try {const a=new URL(u);return ['http:','https:'].includes(a.protocol)&&!a.username&&!a.password;}catch{return false;}};
const state=()=>({options:{adblock:options.adblock,extendedOn:options.extendedOn,autoHosts:options.autoHosts,hostsUpdatedAt:options.hostsUpdatedAt,ytAds:options.ytAds,popups:options.popups,sponsorBlock:options.sponsorBlock,selfpromo:options.selfpromo,dislikes:options.dislikes,hideShorts:options.hideShorts,hideComments:options.hideComments,backgroundPlay:options.backgroundPlay,proxyMode:options.proxyMode,proxyEndpoint:options.proxyEndpoint,dnsMode:options.dnsMode,nextDnsId:options.nextDnsId,exceptions:options.exceptions,videoSites:options.videoSites,bookmarks:options.bookmarks,vpnPath:options.vpnPath?path.basename(options.vpnPath):''},hostsBusy,hostsStatus,extendedCount:extended.size,blocked,popupBlocked,ytActions,sponsorSkipped,domainCount:domains.size,panel,active,tabs:tabs.map(t=>({id:t.id,title:t.title,url:t.url,loading:t.loading,audible:!!t.view&&!t.view.webContents.isDestroyed()&&t.view.webContents.isCurrentlyAudible(),canBack:!!t.view&&!t.view.webContents.isDestroyed()&&t.view.webContents.navigationHistory.canGoBack(),canForward:!!t.view&&!t.view.webContents.isDestroyed()&&t.view.webContents.navigationHistory.canGoForward(),blocked:t.blocked,videoProfile:!!profileFor(t.url,options.videoSites),profileEligible:!!profileHost(t.url),popupEligible:!!httpsHost(t.url)&&!t.playerPopup,popupHost:t.popup?.host||'',popupArmed:!!t.popupGrant&&Date.now()<t.popupGrant.expires,diagnostics:[...(t.diagnostics||[])],playerPopup:!!t.playerPopup})),proxyBusy});
function push(){if(win&&!win.isDestroyed())win.webContents.send('state',state());}
function save(){try{fs.writeFileSync(file,JSON.stringify(options,null,2),{mode:0o600});}catch(e){dialog.showErrorBox('Nie zapisano ustawień',e.message);}}
function rebuild(){customDomains=domainSet(options.custom);domains=new Set([...builtin,...(options.extendedOn?extended:[]),...customDomains]);}
function loadExtended(){
 try{if(fs.existsSync(hostsFile)){extended=parseExtended(fs.readFileSync(hostsFile,'utf8'));hostsStatus='Lista zapisana';return;}}catch{}
 try{extended=parseExtended(fs.readFileSync(path.join(__dirname,'extended-hosts.txt'),'utf8'));hostsStatus='Lista wbudowana — kopia offline';}catch{extended=new Set();hostsStatus='Brak rozszerzonej listy';}
}
async function updateHosts(manual=false){
 if(hostsBusy||proxyBusy)return;
 if(!manual&&(!options.autoHosts||!options.extendedOn||Date.now()-Math.max(hostsAttempt,Number(options.hostsUpdatedAt)||0)<HOUR))return;
 hostsBusy=true;hostsAttempt=Date.now();hostsStatus='Pobieranie listy…';push();
 try{
  const fresh=await downloadHosts((u,o)=>ses.fetch(u,o));if(extended.size>1000&&fresh.domains.size<extended.size/2)throw Error('Lista podejrzanie krótka');
  persistHosts(hostsFile,fresh.text);extended=fresh.domains;options.hostsUpdatedAt=Date.now();rebuild();save();hostsStatus='Aktualna lista zapisana';
 }catch(e){hostsStatus='Aktualizacja nieudana — zachowano poprzednią listę';}
 finally{hostsBusy=false;push();}
}
function layout(){if(!win)return;const [w,h]=win.getContentSize();for(const t of tabs){if(!t.view||t.view.webContents.isDestroyed())continue;const full=fullTab===t.id,visible=fullTab?full:(panel==='web'&&t.id===active);t.view.setBounds(getViewBounds(w,h,full));t.view.setVisible(visible);if(t.visible&&!visible&&!options.backgroundPlay)pauseTab(t);t.visible=visible;}}
function pauseTab(t){const wc=t?.view?.webContents;if(wc&&!wc.isDestroyed()&&okay(wc.getURL()))wc.executeJavaScriptInIsolatedWorld(1002,[{code:universalScript+'\n;globalThis.__nsPlayer?.command("pause")'}]).catch(()=>{});}
function setBackground(enabled){options.backgroundPlay=enabled;for(const t of tabs){const wc=t.view?.webContents;if(!wc||wc.isDestroyed())continue;wc.backgroundThrottling=!enabled;if(!enabled&&(!t.visible||win.isMinimized()))pauseTab(t);}save();}
function fullscreenPermission(wc,permission,requestUrl){
 const t=tabs.find(x=>x.view?.webContents===wc);
 if(!t||!wc||wc.isDestroyed())return false;
 return allowFullscreen({permission,requester:t.id,active,panel,topUrl:wc.getURL(),requestUrl});
}
function layoutFullscreen(){
 layout();
 // On Windows, native fullscreen and resize events can arrive after the initial call.
 for(const delay of [100,350])setTimeout(()=>{if(win&&!win.isDestroyed())layout();},delay);
}
function enterNativeFullscreen(t){
 if(!win||!t?.view||t.id!==active||panel!=='web')return false;
 fullTab=t.id;if(!win.isFullScreen())win.setFullScreen(true);layoutFullscreen();return true;
}
function leaveMediaFullscreen(){
 if(!fullTab)return;
 const t=tabs.find(x=>x.id===fullTab);fullTab=0;const wc=t?.view?.webContents;
 if(wc&&!wc.isDestroyed())wc.executeJavaScriptInIsolatedWorld(1002,[{code:'globalThis.__nsPlayer?.theaterOnly(false);if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});'}]).catch(()=>{});
 if(win?.isFullScreen())win.setFullScreen(false);layoutFullscreen();
}
async function toggleFullscreen(){
 if(fullTab){leaveMediaFullscreen();return;}
 const t=current(),wc=t?.view?.webContents;if(!wc||wc.isDestroyed()||!okay(wc.getURL())){win.webContents.send('toast','Najpierw otwórz stronę.');return;}
 panel='web';if(!enterNativeFullscreen(t))return;wc.focus();
 // This call is only reachable by the user's trusted toolbar/F11 action.
 try{
  const result=await wc.executeJavaScriptInIsolatedWorld(1002,[{code:universalScript+'\n;globalThis.__nsPlayer?.fullscreenFromToolbar()'}],true);
  if(fullTab!==t.id)return;
  if(result==='missing')win.webContents.send('toast','Pełny ekran strony — wyjdź Esc lub F11.');
 }catch{}
 layoutFullscreen();
}
function recordDiagnostic(t,message){
 if(!t||!httpsHost(t.requestTop||t.url))return;
 const prev=t.diagnostics||[];if(!prev.includes(message))t.diagnostics=[...prev.slice(-29),message]; 
}
function current(){return tabs.find(t=>t.id===active);}
function makeTab(url){leaveMediaFullscreen();const t={id:++seq,title:'Nowa karta',url:'',view:null,loading:false,blocked:0};tabs.push(t);active=t.id;panel='home';if(url)load(t,url);layout();push();return t;}
function createView(t,existing){
 const view=new WebContentsView({...existing?{webContents:existing}:{},webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,safeDialogs:true,spellcheck:true,backgroundThrottling:!options.backgroundPlay}});
 t.view=view;win.contentView.addChildView(view);const wc=view.webContents;
 wc.on('enter-html-full-screen',()=>{if(!enterNativeFullscreen(t))wc.executeJavaScriptInIsolatedWorld(1002,[{code:'document.fullscreenElement && document.exitFullscreen()'}]).catch(()=>{});});
 wc.on('leave-html-full-screen',()=>{if(fullTab===t.id)leaveMediaFullscreen();});
 wc.on('audio-state-changed',()=>push());
 wc.setWindowOpenHandler(({url})=>{
  const from=wc.getURL();
  if(!t.playerPopup&&canOpenOnce({grant:t.popupGrant,topUrl:from,target:url,active:t.id===active&&panel==='web'&&!proxyBusy})){
   t.popupGrant=null;t.popup=null;recordDiagnostic(t,'OKNO: zezwolono jednorazowo');
   return {action:'allow',overrideBrowserWindowOptions:{webPreferences:{session:ses,sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true,allowRunningInsecureContent:false,webviewTag:false,safeDialogs:true}},createWindow:(opts)=>{
    // Adopt the actual renderer-created contents; retain the normal address bar and tab controls.
    const child={id:++seq,title:'Nowe okno',url:'about:blank',requestTop:'',view:null,loading:true,blocked:0,playerPopup:true,opener:t.id};
    tabs.push(child);active=child.id;panel='web';const childWc=createView(child,opts.webContents);layout();push();return childWc;
   }};
  }
  if(options.popups||t.playerPopup){
   popupBlocked++;recordDiagnostic(t,'OKNO: zablokowano '+(eligibleUrl(url)?(url==='about:blank'?'about:blank':new URL(url).hostname):'niedozwolony adres'));
   if(t.id===active&&!t.playerPopup&&httpsHost(from)&&httpsHost(url))t.popup={url,host:new URL(url).hostname,from};push();return {action:'deny'};
  }
  if(okay(url))setImmediate(()=>makeTab(url));return {action:'deny'};
 });
 wc.on('will-navigate',(e,url)=>{if(t.playerPopup?!eligibleUrl(url):!okay(url))e.preventDefault();});
 wc.on('will-redirect',(e,url)=>{if(t.playerPopup?!eligibleUrl(url):!okay(url))e.preventDefault();});
 const upd=()=>{const u=wc.getURL();if(okay(u))t.url=u;push()};
 wc.on('did-start-navigation',(d,url,inPlace,main)=>{if((d?.isMainFrame??main)&&!(d?.isSameDocument??inPlace)){t.requestTop=d?.url||url||'';t.popup=null;t.popupGrant=null;t.diagnostics=[];}});
 wc.on('did-navigate',()=>{t.requestTop=wc.getURL();upd()});wc.on('did-navigate-in-page',upd);wc.on('dom-ready',()=>{syncMedia(t).catch(()=>{})});wc.on('page-title-updated',(_,title)=>{t.title=title.slice(0,200);push()});
 wc.on('did-start-loading',()=>{t.loading=true;push()});wc.on('did-stop-loading',()=>{t.loading=false;t.requestTop=wc.getURL();upd()});
 wc.on('did-fail-load',(_,code,desc,url,main)=>{if(main&&code!==-3){t.loading=false;win.webContents.send('toast','Nie załadowano strony: '+desc);push();}});
 if(t.playerPopup){wc.on('close',()=>setImmediate(()=>{if(win&&!win.isDestroyed()&&tabs.includes(t))closeTab(t.id)}));wc.on('destroyed',()=>setImmediate(()=>{if(win&&!win.isDestroyed()&&tabs.includes(t))closeTab(t.id)}));}
 wc.on('render-process-gone',()=>{win.webContents.send('toast','Proces karty został zamknięty. Otwórz nową kartę.');});
 wc.on('context-menu',(_,p)=>Menu.buildFromTemplate([{label:'Wstecz',enabled:wc.navigationHistory.canGoBack(),click:()=>wc.navigationHistory.goBack()},{label:'Odśwież',click:()=>wc.reload()},{label:'Kopiuj',role:'copy'},{label:'Wklej',role:'paste'},...(okay(p.linkURL)?[{label:'Otwórz link w nowej karcie',click:()=>makeTab(p.linkURL)}]:[])]).popup({window:win}));
 wc.on('before-input-event',(e,input)=>{if(input.type==='keyDown'&&input.key==='F11'&&!input.isAutoRepeat&&t.id===active){e.preventDefault();toggleFullscreen().catch(()=>{});return;}if(input.type==='keyDown'&&input.key==='Escape'&&fullTab===t.id){e.preventDefault();leaveMediaFullscreen();return;}if(input.type==='keyDown'&&input.control){if(input.key.toLowerCase()==='l'){e.preventDefault();leaveMediaFullscreen();win.webContents.send('focus-url');win.webContents.focus();}if(input.key.toLowerCase()==='t'){e.preventDefault();makeTab();win.webContents.focus();}if(input.key.toLowerCase()==='w'){e.preventDefault();closeTab(t.id);}}});
 layout();return wc;
}
function mediaConfig(url){let exempt=false;try{exempt=matches(new URL(url).hostname,new Set(options.exceptions));}catch{}return {ads:!!options.adblock&&!!options.ytAds&&!exempt,sponsors:!!options.sponsorBlock&&!exempt,selfpromo:!!options.selfpromo,dislikes:!!options.dislikes&&!exempt,hideShorts:!!options.hideShorts&&!exempt,hideComments:!!options.hideComments&&!exempt};}
async function isolated(wc,code){return wc.executeJavaScriptInIsolatedWorld(1001,[{code}]);}
async function syncMedia(t){
 const wc=t.view?.webContents;if(!wc||wc.isDestroyed()||t.mediaBusy||proxyBusy)return;
 const url=wc.getURL();let host;try{const u=new URL(url);if(u.protocol!=='https:')return;host=u.hostname;}catch{return;}
 if(!isYoutubeHost(host))return;
 t.mediaBusy=true;
 try{
  const config=mediaConfig(url);
  const snap=await isolated(wc,mediaScript+'\n;globalThis.__nsMedia?.configure('+JSON.stringify(config)+');globalThis.__nsMedia?.snapshot()');
  if(!snap||typeof snap.doc!=='string')return;
  const fresh=t.doc!==snap.doc;
  if(fresh){t.doc=snap.doc;t.lastYt=0;t.lastSponsor=0;t.sbKey='';t.rydKey='';}
  const a=Number(snap.adActions),b=Number(snap.sponsorActions);
  if(Number.isSafeInteger(a)&&a>=0&&a<100000&&Number.isSafeInteger(b)&&b>=0&&b<100000){const da=Math.max(0,a-(t.lastYt||0)),db=Math.max(0,b-(t.lastSponsor||0));t.lastYt=a;t.lastSponsor=b;if(da||db){ytActions+=da;sponsorSkipped+=db;push();}}
  const id=youtubeVideoId(wc.getURL());
  if(config.dislikes&&id&&id===snap.id){
   const rk=snap.doc+':'+id;
   if(t.rydKey!==rk||Date.now()>=(t.rydNext||0)){
    t.rydKey=rk;t.rydNext=Date.now()+5*60000;
    dislikeCache.get(id).then(votes=>{
     if(wc.isDestroyed()||proxyBusy||t.rydKey!==rk||!mediaConfig(wc.getURL()).dislikes||youtubeVideoId(wc.getURL())!==id)return;
     // Validate both the current video and the document, avoiding a stale result on SPA/reload.
     const code='if(globalThis.__nsMedia?.snapshot()?.doc==='+JSON.stringify(snap.doc)+'){globalThis.__nsMedia?.setDislikes('+JSON.stringify(id)+','+JSON.stringify(votes)+')}';
     isolated(wc,code).catch(()=>{});
    }).catch(()=>{});
   }
  }else t.rydKey='';
  if(!config.sponsors||!id||id!==snap.id){t.sbKey='';return;}
  const extra=!!options.selfpromo,key=snap.doc+':'+id+':'+extra;
  if(t.sbKey===key&&Date.now()<(t.sbNext||0))return;
  t.sbKey=key;t.sbNext=Date.now()+5*60*1000;
  sponsorCache.get(id,extra).then(list=>{
   if(wc.isDestroyed()||proxyBusy||t.sbKey!==key||!mediaConfig(wc.getURL()).sponsors||youtubeVideoId(wc.getURL())!==id||!!options.selfpromo!==extra)return;
   isolated(wc,'globalThis.__nsMedia?.setSegments('+JSON.stringify(id)+','+JSON.stringify(list)+')').catch(()=>{});
  }).catch(()=>{});
 }catch{}finally{t.mediaBusy=false;}
}
function load(t,input){if(proxyBusy)return;leaveMediaFullscreen();const url=toUrl(input);if(!url||!okay(url)){win.webContents.send('toast','Dozwolone są wyłącznie adresy HTTP/HTTPS.');return;}const wc=t.view?.webContents||createView(t);t.url=url;t.requestTop='';t.popup=null;t.popupGrant=null;t.diagnostics=[];t.title=new URL(url).hostname;t.blocked=0;panel='web';layout();push();wc.loadURL(url).catch(()=>{});}
function closeTab(id){for(const child of [...tabs])if(child.opener===id)closeTab(child.id);if(fullTab===id){fullTab=0;if(win.isFullScreen())win.setFullScreen(false);}const ix=tabs.findIndex(t=>t.id===id);if(ix<0)return;const t=tabs[ix];if(t.view){win.contentView.removeChildView(t.view);if(!t.view.webContents.isDestroyed())t.view.webContents.close();}tabs.splice(ix,1);if(!tabs.length){makeTab();return;}if(active===id){active=tabs[Math.max(0,ix-1)].id;panel=current().view?'web':'home';}layout();push();}
function wireguard(){return path.join(process.env.ProgramFiles||'C:\\Program Files','WireGuard','wireguard.exe');}
function vpnName(){return options.vpnPath?path.basename(options.vpnPath,'.conf'):'';}
async function vpnStatus(){if(process.platform!=='win32')return {installed:false,running:false,message:'VPN Windows dostępny w systemie Windows.'};if(!fs.existsSync(wireguard()))return {installed:false,running:false,message:'Zainstaluj oficjalny WireGuard.'};if(!vpnName())return {installed:true,running:false,message:'Importuj konfigurację .conf.'};try{const {stdout}=await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',"$s=Get-Service -Name ('WireGuardTunnel$'+$env:NS_NAME) -ErrorAction SilentlyContinue; if($s){[int]$s.Status}else{0}"],{env:{...process.env,NS_NAME:vpnName()},windowsHide:true,timeout:10000});const up=stdout.trim()==='4';return {installed:true,running:up,message:up?'Usługa tunelu działa (handshake niezweryfikowany).':'Tunel nieaktywny.'};}catch{return {installed:true,running:null,message:'Nie udało się odczytać stanu usługi.'};}}
async function selectVpn(){if(wgBusy)throw Error('Trwa operacja VPN.');if((await vpnStatus()).running)throw Error('Najpierw rozłącz aktywny tunel.');const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'WireGuard',extensions:['conf']}]});if(r.canceled)return false;const p=r.filePaths[0],name=path.basename(p,'.conf');if(!/^[A-Za-z0-9_=+.-]{1,15}$/.test(name)||p.includes('"'))throw Error('Nazwa .conf: 1–15 znaków A-Z, 0-9, _ . + = -');const st=fs.statSync(p);if(st.size>1024*1024)throw Error('Za duży plik');const v=fs.readFileSync(p,'utf8');if(!/^\s*\[Interface\]/im.test(v)||!/^\s*\[Peer\]/im.test(v)||/^\s*(PreUp|PostUp|PreDown|PostDown)\s*=/im.test(v))throw Error('Nieprawidłowy profil lub zawiera polecenia skryptowe.');options.vpnPath=p;save();push();return true;}
async function vpnToggle(up){if(wgBusy)throw Error('Trwa operacja VPN.');if(process.platform!=='win32'||!fs.existsSync(wireguard()))throw Error('Potrzebny oficjalny WireGuard dla Windows.');if(!vpnName())throw Error('Wybierz profil .conf.');if(up){if(!fs.existsSync(options.vpnPath))throw Error('Plik profilu został przeniesiony.');const st=fs.statSync(options.vpnPath);if(st.size>1024*1024||/^\s*(PreUp|PostUp|PreDown|PostDown)\s*=/im.test(fs.readFileSync(options.vpnPath,'utf8')))throw Error('Nieprawidłowy lub zmodyfikowany profil.');}
 wgBusy=true;try{
 const script=up?"$a=@('/installtunnelservice', ('\"'+$env:NS_CONF+'\"')); $p=Start-Process -FilePath $env:NS_WG -ArgumentList $a -Verb RunAs -Wait -PassThru; exit $p.ExitCode":"$a=@('/uninstalltunnelservice',$env:NS_NAME); $p=Start-Process -FilePath $env:NS_WG -ArgumentList $a -Verb RunAs -Wait -PassThru; exit $p.ExitCode";
 await run('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{env:{...process.env,NS_WG:wireguard(),NS_NAME:vpnName(),NS_CONF:options.vpnPath},windowsHide:true,timeout:120000});
 }catch{throw Error('Operacja WireGuard nie powiodła się lub anulowano uprawnienia administratora.')}finally{wgBusy=false;}return vpnStatus();}
function configureDns(mode,profile){app.configureHostResolver(dnsConfig(mode,profile));}
async function applyDns(mode,profile){const id=mode==='nextdns'?normalizeNextDnsId(profile):options.nextDnsId;configureDns(mode,id);options.dnsMode=mode;options.nextDnsId=id;await ses.clearHostResolverCache();await ses.closeAllConnections();save();push();}
async function applyProxy(mode,endpoint){const cfg=proxyConfig(mode,endpoint);proxyBusy=true;for(const t of tabs)t.view?.webContents.stop();push();try{await ses.setProxy(cfg);await ses.closeAllConnections();options.proxyMode=mode;options.proxyEndpoint=mode==='proxy'?endpoint.trim():'';save();}finally{proxyBusy=false;push();}}
app.whenReady().then(async()=>{
 file=path.join(app.getPath('userData'),'settings.json');hostsFile=path.join(app.getPath('userData'),'hosts-auto.txt');try{options={...defaults,...JSON.parse(fs.readFileSync(file,'utf8'))};}catch{options={...defaults}};options.videoSites=normalizeSites(options.videoSites);loadExtended();rebuild();
 try{configureDns(options.dnsMode,options.nextDnsId)}catch{options.dnsMode='system';configureDns('system');}ses=session.fromPartition('persist:nordshield');sponsorCache=new SponsorCache((u,o)=>ses.fetch(u,o));dislikeCache=new DislikeCache((u,o)=>ses.fetch(u,o));ses.setPermissionRequestHandler((wc,p,cb,details)=>cb(fullscreenPermission(wc,p,details?.requestingUrl)));ses.setPermissionCheckHandler((wc,p,origin,details)=>fullscreenPermission(wc,p,details?.requestingUrl||origin));
 ses.on('will-download',(e,item)=>{e.preventDefault();win?.webContents.send('toast','Pobieranie plików wyłączone w wersji 1.3.4.');});
 ses.webRequest.onBeforeRequest({urls:['*://*/*']},(d,cb)=>{let cancel=false;try{
  const u=new URL(d.url),tab=tabs.find(t=>t.view?.webContents.id===d.webContentsId);
  if(tab&&d.resourceType==='mainFrame'){tab.requestTop=d.url;tab.popup=null;}
  const topUrl=tab?.requestTop||'',top=topUrl?new URL(topUrl).hostname:'';
  const relax=compatibleRequest({topUrl,url:d.url,sites:options.videoSites,base:builtin,custom:customDomains});
  if(options.adblock&&d.resourceType!=='mainFrame'&&!matches(top,new Set(options.exceptions))&&((matches(u.hostname,domains)&&!relax)||(options.ytAds&&isYoutubeAd(d.url)))){cancel=true;blocked++;if(tab){tab.blocked++;recordDiagnostic(tab,'FILTR: '+u.hostname+' ('+d.resourceType+')');}if(blocked%5===1)push();}
 }catch{}cb({cancel});});
 ses.webRequest.onCompleted({urls:['*://*/*']},d=>{try{if(d.statusCode<400)return;const t=tabs.find(x=>x.view?.webContents.id===d.webContentsId);recordDiagnostic(t,'HTTP: '+new URL(d.url).hostname+' '+d.statusCode);}catch{}});
 ses.webRequest.onErrorOccurred({urls:['*://*/*']},d=>{try{if(d.error==='net::ERR_ABORTED'||d.error==='net::ERR_BLOCKED_BY_CLIENT')return;const t=tabs.find(x=>x.view?.webContents.id===d.webContentsId);recordDiagnostic(t,'SIEĆ: '+new URL(d.url).hostname+' '+String(d.error).slice(0,100));}catch{}});
 try{await ses.setProxy(proxyConfig(options.proxyMode,options.proxyEndpoint));}catch{proxyBusy=true;}
 win=new BrowserWindow({width:1320,height:840,minWidth:770,minHeight:520,backgroundColor:'#101720',title:'NordShield Browser',autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false,webSecurity:true}});
 win.setMenuBarVisibility(false);win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());
 win.webContents.on('before-input-event',(e,input)=>{if(input.type==='keyDown'&&input.key==='F11'&&!input.isAutoRepeat){e.preventDefault();toggleFullscreen().catch(()=>{});}});win.on('resize',layout);win.on('enter-full-screen',layoutFullscreen);win.on('leave-full-screen',()=>{if(fullTab)leaveMediaFullscreen();else layoutFullscreen();});win.on('minimize',()=>{if(!options.backgroundPlay)for(const t of tabs)pauseTab(t);});win.on('closed',()=>{clearInterval(mediaTimer);clearInterval(hostsTimer);for(const t of tabs)t.view?.webContents.close();win=null;});
 ipcMain.handle('action',async(e,k,v)=>{
  if(e.sender!==win.webContents||e.senderFrame!==win.webContents.mainFrame)throw Error('Niedozwolony nadawca');
  const t=current(),wc=t?.view?.webContents;
  switch(k){
   case 'get':return state();
   case 'player':if(!wc||!okay(wc.getURL()))throw Error('Otwórz film lub muzykę.');{panel='web';layout();const result=await wc.executeJavaScriptInIsolatedWorld(1002,[{code:universalScript+'\n;globalThis.__nsPlayer?.open()'}]);if(result==='missing'||!result)win.webContents.send('toast','Nie znaleziono odtwarzacza HTML5 w głównej stronie. Użyj natywnych przycisków filmu lub otwórz go bezpośrednio.');}break;
   case 'background':setBackground(v===true);break;
   case 'fullscreen':await toggleFullscreen();break;
   case 'new':if(t)t.popupGrant=null;makeTab();break;
   case 'close':closeTab(Number(v));break;
   case 'switch':if(t)t.popupGrant=null;if(tabs.some(x=>x.id===v)){leaveMediaFullscreen();active=v;panel=current().view?'web':'home';}break;
   case 'navigate':load(t,String(v));break;
   case 'back':if(wc?.navigationHistory.canGoBack())wc.navigationHistory.goBack();break;
   case 'forward':if(wc?.navigationHistory.canGoForward())wc.navigationHistory.goForward();break;
   case 'reload':if(wc){if(wc.isLoading())wc.stop();else wc.reload();}break;
   case 'home':if(t)t.popupGrant=null;leaveMediaFullscreen();panel='home';break;case 'settings':if(t)t.popupGrant=null;leaveMediaFullscreen();panel=panel==='settings'?(t?.view?'web':'home'):'settings';break;
   case 'web':panel=t?.view?'web':'home';break;
   case 'block':options.adblock=!!v;save();wc?.reload();break;
   case 'extended':options.extendedOn=!!v;rebuild();save();updateHosts(false).catch(()=>{});wc?.reload();break;
   case 'autoHosts':options.autoHosts=!!v;save();if(options.autoHosts)updateHosts(false).catch(()=>{});break;
   case 'updateHosts':updateHosts(true).catch(()=>{});break;
   case 'media':if(!v||!['ytAds','popups','sponsorBlock','selfpromo','dislikes','hideShorts','hideComments'].includes(v.key))throw Error('Nieznana opcja');if(v.key==='popups'&&options.popups&&v.value!==true){const answer=await dialog.showMessageBox(win,{type:'warning',title:'Wyłączyć blokadę wyskakujących okien?',message:'Witryny będą mogły otwierać nowe karty, także z reklamami.',buttons:['Anuluj','Wyłącz blokadę'],defaultId:0,cancelId:0});if(answer.response!==1)break;}options[v.key]=v.value===true;save();for(const tab of tabs){tab.sbKey='';tab.rydKey='';syncMedia(tab).catch(()=>{});}break;
   case 'armPlayerWindow':{
    if(!wc||t.playerPopup||!httpsHost(wc.getURL())||proxyBusy)throw Error('Otwórz witrynę HTTPS.');
    const from=wc.getURL();const answer=await dialog.showMessageBox(win,{type:'warning',title:'Zezwolić na jedno okno?',message:'W ciągu 20 sekund strona będzie mogła otworzyć jedno dodatkowe okno.',detail:'Może to być odtwarzacz lub reklama, nawet przed kliknięciem Play. Po zatwierdzeniu kliknij Play. Przy włączonej blokadzie następne okna pozostaną zablokowane.',buttons:['Anuluj','Zezwól raz'],defaultId:0,cancelId:0});if(answer.response===1&&!wc.isDestroyed()&&wc.getURL()===from&&t===current()&&!proxyBusy&&httpsHost(from)){t.popupGrant={from,expires:Date.now()+WINDOW_TTL};panel='web';win.webContents.send('toast','Masz 20 sekund na wykonanie działania na stronie.');setTimeout(()=>{if(t.popupGrant?.expires<=Date.now()){t.popupGrant=null;push();}},WINDOW_TTL+100);}break;}
   case 'playerDiagnostics':{if(!t||!httpsHost(t.url))throw Error('Otwórz witrynę HTTPS.');await dialog.showMessageBox(win,{type:'info',title:'Diagnostyka okien i połączeń',message:t.diagnostics?.length?t.diagnostics.join('\n'):'Brak zarejestrowanych blokad lub błędów sieci.',detail:'Tylko domeny i typy błędów z aktualnego widoku. DNS: '+options.dnsMode+'. Lokalny wyjątek w sekcji blokad może pomóc odróżnić filtr od problemu strony.',buttons:['OK']});break;}
   case 'videoSite':{if(!wc||!profileHost(wc.getURL())||t.playerPopup||proxyBusy)throw Error('Otwórz zwykłą witrynę HTTPS.');const before=!!profileFor(wc.getURL(),options.videoSites);options.videoSites=setProfile(options.videoSites,wc.getURL(),v===true);save();if(before!==!!profileFor(wc.getURL(),options.videoSites)){t.popup=null;t.popupGrant=null;wc.reload();}break;}
   case 'resetVideoSites':{if(!options.videoSites.length)break;const result=await dialog.showMessageBox(win,{type:'question',title:'Usunąć wyjątki zgodności?',message:'Przywrócić pełne filtry na wszystkich witrynach?',buttons:['Anuluj','Usuń wyjątki'],defaultId:0,cancelId:0});if(result.response===1){const reload=!!profileFor(t?.url,options.videoSites);options.videoSites=[];save();for(const tab of tabs){tab.popupGrant=null;tab.popup=null;}if(reload&&wc&&!wc.isDestroyed())wc.reload();}break;}
   case 'removeVideoSite':{if(typeof v!=='string'||!options.videoSites.includes(v))throw Error('Nieznany wyjątek.');const before=!!profileFor(t?.url,options.videoSites);options.videoSites=options.videoSites.filter(x=>x!==v);save();if(before&&!profileFor(t?.url,options.videoSites)&&wc&&!wc.isDestroyed()){t.popup=null;t.popupGrant=null;wc.reload();}break;}
   case 'openPlayerWindow':{const p=t?.popup;if(!p||!wc||wc.getURL()!==p.from||!httpsHost(p.from)||t.playerPopup||proxyBusy)throw Error('Brak aktualnego linku.');t.popup=null;const answer=await dialog.showMessageBox(win,{type:'warning',title:'Otworzyć zablokowane okno?',message:'Strona próbowała otworzyć: '+p.host,detail:'To może być film albo reklama. Otwórz tylko jeśli rozpoznajesz adres.',buttons:['Anuluj','Otwórz w nowej karcie'],defaultId:0,cancelId:0});if(answer.response===1&&!wc.isDestroyed()&&wc.getURL()===p.from&&t===current()&&httpsHost(p.from)&&!proxyBusy)makeTab(p.url);break;}
   case 'exception':if(t?.url){const h=new URL(t.url).hostname;options.exceptions=options.exceptions.includes(h)?options.exceptions.filter(x=>x!==h):[...options.exceptions,h];save();wc?.reload();}break;
   case 'proxy':await applyProxy(String(v.mode),String(v.endpoint));break;
   case 'dns':await applyDns(String(v?.mode),String(v?.profile??''));break;
   case 'import':{const r=await dialog.showOpenDialog(win,{properties:['openFile'],filters:[{name:'Domeny lub hosts',extensions:['txt','hosts']}]});if(!r.canceled){if(fs.statSync(r.filePaths[0]).size>4*1024*1024)throw Error('Maksymalnie 4 MB');options.custom=[...domainSet(fs.readFileSync(r.filePaths[0],'utf8'))].join('\n');rebuild();save();}}break;
   case 'resetList':options.custom='';rebuild();save();break;
   case 'bookmark':if(t?.url){if(options.bookmarks.some(x=>x.url===t.url))options.bookmarks=options.bookmarks.filter(x=>x.url!==t.url);else options.bookmarks.push({title:t.title,url:t.url});save();}break;
   case 'clear':await ses.clearStorageData();await ses.clearCache();await ses.clearAuthCache();await ses.closeAllConnections();blocked=0;popupBlocked=0;ytActions=0;sponsorSkipped=0;sponsorCache.clear();dislikeCache.clear();tabs.forEach(x=>{x.blocked=0;x.popup=null});break;
   case 'vpnSelect':return selectVpn();case 'vpnStatus':return vpnStatus();case 'vpnToggle':return vpnToggle(v===true);
   case 'rydInfo':makeTab('https://www.returnyoutubedislike.com/');break;
   case 'wgDownload':await shell.openExternal('https://www.wireguard.com/install/');return;
   default:throw Error('Nieznana operacja');
  }layout();push();return state();
 });
 mediaTimer=setInterval(()=>{for(const t of tabs)syncMedia(t).catch(()=>{});},1300);makeTab();await win.loadFile(path.join(__dirname,'index.html'));push();hostsTimer=setInterval(()=>updateHosts(false).catch(()=>{}),60000);setTimeout(()=>updateHosts(false).catch(()=>{}),1200);if(proxyBusy)win.webContents.send('toast','Nie udało się przywrócić proxy. Zmień ustawienia przed przeglądaniem.');
});app.on('window-all-closed',()=>app.quit());
