window.Backup=(()=>{
 const key='tasca.backup.v1'
 const tools=$('#tools'),reminder=$('#backupReminder'),result=$('#backupResult')
 const choose=$('#chooseBackup'),choices=$('#backupChoices'),share=$('#shareBackup')
 const storage=navigator.storage,persist=$('#persistStorage'),state=$('#persistState')
 const formatDate=time=>new Intl.DateTimeFormat(I18n.locale,{dateStyle:'short',timeStyle:'short'}).format(time)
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
  $('#backupDate').textContent=last?t('Last full export · ')+formatDate(last.time):
   cards.length?t('No full backup recorded.'):''
  let dirty=cards.length>0,changes=dirty?t('Make a backup so you can restore your cards.'):''
  if(dirty&&last){
   try{
    dirty=last.hash!==await fingerprint(cards)
    changes=dirty?t('There have been changes since the backup.'):t('Cards and preferences match the backup.')
   }catch{changes=t('Couldn’t check for changes.')}
  }
  if(ticket!==revision)return
  $('#backupChanges').textContent=changes
  reminder.hidden=!dirty||!$('#preview').hidden||!$('#saveTemp').hidden
  reminder.textContent=last?t('Update card backup'):t('Create your first card backup')
 }
 reminder.onclick=()=>$('#portfolio').click()
 window.addEventListener('storage',e=>{if(e.key===key)report()})

 function selected(){
  return choose.checked?Array.from(choices.querySelectorAll('input:checked'),el=>cards[el.value]):cards
 }
 function selectionChanged(){
  const count=selected().length
  $('#download').disabled=share.disabled=!count
  const label=choose.checked?quantity(count):'backup'
  $('#download').textContent=t('Download {label}',{label})
  share.textContent=t('Share {label}',{label})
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
  const name='tasca-'+(complete?'':t('selection-'))+day+'.json'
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
   if(e.name!=='AbortError')result.textContent=native?t('Sharing unavailable. Download the file instead.'):t('Couldn’t export cards.')
   return
  }
  result.textContent=(native?t('Sharing started. '):t('Download started. '))+
   (complete?t('Check that the file was saved.'):t('Exporting a selection does not update the full backup date.'))
  if(!complete)return
  try{
   const time=date.getTime(),hash=await fingerprint(items)
   if(!(lastBackup()?.time>time))localStorage.setItem(key,JSON.stringify({time,hash}))
   report()
  }catch{result.textContent+=t(' Couldn’t record the backup date.')}
 }
 $('#download').onclick=()=>exportFile(false)
 share.onclick=()=>exportFile(true)

 function setPersistence(granted){
  state.textContent=granted?t('Persistent storage is active.'):t('The browser didn’t grant persistent storage.')
  persist.hidden=granted||!storage?.persist
 }
 persist.onclick=async()=>{
  persist.disabled=true
  try{setPersistence(await storage.persist())}
  catch{state.textContent=t('The browser doesn’t allow persistent storage requests.')}
  finally{persist.disabled=false}
 }
 async function storageInfo(){
  const size=new Blob([JSON.stringify(cards)]).size
  $('#cardBytes').textContent=t('Card data · ')+(size/1024).toLocaleString(I18n.locale,{maximumFractionDigits:1})+' KiB'
  try{setPersistence(await storage.persisted())}
  catch{
   state.textContent=t('Persistent storage status unavailable.')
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
