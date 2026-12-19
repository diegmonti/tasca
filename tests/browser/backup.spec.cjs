const {test,expect}=require('@playwright/test')
const fs=require('node:fs/promises')

async function add(page,name,code){
 await page.click('#add')
 await page.fill('#label',name)
 await page.fill('#code',code)
 await page.locator('#editor form .primary').click()
 await expect(page.locator('#name')).toHaveText(name)
}

test('solo un backup completo aggiorna il promemoria e la data',async({page})=>{
 await page.goto('/')
 const reminder=page.locator('#backupReminder')
 await expect(reminder).toBeHidden()
 await add(page,'Caffè','00421')
 await add(page,'Libreria','96543')
 await reminder.click()
 await page.check('#chooseBackup')
 await expect(page.locator('#download')).toBeDisabled()
 await expect(page.locator('#copyAll')).toBeHidden()
 await page.getByLabel(/Caffè · CODE128/).check()
 const partial=page.waitForEvent('download')
 await page.click('#download')
 const file=await partial
 expect(file.suggestedFilename()).toMatch(/^tasca-selezione-\d{4}-\d{2}-\d{2}\.json$/)
 const saved=JSON.parse(await fs.readFile(await file.path(),'utf8'))
 expect(saved.cards.map(c=>c.name)).toEqual(['Caffè'])
 await expect(page.locator('#backupDate')).toContainText('Nessun backup')
 await page.uncheck('#chooseBackup')
 const complete=page.waitForEvent('download')
 await page.click('#download')
 expect((await complete).suggestedFilename()).toMatch(/^tasca-\d{4}-\d{2}-\d{2}\.json$/)
 await expect(page.locator('#backupDate')).toContainText('Ultima esportazione')
 await page.reload()
 await page.click('#expand')
 await page.locator('#big button').click()
 await page.click('#portfolio')
 await expect(page.locator('#backupChanges')).toContainText('corrispondono')
 await page.locator('#tools button[data-icon=close]').click()
 await expect(reminder).toBeHidden()
 await page.click('#favorite')
 await page.reload()
 await expect(reminder).toContainText('Aggiorna')
 await reminder.click()
 await expect(page.locator('#backupChanges')).toContainText('modifiche')
})

test('condivisione nativa annullata e riuscita, persistenza su richiesta',async({page})=>{
 await page.addInitScript(()=>{
  Object.defineProperties(navigator,{
   canShare:{value:data=>data.files[0].type==='application/json'},
   share:{value:async({files})=>{
    if(!window.retry){window.retry=true;throw new DOMException('Annullato','AbortError')}
    window.shared=JSON.parse(await files[0].text())
   }},
   storage:{value:{persisted:async()=>false,persist:async()=>true}}
  })
 })
 await page.goto('/')
 await add(page,'Edicola','04567')
 await page.click('#portfolio')
 await page.click('#shareBackup')
 await expect(page.locator('#backupDate')).toContainText('Nessun backup')
 await page.click('#shareBackup')
 await expect(page.locator('#backupDate')).toContainText('Ultima esportazione')
 expect(await page.evaluate(()=>window.shared.cards[0].code)).toBe('04567')
 await page.click('#backupStorage summary')
 await expect(page.locator('#cardBytes')).toContainText('KiB')
 await page.click('#persistStorage')
 await expect(page.locator('#persistState')).toContainText('attiva')
})
