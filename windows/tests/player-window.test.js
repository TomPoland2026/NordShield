'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {WINDOW_TTL,eligibleUrl,canOpenOnce}=require('../player-window');
test('Tylko bezpieczne schematy w dodatkowm oknie',()=>{
 for(const url of ['about:blank','https://player.example/film'])assert.equal(eligibleUrl(url),true);
 for(const url of ['http://example.org','file:///c:/secret','javascript:alert(1)','data:text/html,test','https://x@evil.example','about:config',''])assert.equal(eligibleUrl(url),false);
});
test('Jednorazowa zgoda działa tylko w przewidzianej witrynie, karcie i czasie',()=>{
 const topUrl='https://media.example/movie',now=1000,grant={from:topUrl,expires:now+WINDOW_TTL};
 const args={grant,topUrl,target:'about:blank',active:true,now};
 assert.equal(canOpenOnce(args),true);
 assert.equal(canOpenOnce({...args,target:'https://player.example/iframe'}),true);
 for(const overrides of [{grant:null},{now:grant.expires},{active:false},{topUrl:'https://media.example/other'},{target:'file:///tmp'},{topUrl:'http://other.example',grant:{...grant,from:'http://other.example'}}])assert.equal(canOpenOnce({...args,...overrides}),false);
});

test('Jednorazowa zgoda nie wymaga profilu zgodności',()=>{const topUrl='https://other.example/watch';assert.equal(canOpenOnce({grant:{from:topUrl,expires:1000},topUrl,target:'https://new.example',active:true,now:1}),true);});
