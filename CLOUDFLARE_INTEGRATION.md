# La Bella Napoli — contratto frontend / Cloudflare

> Aggiornamento integrazione: il frontend ora usa MODE production e l’URL Worker comunicato `https://bella-napoli-api.stranoanto79.workers.dev`. Le prenotazioni pubbliche restano disabilitate. Il backend completo e la migrazione sono in `cloudflare/`; leggere [DEPLOY.md](cloudflare/DEPLOY.md) per pubblicarli sul Worker esistente e collegare `api.labella-napoli.eu`, necessario per i cookie Strict. Verificati localmente Worker/D1 e browser; le risposte remote non sono state verificabili per il blocco di rete dell’ambiente. La configurazione/presenza del Worker preliminare è stata comunicata dal proprietario, non certificata da questi test.

## Architettura e avvio

Il sito resta HTML/CSS/JavaScript senza dipendenze runtime. `source/build.mjs` genera il sito pubblico e la versione standalone; `/gestione/index.html` è una pagina statica autonoma con moduli ES, compatibile con GitHub Pages senza rewrite. Il CNAME esistente è `labella-napoli.eu`; `.nojekyll` è presente. Non è stato aggiunto alcun workflow di pubblicazione: usare l'attuale sorgente Pages. Il branch di sviluppo è `feature/gestionale`; questo lavoro non pubblica il gestionale.

- `configuration/site.config.js`: configurazione unica dell'API e orari del sito pubblico.
- `services/api.js`: trasporto condiviso, timeout, errori, cookie, CSRF, idempotenza.
- `gestione/config/config.js`: esporta la configurazione centrale.
- `gestione/services/mock-api.js`: dati fittizi e mutazioni solo in RAM; importato dinamicamente esclusivamente in demo.
- `gestione/assets/js/domain.js`: date civili Europe/Berlin, stati, intervalli e validazioni.
- `gestione/assets/js/app.js`: viste, moduli, polling, autenticazione e interazioni.
- `gestione/assets/js/i18n.js`: dizionario `[de, it, en]`, come il sito pubblico.
- `gestione/assets/css/app.css`: tema chiaro/scuro, desktop/tablet/mobile, font e logo esistenti.
- `source/js/reserve.js`: calendario e riepilogo originali, disponibilità e invio reale solo con abilitazione esplicita.

Node >=20 per il generatore, >=22.19 per i test Worker/D1. Nessun pacchetto runtime per il frontend. Da root:

```sh
node source/build.mjs
python3 -m http.server 3000 --bind 0.0.0.0
```

Aprire `/gestione/` tramite HTTP: i moduli ES non supportano il doppio clic `file:`. Il sito pubblico conserva l'uso offline in demo. Il comando `node source/build.mjs --prod /percorso/nuovo` copia anche gestione, trasporto API, loghi, CNAME e `.nojekyll`; è una build separata da validare prima di pubblicare. Non usare il comando `--prod` per la pubblicazione commerciale senza l'autorizzazione richiesta dalla documentazione esistente.

## Configurazione e passaggio controllato

```js
api: {
  API_BASE_URL: "", // futuro endpoint HTTPS Workers, senza /v1
  MODE: "demo", // solo "demo" oppure "production"
  TIMEZONE: "Europe/Berlin",
  REFRESH_INTERVAL_MS: 15000,
  TIMEOUT_MS: 12000,
  PUBLIC_BOOKING_ENABLED: false
}
```

Demo: pulsante esplicito, nessun PIN, nessun invio al backend, prenotazioni/tavoli inventati in memoria. Ricaricando si ripristinano i dati. Lingua e tema sono le sole preferenze del gestionale in localStorage. Non inserire dati personali reali nella demo. La lista tavoli non rappresenta una planimetria autentica. L'asporto è una demo separata in memoria e non ha chiamate API operative.

