const Symbols=(()=>{
 const t=typeof module==='undefined'?I18n.t:require('./i18n.js').t
 const formats={QR:'QRCode',DATAMATRIX:'DataMatrix',PDF417:'PDF417',AZTEC:'Aztec',CODE93:'Code93',CODABAR:'Codabar',EAN13:'EAN13',EAN8:'EAN8',UPC:'UPCA',CODE128:'Code128',CODE39:'Code39',ITF:'ITF'}
 const matrix=f=>['QR','DATAMATRIX','PDF417','AZTEC'].includes(f)
 const modern=f=>matrix(f)||['CODE93','CODABAR'].includes(f)
 const limits={QR:2953,DATAMATRIX:1555,PDF417:1108,AZTEC:1914}
 const imageScale=4
 const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase()
 const bytes=c=>{
  if(typeof c.code!=='string'||!c.code.length)throw Error(t('Enter the code content.'))
  if(c.encoding==='hex'){
   if(!matrix(c.format)||!/^([a-fA-F0-9]{2})+$/.test(c.code))throw Error(t('Use pairs of digits from 0 to 9 and letters from A to F, such as 00 FF.'))
   return Uint8Array.from(c.code.match(/../g),s=>parseInt(s,16))
  }
  if(c.encoding!==undefined)throw Error(t('Unknown encoding.'))
  return new TextEncoder().encode(c.code)
 }
 function validate(c){
  const n=bytes(c).length
  if(n>(limits[c.format]||32))throw Error(t('Content too long for the selected format.'))
  if(c.format==='CODABAR'&&!/^[A-D][0-9.$:/+\-]+[A-D]$/.test(c.code))throw Error(t('Codabar requires a letter from A to D at both ends.'))
  if(c.format==='CODE93'&&!/^[ -~]+$/.test(c.code))throw Error(t('For Code 93, avoid accented letters, emoji and line breaks.'))
 }
 // ZXing may include the equivalent EAN-13 prefix even in UPC-A mode.
 const resultBytes=r=>r.format==='UPCA'&&r.bytes.length===13&&r.bytes[0]===48?r.bytes.subarray(1):r.bytes
 function fromResult(r){
  if(!r?.isValid||!r.bytes?.length)throw Error(t('Unreadable code. Try a clearer photo.'))
  if(['GS1','ISO15434'].includes(r.contentType)||r.readerInit||r.sequenceSize>1)throw Error(t('Tasca can’t reproduce this type of code. Use the original card.'))
  const format=Object.keys(formats).find(f=>formats[f]===r.format)
  if(!format)throw Error(t('Unsupported format: ')+r.format)
  const raw=resultBytes(r)
  if(raw.length>4096)throw Error(t('Code too long.'))
  const printable=raw.every(v=>v>=32&&v<=126)
  if(!matrix(format)&&!printable)throw Error(t('The linear barcode contains unsupported special characters.'))
  const c=printable?{format,code:String.fromCharCode(...raw)}:{format,code:hex(raw),encoding:'hex'}
  validate(c)
  return c
 }
 const opts={formats:Object.values(formats),tryCode39ExtendedMode:false,maxNumberOfSymbols:6,textMode:'Plain'}
 const read=(input,extra={})=>ZXingWASM.readBarcodes(input,{...opts,...extra})
 async function generate(c){
  validate(c)
  const input=matrix(c.format)?bytes(c):c.code
  const writer={format:formats[c.format],scale:imageScale,withQuietZones:true}
  // ZXing marks byte input with binary ECI 899 by default. Some QR readers
  // reject it even for digits. Keep raw bytes and signal UTF-8 only for non-ASCII text.
  if(c.format==='QR')writer.options=!c.encoding&&input.some(b=>b>127)?'eci=26':'eci=0'
  const r=await ZXingWASM.writeBarcode(input,writer)
  if(r.error||!r.image)throw Error(t('Couldn’t generate the code. Check the format and length.'))
  return r.image
 }
 async function verify(c,image){
  const results=await read(image||await generate(c),{formats:[formats[c.format]]})
  if(!results.some(r=>r.isValid&&r.format===formats[c.format]&&hex(resultBytes(r))===hex(bytes(c))))throw Error(t('Tasca couldn’t reproduce the code accurately. Check the format or try a photo.'))
 }
 return {formats,matrix,modern,hex,bytes,validate,fromResult,generate,read,verify,imageScale}
})()
if(typeof module!=='undefined')module.exports=Symbols
