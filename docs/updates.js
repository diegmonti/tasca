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

 function offline(text){
  document.querySelector('#offline').textContent=text
  document.querySelector('#offlineInfo').textContent=text
 }
 if(!workers||!('caches' in window)){
  offline('Modalità offline e aggiornamenti automatici non disponibili in questo browser.')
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
   if(request===offlineRequest)offline(ok?'Puoi usare Tasca senza connessione in questo browser.':
    'Disponibilità offline non confermata. Riapri Tasca con una connessione.')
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
  check.textContent=ready?'Aggiorna ora':'Verifica aggiornamenti'
  status.textContent=applying?'Aggiornamento in corso…':ready?'Una nuova versione è pronta.':message
 }
 function observeInstallation(){
  const worker=registration.installing
  if(!worker||worker===observedWorker)return
  observedWorker=worker
  render('Download in corso…')
  worker.addEventListener('statechange',()=>{
   if(worker!==observedWorker)return
   if(worker.state==='installed'&&registration.active){
    deferred=false
    render('Installazione in corso…')
   }
   if(worker.state==='activated')render('Tasca è aggiornata.')
   if(worker.state==='redundant')render('Download non riuscito. Riprova più tardi.')
  })
 }

 async function verify(){
  if(checking||applying)return
  checking=true
  lastAttempt=Date.now()
  render('Verifica in corso…')
  try{
   if(!registration){
    registration=await workers.register('./sw.js',{updateViaCache:'none'})
    registration.addEventListener('updatefound',observeInstallation)
    observeInstallation()
   }
   if(!navigator.onLine)throw Error()
   if(registration.active&&!registration.installing&&!registration.waiting)await registration.update()
   lastChecked.textContent='Ultimo controllo · '+new Date().toLocaleString('it-IT',{dateStyle:'short',timeStyle:'short'})
   checking=false
   render(registration.installing?'Download in corso…':'Tasca è aggiornata.')
  }catch{
   checking=false
   render('Verifica non riuscita. Riprova quando sei online.')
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
   render('Aggiornamento non completato. Riprova.')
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
