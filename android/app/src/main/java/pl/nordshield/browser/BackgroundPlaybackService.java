package pl.nordshield.browser;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.*;
import java.lang.ref.WeakReference;

/** Only retains a user-started, live WebView playback session. No media URLs or credentials leave the WebView. */
public final class BackgroundPlaybackService extends Service {
 static final String START="pl.nordshield.media.START", PLAY="pl.nordshield.media.PLAY", PAUSE="pl.nordshield.media.PAUSE", STOP="pl.nordshield.media.STOP";
 static final String CHANNEL="nordshield_playback"; static final int NOTICE=173;
 private static WeakReference<MainActivity> owner=new WeakReference<>(null);
 private static WeakReference<BackgroundPlaybackService> instance=new WeakReference<>(null);
 private MediaSession session;
 private boolean promoted=false, playing=true;
 private long pausedAt=0,lastWakeRenewal=0,lastPosition=-1;
 private PowerManager.WakeLock playbackWake;
 private void acquireOrRenewWake(){
  if(playbackWake==null)return;
  long now=SystemClock.elapsedRealtime();
  if(!playbackWake.isHeld()||now-lastWakeRenewal>30000){
   playbackWake.acquire(120000L);lastWakeRenewal=now;
  }
 }
 private void releaseWake(){
  if(playbackWake!=null&&playbackWake.isHeld())playbackWake.release();
  lastWakeRenewal=0;
 }
 static void attach(MainActivity a){owner=new WeakReference<>(a);}
 static void detach(MainActivity a){if(owner.get()==a)owner.clear();}
 static void report(boolean playing,long position){BackgroundPlaybackService svc=instance.get();if(svc!=null&&svc.promoted)svc.update(playing,position);}
 @Override public IBinder onBind(Intent intent){return null;}
 @Override public void onCreate(){
  super.onCreate();instance=new WeakReference<>(this);
  NotificationManager nm=getSystemService(NotificationManager.class);
  nm.createNotificationChannel(new NotificationChannel(CHANNEL,"Odtwarzanie NordShield",NotificationManager.IMPORTANCE_LOW));
  PowerManager power=getSystemService(PowerManager.class);
  if(power!=null){playbackWake=power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"NordShield:ActiveMedia");playbackWake.setReferenceCounted(false);}
  session=new MediaSession(this,"NordShieldPlayback");
  session.setMetadata(new MediaMetadata.Builder().putString(MediaMetadata.METADATA_KEY_TITLE,"Multimedia NordShield").build());
  session.setCallback(new MediaSession.Callback(){
   @Override public void onPlay(){dispatch(PLAY);}
   @Override public void onPause(){dispatch(PAUSE);}
   @Override public void onStop(){dispatch(STOP);}
  });
  session.setSessionActivity(openApp());
 }
 private PendingIntent openApp(){
  Intent i=new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP);
  return PendingIntent.getActivity(this,0,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 private PendingIntent action(String action,int request){
  return PendingIntent.getService(this,request,new Intent(this,BackgroundPlaybackService.class).setAction(action),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 private Notification notice(){
  String state=playing?"Odtwarzanie w tle":"Wstrzymano";
  return new Notification.Builder(this,CHANNEL).setSmallIcon(android.R.drawable.ic_media_play).setContentTitle("NordShield — "+state)
    .setContentText("Sterowanie otwartym odtwarzaczem").setContentIntent(openApp()).setOngoing(playing).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE)
    .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_play,"Odtwórz",action(PLAY,1)).build())
    .addAction(new Notification.Action.Builder(android.R.drawable.ic_media_pause,"Pauza",action(PAUSE,2)).build())
    .addAction(new Notification.Action.Builder(android.R.drawable.ic_menu_close_clear_cancel,"Zakończ",action(STOP,3)).build())
    .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0,1,2)).build();
 }
 private void playbackState(boolean p,long position){
  session.setPlaybackState(new PlaybackState.Builder().setActions(PlaybackState.ACTION_PLAY|PlaybackState.ACTION_PAUSE|PlaybackState.ACTION_PLAY_PAUSE|PlaybackState.ACTION_STOP)
    .setState(p?PlaybackState.STATE_PLAYING:PlaybackState.STATE_PAUSED,Math.max(0,position),p?1f:0f).build());
 }
 private void update(boolean p,long position){
  boolean changed=p!=playing;
  playing=p;
  if(p){pausedAt=0;if(position>lastPosition)acquireOrRenewWake();}
  else {releaseWake();if(pausedAt==0)pausedAt=SystemClock.elapsedRealtime();}
  lastPosition=position;
  playbackState(p,position);
  if(changed)getSystemService(NotificationManager.class).notify(NOTICE,notice());
  if(!p&&pausedAt!=0&&SystemClock.elapsedRealtime()-pausedAt>10*60*1000L)dispatch(STOP);
 }
 private void dispatch(String action){
  MainActivity a=owner.get();
  if(a==null||a.isFinishing()||a.isDestroyed()){stopSelf();return;}
  if(STOP.equals(action)){a.endBackground(true);stopSelf();}
  else if(PAUSE.equals(action)){releaseWake();a.playerCommand("pause");}
  else if(PLAY.equals(action)){acquireOrRenewWake();a.playerCommand("play");}
 }
 @Override public int onStartCommand(Intent intent,int flags,int startId){
  String action=intent==null?null:intent.getAction();
  MainActivity a=owner.get();
  if(START.equals(action)){
   if(a==null||a.isDestroyed()||!a.backgroundArmed){stopSelf();return START_NOT_STICKY;}
   try{
    playing=true;session.setActive(true);playbackState(true,0);
    startForeground(NOTICE,notice(),ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);promoted=true;acquireOrRenewWake();a.playbackServiceReady();
   }catch(RuntimeException e){a.endBackground(true);stopSelf();}
  }else if(promoted&&(PLAY.equals(action)||PAUSE.equals(action)||STOP.equals(action)))dispatch(action);
  else stopSelf();
  return START_NOT_STICKY;
 }
 @Override public void onTaskRemoved(Intent rootIntent){dispatch(STOP);super.onTaskRemoved(rootIntent);}
 @Override public void onDestroy(){
  instance.clear();releaseWake();
  if(session!=null){session.setActive(false);session.release();}
  if(promoted)stopForeground(STOP_FOREGROUND_REMOVE);
  MainActivity a=owner.get();
  if(a!=null&&!a.isDestroyed())a.playbackServiceEnded();
  super.onDestroy();
 }
}
