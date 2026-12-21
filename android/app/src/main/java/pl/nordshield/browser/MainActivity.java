package pl.nordshield.browser;
import android.app.*;
import android.content.*;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.net.VpnService;
import android.net.http.SslError;
import android.os.*;
import android.view.*;
import android.view.inputmethod.*;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.*;
import org.json.*;

public class MainActivity extends Activity {
 static final int BG=0xff0a1018,PANEL=0xff132331,STROKE=0xff2b4052,FG=0xffe6f0f8,MUTED=0xff91a5b8,MINT=0xff58dcb9;
 static final int PICK_CONF=120,PICK_LIST=121,VPN_PERMISSION=122;
 final Handler ui=new Handler(Looper.getMainLooper());
 final AtomicInteger blocked=new AtomicInteger();
 volatile Set<String> rules=Collections.emptySet(),exceptions=Collections.emptySet(),videoSites=Collections.emptySet(),customRules=Collections.emptySet();
 volatile boolean blockOn=true,ytAds=true,popups=true,sponsorBlock=true,selfpromo=false,dislikes=true,hideShorts=false,hideComments=false,extendedOn=true,autoHosts=true;
 volatile Set<String> extended=null;
 final HostListUpdater updater=new HostListUpdater();final ExecutorService hostWorker=Executors.newSingleThreadExecutor();
 boolean hostsBusy=false;long hostsAttempt=0,hostsUpdatedAt=0;String hostsStatus="Kopia offline";int hostGeneration=0;
 Future<?> hostFuture;
 final AtomicInteger popupBlocked=new AtomicInteger(),ytActions=new AtomicInteger(),sponsorSkipped=new AtomicInteger();
 final ExecutorService mediaWorker=Executors.newSingleThreadExecutor();
 final SponsorClient sponsorClient=new SponsorClient();
 final DislikeClient dislikeClient=new DislikeClient();final ExecutorService dislikeWorker=Executors.newSingleThreadExecutor();
 String dislikeKey="";long nextDislikeRequest=0;Future<?> dislikeFuture;
 String mediaScript="",mediaDoc="",mediaKey="";int mediaGeneration=0,lastYt=0,lastSponsor=0;long nextMediaRequest=0;boolean mediaPolling=false;Future<?> mediaFuture;
 volatile String currentHost="",requestTop="";
 String popupUrl="",popupFrom="",popupGrantedFrom="";long popupGrantExpires=0;
 Dialog playerPopupDialog;WebView playerPopupWeb;
 final ArrayDeque<String> playerDiagnostics=new ArrayDeque<>();
 boolean proxyBusy=true,home=true;
 boolean backgroundArmed=false,backgroundReady=false,backgroundStarting=false,activityVisible=true,playerPolling=false,pipPrepared=false;
 int playerGeneration=0;long playerPollStarted=0,playerMissingSince=0;
 String universalScript="",androidFullscreenScript="";
 VideoFullscreen fullscreen;FrameLayout activityHost;
 String proxyMode="system",proxyEndpoint="";
 android.content.SharedPreferences prefs;
 VpnManager vpn;
 LinearLayout root,homeView,toolbar;FrameLayout content;EditText address;TextView counter,modeLabel,footer,vpnLabel;Button shield,back,forward,reload,mediaButton;PlaybackWebView web;
 volatile Set<String> base;
 final Runnable stats=new Runnable(){public void run(){if(!isFinishing()){updateLabels();mediaTick();maybeUpdateHosts(false);backgroundTick();ui.postDelayed(this,1500);}}};
 int dp(float v){return (int)(v*getResources().getDisplayMetrics().density+.5f);}
 GradientDrawable shape(int color,int border,int radius){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));if(border!=0)d.setStroke(dp(1),border);return d;}
 TextView text(String s,int size,int color){TextView t=new TextView(this);t.setText(s);t.setTextSize(size);t.setTextColor(color);return t;}
 TextView bold(String s,int size,int color){TextView t=text(s,size,color);t.setTypeface(null,Typeface.BOLD);return t;}
 Button button(String label,Runnable action){Button b=new Button(this);b.setText(label);b.setTextColor(FG);b.setTextSize(13);b.setAllCaps(false);b.setMinHeight(dp(38));b.setMinimumHeight(0);b.setMinWidth(dp(38));b.setMinimumWidth(0);b.setPadding(dp(9),dp(5),dp(9),dp(5));b.setBackground(shape(PANEL,STROKE,10));b.setOnClickListener(v->action.run());return b;}
 EditText input(String hint){EditText e=new EditText(this);e.setSingleLine(true);e.setTextColor(FG);e.setHintTextColor(MUTED);e.setTextSize(14);e.setPadding(dp(12),0,dp(12),0);e.setBackground(shape(0xff0e1925,STROKE,10));e.setHint(hint);return e;}
 LinearLayout col(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);return l;}
 LinearLayout row(){LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.HORIZONTAL);l.setGravity(Gravity.CENTER_VERTICAL);return l;}
 void gap(LinearLayout l,int n){l.addView(new View(this),new LinearLayout.LayoutParams(1,dp(n)));}
 void addButton(LinearLayout l,Button b){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-2,dp(42));p.setMargins(dp(2),0,dp(2),0);l.addView(b,p);}
 void toast(String s){Toast.makeText(this,s,Toast.LENGTH_LONG).show();}
 static byte[] readLimit(InputStream in,int max)throws IOException{if(in==null)throw new IOException();ByteArrayOutputStream out=new ByteArrayOutputStream();byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>max)throw new IOException("Plik przekracza limit");out.write(buf,0,n);}return out.toByteArray();}
 synchronized void loadRules(){
  if(base==null){try(InputStream in=getAssets().open("domains.txt")){base=Filter.parse(new String(readLimit(in,4*1024*1024),StandardCharsets.UTF_8));}catch(Exception e){base=Collections.emptySet();}}
  if(extended==null){
   try{extended=HostListUpdater.parse(HostListUpdater.readSaved(new File(getFilesDir(),"hosts-auto.txt")),1000);hostsStatus="Lista zapisana";}
   catch(Exception e){try(InputStream in=getAssets().open("extended-hosts.txt")){extended=HostListUpdater.parse(readLimit(in,HostListUpdater.MAX),1000);hostsStatus="Wbudowana kopia offline";}catch(Exception ignored){extended=Collections.emptySet();hostsStatus="Brak rozszerzonej listy";}}
  }
  Set<String> all=new HashSet<>(base);if(extendedOn)all.addAll(extended);
  File f=new File(getFilesDir(),"custom.txt");Set<String> imported=Collections.emptySet();if(f.isFile())try(InputStream in=new FileInputStream(f)){imported=Filter.parse(new String(readLimit(in,4*1024*1024),StandardCharsets.UTF_8));}catch(Exception ignored){}
  customRules=imported;all.addAll(imported);rules=Collections.unmodifiableSet(all);
 }
 void maybeUpdateHosts(boolean manual){
  if(isFinishing()||hostsBusy||proxyBusy){if(manual)toast("Zaczekaj na zakończenie operacji sieciowej.");return;}
  if(!manual&&(!autoHosts||!extendedOn||System.currentTimeMillis()-Math.max(hostsAttempt,hostsUpdatedAt)<HostListUpdater.HOUR))return;
  hostsAttempt=System.currentTimeMillis();
  if(!NativeHttp.supported(proxyMode,proxyEndpoint)){hostsStatus="Wstrzymano dla tego typu własnego proxy";if(manual)toast("Użyj systemowego, bezpośredniego lub własnego proxy HTTP; aktualizacja nie omija proxy.");return;}
  hostsBusy=true;hostsStatus="Pobieranie…";if(manual)toast("Pobieranie listy reklam i trackerów…");
  final int generation=hostGeneration;final String mode=proxyMode,endpoint=proxyEndpoint;
  hostFuture=hostWorker.submit(()->{try{
   HostListUpdater.Download d=updater.download(mode,endpoint);if(extended!=null&&extended.size()>1000&&d.domains.size()<extended.size()/2)throw new IOException("Incomplete update");
   runOnUiThread(()->{
    if(isFinishing()||generation!=hostGeneration){return;}
    try{HostListUpdater.persist(new File(getFilesDir(),"hosts-auto.txt"),d.bytes);extended=d.domains;loadRules();hostsUpdatedAt=System.currentTimeMillis();prefs.edit().putLong("hostsUpdatedAt",hostsUpdatedAt).apply();hostsStatus="Aktualna lista zapisana";if(manual)toast("Lista zaktualizowana: "+extended.size()+" domen.");}
    catch(Exception e){hostsStatus="Błąd zapisu — zachowano poprzednią listę";if(manual)toast(hostsStatus);}
    finally{hostsBusy=false;updateLabels();}
   });
  }catch(Exception e){runOnUiThread(()->{if(generation!=hostGeneration||isFinishing())return;hostsBusy=false;hostsStatus="Aktualizacja nieudana — zachowano poprzednią listę";if(manual)toast(hostsStatus);});}});
 }
 void hostSettings(){
  String status=hostsStatus+" • "+rules.size()+" aktywnych domen"+(hostsUpdatedAt>0?" • "+java.text.DateFormat.getDateTimeInstance().format(new Date(hostsUpdatedAt)):"");
  new AlertDialog.Builder(this).setTitle("Blokada reklam i trackerów").setItems(new String[]{(extendedOn?"Wyłącz":"Włącz")+" rozszerzoną listę StevenBlack",(autoHosts?"Wyłącz":"Włącz")+" aktualizację co godzinę","Aktualizuj teraz","Stan: "+status},(d,i)->{
   if(i==0){extendedOn=!extendedOn;prefs.edit().putBoolean("extendedOn",extendedOn).apply();loadRules();updateLabels();if(!home)web.reload();maybeUpdateHosts(false);}
   else if(i==1){autoHosts=!autoHosts;prefs.edit().putBoolean("autoHosts",autoHosts).apply();if(autoHosts)maybeUpdateHosts(false);toast(autoHosts?"Automatyczne aktualizacje włączone":"Tryb ręczny");}
   else if(i==2){maybeUpdateHosts(true);}
   else new AlertDialog.Builder(this).setTitle("Stan listy").setMessage(status+"\nŹródło: StevenBlack/hosts. Automatyczna kontrola co godzinę podczas pracy aplikacji. Kopia offline pozostaje dostępna.").setPositiveButton("OK",null).show();
  }).setNegativeButton("Zamknij",null).show();
 }
 void stopHostRequest(){hostGeneration++;if(hostFuture!=null)hostFuture.cancel(true);updater.cancel();hostsBusy=false;hostsAttempt=0;}
 @Override public void onCreate(Bundle state){super.onCreate(state);getWindow().setStatusBarColor(0xff111b26);getWindow().setNavigationBarColor(0xff111b26);prefs=getSharedPreferences("settings",MODE_PRIVATE);blockOn=prefs.getBoolean("block",true);extendedOn=prefs.getBoolean("extendedOn",true);autoHosts=prefs.getBoolean("autoHosts",true);hostsUpdatedAt=prefs.getLong("hostsUpdatedAt",0);ytAds=prefs.getBoolean("ytAds",true);popups=prefs.getBoolean("popups",true);sponsorBlock=prefs.getBoolean("sponsorBlock",true);selfpromo=prefs.getBoolean("selfpromo",false);dislikes=prefs.getBoolean("dislikes",true);hideShorts=prefs.getBoolean("hideShorts",false);hideComments=prefs.getBoolean("hideComments",false);try(InputStream in=getAssets().open("media-player.js")){mediaScript=new String(readLimit(in,128*1024),StandardCharsets.UTF_8);}catch(Exception ignored){}try(InputStream in=getAssets().open("universal-player.js")){universalScript=new String(readLimit(in,128*1024),StandardCharsets.UTF_8);}catch(Exception ignored){}try(InputStream in=getAssets().open("android-fullscreen.js")){androidFullscreenScript=new String(readLimit(in,128*1024),StandardCharsets.UTF_8);}catch(Exception ignored){}exceptions=Collections.unmodifiableSet(new HashSet<>(prefs.getStringSet("exceptions",Collections.emptySet())));videoSites=SiteCompatibility.normalizeSites(prefs.getStringSet("videoSites",Collections.emptySet()));proxyMode=prefs.getString("proxyMode","system");proxyEndpoint=prefs.getString("proxyEndpoint","");loadRules();vpn=VpnManager.get(this);build();applyProxy(proxyMode,proxyEndpoint,false);ui.post(stats);}
 void build(){
  fullscreen=new VideoFullscreen(this);activityHost=new FrameLayout(this);root=col();root.setBackgroundColor(BG);activityHost.addView(root,new FrameLayout.LayoutParams(-1,-1));setContentView(activityHost);
  LinearLayout banner=row();banner.setPadding(dp(12),dp(6),dp(8),dp(6));banner.setBackgroundColor(0xff111b26);ImageView logo=new ImageView(this);logo.setImageResource(pl.nordshield.browser.R.drawable.shield);banner.addView(logo,new LinearLayout.LayoutParams(dp(34),dp(34)));TextView brand=bold("NordShield",19,FG);banner.addView(brand,new LinearLayout.LayoutParams(0,-2,1));Button fullBtn=button("⛶",()->toggleFullscreen(web,getWindow(),activityHost,root,content));fullBtn.setContentDescription("Pełny ekran");addButton(banner,fullBtn);shield=button("◈ Ochrona",this::settings);banner.addView(shield,new LinearLayout.LayoutParams(-2,dp(37)));root.addView(banner,new LinearLayout.LayoutParams(-1,dp(50)));
  LinearLayout r=row();r.setBackgroundColor(0xff111b26);r.setPadding(dp(7),dp(4),dp(7),dp(5));address=input("Wyszukaj lub wpisz adres");address.setInputType(android.text.InputType.TYPE_CLASS_TEXT|android.text.InputType.TYPE_TEXT_VARIATION_URI);address.setImeOptions(EditorInfo.IME_ACTION_GO);r.addView(address,new LinearLayout.LayoutParams(0,dp(46),1));Button go=button("Idź",()->navigate(address.getText().toString()));addButton(r,go);root.addView(r);
  address.setOnEditorActionListener((t,id,event)->{if(id==EditorInfo.IME_ACTION_GO||(event!=null&&event.getKeyCode()==KeyEvent.KEYCODE_ENTER&&event.getAction()==KeyEvent.ACTION_DOWN)){navigate(address.getText().toString());return true;}return false;});
  content=new FrameLayout(this);root.addView(content,new LinearLayout.LayoutParams(-1,0,1));setupWeb();setupHome();toolbar=row();toolbar.setBackgroundColor(0xff111b26);toolbar.setPadding(dp(6),dp(4),dp(6),dp(4));back=button("‹",()->{if(web.canGoBack()){showWeb();web.goBack();}});forward=button("›",()->{if(web.canGoForward()){showWeb();web.goForward();}});reload=button("⟳",()->{if(!home&&!proxyBusy)web.reload();});Button homeBtn=button("⌂",this::showHome);mediaButton=button("▶ Media",this::playerMenu);Button settingsBtn=button("⚙",this::settings);for(Button b:new Button[]{back,forward,reload,homeBtn,mediaButton})addButton(toolbar,b);footer=text("0",12,MINT);footer.setGravity(Gravity.CENTER);toolbar.addView(footer,new LinearLayout.LayoutParams(0,-1,1));addButton(toolbar,settingsBtn);root.addView(toolbar,new LinearLayout.LayoutParams(-1,dp(52)));showHome();
 }
 void setupWeb(){
  web=new PlaybackWebView(this);web.setBackgroundColor(Color.WHITE);WebSettings s=web.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);s.setMediaPlaybackRequiresUserGesture(true);s.setSupportMultipleWindows(true);s.setJavaScriptCanOpenWindowsAutomatically(false);if(Build.VERSION.SDK_INT>=26)s.setSafeBrowsingEnabled(true);
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){if(proxyBusy||!isWeb(r.getUrl()))return true;if(r.isForMainFrame())prepareSite(r.getUrl().toString());return false;}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){if(r.isForMainFrame()){requestTop=r.getUrl().toString();return null;}String top=requestTop;boolean relax=SiteCompatibility.compatibleRequest(top,r.getUrl().toString(),videoSites,base,customRules);if(blockOn&&!Filter.matches(Uri.parse(top).getHost(),exceptions)&&((Filter.matches(r.getUrl().getHost(),rules)&&!relax)||(ytAds&&SponsorClient.youtubeAd(r.getUrl())))){blocked.incrementAndGet();logPlayer("FILTR: "+r.getUrl().getHost());return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));}return null;}
   @Override public void onPageStarted(WebView w,String url,android.graphics.Bitmap f){invalidateMedia();playerGeneration++;backgroundStarting=false;playerPolling=false;playerMissingSince=0;if(backgroundArmed)endBackground(false);fullscreen.closeFor(web);prepareSite(url);if(isWeb(Uri.parse(url))){currentHost=Uri.parse(url).getHost();address.setText(url);}updateLabels();}
   @Override public void onPageFinished(WebView w,String url){if(isWeb(Uri.parse(url))){currentHost=Uri.parse(url).getHost();if(!address.hasFocus())address.setText(url);}updateLabels();mediaTick();}
    @Override public void onReceivedHttpError(WebView w,WebResourceRequest r,WebResourceResponse e){logPlayer("HTTP: "+r.getUrl().getHost()+" "+e.getStatusCode());}
   @Override public void onReceivedError(WebView w,WebResourceRequest r,WebResourceError e){logPlayer("SIEĆ: "+r.getUrl().getHost()+" kod "+e.getErrorCode());}
   @Override public void onReceivedSslError(WebView w,SslErrorHandler h,SslError error){h.cancel();logPlayer("TLS: "+Uri.parse(error.getUrl()).getHost());toast("Błąd certyfikatu TLS — połączenie odrzucone.");}
  });
  web.setWebChromeClient(new WebChromeClient(){
   @Override public void onShowCustomView(View view,CustomViewCallback callback){if(home||!activityVisible||proxyBusy){callback.onCustomViewHidden();return;}fullscreen.showNative(web,getWindow(),activityHost,root,content,view,callback);}
   @Override public void onHideCustomView(){fullscreen.hideNative(web);}
   @Override public boolean onCreateWindow(WebView view,boolean isDialog,boolean isUserGesture,Message resultMsg){
    String from=view.getUrl();
    if(PlayerWindowPolicy.canOpenOnce(popupGrantedFrom,popupGrantExpires,from,activityVisible&&!home&&!proxyBusy&&playerPopupDialog==null,SystemClock.elapsedRealtime())){
     revokePlayerWindow();logPlayer("OKNO: zezwolono jednorazowo");return showPlayerPopup(resultMsg);
    }
    if(popups||!isUserGesture){logPlayer("OKNO: zablokowano");popupBlocked.incrementAndGet();if(isUserGesture&&!SiteCompatibility.httpsHost(view.getUrl()).isEmpty()){WebView.HitTestResult hit=view.getHitTestResult();String target=hit==null?null:hit.getExtra();if(!SiteCompatibility.httpsHost(target).isEmpty()){popupUrl=target;popupFrom=view.getUrl();}}updateLabels();return false;}
    // Only explicit link clicks can be redirected into this single-tab browser.
    WebView.HitTestResult hit=view.getHitTestResult();String target=hit==null?null:hit.getExtra();
    if(target!=null&&isWeb(Uri.parse(target))&&!proxyBusy){navigate(target);}else{popupBlocked.incrementAndGet();updateLabels();}
    return false;
   }
   @Override public void onPermissionRequest(PermissionRequest r){r.deny();}@Override public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback c){c.invoke(o,false,false);}@Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){cb.onReceiveValue(null);return true;}});
  web.setDownloadListener((u,a,c,m,len)->toast("Pobieranie plików wyłączone w wersji 1.3.5"));
  content.addView(web,new FrameLayout.LayoutParams(-1,-1));web.setVisibility(View.GONE);
 }
 void toggleFullscreen(WebView source,Window window,FrameLayout host,LinearLayout normal,View page){
  if(fullscreen.activeFor(source)){fullscreen.close();return;}
  if(source==null||!activityVisible||proxyBusy||(source==web&&(home||!playerPage()))){toast("Najpierw otwórz film.");return;}
  // A native button is not a trusted DOM click. Do not rely on requestFullscreen()
  // being permitted from evaluateJavascript. Expand the window and fit the active video instead.
  if(fullscreen.expand(source,window,host,normal,page,()->source.evaluateJavascript("globalThis.__nsAndroidFullscreen?.exit()",null))){
   source.evaluateJavascript(androidFullscreenScript+"\n;globalThis.__nsAndroidFullscreen?.enter()",result->{
    if(fullscreen.activeFor(source)&&!fullscreen.nativeFor(source)&&!("\"video\"".equals(result)||"\"frame\"".equals(result)))
     toast("Pełny ekran strony. Użyj przycisku ⛶ odtwarzacza, jeśli film nie wypełnia ekranu.");
   });
  }
 }
 boolean playerPage(){return web!=null&&!proxyBusy&&isWeb(Uri.parse(web.getUrl()==null?"":web.getUrl()));}
 void playerCommand(String command){
  if(!playerPage()||!Arrays.asList("pause","play","stop","toggle").contains(command))return;
  web.evaluateJavascript(universalScript+"\n;globalThis.__nsPlayer?.command("+JSONObject.quote(command)+")",null);
 }
 void playerMenu(){
  if(!playerPage()){toast("Otwórz film lub muzykę w przeglądarce.");return;}
  new AlertDialog.Builder(this).setTitle("Multimedia — "+(backgroundReady?"tło aktywne":backgroundArmed||backgroundStarting?"uruchamianie tła":"tło wyłączone")).setItems(new String[]{"Panel odtwarzacza / powiększanie",backgroundArmed?"Wyłącz odtwarzanie w tle":"Włącz odtwarzanie w tle","Odtwórz / pauza","Miniokno systemowe (obraz w obrazie)","Pełny ekran (także dla osadzonych filmów)"},(d,i)->{
   if(i==0){showWeb();web.evaluateJavascript(universalScript+"\n;globalThis.__nsPlayer?.open()",result->{if(!"\"opened\"".equals(result)&&!"\"closed\"".equals(result))toast("Nie znaleziono odtwarzacza HTML5. Użyj natywnych przycisków strony lub otwórz film bezpośrednio.");});}
   else if(i==1){if(backgroundArmed){endBackground(true);toast("Odtwarzanie w tle wyłączone.");}else startBackground();}
   else if(i==2)playerCommand("toggle");else if(i==3)openSystemPip();else toggleFullscreen(web,getWindow(),activityHost,root,content);
  }).setNegativeButton("Zamknij",null).show();
 }
 void startBackground(){
  if(!playerPage()||!activityVisible||backgroundArmed||backgroundStarting)return;
  final int generation=playerGeneration;
  backgroundStarting=true;updateLabels();
  ui.postDelayed(()->{if(backgroundStarting&&generation==playerGeneration){backgroundStarting=false;updateLabels();if(activityVisible)toast("Odtwarzacz nie odpowiedział. Otwórz film i spróbuj ponownie.");}},5000);
  // Do not signal success until Android actually promotes the media service.
  web.evaluateJavascript(universalScript+"\n;globalThis.__nsPlayer?.armBackground()",result->{
   if(!backgroundStarting||generation!=playerGeneration)return;
   backgroundStarting=false;updateLabels();
   if(!activityVisible||isFinishing()||generation!=playerGeneration)return;
   try{JSONObject snap=new JSONObject(result);if(!snap.optBoolean("present")||!snap.optBoolean("playing")){toast("Najpierw uruchom odtwarzanie filmu lub muzyki w głównej stronie.");return;}}
   catch(Exception e){toast("Nie wykryto aktywnego odtwarzacza.");return;}
   backgroundArmed=true;backgroundReady=false;playerMissingSince=0;BackgroundPlaybackService.attach(this);
   // WebView normally forwards hidden-window state to Chromium, which can suspend media.
   // Defer this callback only for the lifetime of the explicitly requested background session.
   web.setRetainPlayback(true);
   try{
    startForegroundService(new Intent(this,BackgroundPlaybackService.class).setAction(BackgroundPlaybackService.START));
    final int startGeneration=playerGeneration;
    ui.postDelayed(()->{if(backgroundArmed&&!backgroundReady&&startGeneration==playerGeneration){endBackground(true);if(activityVisible)toast("Nie udało się potwierdzić usługi odtwarzania.");}},6000);
   }catch(RuntimeException e){endBackground(true);BackgroundPlaybackService.detach(this);toast("System nie pozwolił uruchomić trybu multimediów w tle.");}
  });
 }
 void playbackServiceReady(){
  if(!backgroundArmed)return;
  backgroundReady=true;updateLabels();
  if(activityVisible)toast("Tło aktywne. Teraz naciśnij Home lub zablokuj ekran.");
 }
 void endBackground(boolean pause){
  if(!backgroundArmed&&!backgroundStarting)return;
  backgroundStarting=false;backgroundArmed=false;backgroundReady=false;playerPolling=false;playerMissingSince=0;
  if(pause)playerCommand("pause");
  if(web!=null)web.setRetainPlayback(false);updateLabels();
  stopService(new Intent(this,BackgroundPlaybackService.class));
 }
 void playbackServiceEnded(){
  if(backgroundArmed){backgroundArmed=false;backgroundReady=false;playerPolling=false;playerCommand("pause");}
  if(web!=null)web.setRetainPlayback(false);
  BackgroundPlaybackService.detach(this);updateLabels();
 }
 void openSystemPip(){
  if(!activityVisible||!playerPage()||!getPackageManager().hasSystemFeature(android.content.pm.PackageManager.FEATURE_PICTURE_IN_PICTURE)){toast("Miniokno systemowe nie jest dostępne.");return;}
  if(isInPictureInPictureMode())return;
  showWeb();
  if(fullscreen.nativeFor(web)){enterSystemPip();return;}
  final int generation=playerGeneration;
  web.evaluateJavascript(universalScript+"\n;globalThis.__nsPlayer?.theaterOnly(true)",result->{
   if(generation!=playerGeneration||isFinishing()||!activityVisible)return;
   if(!"true".equals(result)){toast("Uruchom film HTML5, aby otworzyć miniokno.");return;}
   pipPrepared=true;enterSystemPip();
  });
 }
 void enterSystemPip(){
  try{
   PictureInPictureParams.Builder b=new PictureInPictureParams.Builder().setAspectRatio(new android.util.Rational(16,9));
   if(Build.VERSION.SDK_INT>=31)b.setSeamlessResizeEnabled(false);
   if(!enterPictureInPictureMode(b.build())){restorePip();toast("Sprawdź, czy system zezwala na obraz w obrazie.");}
  }catch(RuntimeException e){restorePip();toast("Nie można otworzyć miniokna. Sprawdź ustawienia obrazu w obrazie.");}
 }
 void restorePip(){
  if(root!=null)for(int i=0;i<root.getChildCount();i++){View v=root.getChildAt(i);if(v!=content)v.setVisibility(View.VISIBLE);}
  if(pipPrepared&&playerPage())web.evaluateJavascript("globalThis.__nsPlayer?.theaterOnly(false)",null);
  pipPrepared=false;
 }
 @Override public void onPictureInPictureModeChanged(boolean inPip,android.content.res.Configuration config){
  super.onPictureInPictureModeChanged(inPip,config);
  if(inPip){if(root!=null)for(int i=0;i<root.getChildCount();i++){View v=root.getChildAt(i);if(v!=content)v.setVisibility(View.GONE);}}
  else restorePip();
 }
 void backgroundTick(){
  if(!backgroundArmed||!backgroundReady)return;
  if(!playerPage()){endBackground(false);return;}
  long now=SystemClock.elapsedRealtime();
  if(playerPolling&&now-playerPollStarted<7000)return;
  playerPolling=true;playerPollStarted=now;final int generation=playerGeneration;
  web.evaluateJavascript(universalScript+"\n;globalThis.__nsPlayer?.backgroundSnapshot()",result->{
   if(generation!=playerGeneration)return;playerPolling=false;
   if(!backgroundArmed||isFinishing())return;
   try{JSONObject snap=new JSONObject(result);if(snap.optBoolean("present")){playerMissingSince=0;BackgroundPlaybackService.report(snap.optBoolean("playing"),(long)(snap.optDouble("time",0)*1000));return;}}catch(Exception ignored){}
   if(playerMissingSince==0)playerMissingSince=SystemClock.elapsedRealtime();else if(SystemClock.elapsedRealtime()-playerMissingSince>8000)endBackground(false);
  });
 }
 void setupHome(){
  ScrollView sc=new ScrollView(this);sc.setFillViewport(true);homeView=col();homeView.setPadding(dp(20),dp(18),dp(20),dp(30));homeView.setGravity(Gravity.CENTER_HORIZONTAL);sc.addView(homeView);sc.setTag("home");
  ImageView emblem=new ImageView(this);emblem.setImageResource(pl.nordshield.browser.R.drawable.shield);homeView.addView(emblem,new LinearLayout.LayoutParams(dp(82),dp(82)));gap(homeView,10);TextView mini=bold("NORDSHIELD BROWSER",11,MINT);mini.setLetterSpacing(.15f);homeView.addView(mini);gap(homeView,8);TextView title=bold("Przeglądaj po swojemu.",27,FG);title.setGravity(Gravity.CENTER);homeView.addView(title);gap(homeView,5);TextView sub=text("Reklamy i trackery pod kontrolą. Twoje połączenie, Twój wybór.",14,MUTED);sub.setGravity(Gravity.CENTER);homeView.addView(sub);gap(homeView,24);
  LinearLayout tile=card("ZABLOKOWANE ŻĄDANIA");counter=bold("0",30,MINT);tile.addView(counter);gap(tile,4);tile.addView(text("Lista domen • aktualizacja ręczna i co godzinę",12,MUTED));tile.setOnClickListener(v->hostSettings());homeView.addView(tile,new LinearLayout.LayoutParams(-1,-2));gap(homeView,12);
  tile=card("YOUTUBE / SPONSORBLOCK / RYD");tile.addView(bold("Ochrona odtwarzacza",20,FG));tile.addView(text("Filtry reklam • sponsorzy • łapki w dół",12,MUTED));tile.setOnClickListener(v->mediaSettings());homeView.addView(tile,new LinearLayout.LayoutParams(-1,-2));gap(homeView,12);
  tile=card("TRYB POŁĄCZENIA");modeLabel=bold("Systemowy",21,FG);tile.addView(modeLabel);tile.addView(text("Proxy przeglądarki",12,MUTED));tile.setOnClickListener(v->proxyDialog());homeView.addView(tile,new LinearLayout.LayoutParams(-1,-2));gap(homeView,12);
  tile=card("WIREGUARD VPN");vpnLabel=bold("Skonfiguruj tunel",18,FG);tile.addView(vpnLabel);tile.addView(text("Własny profil .conf • rzeczywisty tunel",12,MUTED));tile.setOnClickListener(v->vpnDialog());homeView.addView(tile,new LinearLayout.LayoutParams(-1,-2));gap(homeView,14);Button b=button("Ustawienia prywatności",this::settings);homeView.addView(b,new LinearLayout.LayoutParams(-1,dp(48)));content.addView(sc,new FrameLayout.LayoutParams(-1,-1));
 }
 LinearLayout card(String label){LinearLayout l=col();l.setBackground(shape(PANEL,STROKE,14));l.setPadding(dp(17),dp(14),dp(17),dp(14));TextView h=bold(label,11,MUTED);h.setLetterSpacing(.09f);l.addView(h);gap(l,8);return l;}
 void updateLabels(){if(counter==null)return;counter.setText(String.valueOf(blocked.get()));footer.setText("◈ "+blocked.get()+" / SB "+sponsorSkipped.get());shield.setText(popupGrantExpires>SystemClock.elapsedRealtime()?"◈ Okno":blockOn?(!home&&!SiteCompatibility.profileFor(requestTop,videoSites).isEmpty()?"◈ Zgodność":"◈ Ochrona"):"◈ Wył.");modeLabel.setText(proxyBusy?"Zmiana ustawień…":proxyMode.equals("proxy")?"Własny proxy":proxyMode.equals("direct")?"Bez proxy":"Systemowy");vpnLabel.setText(vpn.up()?"Tunel aktywny":vpn.hasProfile()?"Tunel nieaktywny":"Skonfiguruj tunel");back.setEnabled(!home&&web.canGoBack());forward.setEnabled(!home&&web.canGoForward());reload.setEnabled(!home&&!proxyBusy);if(mediaButton!=null)mediaButton.setText(backgroundReady?"♫ Tło":backgroundArmed||backgroundStarting?"… Media":"▶ Media");}
 boolean isWeb(Uri u){return u!=null&&("https".equalsIgnoreCase(u.getScheme())||"http".equalsIgnoreCase(u.getScheme()))&&u.getHost()!=null&&u.getUserInfo()==null;}
 void navigate(String raw){if(proxyBusy){toast("Poczekaj na zastosowanie proxy.");return;}String v=raw.trim();if(v.isEmpty()||v.length()>8192)return;Uri parsed=Uri.parse(v);if(!isWeb(parsed)){if(v.matches("(?i)^[a-z][a-z0-9+.-]*:.*")&&!v.matches("^[a-zA-Z0-9.-]+:\\d+(/.*)?$")){toast("Dozwolone są wyłącznie adresy HTTP/HTTPS.");return;}if(!v.matches(".*\\s.*")&&(v.contains(".")||v.startsWith("localhost")))v="https://"+v;else v="https://duckduckgo.com/?q="+Uri.encode(v);parsed=Uri.parse(v);}if(!isWeb(parsed)){toast("Nieprawidłowy adres.");return;}((InputMethodManager)getSystemService(INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(address.getWindowToken(),0);address.clearFocus();currentHost=parsed.getHost();address.setText(v);showWeb();prepareSite(v);web.loadUrl(v);}
 void showWeb(){home=false;applySiteCookies(requestTop);content.findViewWithTag("home").setVisibility(View.GONE);web.setVisibility(View.VISIBLE);updateLabels();}
 void showHome(){fullscreen.closeFor(web);if(backgroundArmed)endBackground(true);home=true;revokePlayerWindow();applySiteCookies("");web.setVisibility(View.GONE);content.findViewWithTag("home").setVisibility(View.VISIBLE);updateLabels();}
 void settings(){
  revokePlayerWindow();String exception= currentHost==null||currentHost.isEmpty()?"Wyjątek (najpierw otwórz stronę)":(exceptions.contains(currentHost)?"Usuń wyjątek: ":"Dodaj wyjątek: ")+currentHost;
  new AlertDialog.Builder(this).setTitle("Ochrona i połączenie").setItems(new String[]{(blockOn?"Wyłącz":"Włącz")+" blokadę reklam",exception,"Proxy przeglądarki","WireGuard VPN","Importuj listę domen / hosts ("+rules.size()+")","Usuń dodatkową listę","Wyczyść cookies i dane witryn","Informacje","Prywatny DNS — NextDNS / AdGuard","YouTube i SponsorBlock","Blokada reklam i trackerów — aktualizacja listy","Wyskakujące okna i zgodność witryn"},(d,i)->{
   switch(i){case 0:blockOn=!blockOn;prefs.edit().putBoolean("block",blockOn).apply();if(!home)web.reload();updateLabels();break;
   case 1:if(currentHost!=null&&!currentHost.isEmpty()){Set<String> next=new HashSet<>(exceptions);if(!next.add(currentHost))next.remove(currentHost);exceptions=Collections.unmodifiableSet(next);prefs.edit().putStringSet("exceptions",new HashSet<>(next)).apply();if(!home)web.reload();}break;
   case 2:proxyDialog();break;case 3:vpnDialog();break;case 4:pick(PICK_LIST);break;case 5:new File(getFilesDir(),"custom.txt").delete();loadRules();updateLabels();toast("Przywrócono listę wbudowaną.");break;
   case 6:new AlertDialog.Builder(this).setTitle("Wyczyścić dane?").setMessage("Może wylogować Cię ze stron.").setNegativeButton("Anuluj",null).setPositiveButton("Wyczyść",(a,b)->{web.stopLoading();web.loadUrl("about:blank");web.clearCache(true);web.clearHistory();CookieManager.getInstance().removeAllCookies(null);WebStorage.getInstance().deleteAllData();blocked.set(0);popupBlocked.set(0);ytActions.set(0);sponsorSkipped.set(0);sponsorClient.clear();dislikeClient.clear();invalidateMedia();currentHost="";requestTop="";popupUrl="";popupFrom="";address.setText("");showHome();toast("Zlecono czyszczenie danych witryn.");}).show();break;
   case 7:new AlertDialog.Builder(this).setTitle("NordShield 1.3.4").setMessage("Blokada łączy domeny i eksperymentalną ochronę YouTube, ale nie usuwa wszystkich reklam. Proxy dotyczy WebView. WireGuard wymaga własnego serwera/profilu. Bez własnego kill switcha; użyj blokady połączeń bez VPN w ustawieniach Androida, jeśli obsłuży ją telefon.").setPositiveButton("OK",null).show();break;case 8:dnsDialog();break;case 9:mediaSettings();break;case 10:hostSettings();break;case 11:popupSettings();break;}
  }).show();
 }
 void applySiteCookies(String url){
  CookieManager.getInstance().setAcceptThirdPartyCookies(web,!home&&!SiteCompatibility.profileFor(url,videoSites).isEmpty());
 }
 void logPlayer(String message){
  if(SiteCompatibility.httpsHost(requestTop).isEmpty())return;
  synchronized(playerDiagnostics){if(!playerDiagnostics.contains(message)){while(playerDiagnostics.size()>=30)playerDiagnostics.removeFirst();playerDiagnostics.addLast(message);}}
 }
 void showPlayerDiagnostics(){
  String report;synchronized(playerDiagnostics){report=String.join("\n",playerDiagnostics);}
  new AlertDialog.Builder(this).setTitle("Diagnostyka okien i połączeń").setMessage((report.isEmpty()?"Brak zarejestrowanych blokad lub błędów sieci.":report)+"\n\nRaport zawiera tylko domeny i typy błędów z aktualnego widoku. Prywatny DNS działa niezależnie w systemie.").setPositiveButton("OK",null).show();
 }
 void revokePlayerWindow(){
  popupGrantedFrom="";popupGrantExpires=0;
  if(web!=null){web.getSettings().setMediaPlaybackRequiresUserGesture(true);web.getSettings().setJavaScriptCanOpenWindowsAutomatically(false);}
 }
 void armPlayerWindow(){
  final String from=web.getUrl();
  if(home||proxyBusy||SiteCompatibility.httpsHost(from).isEmpty()){toast("Otwórz witrynę HTTPS.");return;}
  new AlertDialog.Builder(this).setTitle("Zezwolić na jedno okno?")
   .setMessage("Przez 20 sekund zezwolisz na jedno nowe okno ze skryptu i tymczasowo na opóźniony start odtwarzania. Kliknij Play; okno może również pojawić się wcześniej i być reklamą. Przy włączonej blokadzie pozostałe okna pozostaną zablokowane.")
   .setNegativeButton("Anuluj",null).setPositiveButton("Zezwól raz",(d,i)->{
    if(home||proxyBusy||!from.equals(web.getUrl())||SiteCompatibility.httpsHost(from).isEmpty())return;
    popupGrantedFrom=from;popupGrantExpires=SystemClock.elapsedRealtime()+PlayerWindowPolicy.TTL;long expiry=popupGrantExpires;
    web.getSettings().setMediaPlaybackRequiresUserGesture(false);web.getSettings().setJavaScriptCanOpenWindowsAutomatically(true);updateLabels();toast("Masz 20 sekund na wykonanie działania na stronie.");
    ui.postDelayed(()->{if(popupGrantExpires==expiry){revokePlayerWindow();updateLabels();}},PlayerWindowPolicy.TTL+50);
   }).show();
 }
 boolean showPlayerPopup(Message resultMsg){
  if(!(resultMsg.obj instanceof WebView.WebViewTransport)||playerPopupDialog!=null)return false;
  final WebView child=new WebView(this);playerPopupWeb=child;
  WebSettings cs=child.getSettings();cs.setJavaScriptEnabled(true);cs.setDomStorageEnabled(true);cs.setAllowFileAccess(false);cs.setAllowContentAccess(false);cs.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);cs.setMediaPlaybackRequiresUserGesture(true);cs.setSupportMultipleWindows(true);cs.setJavaScriptCanOpenWindowsAutomatically(false);if(Build.VERSION.SDK_INT>=26)cs.setSafeBrowsingEnabled(true);
  CookieManager.getInstance().setAcceptThirdPartyCookies(child,false);
  final Dialog popup=new Dialog(this,android.R.style.Theme_Material_NoActionBar){
   @Override public void onBackPressed(){if(fullscreen.activeFor(child))fullscreen.close();else super.onBackPressed();}
   @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused&&fullscreen.activeFor(child))fullscreen.immersive();}
  };playerPopupDialog=popup;
  FrameLayout popupHost=new FrameLayout(this);
  LinearLayout box=col();box.setBackgroundColor(BG);
  TextView label=text("Nowe okno • oczekiwanie na adres",13,FG);label.setPadding(dp(12),dp(8),dp(12),dp(8));label.setSingleLine(false);
  LinearLayout top=row();top.addView(label,new LinearLayout.LayoutParams(0,-2,1));Button expand=button("⛶",()->toggleFullscreen(child,popup.getWindow(),popupHost,box,child));expand.setContentDescription("Pełny ekran filmu");addButton(top,expand);addButton(top,button("Zamknij",popup::dismiss));box.addView(top,new LinearLayout.LayoutParams(-1,-2));box.addView(child,new LinearLayout.LayoutParams(-1,0,1));popupHost.addView(box,new FrameLayout.LayoutParams(-1,-1));
  child.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest r){return proxyBusy||!PlayerWindowPolicy.eligibleUrl(r.getUrl().toString());}
   @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest r){if(!r.isForMainFrame()&&blockOn&&(Filter.matches(r.getUrl().getHost(),rules)||(ytAds&&SponsorClient.youtubeAd(r.getUrl())))){blocked.incrementAndGet();return new WebResourceResponse("text/plain","utf-8",new ByteArrayInputStream(new byte[0]));}return null;}
   @Override public void onPageStarted(WebView w,String url,android.graphics.Bitmap f){fullscreen.closeFor(child);if(!PlayerWindowPolicy.eligibleUrl(url)){w.stopLoading();popup.dismiss();return;}label.setText("Nowe okno • "+("about:blank".equals(url)?"pusta strona":SiteCompatibility.httpsHost(url)));}
   @Override public void onReceivedSslError(WebView w,SslErrorHandler handler,SslError error){handler.cancel();toast("Błąd TLS w dodatkowym oknie.");}
  });
  child.setWebChromeClient(new WebChromeClient(){
   @Override public void onShowCustomView(View view,CustomViewCallback callback){if(!activityVisible||proxyBusy||!popup.isShowing()){callback.onCustomViewHidden();return;}fullscreen.showNative(child,popup.getWindow(),popupHost,box,child,view,callback);}
   @Override public void onHideCustomView(){fullscreen.hideNative(child);}
   @Override public boolean onCreateWindow(WebView v,boolean dialog,boolean gesture,Message m){popupBlocked.incrementAndGet();return false;}
   @Override public void onCloseWindow(WebView v){popup.dismiss();}
   @Override public void onPermissionRequest(PermissionRequest r){r.deny();}
   @Override public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback c){c.invoke(o,false,false);}
   @Override public boolean onShowFileChooser(WebView w,ValueCallback<Uri[]> cb,FileChooserParams p){cb.onReceiveValue(null);return true;}
  });
  child.setDownloadListener((u,a,c,m,len)->toast("Pobieranie plików wyłączone."));
  popup.setOnDismissListener(d->{fullscreen.closeFor(child);playerPopupDialog=null;playerPopupWeb=null;box.removeView(child);child.stopLoading();child.destroy();updateLabels();});
  popup.setContentView(popupHost);popup.setCancelable(true);popup.show();if(popup.getWindow()!=null)popup.getWindow().setLayout(-1,-1);
  ((WebView.WebViewTransport)resultMsg.obj).setWebView(child);resultMsg.sendToTarget();updateLabels();return true;
 }
 void prepareSite(String url){
  requestTop=url==null?"":url;popupUrl="";popupFrom="";revokePlayerWindow();synchronized(playerDiagnostics){playerDiagnostics.clear();}applySiteCookies(requestTop);
 }
 void popupSettings(){
  final String url=home?"":web.getUrl();boolean compatible=!SiteCompatibility.profileFor(url,videoSites).isEmpty();
  String[] rows={(popups?"Wyłącz":"Włącz")+" blokadę wyskakujących okien",
   "Zezwól raz na nowe okno (20 s)","Sprawdź ostatni zablokowany link",
   "Zgodność bieżącej witryny — "+(compatible?"włączona":"wyłączona"),
   "Zarządzaj wyjątkami zgodności ("+videoSites.size()+")","Usuń wszystkie wyjątki zgodności",
   "Diagnostyka blokad i błędów"};
  new AlertDialog.Builder(this).setTitle("Wyskakujące okna i zgodność witryn").setItems(rows,(d,i)->{
   switch(i){
    case 0:if(popups){new AlertDialog.Builder(this).setTitle("Wyłączyć blokadę okien?").setMessage("Po kliknięciu bezpośrednich linków mogą otwierać się dodatkowe strony. Automatyczne okna nadal wymagają osobnego zezwolenia.").setNegativeButton("Anuluj",null).setPositiveButton("Wyłącz",(a,b)->{popups=false;prefs.edit().putBoolean("popups",false).apply();}).show();}else{popups=true;prefs.edit().putBoolean("popups",true).apply();}break;
    case 1:armPlayerWindow();break;case 2:openBlockedPlayerLink();break;case 3:videoCompatibilitySettings();break;case 4:manageVideoSites();break;
    case 5:if(!videoSites.isEmpty())new AlertDialog.Builder(this).setTitle("Usunąć wszystkie wyjątki?").setMessage("Przywróci pełne filtry na wszystkich witrynach.").setNegativeButton("Anuluj",null).setPositiveButton("Usuń",(a,b)->saveVideoSites(Collections.emptySet())).show();else toast("Brak zapisanych wyjątków.");break;
    case 6:showPlayerDiagnostics();break;
   }
  }).setNegativeButton("Zamknij",null).show();
 }
 void saveVideoSites(Set<String> next){
  String current=home?"":web.getUrl();boolean before=!SiteCompatibility.profileFor(current,videoSites).isEmpty();
  videoSites=SiteCompatibility.normalizeSites(next);revokePlayerWindow();prefs.edit().putStringSet("videoSites",new HashSet<>(videoSites)).apply();
  applySiteCookies(requestTop);popupUrl="";popupFrom="";
  if(!home&&!proxyBusy&&before != !SiteCompatibility.profileFor(current,videoSites).isEmpty())web.reload();
  updateLabels();toast("Zapisano ustawienia zgodności.");
 }
 void videoCompatibilitySettings(){
  final String from=home?"":web.getUrl();
  if(SiteCompatibility.profileHost(from).isEmpty()){toast("Najpierw otwórz zwykłą witrynę HTTPS.");return;}
  boolean enabled=!SiteCompatibility.profileFor(from,videoSites).isEmpty();
  new AlertDialog.Builder(this).setTitle("Zgodność bieżącej witryny")
   .setMessage(enabled?"Na tej domenie i jej subdomenach działa tryb zgodności. Możesz przywrócić pełne filtry.":"Zgodność ogranicza rozszerzoną listę i pozwala na zewnętrzne cookies na bieżącej domenie i jej subdomenach. Podstawowe i własne filtry bez zmian. Mogą pojawić się dodatkowe reklamy, trackery lub szkodliwe domeny.")
   .setNegativeButton("Anuluj",null).setPositiveButton(enabled?"Wyłącz":"Włącz",(d,i)->{if(!home&&!proxyBusy&&from.equals(web.getUrl()))saveVideoSites(SiteCompatibility.setProfile(videoSites,from,!enabled));}).show();
 }
 void manageVideoSites(){
  if(videoSites.isEmpty()){toast("Brak zapisanych wyjątków.");return;}
  String[] saved=videoSites.toArray(new String[0]);Arrays.sort(saved);
  new AlertDialog.Builder(this).setTitle("Zapisane wyjątki zgodności").setItems(saved,(d,i)->new AlertDialog.Builder(this).setTitle("Usunąć wyjątek?").setMessage(saved[i]).setNegativeButton("Anuluj",null).setPositiveButton("Usuń",(a,b)->{Set<String> next=new HashSet<>(videoSites);next.remove(saved[i]);saveVideoSites(next);}).show()).setNegativeButton("Zamknij",null).show();
 }
 void openBlockedPlayerLink(){
  final String target=popupUrl,from=popupFrom;popupUrl="";popupFrom="";
  if(home||proxyBusy||SiteCompatibility.httpsHost(target).isEmpty()||!from.equals(web.getUrl())||SiteCompatibility.httpsHost(from).isEmpty()){toast("Brak aktualnego zablokowanego linku. Kliknij link odtwarzacza ponownie.");return;}
  new AlertDialog.Builder(this).setTitle("Otworzyć zablokowany link?")
   .setMessage("Domena: "+SiteCompatibility.httpsHost(target)+"\nMoże to być film albo reklama. Otwórz tylko jeśli rozpoznajesz adres. Zastąpi aktualną kartę.")
   .setNegativeButton("Anuluj",null).setPositiveButton("Otwórz",(d,i)->{if(!home&&!proxyBusy&&from.equals(web.getUrl())&&!SiteCompatibility.httpsHost(from).isEmpty())navigate(target);}).show();
 }
 void invalidateMedia(){
  mediaGeneration++;mediaPolling=false;mediaKey="";nextMediaRequest=0;dislikeKey="";nextDislikeRequest=0;if(mediaFuture!=null)mediaFuture.cancel(true);sponsorClient.cancel();if(dislikeFuture!=null)dislikeFuture.cancel(true);dislikeClient.cancel();
 }
 void mediaSettings(){
  boolean[] checked={ytAds,sponsorBlock,selfpromo,dislikes,hideShorts,hideComments};
  new AlertDialog.Builder(this).setTitle("Ulepszenia YouTube — "+sponsorSkipped.get()+" pominięć").setMultiChoiceItems(new String[]{"Eksperymentalna blokada reklam YouTube","SponsorBlock — pomijaj sponsorów","Pomijaj też autopromocje","Return YouTube Dislike — szacunkowe łapki w dół","Ukryj sekcje Shorts","Ukryj komentarze"},checked,(d,i,on)->checked[i]=on)
   .setNegativeButton("Anuluj",null).setNeutralButton("Informacje",(d,i)->new AlertDialog.Builder(this).setTitle("Ochrona odtwarzacza").setMessage("Interwencje YT: "+ytActions.get()+" • zablokowane okna: "+popupBlocked.get()+" • pominięte fragmenty: "+sponsorSkipped.get()+"\n\nSponsorBlock pobiera dane społeczności z sponsor.ajay.app, wysyłając 4 znaki skrótu SHA-256 filmu. Własny proxy HTTP jest obsługiwany. Przy HTTPS lub SOCKS5 pobieranie SponsorBlock jest wstrzymane, by nie ominąć proxy. Return YouTube Dislike (https://www.returnyoutubedislike.com/) odczytuje szacunkowy licznik i otrzymuje ID oglądanego filmu oraz adres IP. Nie wysyłamy głosów. Przy własnym proxy HTTPS/SOCKS5 RYD jest wstrzymany. Filtry YouTube nie gwarantują blokady wszystkich reklam. Android blokuje automatyczne nowe okna; po wyłączeniu opcja zezwala na jawne linki w aktualnej karcie.").setPositiveButton("OK",null).show())
   .setPositiveButton("Zapisz",(d,i)->{ytAds=checked[0];sponsorBlock=checked[1];selfpromo=checked[2];dislikes=checked[3];hideShorts=checked[4];hideComments=checked[5];prefs.edit().putBoolean("ytAds",ytAds).putBoolean("sponsorBlock",sponsorBlock).putBoolean("selfpromo",selfpromo).putBoolean("dislikes",dislikes).putBoolean("hideShorts",hideShorts).putBoolean("hideComments",hideComments).apply();invalidateMedia();mediaTick();if((sponsorBlock||dislikes)&&!NativeHttp.supported(proxyMode,proxyEndpoint))toast("SponsorBlock / RYD wstrzymane dla tego typu proxy.");else toast("Zapisano ochronę YouTube.");}).show();
 }
 void mediaTick(){
  if(web==null||home||proxyBusy||mediaPolling||mediaScript.isEmpty()||isFinishing())return;
  String url=web.getUrl();if(url==null||!SponsorClient.youtubeHost(Uri.parse(url).getHost())||!"https".equals(Uri.parse(url).getScheme()))return;
  boolean exempt=Filter.matches(Uri.parse(url).getHost(),exceptions);
  boolean ads=blockOn&&ytAds&&!exempt,sp=sponsorBlock&&!exempt&&NativeHttp.supported(proxyMode,proxyEndpoint);
  boolean ryd=dislikes&&!exempt&&NativeHttp.supported(proxyMode,proxyEndpoint);
  String conf="{ads:"+ads+",sponsors:"+sp+",selfpromo:"+selfpromo+",dislikes:"+ryd+",hideShorts:"+(hideShorts&&!exempt)+",hideComments:"+(hideComments&&!exempt)+"}";
  int generation=mediaGeneration;mediaPolling=true;
  web.evaluateJavascript(mediaScript+"\n;globalThis.__nsMedia?.configure("+conf+");globalThis.__nsMedia?.snapshot()",result->{
   mediaPolling=false;if(isFinishing()||generation!=mediaGeneration||result==null||"null".equals(result))return;
   try{JSONObject snap=new JSONObject(result);String doc=snap.optString("doc");if(doc.isEmpty())return;
    if(!doc.equals(mediaDoc)){mediaDoc=doc;lastYt=0;lastSponsor=0;mediaKey="";dislikeKey="";}
    int a=snap.optInt("adActions",0),b=snap.optInt("sponsorActions",0);if(a>=0&&a<100000&&b>=0&&b<100000){ytActions.addAndGet(Math.max(0,a-lastYt));sponsorSkipped.addAndGet(Math.max(0,b-lastSponsor));lastYt=a;lastSponsor=b;updateLabels();}
    String id=SponsorClient.videoId(web.getUrl());
    if(ryd&&SponsorClient.validId(id)&&id.equals(snap.optString("id"))){
     final String rk=doc+":"+id,routeMode=proxyMode,routeEndpoint=proxyEndpoint;
     if(!rk.equals(dislikeKey)||System.currentTimeMillis()>=nextDislikeRequest){
      dislikeKey=rk;nextDislikeRequest=System.currentTimeMillis()+300000;
      if(dislikeFuture!=null)dislikeFuture.cancel(true);dislikeClient.cancel();
      dislikeFuture=dislikeWorker.submit(()->{JSONObject votes=dislikeClient.get(id,routeMode,routeEndpoint);
       runOnUiThread(()->{
        if(isFinishing()||generation!=mediaGeneration||proxyBusy||!dislikes||!NativeHttp.supported(proxyMode,proxyEndpoint)||!rk.equals(dislikeKey)||!id.equals(SponsorClient.videoId(web.getUrl())))return;
        String code="if(globalThis.__nsMedia?.snapshot()?.doc==="+JSONObject.quote(doc)+"){globalThis.__nsMedia?.setDislikes("+JSONObject.quote(id)+","+(votes==null?"null":votes.toString())+")}";
        web.evaluateJavascript(code,null);
       });
      });
     }
    }else dislikeKey="";
    if(!sp||!SponsorClient.validId(id)||!id.equals(snap.optString("id"))){mediaKey="";return;}
    boolean extra=selfpromo;String mode=proxyMode,endpoint=proxyEndpoint,key=doc+":"+id+":"+extra;
    if(key.equals(mediaKey)&&System.currentTimeMillis()<nextMediaRequest)return;
    mediaKey=key;nextMediaRequest=System.currentTimeMillis()+300000;
    if(mediaFuture!=null)mediaFuture.cancel(true);sponsorClient.cancel();
    mediaFuture=mediaWorker.submit(()->{JSONArray segments=sponsorClient.get(id,extra,mode,endpoint);
     runOnUiThread(()->{if(isFinishing()||generation!=mediaGeneration||proxyBusy||!sponsorBlock||!NativeHttp.supported(proxyMode,proxyEndpoint)||selfpromo!=extra||!key.equals(mediaKey)||!id.equals(SponsorClient.videoId(web.getUrl())))return;
      web.evaluateJavascript("globalThis.__nsMedia?.setSegments("+JSONObject.quote(id)+","+segments.toString()+")",null);
     });
    });
   }catch(Exception ignored){}
  });
 }
 void dnsDialog(){
  new AlertDialog.Builder(this).setTitle("Prywatny DNS (Android 9+)").setItems(new String[]{"NextDNS — własny profil","AdGuard DNS — filtr reklam","Sprawdź połączenie z NextDNS"},(d,i)->{
   if(i==2){navigate("https://test.nextdns.io/");return;}
   if(i==1){showDnsHost("dns.adguard-dns.com");return;}
   EditText profile=input("ID profilu NextDNS (6 znaków)");
   profile.setText(prefs.getString("nextDnsId",""));
   LinearLayout l=col();l.setPadding(dp(20),dp(12),dp(20),0);l.addView(profile,new LinearLayout.LayoutParams(-1,dp(48)));
   AlertDialog prompt=new AlertDialog.Builder(this).setTitle("Twój profil NextDNS").setView(l).setNegativeButton("Anuluj",null).setPositiveButton("Dalej",null).create();
   prompt.setOnShowListener(x->prompt.getButton(-1).setOnClickListener(v->{
    String id=profile.getText().toString().trim().toLowerCase(Locale.ROOT);
    if(!id.matches("[a-f0-9]{6}")){profile.setError("Wpisz 6 znaków: 0-9 lub a-f");return;}
    prefs.edit().putString("nextDnsId",id).apply();
    prompt.dismiss();showDnsHost(id+".dns.nextdns.io");
   }));prompt.show();
  }).setNegativeButton("Zamknij",null).show();
 }
 void showDnsHost(String host){
  new AlertDialog.Builder(this).setTitle("Ustaw prywatny DNS").setMessage("Skopiuj i wklej poniższą nazwę w ustawieniach Androida: Sieć i Internet → Prywatny DNS → nazwa hosta.\n\n"+host+"\n\nDNS nie zmienia adresu IP. Proxy i profil VPN mogą używać innego resolvera.").setNegativeButton("Anuluj",null).setPositiveButton("Kopiuj i otwórz ustawienia",(a,b)->{
   android.content.ClipboardManager cm=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);cm.setPrimaryClip(ClipData.newPlainText("Prywatny DNS",host));
   try{startActivity(new Intent("android.settings.PRIVATE_DNS_SETTINGS"));}catch(Exception e){startActivity(new Intent(android.provider.Settings.ACTION_WIRELESS_SETTINGS));}
  }).show();
 }
 void proxyDialog(){
  LinearLayout l=col();l.setPadding(dp(20),dp(12),dp(20),0);Spinner sp=new Spinner(this);String[] modes={"Systemowy","Bez proxy","Własny proxy"};sp.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,modes));sp.setSelection(proxyMode.equals("proxy")?2:proxyMode.equals("direct")?1:0);l.addView(sp,new LinearLayout.LayoutParams(-1,dp(48)));EditText endpoint=input("socks5://127.0.0.1:1080");endpoint.setText(proxyEndpoint);l.addView(endpoint,new LinearLayout.LayoutParams(-1,dp(48)));gap(l,10);l.addView(text("HTTP / HTTPS / SOCKS5 bez loginu. Proxy nie jest VPN. Nie dołączono publicznych serwerów.",13,MUTED));
  AlertDialog dialog=new AlertDialog.Builder(this).setTitle("Proxy przeglądarki").setView(l).setNegativeButton("Anuluj",null).setPositiveButton("Zastosuj",null).create();dialog.setOnShowListener(x->dialog.getButton(-1).setOnClickListener(v->{String mode=new String[]{"system","direct","proxy"}[sp.getSelectedItemPosition()];String p=endpoint.getText().toString().trim();if(mode.equals("proxy")&&!Filter.validProxy(p)){endpoint.setError("Wpisz poprawny host i port");return;}applyProxy(mode,p,true);dialog.dismiss();}));dialog.show();
 }
 void applyProxy(String mode,String endpoint,boolean notify){
  if(backgroundArmed)endBackground(true);proxyBusy=true;invalidateMedia();stopHostRequest();web.stopLoading();updateLabels();
  Runnable done=()->{proxyMode=mode;proxyEndpoint=mode.equals("proxy")?endpoint:"";prefs.edit().putString("proxyMode",proxyMode).putString("proxyEndpoint",proxyEndpoint).apply();proxyBusy=false;updateLabels();mediaTick();maybeUpdateHosts(false);if(notify)toast("Zapisano tryb proxy. Odśwież stronę.");};
  if(!WebViewFeature.isFeatureSupported(WebViewFeature.PROXY_OVERRIDE)){if(mode.equals("system"))done.run();else{proxyBusy=true;updateLabels();toast("WebView nie obsługuje nadpisania proxy. Zaktualizuj WebView lub wybierz tryb systemowy.");}return;}
  try{
   ProxyController pc=ProxyController.getInstance();
   if(mode.equals("system"))pc.clearProxyOverride(this::runOnUiThread,done);
   else {ProxyConfig.Builder b=new ProxyConfig.Builder();if(mode.equals("direct"))b.addDirect();else {if(!Filter.validProxy(endpoint))throw new IllegalArgumentException();b.addProxyRule(endpoint);b.removeImplicitRules();}pc.setProxyOverride(b.build(),this::runOnUiThread,done);}
  }catch(Exception e){proxyBusy=true;updateLabels();toast("Nie zastosowano proxy. Wybierz poprawny tryb w ustawieniach.");}
 }
 void pick(int kind){Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT);i.setType("*/*");i.addCategory(Intent.CATEGORY_OPENABLE);try{startActivityForResult(i,kind);}catch(Exception e){toast("Brak menedżera plików.");}}
 void vpnDialog(){
  String st=vpn.status();new AlertDialog.Builder(this).setTitle("WireGuard VPN — "+st)
   .setItems(new String[]{"Importuj profil .conf",vpn.up()?"Rozłącz VPN":"Połącz VPN","Usuń profil","Odśwież stan","Ustawienia VPN Androida"},(d,i)->{if(vpn.busy){toast("Trwa operacja VPN.");return;}switch(i){case 0:if(vpn.up())toast("Najpierw rozłącz VPN");else pick(PICK_CONF);break;case 1:if(vpn.up())setVpn(false);else if(!vpn.hasProfile())toast("Najpierw zaimportuj plik .conf");else{Intent permission=VpnService.prepare(this);if(permission!=null)startActivityForResult(permission,VPN_PERMISSION);else setVpn(true);}break;case 2:if(vpn.up())toast("Najpierw rozłącz VPN");else{vpn.profile.delete();updateLabels();}break;case 3:vpnDialog();break;case 4:try{startActivity(new Intent(android.provider.Settings.ACTION_VPN_SETTINGS));}catch(Exception e){toast("Otwórz ustawienia VPN systemu.");}break;}}).setNegativeButton("Zamknij",null).show();
 }
 void setVpn(boolean up){if(vpn.busy)return;vpn.busy=true;toast(up?"Uruchamianie tunelu…":"Rozłączanie…");vpn.worker.execute(()->{try{if(up)vpn.connect();else vpn.disconnect();runOnUiThread(()->{updateLabels();toast(vpn.status());});}catch(Exception e){runOnUiThread(()->toast("Nie udało się zmienić stanu VPN. Sprawdź profil, zgodę i połączenie."));}finally{vpn.busy=false;}});}
 @Override protected void onActivityResult(int request,int result,Intent data){super.onActivityResult(request,result,data);if(request==VPN_PERMISSION){if(result==RESULT_OK)setVpn(true);else toast("Anulowano zgodę VPN.");return;}if(result!=RESULT_OK||data==null||data.getData()==null)return;Uri uri=data.getData();
  if(request==PICK_CONF){if(vpn.busy)return;vpn.busy=true;vpn.worker.execute(()->{try(InputStream in=getContentResolver().openInputStream(uri)){vpn.importProfile(readLimit(in,1024*1024));runOnUiThread(()->{updateLabels();toast("Profil WireGuard zapisany prywatnie w aplikacji.");vpnDialog();});}catch(Exception e){runOnUiThread(()->toast("Nieprawidłowy plik WireGuard lub tunel jest aktywny."));}finally{vpn.busy=false;}});}
  else if(request==PICK_LIST){new Thread(()->{try(InputStream in=getContentResolver().openInputStream(uri)){byte[] b=readLimit(in,4*1024*1024);Set<String> parsed=Filter.parse(new String(b,StandardCharsets.UTF_8));if(parsed.isEmpty())throw new IOException();try(FileOutputStream out=new FileOutputStream(new File(getFilesDir(),"custom.txt"))){out.write(String.join("\n",parsed).getBytes(StandardCharsets.UTF_8));}loadRules();runOnUiThread(()->{updateLabels();toast("Zaimportowano "+parsed.size()+" domen.");});}catch(Exception e){runOnUiThread(()->toast("Import nieudany. Użyj listy domen lub hosts do 4 MB."));}}).start();}
 }
 @Override public void onBackPressed(){if(fullscreen.active()){fullscreen.close();return;}if(!home&&web.canGoBack())web.goBack();else if(!home)showHome();else if(backgroundArmed)moveTaskToBack(true);else super.onBackPressed();}
 @Override protected void onResume(){super.onResume();activityVisible=true;if(fullscreen!=null&&fullscreen.activeFor(web))fullscreen.immersive();}
 @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);if(focused&&fullscreen!=null&&fullscreen.activeFor(web))fullscreen.immersive();}
 @Override protected void onStop(){activityVisible=false;revokePlayerWindow();if(playerPopupDialog!=null)playerPopupDialog.dismiss();if(!backgroundArmed&&!isInPictureInPictureMode())playerCommand("pause");super.onStop();}
 @Override protected void onDestroy(){revokePlayerWindow();if(playerPopupDialog!=null)playerPopupDialog.dismiss();if(fullscreen!=null)fullscreen.close();endBackground(true);BackgroundPlaybackService.detach(this);ui.removeCallbacks(stats);invalidateMedia();mediaWorker.shutdownNow();dislikeWorker.shutdownNow();stopHostRequest();hostWorker.shutdownNow();if(web!=null){web.setRetainPlayback(false);web.stopLoading();web.destroy();}super.onDestroy();}
}
