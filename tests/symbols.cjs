const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm')
vm.runInThisContext(fs.readFileSync('docs/zxing.js','utf8'))
ZXingWASM.prepareZXingModule({overrides:{wasmBinary:fs.readFileSync('docs/zxing_full.wasm')}})
global.window={}
require('../docs/JsBarcode.all.min.js')
const {JsBarcode}=window
delete global.window
global.Symbols=require('../docs/symbols.js')
global.barcode=Symbols.validate
const wallet=require('../docs/wallet.js')

// Render JsBarcode's actual bars as RGBA pixels for ZXing without a browser canvas.
function linearImage({format,code}){
 const target={}
 JsBarcode(target,code,{format,width:3,height:140,margin:0,marginLeft:36,marginRight:36,displayValue:false,flat:true})
 const bars=target.encodings.map(e=>e.data).join('')
 const {width:unit,height,marginLeft,marginRight}=target.encodings[0].options
 const width=marginLeft+bars.length*unit+marginRight
 const data=new Uint8ClampedArray(width*height*4).fill(255)
 for(let x=0;x<bars.length*unit;x++){
  if(bars[Math.floor(x/unit)]==='1'){
   const i=(marginLeft+x)*4
   data.fill(0,i,i+3)
  }
 }
 for(let y=1;y<height;y++)data.copyWithin(y*width*4,0,width*4)
 return {width,height,data}
}

const samples={
 CODE93:'AB123',CODABAR:'A123456B',EAN13:'4006381333931',EAN8:'96385074',
 UPC:'036000291452',CODE128:'0012345678',CODE39:'AB-00123',ITF:'001234567890'
}
const matrixSamples=[{code:'00FF0180417B',encoding:'hex'},{code:'Caffè 001234 🚲'},{code:'00123456'}]
async function run(){
 const cards=[]
 const formats=['QR','DATAMATRIX','PDF417','AZTEC',...Object.keys(samples)]
 assert.deepEqual(new Set(formats),new Set(Object.keys(Symbols.formats)))
 for(const format of formats){
  for(const data of Symbols.matrix(format)?matrixSamples:[{code:samples[format]}]){
   const c={format,...data}
   const image=Symbols.modern(format)?await Symbols.generate(c):linearImage(c)
   // UPC-A and EAN-13 with a leading zero encode the same bars.
   if(format==='UPC'){
    const [automatic]=await Symbols.read(image)
    const detected=Symbols.fromResult(automatic)
    assert.deepEqual(detected,{format:'EAN13',code:'0'+c.code})
    assert.deepEqual(linearImage(detected),image)
   }
   const [r]=await Symbols.read(image,format==='UPC'?{formats:['UPCA']}:{})
   assert.ok(r,format+' unreadable')
   const scan=Symbols.fromResult(r)
   assert.equal(scan.format,format)
   assert.deepEqual(Symbols.bytes(scan),Symbols.bytes(c))
   await Symbols.verify(scan,Symbols.modern(format)?null:linearImage(scan))
   cards.push({...scan,name:'Prova',theme:2})
   console.log(format,data.code,'OK')
  }
 }
 assert.deepEqual(wallet.parse(wallet.backup(cards)),cards)
 assert.deepEqual(await wallet.decode(await wallet.encode(cards)),cards)
 assert.throws(()=>Symbols.validate({format:'QR',encoding:'hex',code:'FF0'}))
 console.log('JSON + URL OK')
}
run()
