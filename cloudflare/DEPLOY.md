# Deploy del backend esistente bella-napoli-api

Il codice è stato verificato **localmente con workerd e D1 tramite Miniflare**, non sul servizio remoto. Non è stato eseguito alcun deploy Cloudflare da questo ambiente: mancano credenziali configurate e la rete verso il Worker è bloccata dalla policy attuale. Le istruzioni seguenti aggiornano il Worker e database già esistenti, senza creare servizi o piani a pagamento.

## 1. Conservare il backend preliminare e verificare lo schema

Usare l'account Cloudflare proprietario di `bella-napoli-api` e `bella-napoli-db` (giurisdizione EU). Conservare una versione recuperabile del Worker preliminare tramite le versioni Cloudflare ed effettuare un export D1 in una cartella privata, **mai nel checkout pubblico**. Non modificare o mostrare il valore del segreto `ADMIN_ACCESS_CODE` esistente.

La migrazione crea solo tabelle `lbn_*`; non rinomina né elimina tabelle del Worker preliminare. Prima di applicarla controllare, dalla console D1:

```sql
SELECT name,sql FROM sqlite_master WHERE name LIKE 'lbn_%';
```

Se esistono già tabelle `lbn_*`, confrontare lo schema e pianificare una migrazione dedicata prima di procedere. Le eventuali prenotazioni del vecchio schema non vengono importate automaticamente né lette dal nuovo Worker. Non cancellare i dati preesistenti. Non inserire tavoli dimostrativi nel database remoto: configurare i tavoli reali con il ristorante.

## 2. Dashboard Cloudflare (nessuna CLI obbligatoria)

1. In D1 → `bella-napoli-db` → Console, eseguire il contenuto di `migrations/0001_booking.sql`, mantenendo le singole definizioni trigger complete. Il file è ripetibile e non contiene dati di clienti.
2. In Workers → `bella-napoli-api`, conservare il binding D1 **DB** al database esistente.
3. Pubblicare il contenuto di `worker.js` come modulo Worker JavaScript.
4. Mantenere `ADMIN_ACCESS_CODE` come segreto già configurato. Non copiarlo in file, browser frontend o chat.
5. Impostare le variabili non segrete:
   - `ALLOWED_ORIGINS=https://labella-napoli.eu`
   - `PUBLIC_BOOKING_ENABLED=false`
   - `SESSION_HOURS=8`
6. Aggiungere un cron giornaliero `17 3 * * *` per la sola pulizia di sessioni, limiti di frequenza e chiavi idempotenti scaduti. Non cancella prenotazioni.

Non attivare Workers Paid, D1 Paid, Queues, Durable Objects, email o altri servizi. I limiti del piano gratuito sono vincoli operativi: monitorare richieste e righe lette/scritte nel dashboard, soprattutto prima della commercializzazione. Il backend usa indici, query delimitate, rate limiting, una query per gli slot del giorno e pulizia giornaliera; il frontend sospende polling quando nascosto. Il traffico non può avere un costo zero garantito in ogni configurazione dell'account.

## 3. Alternativa CLI

Da un computer autorizzato con Node >=22.19 e Wrangler v4 approvato/installato:

```sh
npx wrangler login
npx wrangler d1 list
```

Nel file `cloudflare/wrangler.jsonc` sostituire **solo** `REPLACE_WITH_EXISTING_DATABASE_ID` con l'ID non segreto di `bella-napoli-db`. Non creare un altro database e non cambiare la giurisdizione. Account con più progetti: verificare account/Worker/database prima del deploy. Il placeholder impedisce un deploy accidentalmente rivolto a un DB inventato.

```sh
npx wrangler d1 migrations apply bella-napoli-db --remote --config cloudflare/wrangler.jsonc
npx wrangler deploy --config cloudflare/wrangler.jsonc
```

Il segreto esistente non si modifica con questi comandi. Per collaudi locali usare un `.dev.vars` escluso da Git con un codice **fittizio**, mai il codice reale.

## 4. Dominio API e cookie

`workers.dev` serve per health e prove tecniche senza sessione. Con sito su `labella-napoli.eu` e cookie **SameSite=Strict**, l'autenticazione cross-site verso workers.dev non è utilizzabile in modo affidabile. Non indebolire i cookie per aggirarlo.

Sul Worker configurare un **Custom Domain** `api.labella-napoli.eu`, nella zona DNS del dominio già attiva su Cloudflare, e attendere DNS/TLS validi. Cloudflare gestisce il relativo record DNS quando il Custom Domain viene aggiunto. Se la zona non è su Cloudflare, la migrazione DNS/soluzione di routing deve essere pianificata con il proprietario: non basta inventare un CNAME su un provider esterno verso workers.dev.

