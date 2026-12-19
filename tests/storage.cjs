const assert=require('node:assert/strict')
global.window={}
require('../docs/JsBarcode.all.min.js')
global.barcode=({code,format})=>window.JsBarcode({},code,{format})
global.Wallet=require('../docs/wallet.js')
const store=require('../docs/storage.js')
const records=new Map()
let full=false
global.localStorage={
 getItem:key=>records.get(key)??null,
 setItem(key,value){
  if(full)throw Error('QuotaExceededError')
  records.set(key,value)
 },
 removeItem:key=>records.delete(key)
}

const v1='tasca.v1',v2='tasca.v2'
const card={name:'Libreria',code:'001234',format:'CODE128',theme:1,favorite:true}
assert.throws(()=>store.save([]))
assert.deepEqual(store.load(),[])
assert.equal(records.size,0)

// A v1 tab that changes its data while a first save is pending wins.
const original=JSON.stringify([card])
records.set(v1,original)
assert.throws(()=>store.save([]),/altra scheda/)
full=true
const fallback=store.load()
assert.equal(fallback[0].name,card.name)
assert.deepEqual(Wallet.parse(Wallet.backup(fallback)),fallback)
assert.throws(()=>store.save([]),/Salvataggio/)
assert.equal(records.get(v1),original)
assert(!records.has(v2))
full=false
const migrated=store.load()
assert.equal(migrated.length,1)
assert.match(migrated[0].id,/^[a-f0-9-]{36}$/)
assert.deepEqual(migrated[0],{...card,id:migrated[0].id})
assert.equal(JSON.parse(records.get(v2)).version,2)
assert(!records.has(v1))
assert.deepEqual(store.load(),migrated)

// A stale v1 tab cannot override the migrated copy, including after deletion.
records.set(v1,JSON.stringify([{...card,name:'Obsoleta'}]))
assert.deepEqual(store.load(),migrated)
const edited={...migrated[0],name:'Libreria nuova',notes:'Sconto',lastUsedAt:1712345678901,useCount:3}
const next=Wallet.merge([edited],[{...edited,code:'456789'},{...card,code:'7234'}])
store.save(next)
assert.equal(next[0].id,migrated[0].id)
assert.equal(new Set(next.map(c=>c.id)).size,3)
assert.deepEqual(store.load(),next)
assert.deepEqual(Wallet.parse(Wallet.backup(next)),next)
const styled=[{...next[0],color:'#aB12cd',icon:'heart',pattern:'waves'},...next.slice(1)]
store.save(styled)
const persisted=store.load()
assert.deepEqual(persisted,[{...styled[0],color:'#AB12CD'},...next.slice(1)])
assert.deepEqual(Wallet.parse(Wallet.backup(persisted)),persisted)
for(const invalid of [{color:'red'},{icon:'constructor'},{pattern:'grid'}]){
 assert.throws(()=>store.save([{...next[0],...invalid}]))
 assert.deepEqual(store.load(),persisted)
}
store.save(next)
assert.deepEqual(store.load(),next)
store.save([])
assert.deepEqual(store.load(),[])

// Refuse stale writes and unsupported or damaged wallets, without falling back to v1.
const newer=JSON.stringify({version:3,cards:[card]})
records.set(v2,newer)
assert.throws(()=>store.save([]),/altra scheda/)
for(const invalid of [newer,'{',JSON.stringify({version:2,cards:[edited,edited]})]){
 records.set(v2,invalid)
 assert.throws(()=>store.load())
 assert.throws(()=>store.save([]))
 assert.equal(records.get(v2),invalid)
}
records.clear()
records.set(v1,'null')
assert.throws(()=>store.load())
assert.throws(()=>store.save([]))
assert.equal(records.get(v1),'null')
assert(!records.has(v2))

// A nearly full legacy wallet can still be exported and restored after assigning IDs.
global.barcode=()=>{}
const many=Array.from({length:1000},(_,i)=>({...card,format:'QR',code:String(i)+'x'.repeat(390)}))
const bytes=Buffer.byteLength(JSON.stringify({version:1,cards:many},null,2))
assert(bytes<=512*1024&&bytes>480*1024)
records.set(v1,JSON.stringify(many))
const restored=store.load()
assert.deepEqual(Wallet.parse(Wallet.backup(restored)),restored)
assert.equal(new Set(restored.map(c=>c.id)).size,1000)
const before=records.get(v2)
assert.throws(()=>store.save([...restored,card]),/1000/)
assert.throws(()=>store.save(restored.map(c=>({...c,notes:'n'.repeat(500)}))),/KB/)
assert.throws(()=>store.save([{...card,notes:'n'.repeat(501)}]))
assert.equal(records.get(v2),before)
console.log('Storage v1 → v2, quota, concurrent tabs, IDs and backups OK')
