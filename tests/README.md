# Test di Tasca

Esegui questi comandi dalla radice del repository con Node.js 22 o successivo.

```sh
node tests/wallet.cjs
node tests/symbols.cjs
node tests/offline.cjs
```

I test controllano i backup e i link, la rilettura dei codici e la cache offline simulata. Per verificare la fotocamera e la modalità aereo usa anche uno smartphone.

## Test nel browser

Servono Node.js 22 o successivo e Python 3. Esegui dalla radice del progetto

```sh
npm ci
npx playwright install --with-deps chromium
npm test
npm run test:browser
```

Playwright avvia il server locale sulla porta 4173. Per usare Chromium già installato su Linux puoi omettere il comando di installazione del browser ed eseguire `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium npm run test:browser`.

Dopo modifiche alle risorse dell’app, rigenera il manifest con `node scripts/offline.cjs` prima dei test.

## Verifiche su smartphone

Su Safari iOS e Chrome Android prova l’installazione dalla schermata Home, la scansione con permesso concesso e negato, la lettura del codice ingrandito alla cassa e la riapertura a dispositivo offline dopo la chiusura dell’app. Dopo un aggiornamento controlla che carte e preferite siano ancora disponibili.
