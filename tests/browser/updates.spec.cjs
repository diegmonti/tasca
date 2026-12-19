const {test,expect}=require('@playwright/test')
const {createServer}=require('node:http')
const {createHash}=require('node:crypto')
const {readFileSync,existsSync}=require('node:fs')
const {extname}=require('node:path')

// Serve two consecutive releases from one isolated origin without changing the checkout.
test('aggiornamento rinviabile senza perdere la modifica aperta in un’altra scheda',async({page,context})=>{
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.wasm':'application/wasm','.png':'image/png','.webmanifest':'application/manifest+json'}
 const html=readFileSync('docs/index.html','utf8')
 const next=html.replace(/id="appVersion">\d+\.\d+\.\d+</,'id="appVersion">9.9.9<')
 const digest=text=>'sha256-'+createHash('sha256').update(text).digest('base64')
 const updated=readFileSync('docs/sw.js','utf8')
  .replace(digest(html),digest(next)).replace("const revision='","const revision='test-")
 let published=false
 const server=createServer((req,res)=>{
  const path=req.url==='/'?'index.html':req.url.slice(1)
  if(!/^[a-zA-Z0-9._-]+$/.test(path)||!types[extname(path)]||!existsSync('docs/'+path)){
   res.writeHead(404).end()
   return
  }
  res.writeHead(200,{'content-type':types[extname(path)],'cache-control':'no-store'})
  res.end(published&&path==='index.html'?next:published&&path==='sw.js'?updated:readFileSync('docs/'+path))
 })
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 try{
  const url='http://127.0.0.1:'+server.address().port+'/'
  await page.goto(url)
  await page.click('[data-icon="info"]')
  await expect(page.locator('#offlineInfo')).toContainText('Puoi usare')
  await expect(page.locator('#updateBanner')).toBeHidden()
  const editor=await context.newPage()
  await editor.goto(url)
  await editor.click('#add')
  await editor.fill('#label','In modifica')

  published=true
  await page.click('#checkUpdate')
  await expect(page.locator('#checkUpdate')).toHaveText('Aggiorna ora')
  await page.keyboard.press('Escape')
  await page.click('#deferUpdate')
  await expect(page.locator('#updateBanner')).toBeHidden()
  await page.click('[data-icon="info"]')
  await page.click('#checkUpdate')
  await expect(page.locator('#appVersion')).toHaveText('9.9.9')
  await expect(page.locator('#updateBanner')).toBeHidden()
  await expect(editor.locator('#label')).toHaveValue('In modifica')
  await editor.keyboard.press('Escape')
  await editor.click('#applyUpdate')
  await expect(editor.locator('#appVersion')).toHaveText('9.9.9')
 }finally{
  server.close()
  server.closeAllConnections()
 }
})

test('in assenza di rete distingue la cache locale dal controllo aggiornamenti',async({page,context})=>{
 await page.goto('/')
 await page.click('[data-icon="info"]')
 await expect(page.locator('#offlineInfo')).toContainText('Puoi usare')
 await context.setOffline(true)
 await page.click('#checkUpdate')
 await expect(page.locator('#updateStatus')).toContainText('Verifica non riuscita')
 await expect(page.locator('#offlineInfo')).toContainText('Puoi usare')
})
