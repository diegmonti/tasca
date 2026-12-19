const scanner=$('#scanner'),video=$('#camera'),scanStatus=$('#scanstatus'),photo=$('#photo')
let session=0,stream,frame
const surface=document.createElement('canvas'),ctx=surface.getContext('2d',{willReadFrequently:true})
function stopStream(){
 clearTimeout(frame)
 stream?.getTracks().forEach(track=>track.stop())
 stream=null;video.srcObject=null;video.hidden=true;video.style.display='none'
 surface.width=surface.height=0
}
function cancelScan(){session++;stopStream();if(scanner.open)scanner.close()}
scanner.onclose=()=>{if(!scanner.open)cancelScan()}
editor.onclose=cancelScan
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scanner.open)cancelScan()})
window.addEventListener('pagehide',cancelScan)
function beginScan(message,title){
 $('#scanTitle').textContent=title
 stopStream();$('#choices').replaceChildren();scanStatus.textContent=message
 if(!scanner.open)scanner.showModal()
 return ++session
}
function pixels(source,w,h,max){
 if(!w||!h)throw Error('Immagine vuota.')
 const ratio=Math.min(1,max/Math.max(w,h))
 surface.width=Math.round(w*ratio);surface.height=Math.round(h*ratio)
 ctx.drawImage(source,0,0,surface.width,surface.height)
 return ctx.getImageData(0,0,surface.width,surface.height)
}
async function linearImage(c){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 barcode(c,svg)
 const img=new Image()
 img.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}))
 try{await img.decode();return pixels(img,img.naturalWidth,img.naturalHeight,3000)}
 finally{URL.revokeObjectURL(img.src)}
}
async function acceptResult(r,id){
 if(id!==session)return
 $('#choices').replaceChildren()
 scanStatus.textContent='Verifica del codice…'
 try{
  const c=Symbols.fromResult(r)
  barcode(c)
  await Symbols.verify(c,Symbols.modern(c.format)?null:await linearImage(c))
  if(id!==session)return
  fmt.value=c.format;$('#encoding').value=c.encoding||'text';fmt.onchange();Customize.refresh()
  $('#code').value=c.code
  $('#error').textContent=''
  $('#scanned').textContent='Codice letto ('+fmt.selectedOptions[0].text+'). '+($('#label').value.trim()?'Controlla i dati prima di salvare.':'Dai un nome alla carta e salvala.')
  cancelScan()
  if(!$('#label').value)$('#label').focus()
 }catch(e){if(id===session)scanStatus.textContent=e.message}
}
function results(found,id){
 stopStream()
 if(found.length===1)return acceptResult(found[0],id)
 scanStatus.textContent=found.length?'Ho trovato più codici. Scegli quello della carta.':'Nessun codice riconosciuto. Scegli una foto nitida che mostri tutto il codice e un po’ di spazio intorno.'
 for(const result of found){
  const button=document.createElement('button')
  const key=Object.keys(Symbols.formats).find(k=>Symbols.formats[k]===result.format)
  button.textContent=(Array.from(fmt.options).find(o=>o.value===key)?.text||result.format)+' · '+(result.contentType==='Text'?result.text.slice(0,32):result.bytes.length+' byte')
  button.onclick=()=>acceptResult(result,id)
  $('#choices').append(button)
 }
}
$('#live').onclick=async()=>{
 const id=beginScan('Per scansionare la carta, consenti a Tasca di usare la fotocamera.','Scansiona il codice')
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw Error()
  const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1600},height:{ideal:1200}},audio:false})
  if(id!==session){media.getTracks().forEach(t=>t.stop());return}
  stream=media;video.hidden=false;video.style.display='block';video.srcObject=media
  await video.play()
  if(id!==session)return
  scanStatus.textContent='Inquadra tutto il codice e tieni fermo il telefono.'
  async function loop(){
   if(id!==session)return
   try{
    if(video.readyState>=2){
     const found=await Symbols.read(pixels(video,video.videoWidth,video.videoHeight,1440),{tryHarder:false})
     if(id!==session)return
     if(found.length)return results(found,id)
    }
    frame=setTimeout(loop,240)
   }catch{if(id===session){stopStream();scanStatus.textContent='Scansione non disponibile. Riprova o scegli una foto.'}}
  }
  loop()
 }catch(e){
  if(id!==session)return
  stopStream()
  scanStatus.textContent=e.name==='NotAllowedError'?'Per scansionare la carta, abilita la fotocamera nelle impostazioni del browser o scegli una foto.':'Fotocamera non disponibile. Scegli una foto o chiudi per inserire il codice a mano.'
 }
}
$('#gallery').onclick=$('#instead').onclick=()=>{cancelScan();photo.click()}
photo.onchange=async()=>{
 const file=photo.files[0]
 if(!file)return
 photo.value=''
 const id=beginScan('Lettura della foto sul dispositivo…','Codice da foto')
 const img=new Image()
 try{
  if(file.size>35*1024*1024||file.type==='image/svg+xml')throw Error()
  img.src=URL.createObjectURL(file)
  await img.decode()
  if(id!==session)return
  const found=await Symbols.read(pixels(img,img.naturalWidth,img.naturalHeight,3000))
  if(id===session)results(found,id)
 }catch{if(id===session)scanStatus.textContent='Impossibile leggere la foto. Prova uno screenshot o un’immagine JPEG o PNG fino a 35 MB.'}
 finally{URL.revokeObjectURL(img.src)}
}

for(const control of [fmt,$('#encoding'),$('#code'),$('#label')]){
 control.addEventListener('input',()=>{
  $('#scanned').textContent=''
  $('#error').textContent=''
 })
}
