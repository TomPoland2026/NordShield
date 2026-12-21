package pl.nordshield.browser;

import android.app.Activity;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.Window;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.WebChromeClient;
import android.webkit.WebView;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import java.util.ArrayList;

/** Owns exactly one fullscreen presentation, attached to the window of the requesting WebView.
 * Native custom views and expanded-page fallback share the same exit/restore path.
 */
final class VideoFullscreen {
 private final Activity activity;
 private WebView owner;
 private Window window;
 private FrameLayout host, layer;
 private LinearLayout normal;
 private View content, custom, exit;
 private WebChromeClient.CustomViewCallback callback;
 private final ArrayList<View> hidden=new ArrayList<>();
 private int normalVisibility, oldOrientation, oldCutout, oldUi, oldBehavior;
 private boolean oldFullscreenFlag, statusVisible, navigationVisible;
 private Runnable restorePage;
 VideoFullscreen(Activity activity){this.activity=activity;}
 boolean active(){return owner!=null;}
 boolean activeFor(WebView source){return owner==source&&source!=null;}
 boolean nativeFor(WebView source){return activeFor(source)&&custom!=null;}

 private void begin(WebView source,Window w,FrameLayout frame,LinearLayout layout,View page){
  owner=source;window=w;host=frame;normal=layout;content=page;
  normalVisibility=normal.getVisibility();
  oldOrientation=activity.getRequestedOrientation();
  oldCutout=w.getAttributes().layoutInDisplayCutoutMode;
  oldFullscreenFlag=(w.getAttributes().flags&WindowManager.LayoutParams.FLAG_FULLSCREEN)!=0;
  oldUi=w.getDecorView().getSystemUiVisibility();
  WindowInsets insets=w.getDecorView().getRootWindowInsets();
  statusVisible=insets==null||insets.isVisible(WindowInsets.Type.statusBars());
  navigationVisible=insets==null||insets.isVisible(WindowInsets.Type.navigationBars());
  WindowInsetsController controller=w.getInsetsController();
  oldBehavior=controller==null?WindowInsetsController.BEHAVIOR_DEFAULT:controller.getSystemBarsBehavior();
  // Both of our windows normally fit system insets. Only this explicitly entered mode is edge-to-edge.
  w.setDecorFitsSystemWindows(false);
  WindowManager.LayoutParams attrs=w.getAttributes();
  attrs.layoutInDisplayCutoutMode=WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
  w.setAttributes(attrs);
  immersive();
  if(!activity.isInMultiWindowMode()&&!activity.isInPictureInPictureMode()){
   try{activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);}catch(RuntimeException ignored){}
  }
 }
 void immersive(){
  if(window==null)return;
  WindowInsetsController controller=window.getInsetsController();
  if(controller!=null){
   controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
   controller.hide(WindowInsets.Type.systemBars());
  }else{
   window.addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
   window.getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY|View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN|View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
  }
 }
 boolean expand(WebView source,Window w,FrameLayout frame,LinearLayout layout,View page,Runnable restore){
  if(active()||source==null||w==null||!frame.isAttachedToWindow())return false;
  begin(source,w,frame,layout,page);restorePage=restore;
  for(int i=0;i<normal.getChildCount();i++){
   View v=normal.getChildAt(i);
   if(v!=content&&v.getVisibility()==View.VISIBLE){hidden.add(v);v.setVisibility(View.GONE);}
  }
  Button b=new Button(activity);b.setText("⤡");b.setAllCaps(false);b.setContentDescription("Zakończ pełny ekran");b.setOnClickListener(v->close());
  int size=(int)(48*activity.getResources().getDisplayMetrics().density+.5f);
  FrameLayout.LayoutParams lp=new FrameLayout.LayoutParams(size,size,Gravity.TOP|Gravity.END);
  host.addView(b,lp);exit=b;return true;
 }
 boolean showNative(WebView source,Window w,FrameLayout frame,LinearLayout layout,View page,View view,WebChromeClient.CustomViewCallback cb){
  if(source==null||w==null||view==null||!frame.isAttachedToWindow()||view.getParent()!=null||(active()&&(!activeFor(source)||custom!=null))){
   if(cb!=null)cb.onCustomViewHidden();return false;
  }
  if(!active())begin(source,w,frame,layout,page);
  else clearExpanded(); // a site can promote the expanded page into native fullscreen
  custom=view;callback=cb;
  layer=new FrameLayout(activity);layer.setBackgroundColor(Color.BLACK);
  layer.addView(custom,new FrameLayout.LayoutParams(-1,-1,Gravity.CENTER));
  host.addView(layer,new FrameLayout.LayoutParams(-1,-1));
  normal.setVisibility(View.INVISIBLE);
  layer.bringToFront();layer.requestFocus();immersive();
  return true;
 }
 private void clearExpanded(){
  if(exit!=null){host.removeView(exit);exit=null;}
  for(View view:hidden)view.setVisibility(View.VISIBLE);
  hidden.clear();
  Runnable restore=restorePage;restorePage=null;
  if(restore!=null)restore.run();
 }
 void hideNative(WebView source){if(nativeFor(source))close();}
 void closeFor(WebView source){if(activeFor(source))close();}
 void close(){
  if(!active())return;
  WebChromeClient.CustomViewCallback cb=callback;callback=null;
  if(layer!=null){if(custom!=null)layer.removeView(custom);host.removeView(layer);layer=null;}
  custom=null;
  clearExpanded();normal.setVisibility(normalVisibility);
  Window w=window;
  // Clear ownership before callbacks, which can synchronously re-enter the ChromeClient.
  owner=null;window=null;host=null;normal=null;content=null;
  w.setDecorFitsSystemWindows(true);
  WindowManager.LayoutParams attrs=w.getAttributes();attrs.layoutInDisplayCutoutMode=oldCutout;w.setAttributes(attrs);
  if(!oldFullscreenFlag)w.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
  w.getDecorView().setSystemUiVisibility(oldUi);
  WindowInsetsController controller=w.getInsetsController();
  if(controller!=null){
   controller.setSystemBarsBehavior(oldBehavior);
   if(statusVisible)controller.show(WindowInsets.Type.statusBars());else controller.hide(WindowInsets.Type.statusBars());
   if(navigationVisible)controller.show(WindowInsets.Type.navigationBars());else controller.hide(WindowInsets.Type.navigationBars());
  }
  try{activity.setRequestedOrientation(oldOrientation);}catch(RuntimeException ignored){}
  if(cb!=null)cb.onCustomViewHidden();
 }
}
