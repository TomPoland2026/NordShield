package pl.nordshield.browser;
import java.net.URI;
import java.util.*;
final class SiteCompatibility {
 static String httpsHost(String url){
  try{URI u=URI.create(url);return "https".equalsIgnoreCase(u.getScheme())&&u.getUserInfo()==null&&u.getHost()!=null?u.getHost().toLowerCase(Locale.ROOT).replaceFirst("\\.$",""):"";}catch(Exception e){return "";}
 }
 static Set<String> normalizeSites(Collection<String> raw){
  Set<String> result=new LinkedHashSet<>();if(raw==null)return Collections.unmodifiableSet(result);
  for(String value:raw){
   if(value==null)continue;String host=value.toLowerCase(Locale.ROOT).replaceFirst("\\.$","");
   if(host.length()<=253&&Filter.HOST.matcher(host).matches()&&!host.matches("[0-9.]+"))result.add(host);
   if(result.size()>=256)break;
  }return Collections.unmodifiableSet(result);
 }
 static String profileHost(String url){String host=httpsHost(url);return normalizeSites(Collections.singleton(host)).contains(host)?host:"";}
 static String profileFor(String url,Set<String> sites){
  String host=httpsHost(url);if(host.isEmpty())return "";
  for(String site:sites)if(Filter.matches(host,Collections.singleton(site)))return site;
  return "";
 }
 static Set<String> setProfile(Set<String> sites,String url,boolean enabled){
  String host=profileHost(url);Set<String> next=new LinkedHashSet<>(normalizeSites(sites));
  if(!host.isEmpty()){
   if(enabled){if(profileFor(url,next).isEmpty())next.add(host);}
   else next.removeIf(site->Filter.matches(host,Collections.singleton(site)));
  }return normalizeSites(next);
 }
 static boolean compatibleRequest(String topUrl,String url,Set<String> sites,Set<String> base,Set<String> custom){
  String host=httpsHost(url);
  return !host.isEmpty()&&!profileFor(topUrl,sites).isEmpty()&&!Filter.matches(host,base)&&!Filter.matches(host,custom);
 }
}
