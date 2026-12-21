package pl.nordshield.browser;
import java.util.Set;
final class PlayerWindowPolicy {
 static final long TTL=20000;
 static boolean canOpenOnce(String grantedFrom,long expires,String top,Set<String> sites,boolean foreground,long now){
  return foreground&&now<expires&&top!=null&&top.equals(grantedFrom)&&!SiteCompatibility.profileFor(top,sites).isEmpty();
 }
 static boolean eligibleUrl(String url){return "about:blank".equals(url)||!SiteCompatibility.httpsHost(url).isEmpty();}
}
