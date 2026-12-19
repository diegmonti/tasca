# Tasca — preparare una nuova versione

Queste istruzioni valgono per tutto il repository. Esegui i comandi dalla radice con Node.js 22 o successivo. GitHub Pages pubblica direttamente `docs/` dal ramo `main`.

## Scegliere la versione

Leggi la versione corrente con `npm pkg get version`. Usa il versionamento semantico `MAJOR.MINOR.PATCH`. Gli esempi partono da 1.3.0.

| Incremento | Quando usarlo | Esempio |
| --- | --- | --- |
| `patch` | Correzioni compatibili | 1.3.1 |
| `minor` | Nuove funzionalità compatibili | 1.4.0 |
| `major` | Cambiamenti incompatibili per gli utenti o le integrazioni | 2.0.0 |

Scegli un solo incremento per rilascio, quello più significativo fra le modifiche incluse. Per modifiche limitate a documentazione, test o CI lascia invariata la versione dell’app.

## Preparare il rilascio

1. Controlla `git status --short` e verifica se il numero del rilascio è già stato aggiornato. Se serve un incremento, esegui ad esempio `npm version patch --no-git-tag-version`, sostituendo `patch` con `minor` o `major` secondo il caso. Il comando aggiorna `package.json` e `package-lock.json` senza creare commit o tag. Controlla nel lockfile sia `version` alla radice sia `packages[""].version`.
2. In `docs/index.html` copia il numero esatto, senza prefisso `v`, nello span `#appVersion`. In **Novità di Tasca** aggiungi in cima una voce con lo stesso numero e una breve descrizione in italiano delle modifiche visibili. Conserva le voci precedenti.
3. Aggiorna le istruzioni interessate in `README.md`, inclusa l’eventuale versione da verificare dopo l’aggiornamento. Mantieni i riferimenti storici alle versioni precedenti.
4. Dopo l’ultima modifica alle risorse pubblicate, esegui `node scripts/offline.cjs`. Includi `docs/sw.js` nello stesso commit delle risorse. Se tocchi ancora HTML, stili, script o altri file della cache, ripeti il comando prima dei test.

## Cache e dati delle carte

- La revisione della cache dipende dal contenuto dei file. Lascia al generatore la sezione di `docs/sw.js` fino a `// End of generated manifest`. Il codice successivo contiene la logica del service worker.
- Il generatore considera solo i file direttamente in `docs/` con le estensioni previste in `scripts/offline.cjs`. Se aggiungi sottocartelle o nuovi tipi di risorse necessari offline, estendi il generatore e i test. Conserva `docs/.nojekyll` e `docs/CNAME`.
- La versione dell’app è indipendente dallo schema dei dati. Modifica le chiavi in `docs/storage.js` e i formati di backup e link in `docs/wallet.js` solo se cambia il rispettivo formato. In quel caso prevedi migrazione, lettura dei dati precedenti e test di ripristino. Conserva i dati originali fino alla riuscita del salvataggio. Usa solo carte di prova nei test.

## Verificare e pubblicare

In un ambiente nuovo esegui `npm ci` e `npx playwright install --with-deps chromium`. Per usare un browser già installato o verificare Firefox e WebKit consulta `tests/README.md`.

```sh
npm test
npm run test:browser
git diff --check
git status --short
```

`tests/offline.cjs` controlla la corrispondenza tra versione npm e interfaccia e rileva un manifest obsoleto. `tests/browser/updates.spec.cjs` verifica il passaggio fra due versioni, il rinvio e la conservazione di una modifica aperta in un’altra scheda.

Riunisci nel commit di rilascio codice, metadati, cronologia, service worker e test pertinenti. Pubblica su `main` quando richiesto. Dopo il push verifica GitHub Actions e il deployment di Pages. Su [Tasca](https://tasca.frugo.org/) apri le informazioni, scegli **Verifica aggiornamenti**, applica la nuova versione e controlla numero, carte salvate e riapertura offline. Per i client precedenti all’introduzione dell’avviso può servire chiudere tutte le finestre di Tasca dopo il download e riaprire l’app.
