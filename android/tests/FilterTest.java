package pl.nordshield.browser;
public class FilterTest {
 public static void main(String[] args) {
  var d=Filter.parse("0.0.0.0 ads.test # comment\n*.tracker.test\nADS.TEST\n# skip\n127.0.0.1 localhost\nbad!");
  if(d.size()!=2 || !Filter.matches("a.ads.test",d) || Filter.matches("badads.test",d) || Filter.matches("ads.test.example.com",d)) throw new AssertionError("Domain matching");
  if(!Filter.validProxy("socks5://127.0.0.1:1080") || Filter.validProxy("http://x:65536") || Filter.validProxy("http://x:80;direct://")) throw new AssertionError("Proxy validation");
  System.out.println("Android Filter: all tests passed");
 }
}
