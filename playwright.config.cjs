const {defineConfig} = require('@playwright/test')

const browserName = process.env.TASCA_BROWSER || 'chromium'
const baseURL = 'http://127.0.0.1:4173'
module.exports = defineConfig({
  testDir: './tests/browser',
  use: {
    baseURL,
    browserName,
    launchOptions: browserName === 'chromium' ? {executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH} : {},
    viewport: {width: 390, height: 844},
    locale: 'it-IT'
  },
  webServer: {
    command: 'python3 -m http.server 4173 --directory docs --bind 127.0.0.1',
    url: baseURL,
    stderr: 'ignore'
  }
})