Produzione: impostare URL HTTPS e MODE production, rigenerare il sito. Il gestionale richiede sessione backend valida; non carica il mock e non effettua fallback. Il modulo pubblico non simula mai una prenotazione: se il servizio è spento nel Worker o nella configurazione, invita a telefonare. Attivare PUBLIC_BOOKING_ENABLED nel Worker solo dopo autorizzazione del ristorante, informativa privacy e test di integrazione. Le direttive noindex/nofollow restano nel sito generato normalmente e nel gestionale. Non usare `--prod` come scorciatoia per questa autorizzazione.

La build genera connect-src dall'origine di API_BASE_URL; rigenerare index e standalone quando cambia l'URL. Per il gestionale impostare sul servizio di hosting una CSP equivalente a default-src 'self', connect-src 'self' ORIGINE_API, img-src 'self', style-src 'self', script-src 'self', object-src 'none', base-uri 'none', frame-ancestors 'none'. GitHub Pages non offre configurazione di tutti gli header HTTP; predisporli tramite Cloudflare quando il dominio sarà gestito lì. Mai usare codice frontend come protezione dell'API amministrativa.

## Regole HTTP comuni

JSON UTF-8. Tutti i successi includono `success: true`, anche DELETE e logout. Tutti gli errori usano stato HTTP appropriato e `{"success":false,"error":{"code":"conflict","message":"...","fields":{}}}`. Il frontend mostra messaggi tradotti propri, senza inserire HTML o messaggi backend nel DOM.

Errori: 400 validation, 401 unauthorized, 403 forbidden, 404 missing, 409 conflict, 429 rate (+ Retry-After), 500/503 server. Timeout/rete/JSON malformato sono errori distinti. Nessun retry automatico di scritture. Le liste, per questo contratto iniziale, devono essere complete nell'intervallo richiesto: **nessuna paginazione silenziosa**. Concordare cursori prima di introdurla.

Date `YYYY-MM-DD` e orari `HH:mm` rappresentano orari civili Europe/Berlin, non UTC. Timestamp createdAt/history sono ISO 8601 UTC. Il backend deve risolvere DST, slot validi, chiusure, durata, capienza, preferenze, concorrenza e sovrapposizioni in modo atomico. La verifica frontend è solo un aiuto.

## Autenticazione e sicurezza

| Metodo | Endpoint | Richiesta | Risposta positiva |
|---|---|---|---|
| POST | /v1/auth/login | `{code: string}` | `{success:true, csrfToken:string}` + Set-Cookie |
| GET | /v1/auth/session | nessuna | `{success:true, csrfToken:string}` |
| POST | /v1/auth/logout | nessuna | `{success:true}` + scadenza cookie |

Il server verifica ogni endpoint /v1/admin. Dopo login il client verifica nuovamente /session per accertare la ricezione del cookie. Il codice non viene memorizzato; il campo viene svuotato anche in errore. Il PIN reale risiede esclusivamente nel backend. Le richieste autenticate usano `credentials: include`. Cookie di sessione HttpOnly, Secure, Path=/, preferibilmente host-only, con durata e revoca server. Se same-site usare SameSite=Lax o Strict secondo il flusso. Con dominio workers.dev cross-site può servire SameSite=None; browser che bloccano cookie di terze parti possono impedirne l'uso. Preferire `api.labella-napoli.eu` o un proxy same-origin. Da concordare e verificare prima del rilascio.

Il CSRF token restituito da login/session resta in memoria ed è inviato con `X-CSRF-Token` su ogni mutazione autenticata, incluso logout. Senza token la mutazione è rifiutata dal client. Il server deve validarlo e verificare Origin/Referer, soprattutto per login. Token assente nella risposta login/session è errore di contratto. Nessun bearer token, credenziale o dato di prenotazione in storage browser.

