package pl.nordshield.browser;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
public class HostListTest {
 public static void main(String[] args)throws Exception {
  var d=HostListUpdater.parse("0.0.0.0 ad.example\n127.0.0.1 localhost.localdomain\n0.0.0.0 tracker.example\n".getBytes(StandardCharsets.UTF_8),2);
  if(d.size()!=2||!d.contains("ad.example")||d.contains("localhost.localdomain"))throw new AssertionError("Hosts list parse");
  try{HostListUpdater.parse("<html>error</html>".getBytes(StandardCharsets.UTF_8),1000);throw new AssertionError("Invalid response accepted");}catch(java.io.IOException expected){}
  var actual=HostListUpdater.parse(Files.readAllBytes(Path.of(args[0])),1000);
  if(actual.size()<80000||Filter.matches("www.youtube.com",actual)||Filter.matches("sponsor.ajay.app",actual))throw new AssertionError("Invalid extended list");
  System.out.println("Android extended domain entries: "+actual.size()+" — tests passed");
 }
}
