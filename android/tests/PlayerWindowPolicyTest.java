package pl.nordshield.browser;
import java.util.*;
public class PlayerWindowPolicyTest {
 static int count=0;
 static void expect(boolean v){count++;if(!v)throw new AssertionError("case "+count);}
 public static void main(String[] args){
  Set<String> sites=SiteCompatibility.DEFAULT_SITES;
  String top="https://ekino.ws/movie";long now=1000,expires=now+PlayerWindowPolicy.TTL;
  expect(PlayerWindowPolicy.canOpenOnce(top,expires,top,sites,true,now));
  expect(!PlayerWindowPolicy.canOpenOnce(top,expires,top,sites,false,now));
  expect(!PlayerWindowPolicy.canOpenOnce(top,expires,top,sites,true,expires));
  expect(!PlayerWindowPolicy.canOpenOnce("",expires,top,sites,true,now));
  expect(!PlayerWindowPolicy.canOpenOnce(top,expires,"https://ekino.ws/other",sites,true,now));
  expect(!PlayerWindowPolicy.canOpenOnce(top,expires,top,Set.of(),true,now));
  expect(!PlayerWindowPolicy.canOpenOnce("https://fake.example",expires,"https://fake.example",sites,true,now));
  for(String url:List.of("about:blank","https://player.example/film"))expect(PlayerWindowPolicy.eligibleUrl(url));
  for(String url:List.of("http://example.org","file:///c:/secret","javascript:alert(1)","data:text/html,test","https://x@evil.example","about:config",""))expect(!PlayerWindowPolicy.eligibleUrl(url));
  System.out.println("Player window policy: "+count+" checks passed.");
 }
}
