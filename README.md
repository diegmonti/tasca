# Tasca

[Tasca](https://tasca.frugo.org/) is a web wallet for loyalty cards. Scan a card, choose a photo or type the code. Tap the code to enlarge it at checkout.

## Language and settings

Open the information button (**Help and settings**) and choose **Language**. Tasca defaults to **Browser**, which uses the first supported language in your browser’s preference list. Regional variants such as Italian (Switzerland) and English (Canada) are supported. If neither language matches, Tasca uses English.

Choose **English** or **Italiano** to override the browser. The change takes effect immediately and stays in this browser, including offline. Choose **Browser** to follow your browser again. If the browser blocks storage, the choice lasts until you reload or close the page. Card names, notes and codes stay as you entered them.

Under **Appearance**, follow the system theme or choose light or dark. Switch between list, grid and compact views. The browser remembers these preferences. Codes always have a white background, including in full screen.

## Updates

The information button shows the version, release notes and offline status. Tasca checks for updates on launch, when the connection returns and when the app returns to the foreground after at least 30 minutes since the last check. You can also choose **Check for updates**. When a release is ready, choose **Update** or **Later**. Other tabs keep edits in progress.

If upgrading from a version without update notifications, open Tasca online, wait for the download, close all Tasca tabs and windows, then reopen the app. Check that the version reads 1.5.1.

Version 1.5.1 fixes a QR encoding issue that caused some scanners to reject even numeric codes. Reopen a saved card to display the updated QR code. If you use a screenshot, take a new one after updating.

## Customizing cards

- In **Add** or **Edit card**, choose a category and open **Customize appearance** to preview your changes before saving. All 16 categories are also available in the list filter. Groceries uses a basket icon on the card and in the list.
- Combine 16 preset colors or a custom color with 54 icons and three backgrounds (solid, dots and waves). Text automatically switches between black and white for contrast.
- **Use category** follows the category’s color or icon. Override either or both and restore the defaults at any time.

## Everyday use

- Tap the star to pin a favorite to the top. JSON backups preserve favorites. Shared links include only basic card details.
- With two or more cards, search by name with or without accents, filter by category and sort by newest, name, last use or frequency. The browser remembers the sort order. Favorites always come first.
- Opening a saved card in full screen counts as a use. Previews and temporary cards are excluded. Edit a card to add up to 500 characters of notes.
- In full screen, Tasca asks the browser to keep the screen awake while the code is visible. The device may decline, for example in power-saving mode.

## How it works

Tasca is a static site. Code generation, scanning, import and export run in the browser. The complete app lives in `docs/`, including the libraries and WebAssembly module. No build step is required.

- Linear formats include EAN-13, EAN-8, UPC-A, Code 128, Code 39, Code 93, Codabar and ITF.
- Two-dimensional formats include QR Code, Data Matrix, PDF417 and Aztec. Enter binary data in hexadecimal.
- The camera requires browser permission and HTTPS or localhost. Before using Tasca offline, open it online, check the status in **Backup and links** and try reopening in airplane mode.
- Dynamic codes can expire. Reading a generated code back verifies its contents. Only the retailer can confirm whether it is still valid.

## Data and backups

Tasca stores cards in localStorage for the current origin. Sites on the same origin share storage even in different folders. Use a dedicated domain to isolate Tasca from other Pages projects. Avoid storing sensitive data. Clearing site data can erase cards.

On first launch, Tasca migrates `tasca.v1` to `tasca.v2`, assigns each card a stable ID and removes the old copy only after saving the new one. Version 2 JSON backups preserve color, icon, background, notes, favorites and usage statistics. Uncustomized cards follow the category style. The limits are 1,000 cards and 640 KiB. Tasca also imports version 1 backups and older JSON lists. Update the destination device to 1.4.1 or later before transferring cards with the expanded categories. Links omit custom styles, IDs, favorites, notes and usage statistics.

In **Backup and links**, download all cards or a selection. Supported browsers also offer the system share menu. The backup date records when a full export started. Check that you saved the file. The reminder tracks card changes, including styles, notes and favorites, and ignores usage alone. Open **Data storage and retention** to see how much space cards use and request persistent storage.

Before leaving the configured domain `tasca.frugo.org` or switching devices, choose **Backup and links → Download backup** on the old site. On the new site, choose **Backup and links → Open a backup**. Review the preview and add missing cards. Keep the file private. Never commit personal backups, photos or codes.

The fragment `#code=00123456&format=CODE128&name=Sample` opens a temporary card. For a whole wallet, use the app-generated `#wallet=…` link. Links and backups are unencrypted. Links can remain in browser history. Avoid `?code=` because it sends the code to the server.

## GitHub Pages

In **Settings → Pages → Build and deployment**, choose **Deploy from a branch**, then **main** and **/docs**. Save and open the GitHub URL with its trailing slash. Future changes to `docs/` on main deploy automatically.

After editing published assets, run `node scripts/offline.cjs` and include `docs/sw.js` in the same commit. The script derives the cache revision from file contents. The offline test flags stale manifests. Keep `docs/.nojekyll` and disable automatic file rewriting on the server or CDN because the browser checks asset integrity before activating updates.

## Development

Run `python3 -m http.server 8000 --directory docs --bind 127.0.0.1` and open http://127.0.0.1:8000/. From the repository root, use Node.js 22 or later and run `npm test`. See [testing instructions](tests/README.md) for individual checks and Playwright. GitHub Actions runs both suites on pushes and pull requests.

Use English source text in HTML and pass dynamic interface messages to `t()`. Add Italian translations in [docs/i18n.js](docs/i18n.js). Static text and accessibility attributes are captured before user data loads. Use `I18n.bind` for persistent generated labels and the `tascalanguagechange` event to refresh computed views. Keep stored IDs and user content independent of the language.

The offline test simulates browser caching and a GitHub Pages project path. Test on a real device before relying on offline access.

## Dependencies

JsBarcode 3.12.3 and ZXing WASM 3.1.9 are bundled with their license notices in `docs/`. Lucide icons (lucide-static 0.545.0) are bundled in `docs/design.js` with their ISC and MIT notices.

## License

Original Tasca code is available under the [MIT license](LICENSE). Third-party components retain their respective licenses.
