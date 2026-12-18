const Symbols=(()=>{
 const formats={QR:'QRCode',DATAMATRIX:'DataMatrix',PDF417:'PDF417',AZTEC:'Aztec',CODE93:'Code93',CODABAR:'Codabar',EAN13:'EAN13',EAN8:'EAN8',UPC:'UPCA',CODE128:'Code128',CODE39:'Code39',ITF:'ITF'}
 const matrix=f=>['QR','DATAMATRIX','PDF417','AZTEC'].includes(f)
 const modern=f=>matrix(f)||['CODE93','CODABAR'].includes(f)
 const limits={QR:2953,DATAMATRIX:1555,PDF417:1108,AZTEC:1914}
 const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()
 const bytes=c=>{
  if(typeof c.code!=='string'||!c.code.length)throw Error('Inserisci il contenuto del codice.')
  if(c.encoding==='hex'){
   if(!matrix(c.format)||!/^([a-fA-F0-9]{2})+$/.test(c.code))throw Error('Usa coppie di cifre da 0 a 9 e lettere da A a F, ad esempio 00 FF.')
   return Uint8Array.from(c.code.match(/../g),s=>parseInt(s,16))
  }
  if(c.encoding!==undefined)throw Error('Codifica sconosciuta.')
  return new TextEncoder().encode(c.code)
 }
 function validate(c){
  const n=bytes(c).length
  if(n>(limits[c.format]||32))throw Error('Contenuto troppo lungo per il formato selezionato.')
  if(c.format==='CODABAR'&&!/^[A-D][0-9.$:/+\-]+[A-D]$/.test(c.code))throw Error('Codabar richiede una lettera da A a D a entrambe le estremità.')
  if(c.format==='CODE93'&&!/^[ -~]+$/.test(c.code))throw Error('Per Code 93 evita lettere accentate, emoji e ritorni a capo.')
 }
 // ZXing may include the equivalent EAN-13 prefix even in UPC-A mode.
 const resultBytes=r=>r.format==='UPCA'&&r.bytes.length===13&&r.bytes[0]===48?r.bytes.subarray(1):r.bytes
 function fromResult(r){
  if(!r?.isValid||!r.bytes?.length)throw Error('Codice illeggibile. Riprova con una foto più nitida.')
  if(['GS1','ISO15434'].includes(r.contentType)||r.readerInit||r.sequenceSize>1)throw Error('Tasca non può riprodurre questo tipo di codice. Usa la carta originale.')
  const format=Object.keys(formats).find(f=>formats[f]===r.format)
  if(!format)throw Error('Formato non supportato: '+r.format)
  const raw=resultBytes(r)
  if(raw.length>4096)throw Error('Codice troppo lungo.')
  const printable=raw.every(v=>v>=32&&v<=126)
  if(!matrix(format)&&!printable)throw Error('Il codice lineare contiene caratteri speciali non supportati.')
  const c=printable?{format,code:String.fromCharCode(...raw)}:{format,code:hex(raw),encoding:'hex'}
  validate(c)
  return c
 }
 const opts={formats:Object.values(formats),tryCode39ExtendedMode:false,maxNumberOfSymbols:6,textMode:'Plain'}
 const read=(input,extra={})=>ZXingWASM.readBarcodes(input,{...opts,...extra})
 async function generate(c){
  validate(c)
  const r=await ZXingWASM.writeBarcode(matrix(c.format)?bytes(c):c.code,{format:formats[c.format],scale:4,withQuietZones:true})
  if(r.error||!r.image)throw Error('Impossibile generare il codice. Controlla formato e lunghezza.')
  return r.image
 }
 async function verify(c,image){
  const results=await read(image||await generate(c),{formats:[formats[c.format]]})
  if(!results.some(r=>r.isValid&&r.format===formats[c.format]&&hex(resultBytes(r))===hex(bytes(c))))throw Error('Tasca non ha potuto riprodurre fedelmente il codice. Controlla il formato o riprova con una foto.')
 }
 return {formats,matrix,modern,hex,bytes,validate,fromResult,generate,read,verify}
})()
if(typeof module!=='undefined')module.exports=Symbols
