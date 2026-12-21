package pl.nordshield.browser;
import java.net.*;
final class NativeHttp {
 static boolean supported(String mode,String endpoint){
  return "system".equals(mode)||"direct".equals(mode)||("proxy".equals(mode)&&endpoint!=null&&endpoint.toLowerCase(java.util.Locale.ROOT).startsWith("http://")&&Filter.validProxy(endpoint));
 }
 static HttpURLConnection open(URL url,String mode,String endpoint)throws Exception{
  if(!supported(mode,endpoint))throw new IllegalStateException("Proxy incompatible with native HTTP");
  HttpURLConnection c;
  if("direct".equals(mode))c=(HttpURLConnection)url.openConnection(Proxy.NO_PROXY);
  else if("proxy".equals(mode)){
   URI p=new URI(endpoint);Proxy proxy=new Proxy(Proxy.Type.HTTP,InetSocketAddress.createUnresolved(p.getHost(),p.getPort()));c=(HttpURLConnection)url.openConnection(proxy);
  }else c=(HttpURLConnection)url.openConnection();
  c.setInstanceFollowRedirects(false);c.setUseCaches(false);return c;
 }
}
