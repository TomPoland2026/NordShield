const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');const os=require('node:os');const path=require('node:path');
const {parseExtended,downloadHosts,persistHosts,HOUR,URL}=require('../list-updater');
test('Odrzuca uszkodzoną listę i nie blokuje nazw lokalnych',()=>{
 assert.throws(()=>parseExtended('<html>error</html>'));
 const d=parseExtended('127.0.0.1 localhost.localdomain\n0.0.0.0 ad.example\n0.0.0.0 tracker.example\n127.0.0.1 test.local\n0.0.0.0 0.0.0.0',2);
 assert.deepEqual([...d],['ad.example','tracker.example']);
 assert.equal(HOUR,3600000);
});
test('Pobieranie weryfikuje zawartość i używa jednego stałego URL',async()=>{
 const raw=Array.from({length:1100},(_,i)=>'0.0.0.0 ad'+i+'.example').join('\n');
 const result=await downloadHosts(async(u,o)=>{assert.equal(u,URL);assert.equal(o.credentials,'omit');assert.equal(o.redirect,'error');return new Response(raw,{status:200})});
 assert.equal(result.domains.size,1100);
 await assert.rejects(()=>downloadHosts(async()=>new Response('error',{status:200})));
 await assert.rejects(()=>downloadHosts(async()=>new Response('error',{status:500})));
});
test('Zapis zweryfikowanej listy przez zamianę pliku',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ns-list-'));try{const p=path.join(dir,'hosts');fs.writeFileSync(p,'old');persistHosts(p,'new');assert.equal(fs.readFileSync(p,'utf8'),'new');assert(!fs.existsSync(p+'.tmp'));}finally{fs.rmSync(dir,{recursive:true,force:true})}
});
test('Wbudowana kopia działa offline i zawiera dużą listę',()=>{const d=parseExtended(fs.readFileSync(path.join(__dirname,'../extended-hosts.txt'),'utf8'));assert(d.size>80000)});
