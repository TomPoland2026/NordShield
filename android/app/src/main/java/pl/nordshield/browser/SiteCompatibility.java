package pl.nordshield.browser;
import java.net.URI;
import java.util.*;
final class SiteCompatibility {
 static final Set<String> DEFAULT_SITES=Set.of("ekino.ws","vider.info");
 static String httpsHost(String url){
  try{URI u=URI.create(url);return "https".equalsIgnoreCase(u.getScheme())&&u.getUserInfo()==null&&u.getHost()!=null?u.getHost():"";}catch(Exception e){return "";}
 }
 static String profileFor(String url,Set<String> sites){
  String host=httpsHost(url);if(host.isEmpty())return "";
  for(String site:sites)if(Filter.matches(host,Collections.singleton(site)))return site;
  return "";
 }
 static boolean compatibleRequest(String topUrl,String url,Set<String> sites,Set<String> base,Set<String> custom){
  String host=httpsHost(url);
  return !host.isEmpty()&&!profileFor(topUrl,sites).isEmpty()&&!Filter.matches(host,base)&&!Filter.matches(host,custom);
 }
}
