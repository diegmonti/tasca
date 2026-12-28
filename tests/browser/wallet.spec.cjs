const {test, expect} = require('@playwright/test')

async function add(page, name, code, format = 'CODE128') {
  await page.click('#add')
  await page.fill('#label', name)
  await page.selectOption('#format', format)
  await page.fill('#code', code)
  await page.click('#editor form .primary')
}

test('Save, detect duplicates, edit and delete after restarting', async ({page}) => {
  await page.goto('/')
  await add(page, 'Mercato', '00123456')
  await expect(page.locator('#name')).toHaveText('Mercato')
  await add(page, 'Copia', '00123456')
  await expect(page.locator('#error')).toContainText('Mercato')
  await page.keyboard.press('Escape')

  await page.click('#edit')
  await page.fill('#label', 'Mercato centrale')
  await page.click('#editor form .primary')
  await expect(page.locator('#name')).toHaveText('Mercato centrale')
  await page.reload()
  await expect(page.locator('#list button')).toHaveCount(1)
  await page.click('#show')
  await expect(page.locator('#big h2')).toHaveText('Mercato centrale')
  await expect(page.locator('#big .digits')).toHaveText('00123456')
  await page.keyboard.press('Escape')

  await page.click('#edit')
  page.once('dialog', dialog => dialog.accept())
  await page.click('#remove')
  await expect(page.locator('#editor')).toBeHidden()
  await page.reload()
  await expect(page.locator('#list')).not.toContainText('Mercato centrale')
  await page.click('#portfolio')
  await expect(page.locator('#download')).toBeDisabled()
})

test('Keep linked cards temporary until confirmed', async ({page}) => {
  const link = '/#code=000123&format=CODE128&name=Prova'
  await page.goto(link)
  await expect(page.locator('#name')).toHaveText('Prova')
  await page.goto('/')
  await expect(page.locator('#name')).not.toHaveText('Prova')
  await page.goto(link)
  await page.click('#saveTemp')
  await page.click('#editor form .primary')
  await expect(page).toHaveURL('/')
  await page.reload()
  await expect(page.locator('#name')).toHaveText('Prova')
  await expect(page.locator('#show .digits')).toHaveText('000123')
})

test('Download a backup and add only missing cards in another browser', async ({page, browser}) => {
  await page.goto('/')
  await add(page, 'Libreria', '001122')
  await add(page, 'Caffè', '003344')
  await page.click('#portfolio')
  const download = page.waitForEvent('download')
  await page.click('#download')
  const path = await (await download).path()

  const other = await browser.newPage()
  try {
    await other.goto('/')
    await add(other, 'Nome locale', '001122')
    await other.click('#portfolio')
    await other.setInputFiles('#file', path)
    await expect(other.locator('#summary')).toContainText('2 carte')
    await other.click('#importNow')
    await expect(other.locator('#combine')).toHaveText('Aggiungi 1 carta')
    await other.click('#combine')
    await expect(other.locator('#preview')).toBeHidden()
    await other.reload()
    await expect(other.locator('#list button')).toHaveCount(2)
    await expect(other.locator('#list')).toContainText('Nome locale')
    await expect(other.locator('#list')).toContainText('Caffè')
  } finally {
    await other.close()
  }
})

test('Reopen offline and regenerate a QR code with WebAssembly', async ({page, context}) => {
  await page.goto('/')
  await add(page, 'Libreria', 'Tessera 00123', 'QR')
  await expect(page.locator('#show img')).toBeVisible()
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.close()
  await context.setOffline(true)
  const offline = await context.newPage()
  const response = await offline.goto('/')
  expect(response.fromServiceWorker()).toBe(true)
  await expect(offline.locator('#name')).toHaveText('Libreria')
  await expect(offline.locator('#show img')).toBeVisible()
  await expect(offline.locator('#show .digits')).toHaveText('Tessera 00123')
})

test('Keep QR modules aligned to pixels when enlarging and rotating a card', async ({page}) => {
  await page.setViewportSize({width: 360, height: 740})
  await page.goto('/#code=%2000test%20%20&format=QR&name=Prova')
  async function checkGrid(selector) {
    const img = page.locator(selector + ' img')
    await img.evaluate(el => el.decode())
    // This version 1 QR has 21 modules plus four white modules on each side.
    await expect.poll(async () => {
      const {width, height} = await img.boundingBox()
      return width >= 200 && width === height && width % 29 === 0
    }).toBe(true)
  }
  await checkGrid('#show')
  await page.click('#show')
  await checkGrid('#big')
  await page.setViewportSize({width: 812, height: 375})
  await checkGrid('#big')
})

test('Read a QR code from a photo when camera access is denied', async ({page}) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('', 'NotAllowedError') }
  })
  await page.goto('/#code=001234&format=QR&name=Prova')
  const buffer = await page.locator('#show img').screenshot()
  await page.click('#add')
  await page.click('#live')
  await expect(page.locator('#scanstatus')).toContainText('abilita la fotocamera')
  const chooser = page.waitForEvent('filechooser')
  await page.click('#instead')
  await (await chooser).setFiles({name: 'qr.png', mimeType: 'image/png', buffer})
  await expect(page.locator('#code')).toHaveValue('001234')
  await expect(page.locator('#format')).toHaveValue('QR')
})
