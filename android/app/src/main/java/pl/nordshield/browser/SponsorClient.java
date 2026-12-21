package pl.nordshield.browser;
import android.net.Uri;
import org.json.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;

final class SponsorClient {
 static boolean youtubeHost(String host){return host!=null&&host.toLowerCase(Locale.ROOT).matches("(?:[a-z0-9-]+\\.)*youtube\\.com");}
 static boolean youtubeAd(Uri uri){String p=uri.getPath();return youtubeHost(uri.getHost())&&p!=null&&p.matches("^/(?:pagead(?:/|$)|api/stats/ads(?:/|$)|get_midroll_info(?:/|$)).*");}
 static boolean validId(String id){return id!=null&&id.matches("[A-Za-z0-9_-]{11}");}
 static String videoId(String url){
  try{Uri u=Uri.parse(url);if(!"https".equals(u.getScheme())||!youtubeHost(u.getHost()))return "";
   if("/watch".equals(u.getPath())){String id=u.getQueryParameter("v");return validId(id)?id:"";}
   List<String> parts=u.getPathSegments();return parts.size()==2&&"shorts".equals(parts.get(0))&&validId(parts.get(1))?parts.get(1):"";
  }catch(Exception e){return "";}
 }
 static String endpoint(String id,boolean extra)throws Exception {
  if(!validId(id))throw new IllegalArgumentException("Invalid video id");
  byte[] hash=MessageDigest.getInstance("SHA-256").digest(id.getBytes(StandardCharsets.UTF_8));
  String prefix=String.format(Locale.ROOT,"%02x%02x",hash[0]&255,hash[1]&255);
  String cats=extra?"[\"sponsor\",\"selfpromo\"]":"[\"sponsor\"]";
  return "https://sponsor.ajay.app/api/skipSegments/"+prefix+"?categories="+Uri.encode(cats)+"&actionTypes="+Uri.encode("[\"skip\"]");
 }
 static JSONArray normalize(JSONArray payload,String id,boolean extra){
  JSONArray out=new JSONArray();if(!validId(id)||payload==null)return out;
  for(int i=0;i<payload.length();i++){JSONObject item=payload.optJSONObject(i);if(item==null||!id.equals(item.optString("videoID")))continue;JSONArray segments=item.optJSONArray("segments");if(segments==null)break;
   for(int j=0;j<segments.length()&&j<500&&out.length()<200;j++){JSONObject x=segments.optJSONObject(j);if(x==null)continue;String cat=x.optString("category");if(!"sponsor".equals(cat)&&!(extra&&"selfpromo".equals(cat)))continue;String action=x.optString("actionType","skip");if(!"skip".equals(action))continue;JSONArray pair=x.optJSONArray("segment");if(pair==null||pair.length()!=2||!(pair.opt(0) instanceof Number)||!(pair.opt(1) instanceof Number))continue;double a=pair.optDouble(0,Double.NaN),b=pair.optDouble(1,Double.NaN);if(!Double.isFinite(a)||!Double.isFinite(b)||a<0||b<=a+.15||b>86400)continue;
    try{out.put(new JSONObject().put("start",a).put("end",b).put("category",cat));}catch(JSONException ignored){}
   }break;
  }return out;
 }
 private static class Entry{final JSONArray value;final long expires;Entry(JSONArray v,long t){value=v;expires=t;}}
 final LinkedHashMap<String,Entry> cache=new LinkedHashMap<>();
 volatile HttpURLConnection active;
 void cancel(){HttpURLConnection c=active;if(c!=null)c.disconnect();}
 synchronized void clear(){cache.clear();}
 JSONArray get(String id,boolean extra,String mode,String proxyEndpoint){
  // Native HTTP explicitly uses supported HTTP proxy overrides. Never bypass unsupported proxy modes.
  if(!NativeHttp.supported(mode,proxyEndpoint))return new JSONArray();
  String key=id+":"+extra;long now=System.currentTimeMillis();synchronized(this){Entry old=cache.get(key);if(old!=null&&old.expires>now)return old.value;}
  JSONArray result=new JSONArray();long ttl=600000;HttpURLConnection c=null;
  try{
   URL url=new URL(endpoint(id,extra));
   c=NativeHttp.open(url,mode,proxyEndpoint);active=c;
   c.setConnectTimeout(6000);c.setReadTimeout(7000);c.setInstanceFollowRedirects(false);c.setUseCaches(false);
   c.setRequestProperty("Accept","application/json");c.setRequestProperty("User-Agent","NordShield/1.1");
   int code=c.getResponseCode();
   if(code==200)try(InputStream in=c.getInputStream()){ByteArrayOutputStream buf=new ByteArrayOutputStream();byte[] part=new byte[8192];int n;while((n=in.read(part))!=-1){if(Thread.currentThread().isInterrupted()||buf.size()+n>2097152)throw new IOException("Response limit");buf.write(part,0,n);}result=normalize(new JSONArray(new String(buf.toByteArray(),StandardCharsets.UTF_8)),id,extra);}
   else if(code!=404)ttl=code==429?300000:60000;
  }catch(Exception e){ttl=60000;}finally{if(c!=null)c.disconnect();if(active==c)active=null;}
  synchronized(this){if(cache.size()>=128)cache.remove(cache.keySet().iterator().next());cache.put(key,new Entry(result,System.currentTimeMillis()+ttl));}return result;
 }
}
