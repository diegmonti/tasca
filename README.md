# Tasca

Portafoglio web per carte fedeltà. Scansiona una carta, scegli una foto o digita il codice. Tocca il codice per ingrandirlo alla cassa.

Il dominio configurato per [Tasca](https://tasca.frugo.org/) è `tasca.frugo.org`. Se cambi dominio, esporta prima le carte dal vecchio indirizzo e importale nel nuovo.

## Uso quotidiano

- Tocca la stella sulla carta per tenerla in cima alla lista. Il backup JSON conserva le preferite. I link condividono solo i dati delle carte.
- Con almeno due carte puoi cercare per nome anche senza accenti e scegliere tra ordine di inserimento e alfabetico. La scelta resta nel browser. Le preferite vengono prima in entrambi i casi.
- In modalità ingrandita Tasca chiede al browser di mantenere lo schermo acceso finché il codice resta visibile. Il dispositivo può rifiutare la richiesta, ad esempio in modalità risparmio energetico.

## Come funziona

Tasca è un sito statico in italiano. Generazione, scansione, importazione ed esportazione avvengono nel browser. La cartella `docs/` contiene l’app completa, comprese le librerie e il modulo WebAssembly. Non serve una compilazione.

- Formati lineari: EAN-13, EAN-8, UPC-A, Code 128, Code 39, Code 93, Codabar e ITF.
- Formati bidimensionali: QR Code, Data Matrix, PDF417 e Aztec. Per i dati binari è disponibile l’inserimento esadecimale.
- La fotocamera richiede il permesso del browser e HTTPS o localhost. Per l’uso offline apri il sito online, controlla lo stato in **Backup e link** e prova a riaprirlo in modalità aereo.
- I codici dinamici possono scadere. La verifica della rilettura controlla il contenuto del codice, senza verificarne la validità presso il negozio.

## Dati e backup

Le carte sono salvate nel localStorage dell’origine corrente. I siti sullo stesso dominio, anche se pubblicati in cartelle diverse, condividono l’origine. Per isolare Tasca da altri progetti Pages puoi usare un dominio dedicato. Evita di salvare dati sensibili. Cancellare i dati del sito può eliminare le carte.

Per trasferire le carte scegli **Backup e link → Scarica backup** sul vecchio sito, poi **Backup e link → Apri un backup** sul nuovo sito. Controlla l’anteprima e aggiungi le carte che mancano. Conserva il file in privato. Non caricare mai backup, foto o codici personali nel repository.

Il frammento `#code=00123456&format=CODE128&name=Prova` apre una carta temporanea. Usa `#wallet=…` generato dall’app per un intero portafoglio. I link e i backup non sono cifrati. I link possono restare nella cronologia. Evita la sintassi con `?code=` perché invia il codice al server.

## GitHub Pages

In **Settings → Pages → Build and deployment**, seleziona **Deploy from a branch**, poi **main** e **/docs**. Salva. Apri l’indirizzo indicato da GitHub con la barra finale. Le modifiche successive a `docs/` sul ramo main vengono pubblicate automaticamente.

Dopo aver modificato le risorse pubblicate, esegui `node scripts/offline.cjs` e includi `docs/sw.js` nello stesso commit. Lo script ricava la versione della cache dal contenuto dei file. Il test offline segnala un elenco obsoleto. Mantieni `docs/.nojekyll` e disabilita eventuali riscritture automatiche dei file sul server o sul CDN, perché il browser verifica l’integrità delle risorse prima di attivare un aggiornamento.

## Sviluppo

Per avviare un server locale usa `python3 -m http.server 8000 --directory docs --bind 127.0.0.1` e apri http://127.0.0.1:8000/. Per eseguire i test usa Node.js 22 o successivo dalla radice del progetto.

```sh
node tests/wallet.cjs
node tests/symbols.cjs
node tests/offline.cjs
```

Per i test di interfaccia in Chromium vedi [tests/README.md](tests/README.md). GitHub Actions esegue entrambe le suite a ogni push e pull request.

Il test offline simula la cache del browser e il percorso di un progetto GitHub Pages. Verifica anche su un dispositivo reale prima di affidarti alla modalità offline.

## Dipendenze

JsBarcode 3.12.3 e ZXing WASM 3.1.9 sono inclusi con i rispettivi avvisi di licenza in `docs/`. Le licenze di terze parti si applicano ai rispettivi componenti.

## Licenza

Il codice originale di Tasca è distribuito con [licenza MIT](LICENSE). Le dipendenze mantengono le rispettive licenze.
