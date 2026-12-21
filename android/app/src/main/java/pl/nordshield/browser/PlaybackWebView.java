package pl.nordshield.browser;

import android.content.Context;
import android.view.View;
import android.webkit.WebView;

/** Keeps the existing WebView renderer active during user-enabled foreground-service media playback.
 * This is limited to the Activity window visibility callback; no script or stream is transferred,
 * no extra overlay is created, and no document API is overwritten.
 */
final class PlaybackWebView extends WebView {
 private boolean retainPlayback=false, deferred=false;
 private int realWindowVisibility=View.VISIBLE;
 private java.lang.ref.WeakReference<View> deferredAncestor;
 private int deferredAncestorVisibility=View.VISIBLE;
 PlaybackWebView(Context context){super(context);}
 void setRetainPlayback(boolean retain){
  retainPlayback=retain;
  if(!retain&&deferred){deferred=false;super.onWindowVisibilityChanged(realWindowVisibility);}
  if(!retain&&deferredAncestor!=null){View ancestor=deferredAncestor.get();deferredAncestor=null;if(ancestor!=null)super.onVisibilityChanged(ancestor,deferredAncestorVisibility);}
 }
 @Override protected void onWindowVisibilityChanged(int visibility){
  realWindowVisibility=visibility;
  if(PlaybackRetentionPolicy.deferWindowHide(retainPlayback,isAttachedToWindow(),getVisibility()==View.VISIBLE,visibility==View.VISIBLE)){
   deferred=true;
   return;
  }
  deferred=false;
  super.onWindowVisibilityChanged(visibility);
 }
 @Override protected void onVisibilityChanged(View changedView,int visibility){
  // Never ignore an explicit hide of this WebView (for example browser Home).
  if(changedView!=this&&PlaybackRetentionPolicy.deferWindowHide(retainPlayback,isAttachedToWindow(),getVisibility()==View.VISIBLE,visibility==View.VISIBLE)){
   deferredAncestor=new java.lang.ref.WeakReference<>(changedView);deferredAncestorVisibility=visibility;return;
  }
  deferredAncestor=null;super.onVisibilityChanged(changedView,visibility);
 }
 @Override protected void onDetachedFromWindow(){
  setRetainPlayback(false);super.onDetachedFromWindow();
 }
}
