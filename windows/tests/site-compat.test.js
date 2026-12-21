'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {DEFAULT_SITES,profileFor,compatibleRequest}=require('../site-compat');
const base=new Set(['ads.example']),custom=new Set(['blocked.example']);
test('Profil zgodności tylko dla dwóch witryn HTTPS i ich rzeczywistych subdomen',()=>{
 for(const site of DEFAULT_SITES){
  for(const url of ['https://'+site,'https://www.'+site+'/video'])assert.equal(profileFor(url,DEFAULT_SITES),site);
  for(const url of ['http://'+site,'https://'+site+'.evil.example','https://foo'+site,'https://'+site+'@evil.example','https://login@'+site,'file:///test','about:blank',''])assert.equal(profileFor(url,DEFAULT_SITES),'');
 }
 assert.equal(profileFor('https://ekino.ws',[]),'');
});
test('Zgodność osadzonego HTTPS nie pomija listy podstawowej ani własnej i nie działa globalnie',()=>{
 const conf={topUrl:'https://ekino.ws',sites:DEFAULT_SITES,base,custom};
 assert.equal(compatibleRequest({...conf,url:'https://player.example/iframe'}),true);
 for(const url of ['https://ads.example/banner','https://sub.ads.example','https://blocked.example','https://sub.blocked.example','http://player.example','file:///tmp','https://x@player.example'])assert.equal(compatibleRequest({...conf,url}),false);
 for(const topUrl of ['https://other.example','https://ekino.ws.evil.example','http://ekino.ws',''])assert.equal(compatibleRequest({...conf,topUrl,url:'https://player.example'}),false);
 assert.equal(compatibleRequest({...conf,url:'https://player.example',sites:[]}),false);
});
