package pl.nordshield.browser;
import android.content.Context;
import com.wireguard.android.backend.GoBackend;
import com.wireguard.android.backend.Tunnel;
import com.wireguard.android.backend.Statistics;
import com.wireguard.config.Config;
import java.io.*;
import java.util.concurrent.*;
final class VpnManager {
 private static VpnManager instance;
 final ExecutorService worker=Executors.newSingleThreadExecutor();
 final GoBackend backend;
 final File profile;
 volatile boolean busy=false;
 final Tunnel tunnel=new Tunnel(){
  public String getName(){return "NordShield";}
  public void onStateChange(Tunnel.State state){}
 };
 private VpnManager(Context c){Context app=c.getApplicationContext();backend=new GoBackend(app);profile=new File(app.getFilesDir(),"vpn.conf");}
 static synchronized VpnManager get(Context c){if(instance==null)instance=new VpnManager(c);return instance;}
 boolean up(){return backend.getState(tunnel)==Tunnel.State.UP;}
 boolean hasProfile(){return profile.isFile();}
 void importProfile(byte[] data)throws Exception {
  if(up())throw new IllegalStateException("Najpierw rozłącz tunel.");
  Config config=Config.parse(new ByteArrayInputStream(data));
  if(config.getPeers().isEmpty())throw new IllegalArgumentException("Brak sekcji Peer");
  File tmp=new File(profile.getParentFile(),"vpn.tmp");
  try(FileOutputStream file=new FileOutputStream(tmp)){file.write(data);file.getFD().sync();}
  if(!tmp.renameTo(profile)){tmp.delete();throw new IOException("Nie zapisano profilu");}
 }
 void connect()throws Exception {try(InputStream in=new FileInputStream(profile)){Config cfg=Config.parse(in);backend.setState(tunnel,Tunnel.State.UP,cfg);}}
 void disconnect()throws Exception {backend.setState(tunnel,Tunnel.State.DOWN,null);}
 String status(){
  if(!up())return hasProfile()?"Tunel nieaktywny — profil zapisany":"Nie zaimportowano profilu";
  try{Statistics s=backend.getStatistics(tunnel);return "Tunel aktywny • RX "+s.totalRx()/1024+" KB / TX "+s.totalTx()/1024+" KB (nie potwierdza zmiany IP)";}catch(Exception e){return "Tunel aktywny — handshake niezweryfikowany";}
 }
}
