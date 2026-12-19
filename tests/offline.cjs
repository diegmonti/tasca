const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto')
const {version}=require('../package.json')
assert(fs.readFileSync('docs/index.html','utf8').includes('id="appVersion">'+version+'</span>'),'Verifica la versione mostrata in Tasca')
const generate=require('../scripts/offline.cjs')
const source=fs.readFileSync('docs/sw.js','utf8')
assert.equal(source,generate(),'Aggiorna il manifest con node scripts/offline.cjs')

async function run(path){
 const root='https://test.invalid'+path,handlers={},stores=new Map()
 let online=true,corrupt=false,activated=false
 const self={
  registration:{scope:root},
  addEventListener:(type,f)=>handlers[type]=f,
  clients:{claim:async()=>{}},
  skipWaiting:async()=>{activated=true}
 }
 const caches={
  keys:async()=>[...stores.keys()],
  delete:async k=>stores.delete(k),
  open:async key=>{
   if(!stores.has(key))stores.set(key,new Map())
   const data=stores.get(key)
   return {
    match:async k=>data.get(k)?.clone(),
    put:async(k,v)=>data.set(k,v),
    delete:async k=>data.delete(k)
   }
  }
 }
 const fetch=async(url,{integrity})=>{
  if(!online)throw Error('offline')
  assert(url.startsWith(root))
  const bytes=corrupt&&url===root?Buffer.from('stale page'):fs.readFileSync('docs/'+(url.slice(root.length)||'index.html'))
  if('sha256-'+createHash('sha256').update(bytes).digest('base64')!==integrity)throw Error('integrity')
  return new Response(bytes,{headers:{'content-type':url.endsWith('.js')?'text/javascript':'application/octet-stream'}})
 }
 vm.runInNewContext(source,{self,URL,caches,fetch})
 const lifecycle=(type,args={})=>{
  let pending
  handlers[type]({...args,waitUntil:p=>{pending=p}})
  assert(pending)
  return pending
 }
 const check=async()=>{
  let result
  await lifecycle('message',{data:'check-offline',ports:[{postMessage:value=>{result=value}}]})
  return result
 }
 const request=(url,method='GET')=>{
  let response
  handlers.fetch({request:{method,url},respondWith:p=>{response=p}})
  return response
 }
 const legacy=await caches.open('tasca-pages-v1')
 await legacy.put(root,new Response('old'))
 const other='https://test.invalid/other/'
 await legacy.put(other,new Response('unrelated'))
 const prefix='tasca-pages-'+encodeURIComponent(root)+':'
 const unrelated='tasca-pages-'+encodeURIComponent(other)+':v2'
 await caches.open(unrelated)
 await caches.open(prefix+'old')
 corrupt=true
 await assert.rejects(lifecycle('install'),/integrity/)
 assert(!activated)
 assert.equal(await (await legacy.match(root)).text(),'old')
 assert(stores.has(prefix+'old'))
 corrupt=false
 await lifecycle('install')
 assert(!activated)
 assert(stores.has(prefix+'old'))
 await lifecycle('message',{data:'activate-update'})
 assert(activated)
 await lifecycle('activate')
 assert.equal(await legacy.match(root),undefined)
 assert(await legacy.match(other))
 assert(stores.has(unrelated))
 assert(!stores.has(prefix+'old'))
 const data=stores.get([...stores.keys()].find(key=>key.startsWith(prefix)))
 online=false
 assert(await check())
 for(const url of [...data.keys(),root+'?code=111',root+'index.html',root+'#wallet=abc']){
  const res=await request(url)
  assert((await res.arrayBuffer()).byteLength)
 }
 assert.equal(request(root,'POST'),undefined)
 assert.equal(request(root+'unknown'),undefined)
 assert.equal(request(other),undefined)
 assert(data.delete(root+'app.js'))
 assert.equal(await check(),false)
 online=true
 assert(await check())
 online=false
 assert(await request(root+'app.js'))
 console.log(path,data.size,'assets available offline, upgrade and recovery OK')
}
run('/').then(()=>run('/tasca/'))
