package pl.nordshield.browser;
import java.util.*;
public class PlayerWindowPolicyTest {
 static int count=0;
 static void expect(boolean v){count++;if(!v)throw new AssertionError("case "+count);}
 public static void main(String[] args){
  String top="https://media.example/movie";long now=1000,expires=now+PlayerWindowPolicy.TTL;
  expect(PlayerWindowPolicy.canOpenOnce(top,expires,top,true,now));
  expect(!PlayerWindowPolicy.canOpenOnce(top,expires,top,false,now));
  expect(!PlayerWindowPolicy.canOpenOnce(top,expires,top,true,expires));
  expect(!PlayerWindowPolicy.canOpenOnce("",expires,top,true,now));
  expect(!PlayerWindowPolicy.canOpenOnce(top,expires,"https://media.example/other",true,now));
  expect(PlayerWindowPolicy.canOpenOnce("https://other.example",expires,"https://other.example",true,now));
  expect(!PlayerWindowPolicy.canOpenOnce("http://other.example",expires,"http://other.example",true,now));
  for(String url:List.of("about:blank","https://player.example/film"))expect(PlayerWindowPolicy.eligibleUrl(url));
  for(String url:List.of("http://example.org","file:///c:/secret","javascript:alert(1)","data:text/html,test","https://x@evil.example","about:config",""))expect(!PlayerWindowPolicy.eligibleUrl(url));
  System.out.println("Player window policy: "+count+" checks passed.");
 }
}
