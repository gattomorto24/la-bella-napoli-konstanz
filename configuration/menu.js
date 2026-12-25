/* La Bella Napoli: menu digitale.
   status "card"     = trascritto dalle foto della carta del locale (speisekarte.menu, viste il 25.12.2026)
   status "reported" = non presente nelle pagine fotografate; citato da recensioni o visibile in foto di clienti
   price             = euro, oppure null se non verificabile
   allergens / additives = null finché il gestore non fornisce i dati. Non compilare per deduzione.
   allergens usa i numeri 1-14 dell'Allegato II del Reg. (UE) 1169/2011, es. [1, 7].
   verified          = true solo dopo la conferma del gestore. */
window.LBN_MENU = (function () {
  var CARD = "Foto della carta, speisekarte.menu, 25.12.2026";
  function d(id, category, name, price, de, it, en, ingredients, image, extra) {
    var o = {
      id: id, category: category, name: typeof name === "string" ? { de: name, it: name, en: name } : name,
      description: { de: de, it: it, en: en }, price: price, currency: "EUR",
      image: image || null, imageType: image ? "guest" : null, ingredients: ingredients || [],
      allergens: null, additives: null, dietaryClaims: [], availability: null,
      status: "card", verified: false, source: CARD
    };
    for (var k in extra || {}) o[k] = extra[k];
    return o;
  }
  var rep = function (source, more) { var o = { status: "reported", source: source }; for (var k in more || {}) o[k] = more[k]; return o; };
  var FOTO = "Foto di un cliente", REC = "Recensioni pubbliche, speisekarte.menu e Tripadvisor";

  return {
    categories: [
      { id: "antipasti", active: true, name: { de: "Antipasti", it: "Antipasti", en: "Antipasti" }, note: { de: "Vorspeisen", it: "Per cominciare", en: "Starters" } },
      { id: "specialita", active: true, name: { de: "Specialità Bella Napoli", it: "Specialità Bella Napoli", en: "Specialità Bella Napoli" }, note: { de: "Neapolitanisch frittiert", it: "I fritti napoletani", en: "Fried the Neapolitan way" } },
      { id: "pizza", active: true, name: { de: "Pizza", it: "Pizza", en: "Pizza" }, note: { de: "Aus dem Ofen", it: "Dal forno", en: "From the oven" } },
      { id: "panuozzi", active: true, name: { de: "Panuozzi", it: "Panuozzi", en: "Panuozzi" }, note: { de: "Gefülltes Brot aus Pizzateig", it: "Pane di pasta per pizza, farcito", en: "Filled bread made from pizza dough" } },
      { id: "pasta", active: true, name: { de: "Pasta", it: "Pasta", en: "Pasta" }, note: { de: "Nudelgerichte", it: "Primi piatti", en: "Pasta dishes" } },
      { id: "insalate", active: true, name: { de: "Insalate", it: "Insalate", en: "Insalate" }, note: { de: "Salate", it: "Fresche", en: "Salads" } },
      { id: "contorni", active: true, name: { de: "Contorni", it: "Contorni", en: "Contorni" }, note: { de: "Beilagen", it: "Per accompagnare", en: "Side dishes" } },
      { id: "dolci", active: true, name: { de: "Dolci", it: "Dolci", en: "Dolci" }, note: { de: "Zum Schluss", it: "Per finire", en: "To finish" } },
      { id: "bevande", active: false, name: { de: "Bevande", it: "Bevande", en: "Bevande" }, note: { de: "Getränke", it: "Da bere", en: "Drinks" } }
    ],

    ingredients: {
      tomaten: ["Tomaten", "Pomodori", "Tomatoes"], knoblauch: ["Knoblauch", "Aglio", "Garlic"], basilikum: ["Basilikum", "Basilico", "Basil"],
      auberginen: ["Auberginen", "Melanzane", "Aubergine"], tomatensauce: ["Tomatensauce", "Salsa di pomodoro", "Tomato sauce"], mozzarella: ["Mozzarella", "Mozzarella", "Mozzarella"],
      bueffelmozzarella: ["Büffelmozzarella", "Mozzarella di bufala", "Buffalo mozzarella"], parmesan: ["Parmesan", "Parmigiano", "Parmesan"], parmaschinken: ["Parmaschinken", "Prosciutto di Parma", "Parma ham"],
      schinken: ["Schinken", "Prosciutto cotto", "Ham"], salami: ["Salami", "Salame", "Salami"], kaese: ["Käse", "Formaggio", "Cheese"], blattsalat: ["Blattsalat", "Insalata verde", "Leaf salad"],
      thunfisch: ["Thunfisch", "Tonno", "Tuna"], zwiebel: ["Zwiebel", "Cipolla", "Onion"], gurken: ["Gurken", "Cetrioli", "Cucumber"], oliven: ["Oliven", "Olive", "Olives"], feta: ["Fetakäse", "Feta", "Feta"],
      haehnchen: ["Hähnchen", "Pollo", "Chicken"], meeresfruechte: ["Meeresfrüchte", "Frutti di mare", "Seafood"], salsiccia: ["Salsiccia", "Salsiccia", "Salsiccia"], rucola: ["Rucola", "Rucola", "Rocket"],
      mortadella: ["Mortadella", "Mortadella", "Mortadella"], pistazie: ["Pistaziencreme", "Crema di pistacchio", "Pistachio cream"], ricotta: ["Ricotta", "Ricotta", "Ricotta"], kartoffeln: ["Kartoffeln", "Patate", "Potatoes"]
    },

    dishes: [
      d("bruschetta", "antipasti", "Bruschetta", 8.5, "Crostini mit Tomaten, Knoblauch und Basilikum", "Crostini con pomodori, aglio e basilico", "Crostini with tomatoes, garlic and basil", ["tomaten", "knoblauch", "basilikum"], "bruschetta"),
      d("parmigiana", "antipasti", "Parmigiana", 10, "Auberginen, Tomatensauce, Mozzarella, Parmesan, Basilikum", "Melanzane, salsa di pomodoro, mozzarella, parmigiano, basilico", "Aubergine, tomato sauce, mozzarella, Parmesan, basil", ["auberginen", "tomatensauce", "mozzarella", "parmesan", "basilikum"]),
      d("antipasto-misto", "antipasti", "Antipasto Misto", 18, "Parmaschinken, Bruschetta, Käse, Schinken, Salami, Büffelmozzarella", "Prosciutto di Parma, bruschetta, formaggio, prosciutto cotto, salame, mozzarella di bufala", "Parma ham, bruschetta, cheese, ham, salami, buffalo mozzarella", ["parmaschinken", "kaese", "schinken", "salami", "bueffelmozzarella"], "antipasto"),

      d("pizza-fritta", "specialita", "Pizza Fritta", 15, "Frittierte Pizza mit Ricotta, Salami oder Schinken, Mozzarella und Tomatensauce", "Pizza fritta con ricotta, salame o prosciutto cotto, mozzarella e salsa di pomodoro", "Fried pizza with ricotta, salami or ham, mozzarella and tomato sauce", ["ricotta", "salami", "schinken", "mozzarella", "tomatensauce"], "pizza-fritta"),
      d("fritto-misto", "specialita", "Fritto Misto", 13, "Gemischte Frittüre: Crocchè di Patate, Frittatina Napoletana, Zeppoline", "Crocchè di patate, frittatina napoletana, zeppoline", "Mixed fried plate: potato crocchè, frittatina napoletana, zeppoline", ["kartoffeln"], "crocche", { imageType: "house" }),
      d("montanara", "specialita", "Montanara", 12, "Frittierter Pizzateig mit Tomatensauce, Mozzarella und Basilikum", "Pasta per pizza fritta con salsa di pomodoro, mozzarella e basilico", "Fried pizza dough with tomato sauce, mozzarella and basil", ["tomatensauce", "mozzarella", "basilikum"]),

      d("margherita", "pizza", "Margherita", null, "Tomatensauce, Käse und Basilikum, wie auf dem Gästefoto zu sehen", "Salsa di pomodoro, formaggio e basilico, come si vede nella foto di un cliente", "Tomato sauce, cheese and basil, as seen in a guest’s photo", [], "margherita", rep(FOTO)),
      d("prosciutto-funghi", "pizza", { de: "Schinken & Champignons", it: "Prosciutto e funghi", en: "Ham & mushrooms" }, null, "Pizza mit gekochtem Schinken und Champignons, wie auf dem Gästefoto zu sehen", "Pizza con prosciutto cotto e champignon, come si vede nella foto di un cliente", "Pizza with ham and mushrooms, as seen in a guest’s photo", [], "funghi", rep(FOTO)),
      d("crudo-rucola", "pizza", { de: "Rohschinken & Rucola", it: "Prosciutto crudo e rucola", en: "Cured ham & rocket" }, null, "Pizza mit Rohschinken, Rucola und Mozzarella, wie auf dem Gästefoto zu sehen", "Pizza con prosciutto crudo, rucola e mozzarella, come si vede nella foto di un cliente", "Pizza with cured ham, rocket and mozzarella, as seen in a guest’s photo", [], "prosciutto", rep(FOTO)),
      d("mortadella-pizza", "pizza", { de: "Mortadella & Rucola", it: "Mortadella e rucola", en: "Mortadella & rocket" }, null, "Pizza mit Mortadella, Rucola und Mozzarella, wie auf dem Gästefoto zu sehen", "Pizza con mortadella, rucola e mozzarella, come si vede nella foto di un cliente", "Pizza with mortadella, rocket and mozzarella, as seen in a guest’s photo", [], "mortadella-hoch", rep(FOTO)),
      d("calzone", "pizza", "Calzone", null, "Gefaltete Pizza aus dem Ofen", "Pizza ripiena al forno", "Folded pizza from the oven", [], "calzone", rep(FOTO)),
      d("pizza-napoli", "pizza", "Pizza Napoli", null, "Von Gästen erwähnt", "Citata nelle recensioni", "Mentioned by guests", [], null, rep(REC)),

      d("panuozzo-maradona", "panuozzi", "Maradona", 18, "Auberginen-Parmigiana und Salsiccia", "Parmigiana di melanzane e salsiccia", "Aubergine parmigiana and salsiccia", ["auberginen", "salsiccia"]),
      d("panuozzo-parma", "panuozzi", "Parma", 18, "Parmaschinken, Büffelmozzarella, Rucola", "Prosciutto di Parma, mozzarella di bufala, rucola", "Parma ham, buffalo mozzarella, rocket", ["parmaschinken", "bueffelmozzarella", "rucola"]),
      d("panuozzo-primavera", "panuozzi", "Primavera", 16, "Mozzarella, Tomaten, Rucola, Oliven", "Mozzarella, pomodori, rucola, olive", "Mozzarella, tomatoes, rocket, olives", ["mozzarella", "tomaten", "rucola", "oliven"]),
      d("panuozzo-mortadella-pistacchio", "panuozzi", "Mortadella Pistacchio", 18, "Büffelmozzarella, Mortadella, Pistaziencreme", "Mozzarella di bufala, mortadella, crema di pistacchio", "Buffalo mozzarella, mortadella, pistachio cream", ["bueffelmozzarella", "mortadella", "pistazie"], "panuozzo"),

      d("genovese", "pasta", "Genovese Napoletana", null, "Neapolitanische Zwiebel-Fleisch-Sauce, laut Gästen mit Penne serviert", "Il ragù bianco napoletano di cipolle e carne, secondo i clienti servito con le penne", "Neapolitan onion and meat sauce, served with penne according to guests", [], null, rep(REC)),
      d("lasagne", "pasta", "Lasagne", null, "Von Gästen erwähnt", "Citata nelle recensioni", "Mentioned by guests", [], null, rep(REC)),
      d("spaghetti", "pasta", "Spaghetti", null, "Von Gästen erwähnt, Sauce nicht angegeben", "Citati nelle recensioni, condimento non indicato", "Mentioned by guests, sauce not specified", [], null, rep(REC)),

      d("piccola-mista", "insalate", "Piccola Mista", 4.4, "Kleiner gemischter Salat", "Piccola insalata mista", "Small mixed salad", ["blattsalat"]),
      d("insalata-mista", "insalate", "Insalata Mista", 8.9, "Gemischter Salat", "Insalata mista", "Mixed salad", ["blattsalat"]),
      d("insalata-tonno", "insalate", "Insalata di Tonno", 13, "Blattsalat, Tomaten, Thunfisch, Zwiebel", "Insalata verde, pomodori, tonno, cipolla", "Leaf salad, tomatoes, tuna, onion", ["blattsalat", "tomaten", "thunfisch", "zwiebel"]),
      d("insalata-greca", "insalate", "Insalata Greca", 13, "Blattsalat, Gurken, Oliven, Tomaten, Fetakäse, Zwiebel", "Insalata verde, cetrioli, olive, pomodori, feta, cipolla", "Leaf salad, cucumber, olives, tomatoes, feta, onion", ["blattsalat", "gurken", "oliven", "tomaten", "feta", "zwiebel"]),
      d("insalata-pollo", "insalate", "Insalata di Pollo", 16, "Gemischter Salat mit Hähnchen", "Insalata mista con pollo", "Mixed salad with chicken", ["blattsalat", "haehnchen"], "pollo"),
      d("caprese", "insalate", "Caprese", 10, "Blattsalat, Mozzarella, Tomaten", "Insalata verde, mozzarella, pomodori", "Leaf salad, mozzarella, tomatoes", ["blattsalat", "mozzarella", "tomaten"]),
      d("insalata-mare", "insalate", "Insalata di Mare", 16, "Blattsalat mit Meeresfrüchten", "Insalata verde con frutti di mare", "Leaf salad with seafood", ["blattsalat", "meeresfruechte"]),

      d("patatine", "contorni", "Patatine Fritte", 4.8, "Pommes frites", "Patatine fritte", "French fries", ["kartoffeln"]),
      d("verdure-miste", "contorni", "Verdure Miste", 5, "Gemischtes Gemüse", "Verdure miste", "Mixed vegetables", []),
      d("patate-forno", "contorni", "Patate al Forno", 5, "Ofenkartoffeln", "Patate al forno", "Oven-roasted potatoes", ["kartoffeln"]),

      d("tiramisu", "dolci", "Tiramisù", 6, null, null, null, [], "tiramisu"),
      d("tartufo", "dolci", "Tartufo", 5, "Mit Kakao bestäubt, wie auf dem Gästefoto zu sehen", "Spolverato di cacao, come si vede nella foto di un cliente", "Dusted with cocoa, as seen in a guest’s photo", [], "tartufo"),
      d("panna-cotta", "dolci", "Panna Cotta", 5, null, null, null, []),
      d("sorbetto", "dolci", "Sorbetto al Limone", 6.8, "Zitronensorbet", "Sorbetto al limone", "Lemon sorbet", [])
    ]
  };
})();
