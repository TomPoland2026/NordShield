package pl.nordshield.browser;

/** Retain a live renderer only while the user has explicitly armed audio/video playback.
 * Explicitly hidden or detached views must follow the normal lifecycle. */
final class PlaybackRetentionPolicy {
 private PlaybackRetentionPolicy(){}
 static boolean deferWindowHide(boolean enabled, boolean attached, boolean viewVisible, boolean windowVisible){
  return enabled&&attached&&viewVisible&&!windowVisible;
 }
}
