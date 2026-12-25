/* La Bella Napoli: impostazioni del sito.
   Si modifica con un editor di testo. index.html le legge direttamente; per aggiornare anche
   standalone.html eseguire:  node source/build.mjs   (vedi CONFIGURAZIONE.md) */
window.LBN_CONFIG = {
  /* LINGUE. La prima apertura usa sempre defaultLanguage, qualunque sia la lingua del browser.
     Il visitatore cambia lingua dal pannello "Einstellungen" in alto. */
  defaultLanguage: "de",
  languages: ["de", "it", "en"],
  rememberLanguage: true,          // salva la scelta solo sul dispositivo del visitatore

  /* true = proposta dimostrativa: avvisi visibili e nessun invio. */
  demo: true,

  contact: {
    name: "La Bella Napoli",
    street: "Moosweg 15",
    postalCode: "78465",
    city: "Konstanz",
    district: "Dettingen",
    country: "DE",
    phoneDisplay: "+49 7533 2599",
    phone: "+4975332599",
    email: null,                   // non individuata: da fornire dal gestore
    mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=Moosweg%2015%2C%2078465%20Konstanz"
  },

  /* ORARI. 0 = domenica ... 6 = sabato. null = chiuso. Fonte: carta del locale e tre schede pubbliche. */
  hours: {
    confirmed: false,
    timeZone: "Europe/Berlin",
    week: {
      1: ["17:00", "22:00"],
      2: null,
      3: ["17:00", "22:00"],
      4: ["17:00", "22:00"],
      5: ["17:00", "22:00"],
      6: ["17:00", "22:00"],
      0: ["17:00", "22:00"]
    },
    /* Festività e aperture straordinarie. Esempi:
       { date: "2027-01-01", closed: true }
       { date: "2027-02-14", open: ["12:00", "22:00"] } */
    exceptions: []
  },

  reservation: {
    enabled: true,
    endpoint: null,                // resta null finché non si collega un servizio reale
    maxGuests: 20,
    maxDaysAhead: 90,
    stepMinutes: 15,
    seating: ["any", "inside", "terrace"]
  },

  takeaway: {
    enabled: true,                 // false nasconde pulsanti e pannello dell'asporto
    endpoint: null,
    maxQuantity: 20,
    maxDaysAhead: 14,
    stepMinutes: 15
  },

  menu: {
    pricesConfirmed: false,        // true solo dopo conferma del gestore: attiva anche il totale
    allergensConfirmed: false,     // true solo dopo aver compilato gli allergeni di ogni piatto
    defaultView: "card"            // "card" oppure "photos"
  },

  terrace: { enabled: true },

  /* Collegamenti esterni alle recensioni. Nessun voto viene riportato sul sito. */
  reviews: [
    { name: "Tripadvisor", url: "https://www.tripadvisor.de/Restaurant_Review-g198393-d34430004-Reviews-La_Bella_Napoli-Konstanz_Baden_Wurttemberg.html" },
    { name: "Google Maps", url: "https://www.google.com/maps/search/?api=1&query=La%20Bella%20Napoli%20Moosweg%2015%20Konstanz" },
    { name: "speisekarte.menu", url: "https://speisekarte.menu/restaurants/konstanz/la-bella-napoli-99" }
  ],

  /* Solo per la pubblicazione futura: node source/build.mjs --prod */
  production: { domain: null, indexable: false }
};
