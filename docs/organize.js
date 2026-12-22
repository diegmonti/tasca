const Organize=(()=>{
 const search=document.querySelector('#search')
 const order=document.querySelector('#order')
 const category=document.querySelector('#category')
 const notes=document.querySelector('#notes')
 const details=document.querySelector('#cardNotes')
 const collator=()=>new Intl.Collator(I18n.locale,{sensitivity:'base',numeric:true})
 let byName=collator()
 document.addEventListener('tascalanguagechange',()=>{byName=collator()})
 const fold=name=>name.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
 const comparisons=new Map([
  ['new',()=>0],
  ['name',(a,b)=>byName.compare(a.name,b.name)],
  ['recent',(a,b)=>(b.lastUsedAt||0)-(a.lastUsedAt||0)],
  ['frequent',(a,b)=>(b.useCount||0)-(a.useCount||0)]
 ])
 const editorCategory=document.querySelector('#theme')
 for(const {id,name} of Design.categories){
  for(const select of [editorCategory,category]){
   const option=new Option('',String(id))
   I18n.bind(name,value=>{option.text=value})
   select.add(option)
  }
 }
 try{
  const saved=localStorage.getItem('tasca.order')
  if(comparisons.has(saved))order.value=saved
 }catch{}
 search.oninput=category.onchange=()=>renderList()
 order.onchange=()=>{
  try{localStorage.setItem('tasca.order',order.value)}catch{notify(t('Sort order applies only to this session.'))}
  renderList()
 }

 function ordered(items){
  const query=fold(search.value.trim())
  const theme=category.value
  const compare=comparisons.get(order.value)
  return items.filter(item=>(!theme||String(item.theme)===theme)&&fold(item.name).includes(query))
   .sort((a,b)=>Number(b.favorite===true)-Number(a.favorite===true)||compare(a,b))
 }
 function reset(card){
  search.value=''
  if(!card||card.temp||String(card.theme)!==category.value)category.value=''
 }
 function show(card){
  details.open=false
  details.hidden=!card?.notes
  details.querySelector('p').textContent=card?.notes||''
 }
 function edit(card){
  notes.value=card?.notes||''
 }
 function apply(card,original){
  const text=notes.value.trim()
  if(text)card.notes=text
  else delete card.notes
  if(original?.lastUsedAt)card.lastUsedAt=original.lastUsedAt
  if(original?.useCount)card.useCount=original.useCount
 }
 function recordUse(){
  if(incoming||!cards.includes(current))return
  const updated={...current,lastUsedAt:Date.now(),useCount:Math.min(Number.MAX_SAFE_INTEGER,(current.useCount||0)+1)}
  const next=cards.map(card=>card===current?updated:card)
  try{persist(next)}catch{
   // Leave the enlarged code available even when quota or another tab prevents a write.
   big.addEventListener('close',()=>notify(t('Couldn’t record this use. Reload Tasca and check available storage.')),{once:true})
   return
  }
  cards=next
  render(updated)
 }
 return {ordered,reset,show,edit,apply,recordUse}
})()
