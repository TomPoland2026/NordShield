package pl.nordshield.browser;
import java.util.*;
import java.util.regex.Pattern;
final class Filter {
 static final Pattern HOST=Pattern.compile("^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$");
 static Set<String> parse(String text){
  Set<String> out=new HashSet<>();
  for(String raw:text.split("\\r?\\n")){
   String row=raw.split("#",2)[0].trim();
   if(row.isEmpty())continue;
   for(String word:row.split("\\s+")){
    String h=word.toLowerCase(Locale.ROOT).replaceFirst("^\\*\\.","").replaceFirst("\\.$","");
    if(h.length()<=253&&HOST.matcher(h).matches()&&!h.matches("[0-9.]+"))out.add(h);
   }
  }return Collections.unmodifiableSet(out);
 }
 static boolean matches(String host,Set<String> rules){
  if(host==null)return false;
  String h=host.toLowerCase(Locale.ROOT).replaceFirst("\\.$","");
  while(!h.isEmpty()){
   if(rules.contains(h))return true;
   int dot=h.indexOf('.');if(dot<0)return false;h=h.substring(dot+1);
  }return false;
 }
 static boolean validProxy(String text){
  java.util.regex.Matcher m=Pattern.compile("^(?i)(http|https|socks5)://([a-z0-9.-]+|\\[[0-9a-f:]+\\]):(\\d{1,5})$").matcher(text);
  return m.matches()&&Integer.parseInt(m.group(3))>0&&Integer.parseInt(m.group(3))<=65535;
 }
}
