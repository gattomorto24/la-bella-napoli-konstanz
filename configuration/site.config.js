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
  demo: false,

  // Prima dell’uso autenticato: collegare il custom domain e usare https://api.labella-napoli.eu.
  api: { API_BASE_URL: "https://bella-napoli-api.stranoanto79.workers.dev", MODE: "production", TIMEZONE: "Europe/Berlin",
    REFRESH_INTERVAL_MS: 15000, TIMEOUT_MS: 12000, PUBLIC_BOOKING_ENABLED: true },

  contact: {
    name: "La Bella Napoli",
    street: "Moosweg 15",
    postalCode: "78465",
    city: "Konstanz",
    district: "Dettingen",
    country: "DE",
    phoneDisplay: "+49 7533 2599",
    phone: "+4975332599",
    mobileDisplay: "+49 175 1549682",   // secondo contatto; null per nasconderlo
    mobile: "+491751549682",
    legalName: "Ristorante Pizzeria La Bella Napoli",
    email: "labellanapoli2026@gmail.com",   // dal biglietto del locale
    mapsUrl: "https://www.google.com/maps/dir/?api=1&destination=Moosweg%2015%2C%2078465%20Konstanz"
  },

  /* ORARI. 0 = domenica ... 6 = sabato. null = chiuso. Fonte: carta e biglietto del locale. */
  hours: {
    confirmed: true,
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
    pricesConfirmed: true,         // prezzi dalla carta del locale. false nasconde il totale dell'asporto
    allergensConfirmed: false,     // true solo dopo aver compilato gli allergeni di ogni piatto
    defaultView: "card"            // "card" oppure "photos"
  },

  terrace: { enabled: true },

  /* Valutazione Google riportata a mano: aggiornarla insieme alla data, oppure mettere null per nasconderla. */
  googleRating: { value: 4.8, count: 60, asOf: "2026-12" },

  /* Collegamenti esterni alle recensioni. */
  reviews: [
    { name: "Tripadvisor", url: "https://www.tripadvisor.de/Restaurant_Review-g198393-d34430004-Reviews-La_Bella_Napoli-Konstanz_Baden_Wurttemberg.html" },
    { name: "Google Maps", url: "https://www.google.com/maps/search/?api=1&query=La%20Bella%20Napoli%20Moosweg%2015%20Konstanz" },
    { name: "speisekarte.menu", url: "https://speisekarte.menu/restaurants/konstanz/la-bella-napoli-99" }
  ],

  /* Solo per la pubblicazione futura: node source/build.mjs --prod */
  production: { domain: null, indexable: false }
};
