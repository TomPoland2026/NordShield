package pl.nordshield.browser;
import java.util.*;
public class SiteCompatibilityTest {
 static int count=0;
 static void expect(boolean v){count++;if(!v)throw new AssertionError("case "+count);}
 public static void main(String[] args){
  Set<String> sites=SiteCompatibility.DEFAULT_SITES;
  Set<String> base=Set.of("ads.example"),custom=Set.of("blocked.example");
  for(String site:sites){
   for(String url:List.of("https://"+site,"https://www."+site+"/video"))expect(site.equals(SiteCompatibility.profileFor(url,sites)));
   for(String url:List.of("http://"+site,"https://"+site+".evil.example","https://foo"+site,"https://"+site+"@evil.example","https://login@"+site,"file:///test","about:blank",""))expect(SiteCompatibility.profileFor(url,sites).isEmpty());
  }
  expect(SiteCompatibility.profileFor("https://ekino.ws",Set.of()).isEmpty());
  expect(SiteCompatibility.compatibleRequest("https://vider.info","https://player.example",sites,base,custom));
  for(String url:List.of("https://ads.example/banner","https://sub.ads.example","https://blocked.example","https://sub.blocked.example","http://player.example","file:///tmp","https://x@player.example"))expect(!SiteCompatibility.compatibleRequest("https://ekino.ws",url,sites,base,custom));
  for(String top:List.of("https://other.example","https://ekino.ws.evil.example","http://ekino.ws",""))expect(!SiteCompatibility.compatibleRequest(top,"https://player.example",sites,base,custom));
  expect(!SiteCompatibility.compatibleRequest("https://ekino.ws","https://player.example",Set.of(),base,custom));
  System.out.println("Site compatibility: "+count+" checks passed.");
 }
}
