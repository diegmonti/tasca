const {test,expect}=require('@playwright/test')
const oldCard={name:'Spesa',code:'000412',format:'CODE128',theme:0,favorite:true}

test('la migrazione conserva le carte, i link escludono note e statistiche',async({page})=>{
 await page.goto('/')
 await page.evaluate(card=>localStorage.setItem('tasca.v1',JSON.stringify([card])),oldCard)
 await page.reload()
 const stored=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tasca.v2')).cards[0])
 const original=await stored()
 expect(original).toMatchObject(oldCard)
 expect(original.id).toBeTruthy()
 await page.click('#expand')
 await page.click('#big button')
 await page.click('#edit')
 await page.fill('#notes','Tessera personale')
 await page.click('#editor form .primary')
 await expect(page.locator('#editor')).toBeHidden()
 await page.reload()
 expect(await stored()).toMatchObject({...original,notes:'Tessera personale',useCount:1})
 const shared=await page.evaluate(async()=>{
  const texts=[]
  Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>texts.push(value)}})
  await document.querySelector('#link').onclick()
  document.querySelector('#portfolio').click()
  await document.querySelector('#copyAll').onclick()
  const hashes=texts.map(text=>new URLSearchParams(new URL(text).hash.slice(1)))
  return [Object.fromEntries(hashes[0]),...(await Wallet.decode(hashes[1].get('wallet')))]
 })
 expect(shared).toHaveLength(2)
 for(const card of shared){
  expect(card.code).toBe(oldCard.code)
  for(const field of ['id','favorite','notes','useCount','lastUsedAt'])expect(card).not.toHaveProperty(field)
 }
})

test('ripristina un backup v1 e protegge le modifiche in altre schede',async({page,context})=>{
 await page.goto('/')
 await page.click('#portfolio')
 await page.setInputFiles('#file',{name:'v1.json',mimeType:'application/json',
  buffer:Buffer.from(JSON.stringify({version:1,cards:[oldCard]}))})
 await page.click('#importNow')
 await page.click('#combine')
 await expect(page.locator('#name')).toHaveText('Spesa')
 const other=await context.newPage()
 await other.goto('/')
 await other.click('#edit')
 await other.fill('#label','Modifica superata')
 await page.click('#favorite')
 await expect(page.locator('#favorite')).toHaveAttribute('aria-pressed','false')
 await other.click('#editor form .primary')
 await expect(other.locator('#error')).not.toBeEmpty()
 await page.reload()
 await expect(page.locator('#name')).toHaveText('Spesa')
 await expect(page.locator('#favorite')).toHaveAttribute('aria-pressed','false')
})
