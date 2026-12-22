// The old app only writes tasca.v1. Keep the new collection isolated from stale tabs.
const CardStore=(()=>{
 const t=typeof module==='undefined'?I18n.t:require('./i18n.js').t
 const key='tasca.v2',legacyKey='tasca.v1'
 const changed=()=>t('Cards changed in another tab. Reload the page and try again.')
 const failed=()=>t('Save failed. Check available space and browser permissions.')
 let snapshot,legacy
 function newId(){
  if(crypto.randomUUID)return crypto.randomUUID()
  const b=crypto.getRandomValues(new Uint8Array(16))
  b[6]=(b[6]&15)|64
  b[8]=(b[8]&63)|128
  const hex=Array.from(b,n=>n.toString(16).padStart(2,'0')).join('')
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
 }
 function load(){
  snapshot=undefined
  const raw=localStorage.getItem(key)
  legacy=raw===null?localStorage.getItem(legacyKey):null
  const data=raw===null?{version:Wallet.version,cards:JSON.parse(legacy??'[]')}:JSON.parse(raw)
  if(data?.version!==Wallet.version||!Array.isArray(data.cards)||data.cards.length>1000)throw Error(t('Invalid wallet.'))
  const cards=data.cards.map(Wallet.clean)
  if(raw!==null){
   const ids=new Set(cards.map(c=>c.id))
   if(ids.has(undefined)||ids.size!==cards.length)throw Error(t('Invalid card IDs.'))
  }
  snapshot=raw
  if(legacy!==null){
   for(const c of cards)c.id=newId()
   // If the quota is exhausted, keep the old wallet readable and exportable.
   // A later explicit edit retries the migration with the same conflict checks.
   save(cards,true)
  }
  return cards
 }
 function save(cards,migrating=false){
  if(snapshot===undefined)throw Error(failed())
  const ids=new Set()
  // Codes were verified on entry or import. Normalize metadata here without
  // redrawing every barcode each time the user opens a card at checkout.
  const rows=cards.map(item=>{
   const c=Wallet.normalize(item)
   // Merging two backups can bring back the same ID with a changed barcode.
   if(!c.id||ids.has(c.id))c.id=newId()
   ids.add(c.id)
   return c
  })
  const json=Wallet.serialize(rows)
  if(localStorage.getItem(key)!==snapshot||
     (snapshot===null&&localStorage.getItem(legacyKey)!==legacy))throw Error(changed())
  try{localStorage.setItem(key,json)}catch{
   if(migrating)return
   throw Error(failed())
  }
  snapshot=json
  rows.forEach((row,i)=>{if(cards[i].id!==row.id)cards[i].id=row.id})
  if(legacy!==null){
   // Remove the old copy only after the new data has been written successfully.
   try{if(localStorage.getItem(legacyKey)===legacy)localStorage.removeItem(legacyKey)}catch{}
   legacy=null
  }
 }
 return {load,save}
})()
if(typeof module!=='undefined')module.exports=CardStore
