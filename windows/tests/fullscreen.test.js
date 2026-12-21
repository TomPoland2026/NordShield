const {test}=require('node:test');
const assert=require('node:assert/strict');
const {allowFullscreen,getViewBounds}=require('../fullscreen');
const req={permission:'fullscreen',requester:1,active:1,panel:'web',topUrl:'https://youtube.com/watch?v=test',requestUrl:'https://youtube.com'};
test('Zezwól na standardowy pełny ekran aktywnej karty HTTP(S)',()=>assert.equal(allowFullscreen(req),true));
test('Nie zezwalaj na samoczynny fullscreen ani dostęp do kamery, mikrofonu i przechwytywania',()=>{
 for(const permission of ['automatic-fullscreen','media','display-capture','geolocation','keyboardLock','notifications'])assert.equal(allowFullscreen({...req,permission}),false);
});
test('Nie zezwalaj na fullscreen ukrytej karty, wewnętrznego interfejsu ani niedozwolonego pochodzenia',()=>{
 for(const delta of [{requester:2},{requester:null},{panel:'settings'},{topUrl:'file:///app/index.html'},{requestUrl:'file:///tmp/test'},{requestUrl:'null'}])assert.equal(allowFullscreen({...req,...delta}),false);
});
test('Widok pełnoekranowy zajmuje cały obszar klienta bez paska i stopki',()=>{
 assert.deepEqual(getViewBounds(1920,1080,true),{x:0,y:0,width:1920,height:1080});
 assert.deepEqual(getViewBounds(1320,840,false),{x:0,y:112,width:1320,height:700});
 assert.deepEqual(getViewBounds(1320,100,false),{x:0,y:112,width:1320,height:0});
});
