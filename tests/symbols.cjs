const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
vm.runInThisContext(fs.readFileSync('docs/zxing.js','utf8'))
ZXingWASM.prepareZXingModule({overrides:{wasmBinary:fs.readFileSync('docs/zxing_full.wasm')}})
global.Symbols=require('../docs/symbols.js')
global.barcode=Symbols.validate
const wallet=require('../docs/wallet.js')
async function run(){
 const cards=[]
 for(const format of ['QR','DATAMATRIX','PDF417','AZTEC','CODE93','CODABAR']){
 for(const data of Symbols.matrix(format)?[{code:'00FF0180417B',encoding:'hex'},{code:'Caffè 001234 🚲'},{code:'00123456'}]:[{code:format==='CODABAR'?'A123456B':'AB123'}]){
 const c={format,...data}
 const image=await Symbols.generate(c)
 const [r]=await Symbols.read(image)
 const scan=Symbols.fromResult(r)
 await Symbols.verify(scan)
 assert.deepEqual(Symbols.bytes(scan),Symbols.bytes(c))
 cards.push({...scan,name:'Prova',theme:2})
 console.log(format,data.code,'OK')
 }}
 assert.deepEqual(wallet.parse(wallet.backup(cards)),cards)
 assert.deepEqual(await wallet.decode(await wallet.encode(cards)),cards)
 assert.throws(()=>Symbols.validate({format:'QR',encoding:'hex',code:'FF0'}))
 console.log('JSON + URL OK')
}
run()