CORS amministrativo: consentire solo `https://labella-napoli.eu` (ed eventuali origini sviluppo esplicitamente autorizzate), Access-Control-Allow-Credentials:true, Vary:Origin. Preflight OPTIONS: GET, POST, PATCH, DELETE; header Content-Type, X-CSRF-Token, Idempotency-Key. Esporre Retry-After. Vietato wildcard con credenziali. Il public booking usa `credentials: omit`: applicare anche limiti di frequenza e controlli antiabuso lato server. Impostare Cache-Control:no-store su risposte con dati personali/sessione. La protezione privacy comprende le API, non solo il noindex.

## Prenotazioni

Stati: pending, confirmed, seated, completed, cancelled, no_show. Le transizioni ammissibili sono autorità backend. La cancellazione è un PATCH a cancelled, distinto dalla cancellazione fisica. Il frontend non espone eliminazione definitiva con un pulsante generico. Il Worker aggiunge DELETE autenticato con versione e riferimento espliciti, documentato in DEPLOY.md; conservazione da concordare col titolare.

POST /v1/reservations (pubblico):

```json
{
  "customer":{"name":"Demo Cliente","phone":"+49 000 000000","email":null},
  "date":"2027-01-15","time":"19:30","partySize":4,
  "seatingPreference":"terrace","notes":"","locale":"de","source":"website"
}
```

Preferenze: any, indoor, terrace (il valore pubblico originale inside viene normalizzato in indoor). Il client invia header Idempotency-Key UUID e lo riutilizza per tentativi dello stesso payload. Cambiando dati genera una chiave nuova. Il backend deve conservare l'esito con chiave e hash del payload, restituire lo stesso esito a retry identici e 409 per riuso incompatibile. Definire durata conservazione chiavi, consigliata >=24h.

Risposta pubblica minima obbligatoria:

```json
{"success":true,"reservation":{"id":"res_example","reference":"BN-2027-0001","status":"pending"}}
```

Solo id/reference non vuoti e stato pending o confirmed consentono la schermata ricevuta. Pending mostra esplicitamente attesa di conferma. Mai dedurre successo da un timeout o dall'invio della richiesta.

GET /v1/availability?date=2027-01-15&partySize=4:

```json
{"success":true,"slots":[{"time":"19:30","available":true},{"time":"19:45","available":false}]}
```

Gli slot vengono intersecati con gli orari locali esistenti; in errore il selettore rimane disabilitato. La creazione deve ricontrollare la disponibilità atomicamente. Quando cambiano gli orari del locale aggiornare anche configuration/site.config.js finché non sarà concordato un endpoint pubblico per le impostazioni.

## Endpoint amministrativi

| Metodo | Endpoint | Risposta positiva |
|---|---|---|
| GET | /v1/admin/dashboard | `{success:true,dashboard:{...}}` riservato, non ancora consumato |
| GET | /v1/admin/reservations?from=YYYY-MM-DD&to=YYYY-MM-DD | `{success:true,reservations:[Reservation]}` |
| POST | /v1/admin/reservations | `{success:true,reservation:Reservation}` |
| GET | /v1/admin/reservations/:id | `{success:true,reservation:Reservation}` |
| PATCH | /v1/admin/reservations/:id | `{success:true,reservation:Reservation}` |
| GET | /v1/admin/tables | `{success:true,tables:[Table]}` |
| POST | /v1/admin/tables | `{success:true,table:Table}` |
| PATCH | /v1/admin/tables/:id | `{success:true,table:Table}` |
| DELETE | /v1/admin/tables/:id | `{success:true}` |
| GET | /v1/admin/settings | `{success:true,settings:Settings}` |
| PATCH | /v1/admin/settings | `{success:true,settings:Settings}` |

Reservation amministrativa completa:

```json
{
  "id":"res_example","reference":"BN-2027-0001",
  "customer":{"name":"Demo Cliente","phone":"+49 000 000000","email":null},
  "date":"2027-01-15","time":"19:30","partySize":4,
  "seatingPreference":"any","tableId":null,"notes":"",
  "status":"confirmed","source":"telephone","locale":"de",
  "durationMinutes":90,"createdAt":"2027-01-15T12:00:00Z","version":1,
  "history":[{"at":"2027-01-15T12:00:00Z","status":"confirmed"}]
}
```

