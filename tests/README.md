# Testing Tasca

Run `npm test` from the repository root with Node.js 22 or later, or run the checks individually.

```sh
node tests/design.cjs
node tests/wallet.cjs
node tests/storage.cjs
node tests/symbols.cjs
node tests/offline.cjs
```

These tests cover card designs, backups, links, storage, barcode round trips and a simulated offline cache. After editing app assets, regenerate the manifest with `node scripts/offline.cjs` before testing.

## Browser tests

Use Node.js 22 or later and Python 3. From the repository root, run

```sh
npm ci
npx playwright install --with-deps chromium
npm test
npm run test:browser
```

Playwright starts a local server on port 4173. To use Chromium already installed on Linux, skip browser installation and run `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:browser`.

The full suite runs in Chromium. GitHub Actions also checks migration, search, sorting, notes, filters and customization in Firefox and WebKit. To repeat these checks locally, run

```sh
npx playwright install --with-deps firefox webkit
TASCA_BROWSER=firefox npm run test:browser -- usage.spec.cjs migration.spec.cjs organize.spec.cjs appearance.spec.cjs customize.spec.cjs
TASCA_BROWSER=webkit npm run test:browser -- usage.spec.cjs migration.spec.cjs organize.spec.cjs appearance.spec.cjs customize.spec.cjs
```

The default test locale is Italian. Run `npm run test:browser -- language.spec.cjs` to check language detection, fallback, manual choices and offline behavior. Update tests serve two releases from the same local origin. Native sharing and persistent storage requests are simulated.

## Smartphone checks

In Safari on iOS and Chrome on Android, test Home Screen installation, scanning with camera permission granted and denied, and reading the enlarged code at checkout. Close the app and reopen it in airplane mode. Switch languages offline. After updating, check saved cards, favorites and the language preference.
