window.Backup=(()=>{
 const key='tasca.backup.v1'
 const tools=$('#tools'),reminder=$('#backupReminder'),result=$('#backupResult')
 const choose=$('#chooseBackup'),choices=$('#backupChoices'),share=$('#shareBackup')
 const storage=navigator.storage,persist=$('#persistStorage'),state=$('#persistState')
 const dateFormat=new Intl.DateTimeFormat('it-IT',{dateStyle:'short',timeStyle:'short'})
 let revision=0

 // Only changes to the wallet itself need a new backup. Viewing a code does not.
 async function fingerprint(items){
  const payload=items.map(c=>{
   const fields=[c.format,c.encoding,c.code,c.name,c.theme,!!c.favorite,c.notes]
   // Keep existing backup fingerprints valid for uncustomized cards.
   if(c.color||c.icon||c.pattern)fields.push(c.color?.toUpperCase(),c.icon,c.pattern)
   return fields
  })
  const bytes=new TextEncoder().encode(JSON.stringify(payload))
  const hash=await crypto.subtle.digest('SHA-256',bytes)
  return btoa(String.fromCharCode(...new Uint8Array(hash)))
 }
 function lastBackup(){
  try{
   const value=JSON.parse(localStorage.getItem(key))
   if(Number.isFinite(value?.time)&&Number.isFinite(new Date(value.time).getTime()))return value
  }catch{}
 }
 async function report(){
  const ticket=++revision,last=lastBackup()
  $('#backupDate').textContent=last?'Ultima esportazione completa · '+dateFormat.format(last.time):
   cards.length?'Nessun backup completo registrato.':''
  let dirty=cards.length>0,changes=dirty?'Crea una copia per recuperare le carte.':''
  if(dirty&&last){
   try{
    dirty=last.hash!==await fingerprint(cards)
    changes=dirty?'Ci sono modifiche dopo il backup.':'Carte e preferenze corrispondono al backup.'
   }catch{changes='Impossibile verificare le modifiche.'}
  }
  if(ticket!==revision)return
  $('#backupChanges').textContent=changes
  reminder.hidden=!dirty||!$('#preview').hidden||!$('#saveTemp').hidden
  reminder.textContent=last?'Aggiorna il backup delle carte':'Crea il primo backup delle carte'
 }
 reminder.onclick=()=>$('#portfolio').click()
 window.addEventListener('storage',e=>{if(e.key===key)report()})

 function selected(){
  return choose.checked?Array.from(choices.querySelectorAll('input:checked'),el=>cards[el.value]):cards
 }
 function selectionChanged(){
  const count=selected().length
  $('#download').disabled=share.disabled=!count
  const label=choose.checked?(count===1?'1 carta':count+' carte'):'backup'
  $('#download').textContent='Scarica '+label
  share.textContent='Condividi '+label
  $('#allLinks').hidden=choose.checked
  result.textContent=''
 }
 choose.onchange=()=>{
  choices.hidden=!choose.checked
  choices.replaceChildren()
  if(choose.checked)cards.forEach((card,i)=>{
   const label=document.createElement('label'),input=document.createElement('input')
   input.type='checkbox'
   input.value=i
   label.append(input,card.name+' · '+card.format+' · …'+card.code.slice(-4))
   choices.append(label)
  })
  selectionChanged()
 }
 choices.onchange=selectionChanged

 const type='application/json'
 function canShare(file){
  try{return !!navigator.share&&!!navigator.canShare?.({files:[file]})}catch{return false}
 }
 async function exportFile(native){
  result.textContent=''
  const items=selected(),complete=items.length===cards.length,date=new Date()
  if(!items.length)return
  const day=[date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-')
  const name='tasca-'+(complete?'':'selezione-')+day+'.json'
  try{
   const file=new File([Wallet.backup(items)],name,{type})
   if(native){
    if(!canShare(file))throw Error()
    await navigator.share({files:[file]})
   }else{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(file)
    a.download=name
    document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(a.href),60000)
   }
  }catch(e){
   if(e.name!=='AbortError')result.textContent=native?'Condivisione non disponibile. Scarica il file.':'Impossibile esportare le carte.'
   return
  }
  result.textContent=(native?'Condivisione avviata. ':'Download avviato. ')+
   (complete?'Verifica di aver salvato il file.':'La selezione non aggiorna la data del backup completo.')
  if(!complete)return
  try{
   const time=date.getTime(),hash=await fingerprint(items)
   if(!(lastBackup()?.time>time))localStorage.setItem(key,JSON.stringify({time,hash}))
   report()
  }catch{result.textContent+=' Impossibile registrare la data del backup.'}
 }
 $('#download').onclick=()=>exportFile(false)
 share.onclick=()=>exportFile(true)

 function setPersistence(granted){
  state.textContent=granted?'Archiviazione persistente attiva.':'Archiviazione persistente non concessa dal browser.'
  persist.hidden=granted||!storage?.persist
 }
 persist.onclick=async()=>{
  persist.disabled=true
  try{setPersistence(await storage.persist())}
  catch{state.textContent='Il browser non consente di richiedere la persistenza.'}
  finally{persist.disabled=false}
 }
 async function storageInfo(){
  const size=new Blob([JSON.stringify(cards)]).size
  $('#cardBytes').textContent='Dati delle carte · '+(size/1024).toLocaleString('it-IT',{maximumFractionDigits:1})+' KiB'
  try{setPersistence(await storage.persisted())}
  catch{
   state.textContent='Stato della persistenza non disponibile.'
   persist.hidden=!storage?.persist
  }
 }
 function refresh(){
  report()
  if(!tools.open)return
  $('#backupSelect').hidden=cards.length<2
  choose.checked=false
  choose.onchange()
  share.hidden=!cards.length||!canShare(new File(['{}'],'tasca.json',{type}))
  storageInfo()
 }
 refresh()
 return {refresh}
})()