Preservare il record DNS e il file `CNAME` del sito GitHub Pages (`labella-napoli.eu`). Non cambiare i nameserver senza ricopiare tutti i record esistenti, inclusi posta e verifiche dominio.

Quando `https://api.labella-napoli.eu/v1/health` risponde dal nuovo Worker, cambiare in `configuration/site.config.js`:

```js
API_BASE_URL: "https://api.labella-napoli.eu"
```

Eseguire `node source/build.mjs`, commit e push sul branch Pages. Il gestionale usa credentials include e verifica la sessione **anche dopo login**: non mostra accesso riuscito se il cookie non è disponibile. CORS consente solo il dominio del sito, senza wildcard. Login e tutte le mutazioni richiedono Origin valido; mutazioni amministrative richiedono anche X-CSRF-Token in memoria. PIN e cookie non vengono letti o memorizzati dal frontend.

## 5. Collaudi remoti prima dell'attivazione

Da una rete autorizzata, senza alcuna credenziale:

```sh
curl -i https://bella-napoli-api.stranoanto79.workers.dev/v1/health
curl -i https://api.labella-napoli.eu/v1/health
curl -i -H 'Origin: https://labella-napoli.eu' https://api.labella-napoli.eu/v1/auth/session
curl -i -X OPTIONS -H 'Origin: https://labella-napoli.eu' -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type,x-csrf-token,idempotency-key' https://api.labella-napoli.eu/v1/admin/reservations
```

Health atteso: success:true, schema:lbn-v1, publicBookingEnabled:false. Sessione senza cookie attesa: 401. Preflight autorizzato: 204 con Allow-Origin esatto, Allow-Credentials:true e header consentiti.

Dal gestionale reale, il proprietario inserisce il proprio codice **nel modulo di accesso HTTPS**. Provare creazione di un tavolo fittizio temporaneo, prenotazione manuale fittizia, assegnazione, modifica, arrivo, completamento/cancellazione, refresh e ripristino sessione, logout, sessione scaduta, filtri e calendario su desktop/tablet/mobile. Verificare che due assegnazioni concorrenti conflittuali producano un solo successo e 409 per l'altra. Rimuovere i dati fittizi tramite gli endpoint amministrativi prima dell'attivazione.

Il frontend invia richieste reali (`demo: false`, `PUBLIC_BOOKING_ENABLED: true`). L'interruttore del servizio è la variabile `PUBLIC_BOOKING_ENABLED` del Worker: finché è `false` il modulo avvisa che le richieste online non sono attive e invita a telefonare. Per provare l'invio pubblico usare prima un Worker/database **di staging** con soli dati fittizi e origine di test esplicitamente autorizzata, o i test locali inclusi. Non abilitarle sul database commerciale per un semplice collaudo.

Dopo collaudi e approvazione del ristorante: confermare tavoli/orari, privacy, conservazione e approvazione manuale; solo allora impostare PUBLIC_BOOKING_ENABLED=true sul Worker. Serve almeno un tavolo attivo nel gestionale, altrimenti nessun orario risulta disponibile. La ricevuta pubblica usa pending fino a conferma del ristorante.

## 6. Dati personali, esportazione e cancellazione

Solo endpoint con cookie valido. Esportazione JSON per intervallo massimo 90 giorni:

`GET /v1/admin/export?from=YYYY-MM-DD&to=YYYY-MM-DD`

La risposta è `{success:true,reservations:[...]}` senza paginazione silenziosa, massimo 10000 righe; restringere l'intervallo in caso di 413. Conservare l'export solo in una destinazione privata autorizzata.

La normale cancellazione rimane `PATCH /v1/admin/reservations/:id` con `{status:"cancelled",version:N}`. L'erasure fisica è distinta:

`DELETE /v1/admin/reservations/:id`, JSON `{confirmReference:"BN-...",version:N}` e X-CSRF-Token valido.

Rifiutata con 409 se la prenotazione è attiva, la versione è obsoleta o il riferimento non corrisponde. Elimina anche le chiavi idempotenti associate tramite CASCADE. Non è esposta con un pulsante generico nel frontend per evitare cancellazioni accidentali; usarla solo secondo la politica di conservazione concordata. La rimozione del record operativo non elimina istantaneamente gli eventuali backup D1: verificare retention del provider. Non è attiva alcuna cancellazione automatica delle prenotazioni.

Rotazione del codice: il proprietario aggiorna il segreto sul Worker e revoca le sessioni con `DELETE FROM lbn_sessions` dalla console D1. Non inserire mai il codice nei comandi o nei log.
