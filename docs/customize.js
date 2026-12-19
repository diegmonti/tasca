const Customize=(()=>{
 const get=id=>document.getElementById(id)
 let initialized=false
 let color,icon,pattern

 function choice(parent,key,value,title,svg=''){
  const label=document.createElement('label')
  const radio=document.createElement('input')
  radio.type='radio'
  radio.name=key
  radio.value=value
  radio.setAttribute('aria-label',title)
  label.title=title
  const mark=document.createElement('span')
  mark.setAttribute('aria-hidden','true')
  if(!value){
   label.className='style-default'
   mark.textContent='Dalla categoria'
  }else if(key==='color'){
   mark.style.backgroundColor=value
   mark.style.color=Design.ink(value)
   mark.textContent='✓'
   radio.dataset.color=value
  }else{
   mark.innerHTML=svg
   radio.dataset.symbol=value
  }
  label.append(radio,mark)
  parent.append(label)
 }

 function initialize(){
  const swatches=get('swatches')
  choice(swatches,'color','','Colore della categoria')
  for(const entry of Design.palette)choice(swatches,'color',entry.color,entry.name)
  const icons=get('iconOptions')
  choice(icons,'icon','','Icona della categoria')
  const groups=new Map()
  for(const entry of Design.icons){
   if(!groups.has(entry.group)){
    const heading=document.createElement('strong')
    heading.textContent=entry.group
    const grid=document.createElement('div')
    grid.className='style-grid'
    grid.setAttribute('role','group')
    grid.setAttribute('aria-label',entry.group)
    groups.set(entry.group,grid)
    icons.append(heading,grid)
   }
   choice(groups.get(entry.group),'icon',entry.id,entry.name,Design.svg(entry.id))
  }
  get('customize').addEventListener('change',event=>{
   const input=event.target
   if(input.type!=='radio')return
   if(input.name==='color')color=input.value
   if(input.name==='icon')icon=input.value
   if(input.name==='pattern')pattern=input.value
   refresh()
  })
  get('customColor').oninput=event=>{
   color=event.target.value
   refresh()
  }
  get('resetStyle').onclick=()=>{
   color=icon=pattern=''
   refresh()
   get('customize').querySelector('summary').focus()
  }
  get('label').addEventListener('input',refresh)
  get('theme').addEventListener('change',refresh)
  get('format').addEventListener('change',refresh)
  initialized=true
 }

 function apply(card){
  for(const [key,value] of Object.entries({color,icon,pattern})){
   if(value)card[key]=value
   else delete card[key]
  }
 }

 function refresh(){
  if(!initialized)return
  const card={name:get('label').value.trim()||'Nome della carta',theme:get('theme').selectedIndex,format:get('format').value}
  apply(card)
  paintBanner(get('stylePreview'),card)
  get('customColor').value=Design.color(card)
  for(const radio of get('customize').querySelectorAll('input[type="radio"]')){
   radio.checked=radio.value===(card[radio.name]||'')
  }
 }

 function edit(card){
  if(!initialized)initialize()
  color=card?.color?.toLowerCase()||''
  icon=card?.icon||''
  pattern=card?.pattern||''
  get('customize').open=false
  get('editor').scrollTop=0
  refresh()
 }
 return {edit,apply,refresh}
})()
