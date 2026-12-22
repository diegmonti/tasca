;(()=>{
 const workers=navigator.serviceWorker
 const banner=document.querySelector('#updateBanner')
 const check=document.querySelector('#checkUpdate')
 const status=document.querySelector('#updateStatus')
 const lastChecked=document.querySelector('#lastChecked')
 const apply=document.querySelector('#applyUpdate')
 const later=document.querySelector('#deferUpdate')
 const interval=30*60*1000
 let registration,checking=false,lastAttempt=0,applying=false,deferred=false
 let controller=workers?.controller,changed=false
 let activationTimer,observedWorker,offlineRequest=0

 let offlineMessage='Preparing for offline use…',lastMessage='',checkedAt
 function showDate(){
  if(checkedAt)lastChecked.textContent=t('Last checked · ')+checkedAt.toLocaleString(I18n.locale,{dateStyle:'short',timeStyle:'short'})
 }
 document.addEventListener('tascalanguagechange',()=>{
  offline(offlineMessage)
  if(workers&&!check.hidden)render(lastMessage)
  showDate()
 })
 function offline(text){
  offlineMessage=text
  document.querySelector('#offline').textContent=t(text)
  document.querySelector('#offlineInfo').textContent=t(text)
 }
 if(!workers||!('caches' in window)){
  offline('Offline use and automatic updates are unavailable in this browser.')
  check.hidden=true
  return
 }

 // Ask the active worker to verify and repair its cache, even when an update is waiting.
 function checkCache(){
  const request=++offlineRequest
  const channel=new MessageChannel()
  const timer=setTimeout(()=>finish(false),15000)
  function finish(ok){
   clearTimeout(timer)
   channel.port1.close()
   if(request===offlineRequest)offline(ok?'You can use Tasca offline in this browser.':
    'Offline availability unconfirmed. Reopen Tasca while online.')
  }
  channel.port1.onmessage=event=>finish(event.data===true)
  workers.ready.then(reg=>{
   if(request===offlineRequest)reg.active.postMessage('check-offline',[channel.port2])
  }).catch(()=>finish(false))
 }

 function available(){
  return changed||registration?.waiting
 }
 function render(message){
  const ready=available()
  banner.hidden=!ready||deferred
  apply.disabled=later.disabled=applying
  check.disabled=applying||(!ready&&(checking||!!registration?.installing))
  lastMessage=message
  check.textContent=t(ready?'Update now':'Check for updates')
  status.textContent=t(applying?'Updating…':ready?'A new version is ready.':message)
 }
 function observeInstallation(){
  const worker=registration.installing
  if(!worker||worker===observedWorker)return
  observedWorker=worker
  render('Downloading…')
  worker.addEventListener('statechange',()=>{
   if(worker!==observedWorker)return
   if(worker.state==='installed'&&registration.active){
    deferred=false
    render('Installing…')
   }
   if(worker.state==='activated')render('Tasca is up to date.')
   if(worker.state==='redundant')render('Download failed. Try again later.')
  })
 }

 async function verify(){
  if(checking||applying)return
  checking=true
  lastAttempt=Date.now()
  render('Checking…')
  try{
   if(!registration){
    registration=await workers.register('./sw.js',{updateViaCache:'none'})
    registration.addEventListener('updatefound',observeInstallation)
    observeInstallation()
   }
   if(!navigator.onLine)throw Error()
   if(registration.active&&!registration.installing&&!registration.waiting)await registration.update()
   checkedAt=new Date()
   showDate()
   checking=false
   render(registration.installing?'Downloading…':'Tasca is up to date.')
  }catch{
   checking=false
   render('Check failed. Try again when online.')
  }
  checkCache()
 }

 function reloadIfSafe(){
  clearTimeout(activationTimer)
  applying=false
  if(document.querySelector('dialog[open]:not(#info)')){
   render('')
   return
  }
  location.reload()
 }
 workers.addEventListener('controllerchange',()=>{
  // The initial claim is a first install, not an update to this page.
  const previous=controller
  controller=workers.controller
  if(previous&&controller&&previous!==controller){
   changed=true
   if(applying)return reloadIfSafe()
   render('')
   checkCache()
  }
 })
 function update(){
  if(changed)return reloadIfSafe()
  if(!registration?.waiting)return verify()
  applying=true
  render('')
  activationTimer=setTimeout(()=>{
   applying=false
   render('Update incomplete. Try again.')
  },15000)
  registration.waiting.postMessage('activate-update')
 }
 apply.onclick=check.onclick=update
 later.onclick=()=>{deferred=true;banner.hidden=true}
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden&&Date.now()-lastAttempt>=interval)verify()
 })
 window.addEventListener('online',verify)
 verify()
})()
