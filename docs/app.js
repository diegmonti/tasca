ZXingWASM.prepareZXingModule({overrides:{locateFile:file=>new URL(file,location.href).href}})
const $=s=>document.querySelector(s), paths={
star:'M12 2.8l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5-4.7-4.6 6.5-.9Z',
camera:'M3 7h4l2-3h6l2 3h4v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',photo:'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M16 7v1',
plus:'M12 4v16M4 12h16',close:'M5 5l14 14M5 19L19 5',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5',
expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',link:'M9 15l6-6M10 7l3-3a5 5 0 0 1 7 7l-3 3m-3 3-3 3a5 5 0 0 1-7-7l3-3',edit:'M4 15L16 3q1-1 2 0l3 3q1 1 0 2L9 20l-6 1zM14 5l5 5',
check:'M4 12l5 5L20 6'}
const icon=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
document.querySelectorAll('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const demos=[['Fresco Market','4006381333931','EAN13'],['Luna Books','0012345678','CODE128'],['Roma Café','96385074','EAN8']].map(([name,code,format],theme)=>({get name(){return t(name)},code,format,theme,demo:true}))
const editor=$('#editor'),fmt=$('#format'),big=$('#big')
let cards=[],current,editing,timer,readable=true
const quantity=n=>n===1?t('1 card'):t('{count} cards',{count:n})
const savedCount=n=>n===1?t('1 card saved'):t('{count} cards saved',{count:n})
const storageError=()=>t('Tasca can’t read your cards. Allow the browser to save site data and reopen the page.')
document.querySelectorAll('dialog').forEach(d=>{
 const title=d.querySelector('h2')
 if(!title.id)title.id=d.id+'Title'
 d.setAttribute('aria-labelledby',title.id)
})
function notify(msg){clearTimeout(timer);$('#notice').hidden=false;$('#notice').textContent=msg;timer=setTimeout(()=>$('#notice').hidden=true,4000)}
function barcode(c,target=document.createElementNS('http://www.w3.org/2000/svg','svg')){
 if(Symbols.modern(c.format))return Symbols.validate(c)
 if(c.encoding!==undefined)throw Error(t('Unsupported encoding.'))
 const {format,code}=c,n={EAN13:13,EAN8:8,UPC:12}[format]
 if(!Array.from(fmt.options).some(o=>o.value===format)||typeof code!=='string'||!/^([ -~]{1,32})$/.test(code)||!code.trim())throw Error(t('Check the format. Use up to 32 characters without accents or line breaks.'))
 if(n&&!/^\d+$/.test(code))throw Error(t('Use digits only, without spaces or hyphens.'))
 if(n&&code.length!==n)throw Error(t('You entered {digits}. This format requires {required}.',{digits:code.length===1?t('1 digit'):t('{count} digits',{count:code.length}),required:n}))
 if(format==='CODE39'&&!/^[A-Z0-9 .$/+%-]+$/.test(code))throw Error(t('Use uppercase letters, digits or valid Code 39 symbols.'))
 try{JsBarcode(target,code,{format,width:3,height:140,margin:0,marginLeft:36,marginRight:36,displayValue:false,flat:true})}catch{throw Error(n?t('The digits don’t match the selected format. Check the number, including the last digit.'):t('Check the format and code or scan the card.'))}
 target.setAttribute('preserveAspectRatio','none')
}
const byteCount=count=>count===1?'1 byte':t('{count} bytes',{count})
function caption(c){
 return c.encoding==='hex'?byteCount(Symbols.bytes(c).length)+t(' · Binary data'):c.code.length>48?t('{count} characters',{count:c.code.length}):c.code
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
 digits.textContent=t('Generating…')
 try{
  const blob=await Symbols.generate(c)
  if(host.ticket!==ticket)return
  const img=new Image()
  if(c.format==='QR')img.onload=()=>{
   const modules=img.naturalWidth/Symbols.imageScale
   img.style.setProperty('--qr-step',modules/window.devicePixelRatio+'px')
   img.classList.add('qr')
  }
  img.className='symbol';img.alt=c.format;img.src=URL.createObjectURL(blob)
  digits.before(img);digits.textContent=caption(c)
 }catch(e){if(host.ticket===ticket)digits.textContent=t('Code unavailable. ')+e.message}
}
async function verifyCards(items){
 for(const c of items)if(Symbols.modern(c.format))await Symbols.verify(c)
}
try{
 cards=CardStore.load()
}catch{
 readable=false
 $('#storageAlert').hidden=false
 $('#storageAlert').textContent=storageError()
}
let incoming=null,revision=0
const favorite=$('#favorite')
function orderedCards(){return Organize.ordered(cards)}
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
function paintStyle(host,card){
 const tone=Design.color(card)
 host.style.setProperty('--tone',tone)
 host.style.setProperty('--ink',Design.ink(tone))
 host.dataset.pattern=card.pattern||''
}

// The editor and the saved card use the same contrast and artwork.
function paintBanner(host,card,prefix=''){
 paintStyle(host,card)
 const art=host.querySelector('.card-art')
 art.innerHTML=Design.svg(Design.icon(card))
 host.querySelector('.card-name').textContent=card.name||t('Card name')
 const format=Array.from(fmt.options).find(option=>option.value===card.format)
 host.querySelector('.card-tag').textContent=prefix+(format?.text||card.format||'')
}

document.addEventListener('tascalanguagechange',()=>{
 if(!readable)$('#storageAlert').textContent=storageError()
 $('#notice').hidden=true
 render(current,true)
})
function render(c,keepFilters=false){
 $('#preview').hidden=!incoming
 $('#edit').hidden=!!incoming||!!c?.demo||!!c?.temp
 $('#add').hidden=!!incoming
 $('h1').textContent=incoming?t('Preview'):c?.temp?t('Linked card'):c?.demo?t('Try Tasca'):t('My cards')
 if(incoming){
  $('#source').textContent=incoming.source??t('Linked wallet')
  $('#summary').textContent=t('{cards} in preview. Your cards will stay the same until you confirm.',{cards:quantity(incoming.items.length)})
 }
 current=c
 $('article').hidden=!c;$('#empty').hidden=!!c;$('#saveTemp').hidden=!c?.temp
 if(c){
  display(c,'#show')
  paintBanner($('#banner'),c,c.demo?t('Sample · '):incoming?t('Preview · '):c.temp?t('Unsaved · '):'')
 }
 favorite.hidden=!!incoming||!cards.includes(c)
 favorite.setAttribute('aria-pressed',String(c?.favorite===true))
 favorite.title=c?.favorite?t('Remove from favorites'):t('Add to favorites')
 $('#organize').hidden=!!incoming||cards.length<2||!!c?.temp
 if(!keepFilters){Organize.reset(c);Organize.show(c)}
 renderList()
 $('#hint').textContent=incoming?'':c?.demo?t('Tap Add to save your first card. The sample cards will disappear automatically.'):''
 if(c?.temp){const b=document.createElement('button');b.textContent=t('Back to my cards');b.onclick=()=>{clearLink();start()};$('#hint').append(b)}
 window.Backup?.refresh()
}
function renderList(){
 const c=current
 const list=incoming?incoming.items:cards.length?orderedCards():c?.demo?demos:[]
 $('#noMatches').hidden=!!list.length||$('#organize').hidden
 $('#heading').textContent=incoming?t('Cards in preview'):cards.length?t('Saved cards'):list.length?t('Sample cards'):''
 $('#list').replaceChildren()
 list.forEach(item=>{
 const b=document.createElement('button')
 paintStyle(b,item)
 b.className='tile';b.setAttribute('aria-pressed',item===c)
 b.innerHTML='<i aria-hidden="true">'+Design.svg(Design.icon(item))+'</i><span></span>'+(item===c?icon('check'):'')
 b.querySelector('span').textContent=item.name
 const sub=document.createElement('small');sub.textContent=item.encoding?caption(item):'•••• '+item.code.slice(-4);b.querySelector('span').append(sub)
 if(item.favorite===true){
  const star=document.createElement('strong')
  star.className='star';star.setAttribute('aria-label',t('Favorite'));star.innerHTML=icon('star')
  b.append(star)
 }
 b.onclick=()=>{if(!incoming)clearLink();render(item);window.scrollTo(0,0)};$('#list').append(b)
 })
}
function clearLink(){revision++;incoming=null;if(location.hash||location.search)history.replaceState(null,'',location.pathname)}
async function start(){
 Organize.reset()
 const ticket=++revision
 incoming=null
 if(big.open)big.close()
 if($('#importer').open)$('#importer').close()
 const p=new URLSearchParams(location.hash.slice(1)||location.search)
 if(p.has('wallet')){
  render(null)
  $('#empty').textContent=t('Opening link…')
  try{
   const items=await Wallet.decode(p.get('wallet'))
   await verifyCards(items);if(ticket===revision)preview(items)
  }catch(e){if(ticket===revision){clearLink();render(orderedCards()[0]||demos[0]);notify(e.message)}}
  finally{$('#empty').textContent=t('Add a card to show its code at checkout.')}
  return
 }
 if(p.has('code')){
 const c={code:p.get('code'),format:(p.get('format')||'CODE128').toUpperCase().replace('-',''),get name(){return p.get('name')?.trim().slice(0,36)||t('Loyalty card')},theme:Number(p.get('theme'))||0,temp:true}
 if(c.format==='QRCODE')c.format='QR'
 if(c.format==='UPCA')c.format='UPC'
 if(p.has('encoding'))c.encoding=p.get('encoding')
 if(!Design.validTheme(c.theme))c.theme=0
 try{barcode(c);await verifyCards([c]);if(ticket===revision)render(c);return}catch(e){clearLink();render(orderedCards()[0]||demos[0]);notify(e.message);return}
 }
 render(orderedCards()[0]||demos[0])
}
window.onhashchange=start;start()
$('#show').onclick=$('#expand').onclick=()=>{display(current,'#big');$('#big h2').textContent=current.name;big.showModal();syncWakeLock();Organize.recordUse()}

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
 try{await navigator.clipboard.writeText(url);notify(t('Card link copied. Anyone who receives it can read the code.'))}catch{prompt(t('Copy the card link. Anyone who receives it can read the code.'),url)}
}
function edit(c){
 Organize.edit(c)
 editing=cards.includes(c)?c:null
 $('#title').textContent=editing?t('Edit card'):c?.temp?t('Linked card'):t('New card')
 $('#captureHint').textContent=c?t('To change the code, scan it again or choose a photo.'):t('Scan the card, choose a photo or fill in the fields manually.')
 $('form .primary').textContent=editing?t('Save changes'):t('Save card')
 $('#remove').hidden=!editing
 $('#scanned').textContent='';$('#encoding').value=c?.encoding||'text';$('#error').textContent='';$('#label').value=c?.name||'';$('#code').value=c?.code||'';fmt.value=c?.format||'CODE128';$('#theme').value=String(c?.theme??0);fmt.onchange();editor.showModal()
 Customize.edit(c)
}
fmt.onchange=()=>{
 const two=Symbols.matrix(fmt.value)
 $('#encodingRow').hidden=!two
 if(!two)$('#encoding').value='text'
 $('#code').inputMode=['EAN8','EAN13','UPC','ITF'].includes(fmt.value)?'numeric':'text'
 const hex=$('#encoding').value==='hex'
 $('#codeLabel').textContent=hex?t('Hex code'):two?t('Code text'):t('Card code')
 const tips={EAN13:t('Enter all 13 digits without spaces.'),EAN8:t('Enter all 8 digits without spaces.'),UPC:t('Enter all 12 digits without spaces.'),ITF:t('Enter an even number of digits.'),CODABAR:t('Include the first and last letters, A through D.'),CODE39:t('Use uppercase letters, numbers or Code 39 symbols.')}
 $('#codehelp').textContent=hex?t('Keep the scanned data unchanged. For manual entry, use two digits per byte, such as 00 FF.'):tips[fmt.value]||(two?t('Enter the exact text, including any spaces.'):t('Keep leading zeros. If you’re unsure of the format, scan the card.'))

}
$('#encoding').onchange=fmt.onchange
$('#add').onclick=()=>edit();$('#edit').onclick=$('#saveTemp').onclick=()=>edit(current.demo?null:current)
function save(next,c){
 try{persist(next)}catch(e){$('#error').textContent=e.message;return}
 const removed=next.length<cards.length
 cards=next;editor.close();clearLink();render(c)
 notify(removed?t('Card deleted from this browser.'):editing?t('Changes saved.'):t('Card saved in this browser.'))
}
$('form').onsubmit=async e=>{
 e.preventDefault()
 const c={name:$('#label').value.trim(),code:$('#code').value,format:fmt.value,theme:Number($('#theme').value)}
 Organize.apply(c,editing)
 Customize.apply(c)
 if(c.color)c.color=c.color.toUpperCase()
 if(editing)c.id=editing.id
 if(editing?.favorite===true)c.favorite=true
 if($('#encoding').value==='hex'){c.encoding='hex';c.code=c.code.replace(/\s/g,'').toUpperCase()}
 const submit=$('form .primary')
 if(submit.disabled)return
 submit.disabled=true
 try{const duplicate=cards.find(x=>x!==editing&&Wallet.id(x)===Wallet.id(c));if(duplicate)throw Error(t('You already saved this code as “{name}”.',{name:duplicate.name}));if(!c.name)throw Error(t('Enter a name.'));barcode(c);await verifyCards([c]);if(!editor.open)return;save(editing?cards.map(i=>i===editing?c:i):[c,...cards],c)}catch(err){$('#error').textContent=err.message}finally{submit.disabled=false}
}
$('#remove').onclick=()=>{if(confirm(t('Delete “{name}” from this browser? This cannot be undone.',{name:editing.name}))){const next=cards.filter(i=>i!==editing);save(next,next[0]||demos[0])}}

