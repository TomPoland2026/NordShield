package pl.nordshield.browser;
public final class PlaybackRetentionPolicyTest {
 public static void main(String[] args) {
  int n=0;
  for(boolean enabled:new boolean[]{false,true})for(boolean attached:new boolean[]{false,true})for(boolean viewVisible:new boolean[]{false,true})for(boolean windowVisible:new boolean[]{false,true}){
   boolean expected=enabled&&attached&&viewVisible&&!windowVisible;
   if(PlaybackRetentionPolicy.deferWindowHide(enabled,attached,viewVisible,windowVisible)!=expected)throw new AssertionError();
   n++;
  }
  System.out.println("OK — "+n+" kombinacji cyklu życia");
 }
}
