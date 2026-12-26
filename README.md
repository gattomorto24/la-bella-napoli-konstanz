# La Bella Napoli, sito web

Proposta dimostrativa per il Ristorante Pizzeria La Bella Napoli, Moosweg 15, 78465 Konstanz-Dettingen.
Non è stata commissionata né approvata dal ristorante. Prenotazione e asporto sono simulazioni: non inviano nulla.

## Aprirlo

- `standalone.html`: tutto in un file, comodo da inviare o aprire da una chiavetta
- `index.html`: versione a cartelle, da tenere insieme ad `assets/` e `configuration/`

Doppio clic, nessuna installazione, funziona senza Internet.
Il sito parte in tedesco; italiano e inglese si scelgono dal globo in alto a destra.

## Cartelle

| Percorso | Contenuto |
|---|---|
| `configuration/` | Dati modificabili: vedi `CONFIGURAZIONE.md` |
| `assets/images` | Foto WebP in più misure |
| `assets/fonts` | Bodoni Moda e Hanken Grotesk, con licenza OFL |
| `assets/logos`, `assets/icons` | Marchio proposto e icone |
| `assets/css`, `assets/js` | Generati: non modificarli a mano |
| `source/` | Sorgenti: testi, modello, stili, script, generatore |

`assets/video` è vuota di proposito: il sito non usa video. Quelli di presentazione sono nel pacchetto marketing.

## Rigenerare

```powershell
node source/build.mjs
```

Serve solo Node.js 20 o successivo, senza pacchetti da installare.

## Scelte tecniche

HTML, CSS e JavaScript senza framework. Nessun cookie, tracciamento, mappa incorporata, font o script esterno; una Content-Security-Policy blocca connessioni e invii. Nel browser restano solo la lingua e l'interruttore delle animazioni, se il visitatore li cambia.

## Gestionale (sviluppo)

`/gestione/` è l'area frontend del personale, collegata alla modalità API reale. L’URL workers.dev è configurato per i test tecnici; i cookie Strict richiedono il dominio api.labella-napoli.eu. Il modulo pubblico invia richieste reali quando PUBLIC_BOOKING_ENABLED è true nel Worker. Aprirla via HTTP, per esempio con `python3 -m http.server 3000`. La demo rimane disponibile solo impostando esplicitamente MODE demo in un ambiente di sviluppo. Per contratto API, configurazione, test e collegamento Cloudflare vedere [CLOUDFLARE_INTEGRATION.md](CLOUDFLARE_INTEGRATION.md).

I pacchetti npm sono esclusivamente strumenti di test: `npm ci`, `npm test`; con server locale attivo, `npm run test:browser`. Non servono per usare il sito o rigenerarlo.

Il backend Worker/D1 completo e le istruzioni per aggiornare il servizio esistente sono in [cloudflare/DEPLOY.md](cloudflare/DEPLOY.md). `npm test` include D1 locale; `npm run test:browser` include il flusso browser → Worker locale.
