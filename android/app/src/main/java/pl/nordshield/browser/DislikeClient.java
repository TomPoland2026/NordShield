package pl.nordshield.browser;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

final class DislikeClient {
 static final int MAX=64*1024;
 static final String ENDPOINT="https://returnyoutubedislikeapi.com/votes?videoId=";
 private static class Entry{final JSONObject value;final long expires;Entry(JSONObject v,long t){value=v;expires=t;}}
 final LinkedHashMap<String,Entry> cache=new LinkedHashMap<>();
 final ArrayDeque<Long> requests=new ArrayDeque<>();
 volatile HttpURLConnection active;
 long backoff=0;
 void cancel(){HttpURLConnection c=active;if(c!=null)c.disconnect();}
 synchronized void clear(){cache.clear();}
 static JSONObject normalize(JSONObject obj,String id){
  if(obj==null||!SponsorClient.validId(id)||!id.equals(obj.optString("id"))||obj.optBoolean("deleted",false))return null;
  Object val=obj.opt("dislikes");if(!(val instanceof Number))return null;
  double n=((Number)val).doubleValue();if(!Double.isFinite(n)||n<0||n>9007199254740991d||Math.floor(n)!=n)return null;
  try{return new JSONObject().put("dislikes",(long)n);}catch(JSONException e){return null;}
 }
 JSONObject get(String id,String mode,String endpoint){
  if(!SponsorClient.validId(id)||!NativeHttp.supported(mode,endpoint))return null;
  long now=System.currentTimeMillis();
  synchronized(this){
   Entry cached=cache.get(id);if(cached!=null&&cached.expires>now)return cached.value;
   while(!requests.isEmpty()&&now-requests.peekFirst()>=86400000L)requests.removeFirst();
   int recent=0;for(long t:requests)if(now-t<60000)recent++;
   if(now<backoff||recent>=25||requests.size()>=1000)return null;
   requests.addLast(now);
  }
  JSONObject result=null;long ttl=1800000;HttpURLConnection c=null;
  try{
   c=NativeHttp.open(new URL(ENDPOINT+id),mode,endpoint);active=c;
   c.setConnectTimeout(6000);c.setReadTimeout(7000);
   c.setRequestProperty("Accept","application/json");c.setRequestProperty("User-Agent","NordShield/1.2");
   int code=c.getResponseCode();
   if(code==200)try(InputStream in=c.getInputStream()){
    byte[] b=MainActivity.readLimit(in,MAX);result=normalize(new JSONObject(new String(b,StandardCharsets.UTF_8)),id);if(result==null)ttl=300000;
   }else if(code==429){synchronized(this){backoff=System.currentTimeMillis()+600000;}ttl=600000;}
   else ttl=code==404?600000:120000;
  }catch(Exception e){ttl=120000;}finally{if(c!=null)c.disconnect();if(active==c)active=null;}
  synchronized(this){if(cache.size()>=256)cache.remove(cache.keySet().iterator().next());cache.put(id,new Entry(result,System.currentTimeMillis()+ttl));}return result;
 }
}
