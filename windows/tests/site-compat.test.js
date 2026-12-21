'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {normalizeSites,profileFor,profileHost,setProfile,compatibleRequest}=require('../site-compat');
const sites=['media.example','video.example'];
const base=new Set(['ads.example']),custom=new Set(['blocked.example']);
test('Profil zgodności tylko dla zapisanych witryn HTTPS i ich rzeczywistych subdomen',()=>{
 for(const site of sites){
  for(const url of ['https://'+site,'https://www.'+site+'/video'])assert.equal(profileFor(url,sites),site);
  for(const url of ['http://'+site,'https://'+site+'.evil.example','https://foo'+site,'https://'+site+'@evil.example','https://login@'+site,'file:///test','about:blank',''])assert.equal(profileFor(url,sites),'');
 }
 assert.equal(profileFor('https://media.example',[]),'');
});
test('Zgodność osadzonego HTTPS nie pomija listy podstawowej ani własnej i nie działa globalnie',()=>{
 const conf={topUrl:'https://media.example',sites:sites,base,custom};
 assert.equal(compatibleRequest({...conf,url:'https://player.example/iframe'}),true);
 for(const url of ['https://ads.example/banner','https://sub.ads.example','https://blocked.example','https://sub.blocked.example','http://player.example','file:///tmp','https://x@player.example'])assert.equal(compatibleRequest({...conf,url}),false);
 for(const topUrl of ['https://other.example','https://media.example.evil.example','http://media.example',''])assert.equal(compatibleRequest({...conf,topUrl,url:'https://player.example'}),false);
 assert.equal(compatibleRequest({...conf,url:'https://player.example',sites:[]}),false);
});

test('Brak domyślnych witryn; zapis i usuwanie profili działają dla dowolnej domeny HTTPS',()=>{
 assert.deepEqual(normalizeSites(undefined),[]);
 assert.deepEqual(normalizeSites(['MEDIA.EXAMPLE.','media.example','bad host','*.evil.example','https://bad.example','127.0.0.1','com']),['media.example']);
 assert.equal(profileHost('https://www.film.example/watch'),'www.film.example');
 assert.equal(profileHost('http://www.film.example/watch'),'');
 assert.deepEqual(setProfile([],'https://film.example/watch',true),['film.example']);
 assert.deepEqual(setProfile(['film.example'],'https://sub.film.example/watch',true),['film.example']);
 assert.deepEqual(setProfile(['film.example','other.example'],'https://sub.film.example',false),['other.example']);
 assert.deepEqual(setProfile(['film.example'],'http://other.example',true),['film.example']);
});
