const Wallet = (() => {
 const limit=512*1024, encoder=new TextEncoder()
 const invalid=()=>{throw Error('Tasca non riesce a leggere queste carte. Controlla che il link sia completo o scegli un backup creato con Tasca.')}
 function clean(c) {
  if(!c||typeof c.name!=='string'||!c.name.trim()||c.name.length>36||typeof c.format!=='string'||typeof c.code!=='string')invalid()
  const theme=c.theme??3
  if(![0,1,2,3].includes(theme))invalid()
  const card={name:c.name.trim(),code:c.code,format:c.format,theme}
  if(c.favorite===true)card.favorite=true
  if(c.encoding!==undefined){
   if(c.encoding!=='hex'||!Symbols.matrix(c.format))invalid()
   card.encoding='hex';card.code=c.code.toUpperCase()
  }
  barcode(card)
  return card
 }
 const id=c=>JSON.stringify([c.format,typeof Symbols!=='undefined'&&Symbols.matrix(c.format)?Symbols.hex(Symbols.bytes(c)):c.code])
 function merge(old,added){
  const seen=new Set(old.map(id)), result=old.slice()
  for(const item of added){
   const c=clean(item)
   if(!seen.has(id(c))){result.push(c);seen.add(id(c))}
  }
  return result
 }
 function parse(json){
  if(typeof json!=='string'||encoder.encode(json).length>limit)invalid()
  let data
  try{data=JSON.parse(json)}catch{invalid()}
  if(!Array.isArray(data)&&data?.version!==1)invalid()
  const rows=Array.isArray(data)?data:data.cards
  if(!Array.isArray(rows)||!rows.length||rows.length>1000)invalid()
  return rows.map(clean)
 }
 function backup(cards){return JSON.stringify({version:1,cards:cards.map(clean)},null,2)}
 async function transform(bytes,stream){
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks=[]
  let size=0
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   size+=value.length
   if(size>limit){await reader.cancel();invalid()}
   chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
 }
 async function encode(cards){
  const bytes=encoder.encode(JSON.stringify([1,cards.map(({name,format,code,theme,encoding})=>encoding?[name,format,code,theme,encoding]:[name,format,code,theme])]))
  if(!cards.length||cards.length>1000||bytes.length>limit)invalid()
  const compressed=typeof CompressionStream!=='undefined'
  const out=compressed?await transform(bytes,new CompressionStream('deflate')):bytes
  if(out.length>24000)throw Error('Le carte sono troppe per un solo link. Scegli Scarica backup.')
  return (compressed?'z.':'j.')+btoa(String.fromCharCode(...out)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 async function decode(s){
  if(s.length>32002||!(/^[zj]\.[\w-]+$/).test(s))invalid()
  if(s[0]==='z'&&typeof DecompressionStream==='undefined')throw Error('Per aprire questo link, aggiorna il browser. In alternativa, apri un backup JSON.')
  try{
   let bytes=Uint8Array.from(atob(s.slice(2).replaceAll('-','+').replaceAll('_','/')),x=>x.charCodeAt(0))
   if(s[0]==='z')bytes=await transform(bytes,new DecompressionStream('deflate'))
   const [version,rows]=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
   if(version!==1||!Array.isArray(rows)||!rows.length||rows.length>1000)invalid()
   return rows.map(row=>{
    if(!Array.isArray(row)||![4,5].includes(row.length))invalid()
    const [name,format,code,theme,encoding]=row
    return clean({name,format,code,theme,encoding})
   })
  }catch{invalid()}
 }
 return {id,merge,parse,backup,encode,decode,limit}
})()
if(typeof module!=='undefined')module.exports=Wallet
