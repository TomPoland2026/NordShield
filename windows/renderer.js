'use strict';
const $=id=>document.getElementById(id);let state=null,timer,editingProxy=false,editingDns=false;
const call=async(k,v)=>{try{return await window.ns.action(k,v)}catch(e){toast(e.message.replace(/^Error invoking remote method '[^']+': Error: /,''));return null}};
function toast(msg){$('toast').hidden=false;$('toast').textContent=msg;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,5000)}
function current(){return state?.tabs.find(t=>t.id===state.active)}
function draw(s){const prev=state;state=s;const t=current();$('tabs').replaceChildren();for(const tab of s.tabs){const el=document.createElement('div');el.className='tab'+(tab.id===s.active?' active':'');el.setAttribute('role','tab');el.tabIndex=0;const name=document.createElement('span');name.className='tabtitle';name.textContent=(tab.audible?'♫ ':tab.loading?'◌ ':'')+tab.title;const x=document.createElement('button');x.className='x';x.textContent='×';x.title='Zamknij kartę';x.onclick=e=>{e.stopPropagation();call('close',tab.id)};el.append(name,x);el.onclick=()=>call('switch',tab.id);el.onkeydown=e=>{if(e.key==='Enter')call('switch',tab.id)};$('tabs').append(el)}
if(document.activeElement!==$('url')||prev?.active!==s.active)$('url').value=t?.url||'';
$('scheme').textContent=t?.url?.startsWith('https:')?'HTTPS':t?.url?.startsWith('http:')?'HTTP':'◎';
$('back').disabled=!t?.canBack;$('forward').disabled=!t?.canForward;$('reload').textContent=t?.loading?'×':'⟳';$('reload').disabled=!t?.url;$('player').disabled=!t?.url;$('fullscreen').disabled=!t?.url;$('backgroundPlay').checked=!!s.options.backgroundPlay;$('background').classList.toggle('enabled',!!s.options.backgroundPlay);$('background').setAttribute('aria-pressed',String(!!s.options.backgroundPlay));
$('bookmark').textContent=s.options.bookmarks.some(x=>x.url===t?.url)?'★':'☆';$('bookmark').disabled=!t?.url;
$('shield').classList.toggle('off',!s.options.adblock);$('shieldtext').textContent=s.options.adblock?(t?.popupArmed?'Okno: 20 s':t?.videoProfile?'Zgodność':'Ochrona'):'Wyłączona';
$('homePanel').hidden=s.panel!=='home';$('settingsPanel').hidden=s.panel!=='settings';$('counter').textContent=s.blocked.toLocaleString('pl-PL');$('domainCount').textContent=s.domainCount.toLocaleString('pl-PL')+' domen na liście';$('rules').textContent=s.domainCount.toLocaleString('pl-PL')+' domen • '+s.blocked+' zablokowanych';$('footerBlocked').textContent=s.blocked+' zabl. • '+s.popupBlocked+' okien • '+s.sponsorSkipped+' sponsorów • 1.3.4';$('block').checked=s.options.adblock;$('extendedOn').checked=!!s.options.extendedOn;$('autoHosts').checked=!!s.options.autoHosts;$('hostsStatus').textContent=s.extendedCount.toLocaleString('pl-PL')+' domen • '+s.hostsStatus+(s.options.hostsUpdatedAt?' • '+new Date(s.options.hostsUpdatedAt).toLocaleString('pl-PL'):'');$('updateHosts').disabled=s.hostsBusy||s.proxyBusy;$('updateHosts').textContent=s.hostsBusy?'Pobieranie…':'Aktualizuj teraz';for(const k of ['ytAds','popups','sponsorBlock','selfpromo','dislikes','hideShorts','hideComments'])$(k).checked=!!s.options[k];$('ytStats').textContent=s.ytActions+' interwencji odtwarzacza';$('popupStats').textContent=s.popupBlocked+' zablokowanych okien';$('sbStats').textContent=s.sponsorSkipped+' pominiętych fragmentów';$('selfpromo').disabled=!s.options.sponsorBlock;
$('mode').textContent={system:'Systemowy',direct:'Bez proxy',proxy:'Własny proxy'}[s.options.proxyMode];$('status').textContent=s.proxyBusy?'Zmiana proxy…':t?.loading?'Ładowanie strony…':s.panel==='web'?(t?.url||'Gotowe'):'Gotowe';$('applyProxy').disabled=s.proxyBusy;
if(!editingProxy){$('proxyMode').value=s.options.proxyMode;$('proxyEndpoint').value=s.options.proxyEndpoint;$('proxyEndpoint').disabled=s.options.proxyMode!=='proxy';}
if(!editingDns){$('dnsMode').value=s.options.dnsMode||'system';$('nextDnsId').value=s.options.nextDnsId||'';$('nextDnsId').disabled=$('dnsMode').value!=='nextdns';}
$('vpnFile').textContent=s.options.vpnPath||'Nie wybrano konfiguracji';
let hostname='';try{hostname=new URL(t.url).hostname}catch{}$('exception').disabled=!hostname;$('exceptionText').textContent=hostname?hostname+(s.options.exceptions.includes(hostname)?' — wyjątek aktywny':' — blokada wg ustawień'):'Otwórz stronę, by dodać wyjątek.';
$('compatCurrent').checked=!!t?.videoProfile;$('compatCurrent').disabled=!t?.profileEligible||!!t?.playerPopup||s.proxyBusy;$('compatCount').textContent=s.options.videoSites.length+' zapisanych wyjątków zgodności';
$('manageVideoSites').disabled=!s.options.videoSites.length;$('resetVideoSites').disabled=!s.options.videoSites.length;
if(!s.options.videoSites.length)$('compatList').hidden=true;
const saved=$('compatSaved'),currentSaved=saved.value;
if(JSON.stringify(prev?.options.videoSites)!==JSON.stringify(s.options.videoSites)){saved.replaceChildren();for(const site of s.options.videoSites){const item=document.createElement('option');item.value=site;item.textContent=site;saved.append(item);}if(s.options.videoSites.includes(currentSaved))saved.value=currentSaved;}
$('removeVideoSite').disabled=!s.options.videoSites.length;
$('popupLink').textContent=t?.popupHost?'Zablokowany link do: '+t.popupHost:'Brak zablokowanego linku';$('openPlayerWindow').disabled=!t?.popupHost||!t?.popupEligible||s.proxyBusy;$('armPlayerWindow').disabled=!t?.popupEligible||s.proxyBusy;$('playerDiagnostics').disabled=!t?.url?.startsWith('https:');
$('bookmarks').replaceChildren();if(!s.options.bookmarks.length)$('bookmarks').textContent='Dodaj ulubioną stronę, używając gwiazdki przy pasku adresu.';for(const b of s.options.bookmarks){const el=document.createElement('button');el.textContent=b.title||b.url;el.onclick=()=>call('navigate',b.url);$('bookmarks').append(el)}
if(s.panel!=='settings')$('compatList').hidden=true;
if(s.panel==='settings'&&prev?.panel!=='settings')refreshVpn();
}
for(const [id,k] of Object.entries({new:'new',back:'back',forward:'forward',reload:'reload',home:'home',settings:'settings',shield:'settings',done:'web',bookmark:'bookmark',import:'import',resetList:'resetList',exception:'exception',wgDownload:'wgDownload'}))$(id).onclick=()=>call(k);
$('vpnHome').onclick=()=>call('settings');$('urlform').onsubmit=e=>{e.preventDefault();call('navigate',$('url').value);$('url').blur()};$('searchform').onsubmit=e=>{e.preventDefault();call('navigate',$('search').value);$('search').blur()};
$('block').onchange=()=>call('block',$('block').checked);$('proxyMode').onchange=()=>{editingProxy=true;$('proxyEndpoint').disabled=$('proxyMode').value!=='proxy'};$('proxyEndpoint').oninput=()=>editingProxy=true;
$('applyProxy').onclick=async()=>{const r=await call('proxy',{mode:$('proxyMode').value,endpoint:$('proxyEndpoint').value});if(r){editingProxy=false;draw(r);toast('Zapisano tryb połączenia. Odśwież kartę.')}};
$('clear').onclick=async()=>{if(confirm('Usunąć cookies i dane wszystkich witryn?')){const r=await call('clear');if(r)toast('Usunięto dane witryn i pamięć podręczną.')}};
function vpnUI(v){if(!v)return;$('vpnStatus').textContent=v.message;$('vpnUp').disabled=!v.installed||v.running!==false||!state?.options.vpnPath;$('vpnDown').disabled=!v.installed||v.running!==true;}
async function refreshVpn(){vpnUI(await call('vpnStatus'))}
$('vpnRefresh').onclick=refreshVpn;$('vpnSelect').onclick=async()=>{await call('vpnSelect');refreshVpn()};for(const [id,up] of [['vpnUp',true],['vpnDown',false]])$(id).onclick=async()=>{$('vpnUp').disabled=$('vpnDown').disabled=true;$('vpnStatus').textContent='Oczekiwanie na WireGuard…';const v=await call('vpnToggle',up);vpnUI(v);await refreshVpn()};
window.ns.onState(draw);window.ns.onToast(toast);window.ns.onFocus(()=>{$('url').focus();$('url').select()});window.addEventListener('keydown',e=>{if(e.ctrlKey&&['l','t','w'].includes(e.key.toLowerCase())){e.preventDefault();if(e.key.toLowerCase()==='l'){$('url').focus();$('url').select()}else if(e.key.toLowerCase()==='t')call('new');else if(state)call('close',state.active)}});call('get').then(s=>s&&draw(s));

$('dnsMode').onchange=()=>{editingDns=true;$('nextDnsId').disabled=$('dnsMode').value!=='nextdns';};$('nextDnsId').oninput=()=>editingDns=true;$('applyDns').onclick=async()=>{const r=await call('dns',{mode:$('dnsMode').value,profile:$('nextDnsId').value});if(r){editingDns=false;draw(r);toast('Zmieniono konfigurację DNS. Odśwież stronę.')}};$('testDns').onclick=()=>call('navigate','https://test.nextdns.io/');

for(const key of ['ytAds','popups','sponsorBlock','selfpromo','dislikes','hideShorts','hideComments'])$(key).onchange=()=>call('media',{key,value:$(key).checked});

$('extendedOn').onchange=()=>call('extended',$('extendedOn').checked);$('autoHosts').onchange=()=>call('autoHosts',$('autoHosts').checked);$('updateHosts').onclick=()=>call('updateHosts');

$('rydInfo').onclick=()=>call('rydInfo');

$('player').onclick=()=>call('player');$('background').onclick=()=>call('background',!state?.options.backgroundPlay);$('backgroundPlay').onchange=()=>call('background',$('backgroundPlay').checked);

$('fullscreen').onclick=()=>call('fullscreen');

$('compatCurrent').onchange=()=>call('videoSite',$('compatCurrent').checked);
$('manageVideoSites').onclick=()=>{$('compatList').hidden=!$('compatList').hidden;};
$('resetVideoSites').onclick=()=>call('resetVideoSites');
$('removeVideoSite').onclick=()=>call('removeVideoSite',$('compatSaved').value);
$('openPlayerWindow').onclick=()=>call('openPlayerWindow');

$('armPlayerWindow').onclick=()=>call('armPlayerWindow');$('playerDiagnostics').onclick=()=>call('playerDiagnostics');
