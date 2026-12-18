const assert=require('node:assert/strict')
global.window={}
require('../docs/JsBarcode.all.min.js')
global.barcode=({code,format})=>window.JsBarcode({},code,{format})
const w=require('../docs/wallet.js')
async function test(){
 const cards=[{name:'Caffè',format:'CODE128',code:'00123456',theme:2},{name:'Mercato',format:'EAN13',code:'4006381333931',theme:0}]
 const starred=[{...cards[0],favorite:true},cards[1]]
 assert.deepEqual(w.parse(w.backup(starred)),starred)
 assert.deepEqual(w.merge([],starred),starred)
 assert.deepEqual(w.merge(cards,starred),cards)
 assert.deepEqual(await w.decode(await w.encode(starred)),cards)
 const s=await w.encode(cards)
 console.log(s)
 assert.deepEqual(await w.decode(s),cards)
 assert.deepEqual(w.parse(w.backup(cards)),cards)
 assert.deepEqual(w.parse(JSON.stringify(cards)),cards)
 assert.deepEqual(w.merge([cards[0]],[{...cards[0],name:'altro'},...cards]),cards)
 assert.throws(()=>w.parse('{"version":2,"cards":[]}'))
 assert.throws(()=>w.parse('['+JSON.stringify({...cards[1],code:'4006381333930'})+']'))
 await assert.rejects(w.decode('z.invalid'))
 await assert.rejects(w.decode('z.'+require('node:zlib').deflateSync(Buffer.alloc(525000)).toString('base64url')))
 console.log('OK')
}
test()
