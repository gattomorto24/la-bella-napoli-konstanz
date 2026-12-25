# Configurazione

Due file si modificano con un normale editor di testo:

- `configuration/site.config.js`: contatti, orari, lingue, prenotazione, asporto, recensioni
- `configuration/menu.js`: piatti, prezzi, allergeni

`index.html` li legge a ogni apertura: basta salvare e ricaricare la pagina.
Per aggiornare anche `standalone.html` e il testo iniziale letto dai motori di ricerca serve rigenerare, dalla cartella `Sito Web`:

```powershell
node source/build.mjs
```

## Lingue

| Voce | Significato |
|---|---|
| `defaultLanguage: "de"` | Il sito si apre sempre in tedesco, qualunque sia la lingua del browser |
| `languages: ["de","it","en"]` | Lingue disponibili nel pannello Einstellungen. Per togliere l'inglese: `["de","it"]` e poi rigenerare |
| `rememberLanguage` | Ricorda la scelta sul dispositivo del visitatore |

I testi dell'interfaccia sono in `source/i18n.mjs`, una riga per testo: `[tedesco, italiano, inglese]`.

## Cambiare un prezzo

In `menu.js` ogni piatto è una riga. Il prezzo è il numero dopo il nome:

```js
d("margherita", "pizza", "Margherita", 10, "Tomatensauce, Mozzarella, Basilikum", ...
```

Decimali con il punto: `13.5`. Con `null` appare "Preis auf Anfrage" e il piatto non si può ordinare.

Quattro piatti sono senza prezzo perché non sono nella carta stampata: Antipasto dello Chef, Penne alla Bolognese, Zuppa di Calamari, Fritto di Mare. Quando il prezzo è noto, sostituire `null` con il numero e, alla fine della riga, `promo` con `haus`.

## Foto illustrative

Dieci pizze e la zuppa di calamari usano foto che non sono del locale, segnalate nel sito come "Symbolfoto". Autori e licenze delle pizze sono in `source/crediti.json` e compaiono in "Bildnachweise". Quando arriva la foto vera, sostituire l'immagine e, nella riga del piatto, togliere `sym`.

## Allergeni e additivi

Oggi nessun piatto ha dati: il sito lo dichiara e invita a chiedere al ristorante. **Non compilare per deduzione dagli ingredienti.**
Quando il gestore li fornisce, aggiungere in fondo alla riga del piatto:

```js
{ allergens: [1, 7], additives: [2] }
```

I numeri degli allergeni sono quelli dell'Allegato II del Regolamento (UE) 1169/2011 (1 glutine … 14 molluschi); quelli degli additivi seguono l'ordine della legenda del sito.
Con `[]` il sito continua a mostrare "non indicato": è voluto, per non trasformare un campo vuoto in una garanzia.

## Orari, ferie, aperture straordinarie

`week` va da 0 (domenica) a 6 (sabato); `null` significa chiuso. Per un giorno particolare:

```js
exceptions: [
  { date: "2027-01-01", closed: true },
  { date: "2027-02-14", open: ["12:00", "22:00"] }
]
```

Calendario, asporto e tabella degli orari si aggiornano da soli. L'ora usata è sempre quella di Berlino.

## Valutazione Google

`googleRating: { value: 4.8, count: 60, asOf: "2026-12" }` è trascritta a mano. Va aggiornata insieme alla data, oppure nascosta con `null`.

## Prenotazione e asporto

Sono **dimostrativi**: nulla viene inviato o salvato. `enabled: false` li nasconde.
Per renderli reali serve un servizio esterno (invio email, gestionale o piattaforma di prenotazione), da scegliere con il cliente insieme all'informativa privacy. `endpoint` è il campo previsto, ma il codice di invio **non è incluso**: va sviluppato e provato.

## Preparare la pubblicazione

```powershell
node source/build.mjs --prod "C:\percorso\cartella-nuova"
```

Crea una versione con `/`, `/it/` e `/en/`, collegamenti hreflang e senza `noindex`. Prima vanno compilati `production.domain` e tutti i punti della checklist di pubblicazione. L'avviso "Entwurf" si toglie con `demo: false`, solo dopo l'approvazione del ristorante.
