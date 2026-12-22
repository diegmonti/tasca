const Wallet = (() => {
 const t=typeof module==='undefined'?I18n.t:require('./i18n.js').t
 const design=typeof module==='undefined'?Design:require('./design.js')
 // Leave room for identifiers on a full 512 KB legacy wallet.
 const version=2,limit=640*1024,linkLimit=512*1024,encoder=new TextEncoder()
 const uuid=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i
 const invalid=()=>{throw Error(t('Tasca can’t read these cards. Check that the link is complete or choose a backup created with Tasca.'))}
 function normalize(c) {
  if(!c||typeof c.name!=='string'||!c.name.trim()||c.name.length>36||typeof c.format!=='string'||typeof c.code!=='string')invalid()
  const theme=c.theme??3
  if(!design.validTheme(theme))invalid()
  const card={name:c.name.trim(),code:c.code,format:c.format,theme}
  if(c.color!==undefined){
   if(!design.validColor(c.color))invalid()
   card.color=c.color.toUpperCase()
  }
  if(c.icon!==undefined){
   if(!design.validIcon(c.icon))invalid()
   card.icon=c.icon
  }
  if(c.pattern!==undefined){
   if(!['dots','waves'].includes(c.pattern))invalid()
   card.pattern=c.pattern
  }
  if(c.favorite===true)card.favorite=true
  if(c.id!==undefined){
   if(typeof c.id!=='string'||!uuid.test(c.id))invalid()
   card.id=c.id.toLowerCase()
  }
  if(c.notes!==undefined){
   if(typeof c.notes!=='string'||c.notes.length>500)invalid()
   card.notes=c.notes
  }
  for(const field of ['lastUsedAt','useCount']){
   if(c[field]===undefined)continue
   if(!Number.isSafeInteger(c[field])||c[field]<0)invalid()
   if(field==='lastUsedAt'&&c[field]>8640000000000000)invalid()
   card[field]=c[field]
  }
  if(c.encoding!==undefined){
   if(c.encoding!=='hex'||!Symbols.matrix(c.format))invalid()
   card.encoding='hex';card.code=c.code.toUpperCase()
  }
  return card
 }
 function clean(c){
  const card=normalize(c)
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
  if(!Array.isArray(data)&&data?.version!==1&&data?.version!==version)invalid()
  const rows=Array.isArray(data)?data:data.cards
  if(!Array.isArray(rows)||!rows.length||rows.length>1000)invalid()
  return rows.map(clean)
 }
 function serialize(cards){
  if(cards.length>1000)throw Error(t('The limit of 1000 cards was exceeded.'))
  const json=JSON.stringify({version,cards})
  if(encoder.encode(json).length>limit)throw Error(t('The backup would exceed {limit} KB. Download a copy of your cards before freeing up space.',{limit:limit/1024}))
  return json
 }
 function backup(cards){return serialize(cards.map(clean))}
 async function transform(bytes,stream){
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks=[]
  let size=0
  while(true){
   const {value,done}=await reader.read()
   if(done)break
   size+=value.length
   if(size>linkLimit){await reader.cancel();invalid()}
   chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
 }
 async function encode(cards){
  const bytes=encoder.encode(JSON.stringify([1,cards.map(({name,format,code,theme,encoding})=>encoding?[name,format,code,theme,encoding]:[name,format,code,theme])]))
  if(!cards.length||cards.length>1000||bytes.length>linkLimit)invalid()
  const compressed=typeof CompressionStream!=='undefined'
  const out=compressed?await transform(bytes,new CompressionStream('deflate')):bytes
  if(out.length>24000)throw Error(t('Too many cards for one link. Choose Download backup.'))
  return (compressed?'z.':'j.')+btoa(String.fromCharCode(...out)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
 }
 async function decode(s){
  if(s.length>32002||!(/^[zj]\.[\w-]+$/).test(s))invalid()
  if(s[0]==='z'&&typeof DecompressionStream==='undefined')throw Error(t('Update your browser to open this link or open a JSON backup.'))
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
 return {id,merge,parse,backup,encode,decode,limit,version,clean,normalize,serialize}
})()
if(typeof module!=='undefined')module.exports=Wallet