function persist(next){
 if(!readable)throw Error(storageError())
 CardStore.save(next)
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
 $('#count').textContent=cards.length?savedCount(cards.length)+t(' in this browser.'):t('You haven’t saved any cards yet. Open a backup to restore them.')
 $('#copyAll').disabled=$('#download').disabled=!cards.length
 toolsDialog.showModal()
 window.Backup?.refresh()
}
$('#copyAll').onclick=async()=>{
 $('#issue').textContent=''
 try{
  const url=location.origin+location.pathname+'#wallet='+await Wallet.encode(cards)
  try{
   await navigator.clipboard.writeText(url)
   toolsDialog.close()
   notify(t('Link copied for {cards}.',{cards:quantity(cards.length)}))
  }catch{
   const field=$('#fallback')
   field.value=url;field.hidden=false;field.focus();field.select()
   $('#issue').textContent=t('Copy the selected link manually.')
  }
 }catch(e){$('#issue').textContent=e.message}
}
$('#upload').onclick=()=>fileInput.click()
fileInput.onchange=async()=>{
 const file=fileInput.files[0]
 if(!file)return
 fileInput.value=''
 try{
  if(file.size>Wallet.limit)throw Error(t('This file exceeds the limit of {limit} KB. Choose a smaller backup.',{limit:Wallet.limit/1024}))
  const items=Wallet.parse(await file.text());await verifyCards(items)
  toolsDialog.close();clearLink();preview(items,'Backup · '+file.name.slice(0,48))
 }catch(e){$('#issue').textContent=e.message}
}
$('#importNow').onclick=()=>{
 const items=incoming.items,combined=Wallet.merge(cards,items),unique=Wallet.merge([],items)
 const added=combined.length-cards.length
 const skipped=items.length-added
 const lost=cards.filter(c=>!unique.some(x=>Wallet.id(x)===Wallet.id(c))).length
 $('#totals').textContent=added===0?t('All codes in the preview are already in your wallet.'):(added===1?t('You can add 1 new card.'):t('You can add {added} new cards.',{added}))+(skipped?' '+(skipped===1?t('One duplicate will be skipped.'):t('{skipped} duplicates will be skipped.',{skipped})):'')+(cards.length?t(' Your saved cards will stay the same.'):'')
 $('#combine').textContent=added?t('Add {cards}',{cards:quantity(added)}):t('No new cards')
 $('#loss').textContent=cards.length?t('Replacing your cards keeps only the cards in the preview, including their imported styles, notes and usage statistics.')+(lost?t(' You will lose {cards}.',{cards:quantity(lost)}):''):''
 $('#keep').hidden=!!added
 $('#keep').onclick=()=>{importDialog.close();clearLink();start()}
 $('#combine').hidden=!added;$('#combine').disabled=!added||!readable
 const fields=['name','theme','color','icon','pattern','favorite','notes','useCount','lastUsedAt']
 const identical=unique.length===cards.length&&unique.every((c,i)=>
  Wallet.id(c)===Wallet.id(cards[i])&&fields.every(field=>c[field]===cards[i][field]))
 $('#replace').hidden=!cards.length||identical
 $('#loss').hidden=$('#replace').hidden
 $('#replace').disabled=!readable
 $('#fail').textContent=readable?'':storageError()
 function commit(next){
  try{persist(next)}catch(e){$('#fail').textContent=e.message;return}
  const selected=next.find(c=>Wallet.id(c)===Wallet.id(current))
  cards=next
  importDialog.close();clearLink();render(selected||cards[0])
  notify(savedCount(next.length)+t(' in this browser.'))
 }
 $('#combine').onclick=()=>commit(combined)
 $('#replace').onclick=()=>{
  if(confirm(t('Replace all saved cards? This browser will keep only the cards in the preview ({count}). This cannot be undone.',{count:unique.length})))commit(unique)
 }
 importDialog.showModal()
}
