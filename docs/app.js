ZXingWASM.prepareZXingModule({overrides:{locateFile:file=>new URL(file,location.href).href}})
const $=s=>document.querySelector(s), paths={
star:'M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z',
camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',photo:'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7v1',
plus:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19L19 5',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',link:'M9 15l6-6M10 7l3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3',edit:'M4 15L16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',
check:'M4 12l5 5L20 6',0:'M2 10h20l-3 10H5zM7 10l4-7m6 7-4-7M10 14v2m4-2v2',1:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',2:'M3 8h14v6q0 6-7 6t-7-6zM17 9h2a3 3 0 0 1 0 6h-2M7 3v2m5-2v2',3:'M2 5h20v14H2zM2 10h20M6 15h4'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const colors=['#6540dc','#176d61','#ae4829','#345fae']
const fruit='<svg viewBox="0 0 170 130" fill="none"><circle cx="102" cy="74" r="85" fill="#ffffff0e"/><g transform="rotate(15 97 77)"><circle cx="97" cy="84" r="51" fill="#ff9562"/><circle cx="97" cy="84" r="45" fill="#fff1bc"/>'+Array.from({length:8},(_,i)=>'<path transform="rotate('+45*i+' 97 84)" d="M95 77L80 49Q97 40 112 49L99 77Q97 81 95 77" fill="#ff8847"/>').join('')+'<path d="M95 33Q59 42 48 10Q78-2 95 33" fill="#b9f385"/><path d="M95 33Q98 2 128 2Q127 30 95 33" fill="#73e4ae"/></g><path fill="#fff4b6" d="M27 45q0 12 11 12-11 0-11 12 0-12-11-12 11 0 11-12M148 12q0 9 9 9-9 0-9 9 0-9-9-9 9 0 9-9"/></svg>'
const demos=[['Fresco Market','4006381333931','EAN13'],['Libreria Luna','0012345678','CODE128'],['Caffè Roma','96385074','EAN8']].map(([name,code,format],theme)=>({name,code,format,theme,demo:true}))
const key='tasca.v1',editor=$('#editor'),fmt=$('#format'),big=$('#big')
let cards=[],current,editing,timer,readable=true
const quantity=n=>n===1?'1 carta':n+' carte'
const savedCount=n=>quantity(n)+(n===1?' salvata':' salvate')
const storageError='Tasca non riesce a leggere le carte. Controlla che il browser consenta di salvare i dati del sito e riapri la pagina.'
document.querySelectorAll('dialog').forEach(d=>{
 const title=d.querySelector('h2')
 if(!title.id)title.id=d.id+'Title'
 d.setAttribute('aria-labelledby',title.id)
})
function notify(msg){clearTimeout(timer);$('#notice').hidden=false;$('#notice').textContent=msg;timer=setTimeout(()=>$('#notice').hidden=true,4000)}
function barcode(c,target=document.createElementNS('http://www.w3.org/2000/svg','svg')){
 if(Symbols.modern(c.format))return Symbols.validate(c)
 if(c.encoding!==undefined)throw Error('Codifica non supportata.')
 const {format,code}=c,n={EAN13:13,EAN8:8,UPC:12}[format]
 if(!Array.from(fmt.options).some(o=>o.value===format)||typeof code!=='string'||!/^([ -~]{1,32})$/.test(code)||!code.trim())throw Error('Controlla il formato. Usa fino a 32 caratteri senza accenti o a capo.')
 if(n&&!/^\d+$/.test(code))throw Error('Usa solo cifre, senza spazi o trattini.')
 if(n&&code.length!==n)throw Error('Hai inserito '+(code.length===1?'1 cifra':code.length+' cifre')+'. Per questo formato ne servono '+n+'.')
 if(format==='CODE39'&&!/^[A-Z0-9 .$/+%-]+$/.test(code))throw Error('Usa maiuscole, cifre o simboli Code 39 validi.')
 try{JsBarcode(target,code,{format,width:3,height:140,margin:0,marginLeft:36,marginRight:36,displayValue:false,flat:true})}catch{throw Error(n?'Le cifre non corrispondono al formato scelto. Ricontrolla il numero, inclusa l’ultima cifra.':'Controlla il formato e il codice oppure scansiona la carta.')}
 target.setAttribute('preserveAspectRatio','none')
}
function caption(c){
 return c.encoding==='hex'?Symbols.bytes(c).length+' byte · Dati binari':c.code.length>48?'Contenuto di '+c.code.length+' caratteri':c.code
}
async function display(c,selector){
 const host=$(selector),svg=host.querySelector('svg'),digits=host.querySelector('span')
 const old=host.querySelector('img')
 if(old){URL.revokeObjectURL(old.src);old.remove()}
 const ticket=host.ticket=Symbol()
 digits.textContent=caption(c)
 digits.classList.toggle('compact',!!c.encoding||c.code.length>24)
 svg.style.display=Symbols.modern(c.format)?'none':'block'
 if(!Symbols.modern(c.format)){barcode(c,svg);return}
 digits.textContent='Generazione in corso…'
 try{
  const blob=await Symbols.generate(c)
  if(host.ticket!==ticket)return
  const img=new Image()
  img.className='symbol';img.alt=c.format;img.src=URL.createObjectURL(blob)
  digits.before(img);digits.textContent=caption(c)
 }catch(e){if(host.ticket===ticket)digits.textContent='Codice non disponibile. '+e.message}
}
async function verifyCards(items){
 for(const c of items)if(Symbols.modern(c.format))await Symbols.verify(c)
}
try{cards=JSON.parse(localStorage.getItem(key)||'[]');cards.forEach(c=>{barcode(c);if(typeof c.name!=='string'||!colors[c.theme])throw Error()})}catch{cards=[];readable=false;$('#storageAlert').hidden=false;$('#storageAlert').textContent=storageError}
let incoming=null,revision=0
const search=$('#search'),order=$('#order'),favorite=$('#favorite')
const byName=new Intl.Collator('it',{sensitivity:'base',numeric:true})
const fold=name=>name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
try{if(localStorage.getItem('tasca.order')==='name')order.value='name'}catch{}
function orderedCards(){
 const query=fold(search.value.trim())
 return cards.filter(item=>fold(item.name).includes(query)).sort((a,b)=>
  Number(b.favorite===true)-Number(a.favorite===true)||
  (order.value==='name'?byName.compare(a.name,b.name):0))
}
search.oninput=renderList
order.onchange=()=>{
 try{localStorage.setItem('tasca.order',order.value)}catch{notify('Ordine applicato solo per questa sessione.')}
 renderList()
}
favorite.onclick=()=>{
 if(!cards.includes(current)||incoming)return
 const updated={...current}
 if(updated.favorite)delete updated.favorite
 else updated.favorite=true
 const next=cards.map(item=>item===current?updated:item)
 try{persist(next)}catch(e){notify(e.message);return}
 cards=next
 render(updated)
}
function render(c){
 $('#preview').hidden=!incoming
 $('#edit').hidden=!!incoming||!!c?.demo||!!c?.temp
 $('#add').hidden=!!incoming
 $('h1').textContent=incoming?'Anteprima':c?.temp?'Carta da link':c?.demo?'Prova Tasca':'Le mie carte'
 if(incoming){
  $('#source').textContent=incoming.source
  $('#summary').textContent=quantity(incoming.items.length)+' in anteprima. Le tue carte restano invariate finché non confermi.'
 }
 current=c
 $('article').hidden=!c;$('#empty').hidden=!!c;$('#saveTemp').hidden=!c?.temp
 if(c){
  display(c,'#show')
  $('#name').textContent=c.name;$('#tag').textContent=(c.demo?'Solo per prova · ':incoming?'Anteprima · ':c.temp?'Non salvata · ':'')+Array.from(fmt.options).find(o=>o.value===c.format).text
  $('#banner').style.setProperty('--tone',colors[c.theme]);$('#art').innerHTML=c.theme===0?fruit:'<div style="height:100%;padding:20px;transform:rotate(12deg);color:#ffffffaa">'+icon(c.theme)+'</div>'
 }
 favorite.hidden=!!incoming||!cards.includes(c)
 favorite.setAttribute('aria-pressed',String(c?.favorite===true))
 favorite.title=c?.favorite?'Rimuovi dalle preferite':'Aggiungi alle preferite'
 $('#organize').hidden=!!incoming||cards.length<2||!!c?.temp
 search.value=''
 renderList()
 $('#hint').textContent=incoming?'':c?.demo?'Tocca Aggiungi per salvare la tua prima carta. Gli esempi spariranno da soli.':cards.length?'Le carte restano in questo browser. Per conservarne una copia, apri Backup e link.':''
 if(c?.temp){const b=document.createElement('button');b.textContent='Torna alle mie carte';b.onclick=()=>{clearLink();start()};$('#hint').append(b)}
}
function renderList(){
 const c=current
 const list=incoming?incoming.items:cards.length?orderedCards():c?.demo?demos:[]
 $('#noMatches').hidden=!!list.length||$('#organize').hidden
 $('#heading').textContent=incoming?'Carte in anteprima':cards.length?'Carte salvate':list.length?'Carte di esempio':''
 $('#list').replaceChildren()
 list.forEach(item=>{
 const b=document.createElement('button'),color=colors[item.theme]
 b.className='tile';b.setAttribute('aria-pressed',item===c)
 b.innerHTML='<i style="color:'+color+';background:'+color+'19">'+icon(item.theme)+'</i><span></span>'+(item===c?icon('check'):'')
 b.querySelector('span').textContent=item.name
 const sub=document.createElement('small');sub.textContent=item.encoding?caption(item):'•••• '+item.code.slice(-4);b.querySelector('span').append(sub)
 if(item.favorite===true){
  const star=document.createElement('strong')
  star.className='star';star.setAttribute('aria-label','Preferita');star.innerHTML=icon('star')
  b.append(star)
 }
 b.onclick=()=>{if(!incoming)clearLink();render(item);window.scrollTo(0,0)};$('#list').append(b)
 })
}
function clearLink(){revision++;incoming=null;if(location.hash||location.search)history.replaceState(null,'',location.pathname)}
async function start(){
 search.value=''
 const ticket=++revision
 incoming=null
 if(big.open)big.close()
 if($('#importer').open)$('#importer').close()
 const p=new URLSearchParams(location.hash.slice(1)||location.search)
 if(p.has('wallet')){
  render(null)
  $('#empty').textContent='Apertura del link…'
  try{
   const items=await Wallet.decode(p.get('wallet'))
   await verifyCards(items);if(ticket===revision)preview(items,'Portafoglio da link')
  }catch(e){if(ticket===revision){clearLink();render(orderedCards()[0]||demos[0]);notify(e.message)}}
  finally{$('#empty').textContent='Aggiungi una carta per visualizzare il codice in cassa.'}
  return
 }
 if(p.has('code')){
 const c={code:p.get('code'),format:(p.get('format')||'CODE128').toUpperCase().replace('-',''),name:p.get('name')?.trim().slice(0,36)||'Carta fedeltà',theme:Number(p.get('theme'))||0,temp:true}
 if(c.format==='QRCODE')c.format='QR'
 if(c.format==='UPCA')c.format='UPC'
 if(p.has('encoding'))c.encoding=p.get('encoding')
 if(![0,1,2,3].includes(c.theme))c.theme=0
 try{barcode(c);await verifyCards([c]);if(ticket===revision)render(c);return}catch(e){clearLink();render(orderedCards()[0]||demos[0]);notify(e.message);return}
 }
 render(orderedCards()[0]||demos[0])
}
window.onhashchange=start;start()
$('#show').onclick=$('#expand').onclick=()=>{display(current,'#big');$('#big h2').textContent=current.name;big.showModal();syncWakeLock()}

// Keep the scanner-facing screen awake only while the enlarged code is visible.
let screenLock,lockRequest=0
async function syncWakeLock(){
 const ticket=++lockRequest
 if(!navigator.wakeLock)return
 try{
  if(!big.open||document.hidden){
   const lock=screenLock
   screenLock=null
   await lock?.release()
  }else if(!screenLock||screenLock.released){
   const lock=await navigator.wakeLock.request('screen')
   if(ticket===lockRequest)screenLock=lock
   else await lock.release()
  }
 }catch{} // Power-saving settings may prevent this optional feature.
}
big.addEventListener('close',syncWakeLock)
document.addEventListener('visibilitychange',syncWakeLock)
$('#link').onclick=async()=>{
 const {name,code,format,theme}=current,url=location.origin+location.pathname+'#'+new URLSearchParams({code,format,name,theme,...(current.encoding?{encoding:current.encoding}:{})})
 try{await navigator.clipboard.writeText(url);notify('Link della carta copiato. Chi lo riceve può leggere il codice.')}catch{prompt('Copia il link della carta. Chi lo riceve può leggere il codice.',url)}
}
function edit(c){
 editing=cards.includes(c)?c:null
 $('#title').textContent=editing?'Modifica carta':c?.temp?'Carta da link':'Nuova carta'
 $('#captureHint').textContent=c?'Per cambiare il codice, scansionalo di nuovo o scegli una foto.':'Scansiona la carta, scegli una foto o compila i campi a mano.'
 $('form .primary').textContent=editing?'Salva modifiche':'Salva carta'
 $('#remove').hidden=!editing
 $('#scanned').textContent='';$('#encoding').value=c?.encoding||'text';$('#error').textContent='';$('#label').value=c?.name||'';$('#code').value=c?.code||'';fmt.value=c?.format||'CODE128';$('#theme').selectedIndex=c?.theme||0;fmt.onchange();editor.showModal()
}
fmt.onchange=()=>{
 const two=Symbols.matrix(fmt.value)
 $('#encodingRow').hidden=!two
 if(!two)$('#encoding').value='text'
 $('#code').inputMode=['EAN8','EAN13','UPC','ITF'].includes(fmt.value)?'numeric':'text'
 const hex=$('#encoding').value==='hex'
 $('#codeLabel').textContent=hex?'Codice esadecimale':two?'Testo del codice':'Codice della carta'
 const tips={EAN13:'Inserisci le 13 cifre senza spazi.',EAN8:'Inserisci le 8 cifre senza spazi.',UPC:'Inserisci le 12 cifre senza spazi.',ITF:'Inserisci un numero pari di cifre.',CODABAR:'Includi la prima e l’ultima lettera, da A a D.',CODE39:'Usa lettere maiuscole, numeri o simboli Code 39.'}
 $('#codehelp').textContent=hex?'Lascia invariati i dati letti dalla carta. Se li inserisci a mano, usa due cifre per byte, ad esempio 00 FF.':tips[fmt.value]||(two?'Inserisci il testo esatto, inclusi eventuali spazi.':'Mantieni gli zeri iniziali. Se hai dubbi sul formato, scansiona la carta.')

}
$('#encoding').onchange=fmt.onchange
$('#add').onclick=()=>edit();$('#edit').onclick=$('#saveTemp').onclick=()=>edit(current.demo?null:current)
function save(next,c){
 try{persist(next)}catch(e){$('#error').textContent=e.message;return}
 const removed=next.length<cards.length
 cards=next;editor.close();clearLink();render(c)
 notify(removed?'Carta eliminata da questo browser.':editing?'Modifiche salvate.':'Carta salvata in questo browser.')
}
$('form').onsubmit=async e=>{
 e.preventDefault()
 const c={name:$('#label').value.trim(),code:$('#code').value,format:fmt.value,theme:$('#theme').selectedIndex}
 if(editing?.favorite===true)c.favorite=true
 if($('#encoding').value==='hex'){c.encoding='hex';c.code=c.code.replace(/\s/g,'').toUpperCase()}
 const submit=$('form .primary')
 if(submit.disabled)return
 submit.disabled=true
 try{const duplicate=cards.find(x=>x!==editing&&Wallet.id(x)===Wallet.id(c));if(duplicate)throw Error('Hai già salvato questo codice come «'+duplicate.name+'».');if(!c.name)throw Error('Inserisci un nome.');barcode(c);await verifyCards([c]);if(!editor.open)return;save(editing?cards.map(i=>i===editing?c:i):[c,...cards],c)}catch(err){$('#error').textContent=err.message}finally{submit.disabled=false}
}
$('#remove').onclick=()=>{if(confirm('Eliminare «'+editing.name+'» da questo browser? Questa operazione non si può annullare.')){const next=cards.filter(i=>i!==editing);save(next,next[0]||demos[0])}}

function persist(next){
 if(!readable)throw Error(storageError)
 if(new Blob([JSON.stringify({version:1,cards:next},null,2)]).size>Wallet.limit)throw Error('Il backup supererebbe 512 KB. Scarica una copia delle carte prima di liberare spazio.')
 if(next.length>1000)throw Error('Limite di 1000 carte superato.')
 if(JSON.stringify(cards)!==JSON.stringify(JSON.parse(localStorage.getItem(key)||'[]')))throw Error('Le carte sono cambiate in un’altra scheda. Ricarica la pagina e riprova.')
 try{localStorage.setItem(key,JSON.stringify(next))}catch{throw Error('Salvataggio non riuscito. Controlla lo spazio disponibile e i permessi del browser.')}
}
function preview(items,source){
 incoming={items,source}
 render(items[0])
 window.scrollTo(0,0)
}
const toolsDialog=$('#tools'),importDialog=$('#importer'),fileInput=$('#file')
$('#leave').onclick=()=>{clearLink();start()}
$('#portfolio').onclick=()=>{
 $('#fallback').hidden=true
 $('#fallback').value=''
 $('#issue').textContent=''
 $('#count').textContent=cards.length?savedCount(cards.length)+' in questo browser.':'Non hai ancora salvato carte. Puoi aprire un backup per recuperarle.'
 $('#copyAll').disabled=$('#download').disabled=!cards.length
 toolsDialog.showModal()
}
$('#copyAll').onclick=async()=>{
 $('#issue').textContent=''
 try{
  const url=location.origin+location.pathname+'#wallet='+await Wallet.encode(cards)
  try{
   await navigator.clipboard.writeText(url)
   toolsDialog.close()
   notify('Link copiato per '+quantity(cards.length)+'.')
  }catch{
   const field=$('#fallback')
   field.value=url;field.hidden=false;field.focus();field.select()
   $('#issue').textContent='Copia manualmente il link selezionato.'
  }
 }catch(e){$('#issue').textContent=e.message}
}
$('#download').onclick=()=>{
 try{
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([Wallet.backup(cards)],{type:'application/json'}))
  a.download='tasca.json'
  document.body.append(a);a.click();a.remove()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 }catch(e){$('#issue').textContent=e.message}
}
$('#upload').onclick=()=>fileInput.click()
fileInput.onchange=async()=>{
 const file=fileInput.files[0]
 if(!file)return
 fileInput.value=''
 try{
  if(file.size>Wallet.limit)throw Error('Questo file supera il limite di 512 KB. Scegli un backup più piccolo.')
  const items=Wallet.parse(await file.text());await verifyCards(items)
  toolsDialog.close();clearLink();preview(items,'Backup · '+file.name.slice(0,48))
 }catch(e){$('#issue').textContent=e.message}
}
$('#importNow').onclick=()=>{
 const items=incoming.items,combined=Wallet.merge(cards,items),unique=Wallet.merge([],items)
 const added=combined.length-cards.length
 const skipped=items.length-added
 const lost=cards.filter(c=>!unique.some(x=>Wallet.id(x)===Wallet.id(c))).length
 $('#totals').textContent=added===0?'Tutti i codici in anteprima sono già tra le tue carte.':(added===1?'Puoi aggiungere 1 nuova carta.':'Puoi aggiungere '+added+' nuove carte.')+(skipped?' '+(skipped===1?'Un duplicato verrà ignorato.':skipped+' duplicati verranno ignorati.'):'')+(cards.length?' Le carte già salvate resteranno invariate.':'')
 $('#combine').textContent=added?'Aggiungi '+quantity(added):'Nessuna nuova carta'
 $('#loss').textContent=cards.length?'Se sostituisci le tue carte, resteranno solo quelle in anteprima, con i nomi, le categorie e le preferenze importate.'+(lost?' Perderai '+quantity(lost)+'.':''):''
 $('#keep').hidden=!!added
 $('#keep').onclick=()=>{importDialog.close();clearLink();start()}
 $('#combine').hidden=!added;$('#combine').disabled=!added||!readable
 const identical=unique.length===cards.length&&unique.every((c,i)=>Wallet.id(c)===Wallet.id(cards[i])&&c.name===cards[i].name&&c.theme===cards[i].theme&&!!c.favorite===!!cards[i].favorite)
 $('#replace').hidden=!cards.length||identical
 $('#loss').hidden=$('#replace').hidden
 $('#replace').disabled=!readable
 $('#fail').textContent=readable?'':storageError
 function commit(next){
  try{persist(next)}catch(e){$('#fail').textContent=e.message;return}
  const selected=next.find(c=>Wallet.id(c)===Wallet.id(current))
  cards=next
  importDialog.close();clearLink();render(selected||cards[0])
  notify(savedCount(next.length)+' in questo browser.')
 }
 $('#combine').onclick=()=>commit(combined)
 $('#replace').onclick=()=>{
  if(confirm('Sostituire tutte le carte salvate? Nel browser resteranno solo le carte in anteprima ('+unique.length+'). Questa operazione non si può annullare.'))commit(unique)
 }
 importDialog.showModal()
}
async function offlineStatus(){
 const status=$('#offline')
 if(!('serviceWorker' in navigator)||!('caches' in window)){
  status.textContent='Modalità offline non disponibile in questo browser.'
  return
 }
 const channel=new MessageChannel()
 const timer=setTimeout(()=>{
  status.textContent='Tasca potrebbe richiedere una connessione. Riaprila mentre sei online.'
 },15000)
 try{
  const workers=navigator.serviceWorker
  try{
   await workers.register('./sw.js',{updateViaCache:'none'})
  }catch(error){
   // A previous installation can still be usable without network access.
   if(!workers.controller)throw error
  }
  const reg=await workers.ready
  const ready=await new Promise(resolve=>{
   channel.port1.onmessage=event=>resolve(event.data)
   reg.active.postMessage('check-offline',[channel.port2])
  })
  if(!ready)throw Error('Cache incompleta.')
  status.textContent='Puoi usare Tasca senza connessione in questo browser.'
 }catch(e){status.textContent='Preparazione offline non riuscita. Controlla la connessione e riapri Tasca.'}
 finally{clearTimeout(timer);channel.port1.close()}
}
offlineStatus()
