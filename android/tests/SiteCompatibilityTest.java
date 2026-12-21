package pl.nordshield.browser;
import java.util.*;
public class SiteCompatibilityTest {
 static int count=0;
 static void expect(boolean v){count++;if(!v)throw new AssertionError("case "+count);}
 public static void main(String[] args){
  Set<String> sites=Set.of("media.example","video.example");
  Set<String> base=Set.of("ads.example"),custom=Set.of("blocked.example");
  for(String site:sites){
   for(String url:List.of("https://"+site,"https://www."+site+"/video"))expect(site.equals(SiteCompatibility.profileFor(url,sites)));
   for(String url:List.of("http://"+site,"https://"+site+".evil.example","https://foo"+site,"https://"+site+"@evil.example","https://login@"+site,"file:///test","about:blank",""))expect(SiteCompatibility.profileFor(url,sites).isEmpty());
  }
  expect(SiteCompatibility.profileFor("https://media.example",Set.of()).isEmpty());
  expect(SiteCompatibility.compatibleRequest("https://video.example","https://player.example",sites,base,custom));
  for(String url:List.of("https://ads.example/banner","https://sub.ads.example","https://blocked.example","https://sub.blocked.example","http://player.example","file:///tmp","https://x@player.example"))expect(!SiteCompatibility.compatibleRequest("https://media.example",url,sites,base,custom));
  for(String top:List.of("https://other.example","https://media.example.evil.example","http://media.example",""))expect(!SiteCompatibility.compatibleRequest(top,"https://player.example",sites,base,custom));
  expect(!SiteCompatibility.compatibleRequest("https://media.example","https://player.example",Set.of(),base,custom));
  expect(SiteCompatibility.normalizeSites(null).isEmpty());
  expect(SiteCompatibility.normalizeSites(List.of("MEDIA.EXAMPLE.","media.example","bad host","*.evil.example","https://bad.example","127.0.0.1","com")).equals(Set.of("media.example")));
  expect(SiteCompatibility.profileHost("https://www.film.example/watch").equals("www.film.example"));
  expect(SiteCompatibility.profileHost("http://www.film.example/watch").isEmpty());
  expect(SiteCompatibility.setProfile(Set.of(),"https://film.example/watch",true).equals(Set.of("film.example")));
  expect(SiteCompatibility.setProfile(Set.of("film.example"),"https://sub.film.example/watch",true).equals(Set.of("film.example")));
  expect(SiteCompatibility.setProfile(Set.of("film.example","other.example"),"https://sub.film.example",false).equals(Set.of("other.example")));
  expect(SiteCompatibility.setProfile(Set.of("film.example"),"http://other.example",true).equals(Set.of("film.example")));
  System.out.println("Site compatibility: "+count+" checks passed.");
 }
}
