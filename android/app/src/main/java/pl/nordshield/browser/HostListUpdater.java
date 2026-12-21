package pl.nordshield.browser;
import android.util.AtomicFile;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

final class HostListUpdater {
 static final int MAX=8*1024*1024;
 static final long HOUR=3600000;
 static final String SOURCE="https://raw.githubusercontent.com/StevenBlack/hosts/master/hosts";
 volatile HttpURLConnection active;
 void cancel(){HttpURLConnection c=active;if(c!=null)c.disconnect();}
 static Set<String> parse(byte[] bytes,int min)throws IOException{
  if(bytes.length>MAX)throw new IOException("Oversized hosts");
  Set<String> result=new HashSet<>();
  try(BufferedReader br=new BufferedReader(new InputStreamReader(new ByteArrayInputStream(bytes),StandardCharsets.UTF_8))){
   String line;while((line=br.readLine())!=null){
    line=line.trim();if(!line.startsWith("0.0.0.0 ")&&!line.startsWith("0.0.0.0\t")&&!line.startsWith("127.0.0.1 ")&&!line.startsWith("127.0.0.1\t"))continue;
    int j=0;while(j<line.length()&&!Character.isWhitespace(line.charAt(j)))j++;
    while(j<line.length()&&Character.isWhitespace(line.charAt(j)))j++;int end=j;while(end<line.length()&&!Character.isWhitespace(line.charAt(end))&&line.charAt(end)!='#')end++;
    String h=line.substring(j,end).toLowerCase(Locale.ROOT);if(h.endsWith("."))h=h.substring(0,h.length()-1);
    if(h.length()<=253&&Filter.HOST.matcher(h).matches()&&!h.matches("[0-9.]+")&&!h.equals("localhost.localdomain")&&!h.endsWith(".local")&&!h.endsWith(".localhost"))result.add(h);
   }
  }if(result.size()<min)throw new IOException("Incomplete hosts");return Collections.unmodifiableSet(result);
 }
 static class Download{final byte[] bytes;final Set<String> domains;Download(byte[] b,Set<String> d){bytes=b;domains=d;}}
 Download download(String mode,String endpoint)throws Exception{
  HttpURLConnection c=null;try{c=NativeHttp.open(new URL(SOURCE),mode,endpoint);active=c;c.setConnectTimeout(10000);c.setReadTimeout(18000);c.setRequestProperty("Accept","text/plain");c.setRequestProperty("User-Agent","NordShield/1.1");
   if(c.getResponseCode()!=200)throw new IOException("HTTP error");
   try(InputStream in=c.getInputStream()){byte[] raw=MainActivity.readLimit(in,MAX);return new Download(raw,parse(raw,1000));}
  }finally{if(c!=null)c.disconnect();if(active==c)active=null;}
 }
 static void persist(File path,byte[] bytes)throws IOException{
  AtomicFile file=new AtomicFile(path);FileOutputStream stream=file.startWrite();
  try{stream.write(bytes);file.finishWrite(stream);}catch(IOException e){file.failWrite(stream);throw e;}
 }
 static byte[] readSaved(File path)throws IOException{try(InputStream in=new AtomicFile(path).openRead()){return MainActivity.readLimit(in,MAX);}}
}
