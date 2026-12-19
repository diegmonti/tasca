const {test,expect}=require('@playwright/test')

test.use({hasTouch:true,viewport:{width:360,height:640}})

test('lo scorrimento touch resta nella finestra anche a fine corsa',async({page,context})=>{
 const session=await context.newCDPSession(page)
 const swipe=async(x,y,dy)=>{
  const touch=(type,y)=>session.send('Input.dispatchTouchEvent',{
   type,touchPoints:type==='touchEnd'?[]:[{x,y}]
  })
  await touch('touchStart',y)
  for(let i=1;i<=10;i++)await touch('touchMove',y+dy*i/10)
  await touch('touchEnd')
 }
 await page.goto('/')
 await page.evaluate(()=>window.scrollTo(0,100))
 const offset=await page.evaluate(()=>scrollY)
 expect(offset).toBeGreaterThan(0)
 for(const selector of ['#editor','#info','#tools']){
  const dialog=page.locator(selector)
  await dialog.evaluate(el=>el.showModal())
  await swipe(180,460,-180)
  await expect.poll(()=>dialog.evaluate(el=>el.scrollTop)).toBeGreaterThan(0)
  await dialog.evaluate(el=>el.scrollTop=el.scrollHeight)
  await swipe(180,460,-180)
  await swipe(6,180,150)
  expect(await page.evaluate(()=>scrollY)).toBe(offset)
  await dialog.evaluate(el=>el.close())
  expect(await page.evaluate(()=>scrollY)).toBe(offset)
 }
 await page.evaluate(()=>window.scrollTo(0,0))
 await page.click('#add')
 await page.locator('#theme').evaluate(el=>el.scrollIntoView({block:'center'}))
 const category=await page.locator('#theme').boundingBox()
 const preview=await page.locator('#stylePreview').boundingBox()
 expect(preview.y-category.y-category.height).toBeGreaterThanOrEqual(12)
 await expect(page.locator('#stylePreview')).toHaveCSS('position','relative')
})
