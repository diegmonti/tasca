const {test,expect}=require('@playwright/test')

test('Search, favorites and persistent sorting with legacy data',async({page})=>{
 await page.setViewportSize({width:320,height:680})
 await page.goto('/')
 await page.evaluate(()=>{
  localStorage.setItem('tasca.v1',JSON.stringify(['Zeta','Caffè','Alfa'].map((name,i)=>({
   name,theme:i,format:'CODE128',code:'0000'+i
  }))))
 })
 await page.reload()
 const list=page.locator('.tile'),search=page.locator('#search')
 await expect(list.first()).toContainText('Zeta')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320)
 await search.fill('xyz')
 await expect(page.locator('#noMatches')).toBeVisible()
 await search.fill('CAFFE')
 await expect(list).toHaveCount(1)
 await list.first().click()
 await expect(page.locator('#name')).toHaveText('Caffè')
 await page.locator('#favorite').click()
 await page.locator('#order').selectOption('name')
 await expect(list.nth(1)).toContainText('Alfa')
 await page.locator('#edit').click()
 await page.locator('#label').fill('Mercato')
 await page.locator('form .primary').click()
 await expect(list.first()).toContainText('Mercato')
 await page.reload()
 await expect(page.locator('#name')).toHaveText('Mercato')
 await expect(page.locator('#favorite')).toHaveAttribute('aria-pressed','true')
 await expect(page.locator('#order')).toHaveValue('name')
 await page.locator('#favorite').click()
 await expect(list.first()).toContainText('Alfa')
 await page.locator('#order').selectOption('new')
 await expect(list.first()).toContainText('Zeta')
})

test('Keep the screen awake only while a code is enlarged',async({page})=>{
 await page.addInitScript(()=>{
  window.lockCount=0
  Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{
   window.lockCount++
   return {release:async()=>window.lockCount--}
  }}})
 })
 await page.goto('/')
 await expect(page.locator('#favorite')).toBeHidden()
 await page.locator('#expand').click()
 await expect.poll(()=>page.evaluate(()=>window.lockCount)).toBe(1)
 await page.locator('#big button').click()
 await expect.poll(()=>page.evaluate(()=>window.lockCount)).toBe(0)
})
