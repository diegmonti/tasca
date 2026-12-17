const version='tasca-pages-v1'
const root=self.registration.scope
const assets=['./','app.js','wallet.js','symbols.js','scan.js','zxing.js','zxing_full.wasm','JsBarcode.all.min.js','manifest.webmanifest','icon192.png','icon512.png','icon180.png'].map(file=>new URL(file,root).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
 const cache=await caches.open(version)
 for(const url of assets){
  if(await cache.match(url,{ignoreVary:true}))continue
  const response=await fetch(url,{cache:'reload',redirect:'error'})
  if(!response.ok||response.redirected)throw Error('Risorsa non disponibile')
  if(url===root&&!(await response.clone().text()).includes('id="portfolio"'))throw Error('Pagina inattesa')
  await cache.put(url,response)
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('tasca-pages-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.hash='';url.search=''
 const key=url.href===root+'index.html'?root:url.href
 if(assets.includes(key))event.respondWith(caches.open(version).then(cache=>cache.match(key,{ignoreVary:true})).then(hit=>hit||fetch(event.request)))
})