POST manuale usa gli stessi campi pubblici più status, tableId, durationMinutes, con source telephone, walk_in o manual. id/reference/createdAt/version/history sono generati dal server. POST include Idempotency-Key. PATCH invia i campi modificabili e version corrente; rifiutare con 409 se obsoleta. La cancellazione invia solo status:cancelled e version. Aggiunta **esplicita** al contratto iniziale: version per concorrenza ottimistica, durationMinutes per intervalli, history nel dettaglio per consultazione storico; non occorrono nuovi endpoint. Il backend deve consentire PATCH parziali.

Table:

```json
{"id":"table_1","name":"T1","minCapacity":1,"maxCapacity":4,"area":"indoor","enabled":true}
```

Creazione/modifica inviano name/minCapacity/maxCapacity/area/enabled. Le aree sono indoor e terrace. Lo stato tavolo e le prenotazioni nella fascia selezionata vengono derivati dalle prenotazioni caricate; il backend deve comunque impedire ogni assegnazione incompatibile. DELETE di tavolo con prenotazioni attive deve dare 409. Assegnazioni multiple e unioni tavoli non sono previste nel contratto attuale.

Settings:

```json
{
  "durationMinutes":90,
  "hours":{
    "timeZone":"Europe/Berlin",
    "week":{"0":["17:00","22:00"],"1":["17:00","22:00"],"2":null,"3":["17:00","22:00"],"4":["17:00","22:00"],"5":["17:00","22:00"],"6":["17:00","22:00"]},
    "exceptions":[{"date":"2027-01-01","closed":true}]
  }
}
```

L'interfaccia consente PATCH durationMinutes (15–360), non modifica ancora gli orari. Il contratto iniziale supporta una fascia di servizio al giorno come il sito esistente. Per servizi spezzati concordare prima un'estensione.

Dashboard e statistiche attuali derivano dalle liste API complete del giorno selezionato, senza numeri inventati in produzione. Coperti previsti: pending/confirmed/seated; arrivati: coperti seated; disponibili: tavoli senza sovrapposizioni attive alla fascia 19:00, o al filtro orario selezionato. Nessuna analisi economica o storica non supportata dai dati. Polling a 15 secondi, sospeso con pagina nascosta, refresh alla riconnessione e dopo mutazioni; nessun reload, dialoghi e filtri conservati. Nessun endpoint ordini asporto finché il contratto relativo non sarà concordato.

## Verifiche e rilascio

Dipendenze di test soltanto: `npm ci`; `npm test` (trasporto, errori HTTP, CSRF, timeout, date DST, conflitti, sessione demo e idempotenza). Con server locale su 3000: `npm run test:browser`. Playwright usa Chromium a /usr/bin/chromium, modificabile con CHROMIUM_PATH. Screenshot in test-results, ignorati da Git. Nessun dato reale nei test.

Verificato localmente: CRUD prenotazioni e tavoli, stati, conferma visiva cancellazione, filtri/stati vuoti, calendario giorno/settimana/mese, tre lingue, otto sezioni, chiaro/scuro e larghezze 1440/834/390; accesso produzione con 401 e 429 simulati senza import del mock; invio pubblico con disponibilità simulata, 503 e retry idempotente, ricevuta pending. Il backend Cloudflare reale **non è stato verificato**.

Prima di abilitare il pubblico verificare su Cloudflare: cookie e CORS dai browser desktop/iOS/Android, CSRF e revoca sessioni, rate limiting e scadenza cookie; flussi pending/confirmed; conflitti concorrenti tra due operatori; idempotenza dopo timeout; orari/DST e chiusure; caricamento intervalli completi; conservazione e anonimizzazione; indisponibilità e riconnessione; effetti delle impostazioni su sito pubblico. Asporto, retention, PIN e configurazione reale dei tavoli richiedono decisioni backend/ristorante.
