/* La Bella Napoli: menu digitale.
   status "card"  = piatto e prezzo trascritti dalla carta del locale (tre pagine ricevute il 25.12.2026)
   status "promo" = piatto presente solo nei volantini del locale, senza prezzo (price: null)
   Per cambiare un prezzo basta modificare il numero, es. 13.5
   allergens / additives = null finché il gestore non fornisce i dati. Non compilare per deduzione.
   allergens usa i numeri 1-14 dell'Allegato II del Reg. (UE) 1169/2011, es. [1, 7].
   Dopo ogni modifica: node source/build.mjs */
window.LBN_MENU = (function () {
  var CARD = "Carta del locale, ricevuta il 25.12.2026", PROMO = "Volantino del locale, ricevuto il 25.12.2026";
  function d(id, category, name, price, de, it, en, ingredients, image, extra) {
    var o = {
      id: id, category: category, name: typeof name === "string" ? { de: name, it: name, en: name } : name,
      description: { de: de, it: it, en: en }, price: price, currency: "EUR",
      image: image || null, imageType: image ? "guest" : null, ingredients: ingredients || [],
      allergens: null, additives: null, dietaryClaims: [], availability: null,
      status: "card", verified: true, source: CARD
    };
    for (var k in extra || {}) o[k] = extra[k];
    return o;
  }
  var promo = { status: "promo", source: PROMO, imageType: "house" }, haus = { imageType: "house" };

  return {
    categories: [
      { id: "antipasti", active: true, name: { de: "Antipasti", it: "Antipasti", en: "Antipasti" }, note: { de: "Vorspeisen", it: "Per cominciare", en: "Starters" } },
      { id: "specialita", active: true, name: { de: "Specialità Bella Napoli", it: "Specialità Bella Napoli", en: "Specialità Bella Napoli" }, note: { de: "Neapolitanisch frittiert", it: "I fritti napoletani", en: "Fried the Neapolitan way" } },
      { id: "pizza", active: true, name: { de: "Pizza", it: "Pizza", en: "Pizza" }, note: { de: "Aus dem Ofen", it: "Dal forno", en: "From the oven" } },
      { id: "panuozzi", active: true, name: { de: "Panuozzi", it: "Panuozzi", en: "Panuozzi" }, note: { de: "Gefülltes Brot aus Pizzateig", it: "Pane di pasta per pizza, farcito", en: "Filled bread made from pizza dough" } },
      { id: "pasta", active: true, name: { de: "Pasta", it: "Pasta", en: "Pasta" }, note: { de: "Nudelgerichte", it: "Primi piatti", en: "Pasta dishes" } },
      { id: "carne-pesce", active: true, name: { de: "Carne e Pesce", it: "Carne e Pesce", en: "Carne e Pesce" }, note: { de: "Fleisch und Fisch", it: "Secondi piatti", en: "Meat and fish" } },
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
      mortadella: ["Mortadella", "Mortadella", "Mortadella"], pistazie: ["Pistaziencreme", "Crema di pistacchio", "Pistachio cream"], ricotta: ["Ricotta", "Ricotta", "Ricotta"], kartoffeln: ["Kartoffeln", "Patate", "Potatoes"],
      rinderhack: ["Rinderhackfleisch", "Carne macinata di manzo", "Minced beef"], bechamel: ["Béchamelsauce", "Besciamella", "Béchamel sauce"], kirschtomaten: ["Kirschtomaten", "Pomodorini", "Cherry tomatoes"], chili: ["Chili", "Peperoncino", "Chilli"], petersilie: ["Petersilie", "Prezzemolo", "Parsley"],
      kapern: ["Kapern", "Capperi", "Capers"], sardellen: ["Sardellen", "Acciughe", "Anchovies"], paprika: ["Paprika", "Peperoni", "Peppers"], artischocken: ["Artischocken", "Carciofi", "Artichokes"], champignons: ["Champignons", "Champignon", "Mushrooms"], gorgonzola: ["Gorgonzola", "Gorgonzola", "Gorgonzola"], mascarpone: ["Mascarpone", "Mascarpone", "Mascarpone"],
      pistazien: ["Pistazien", "Pistacchi", "Pistachios"], gemuese: ["Gemüse", "Verdure", "Vegetables"], lachs: ["Lachs", "Salmone", "Salmon"], schwein: ["Schweinefleisch", "Maiale", "Pork"], rind: ["Rindfleisch", "Manzo", "Beef"], friarielli: ["Friarielli", "Friarielli", "Friarielli"], calamari: ["Calamari", "Calamari", "Calamari"], garnelen: ["Garnelen", "Gamberi", "Prawns"]
    },

    dishes: [
      d("bruschetta", "antipasti", "Bruschetta", 8.5, "Crostini mit Tomaten, Knoblauch und Basilikum", "Crostini con pomodori, aglio e basilico", "Crostini with tomatoes, garlic and basil", ["tomaten", "knoblauch", "basilikum"], "bruschetta"),
      d("parmigiana", "antipasti", "Parmigiana", 10, "Auberginen, Tomatensauce, Mozzarella, Parmesan, Basilikum", "Melanzane, salsa di pomodoro, mozzarella, parmigiano, basilico", "Aubergine, tomato sauce, mozzarella, Parmesan, basil", ["auberginen", "tomatensauce", "mozzarella", "parmesan", "basilikum"]),
      d("antipasto-misto", "antipasti", "Antipasto Misto", 18, "Parmaschinken, Bruschetta, Käse, Schinken, Salami, Büffelmozzarella", "Prosciutto di Parma, bruschetta, formaggio, prosciutto cotto, salame, mozzarella di bufala", "Parma ham, bruschetta, cheese, ham, salami, buffalo mozzarella", ["parmaschinken", "kaese", "schinken", "salami", "bueffelmozzarella"], "antipasto"),
      d("antipasto-chef", "antipasti", "Antipasto dello Chef", null, "Ausgewählte Wurstwaren, Käse, Caprese, Bruschetta und gegrilltes Gemüse", "Salumi scelti, formaggi, caprese, bruschetta e verdure grigliate", "Selected cured meats, cheese, caprese, bruschetta and grilled vegetables", ["kaese", "gemuese"], "antipasto-chef", promo),

      d("pizza-fritta", "specialita", "Pizza Fritta", 15, "Frittierte Pizza mit Ricotta, Salami oder Schinken, Mozzarella und Tomatensauce", "Pizza fritta con ricotta, salame o prosciutto cotto, mozzarella e salsa di pomodoro", "Fried pizza with ricotta, salami or ham, mozzarella and tomato sauce", ["ricotta", "salami", "schinken", "mozzarella", "tomatensauce"], "pizza-fritta"),
      d("fritto-misto", "specialita", "Fritto Misto", 13, "Gemischte Frittüre: Crocchè di Patate, Frittatina Napoletana, Zeppoline", "Crocchè di patate, frittatina napoletana, zeppoline", "Mixed fried plate: potato crocchè, frittatina napoletana, zeppoline", ["kartoffeln"], "crocche", { imageType: "house" }),
      d("montanara", "specialita", "Montanara", 12, "Frittierter Pizzateig mit Tomatensauce, Mozzarella und Basilikum", "Pasta per pizza fritta con salsa di pomodoro, mozzarella e basilico", "Fried pizza dough with tomato sauce, mozzarella and basil", ["tomatensauce", "mozzarella", "basilikum"]),

      d("napoli", "pizza", "Napoli", 13, "Tomatensauce, Kapern, Oliven, Sardellen", "Salsa di pomodoro, capperi, olive, acciughe", "Tomato sauce, capers, olives, anchovies", ["tomatensauce", "kapern", "oliven", "sardellen"]),
      d("margherita", "pizza", "Margherita", 10, "Tomatensauce, Mozzarella, Basilikum", "Salsa di pomodoro, mozzarella, basilico", "Tomato sauce, mozzarella, basil", ["tomatensauce", "mozzarella", "basilikum"], "margherita"),
      d("capricciosa", "pizza", "Capricciosa", 16.8, "Salami, Schinken, Paprika, Artischocken, Champignons, Oliven", "Salame, prosciutto cotto, peperoni, carciofi, champignon, olive", "Salami, ham, peppers, artichokes, mushrooms, olives", ["salami", "schinken", "paprika", "artischocken", "champignons", "oliven"]),
      d("quattro-formaggi", "pizza", "Quattro Formaggi", 14, "Tomatensauce, Gorgonzola, Mozzarella, Parmesan, Mascarpone", "Salsa di pomodoro, gorgonzola, mozzarella, parmigiano, mascarpone", "Tomato sauce, gorgonzola, mozzarella, Parmesan, mascarpone", ["tomatensauce", "gorgonzola", "mozzarella", "parmesan", "mascarpone"]),
      d("tonno", "pizza", "Tonno", 13.5, "Tomatensauce, Mozzarella, Thunfisch, Zwiebeln", "Salsa di pomodoro, mozzarella, tonno, cipolla", "Tomato sauce, mozzarella, tuna, onion", ["tomatensauce", "mozzarella", "thunfisch", "zwiebel"]),
      d("diavola", "pizza", "Diavola", 12.5, "Tomatensauce, Mozzarella, scharfe Salami", "Salsa di pomodoro, mozzarella, salame piccante", "Tomato sauce, mozzarella, spicy salami", ["tomatensauce", "mozzarella", "salami"]),
      d("pizza-parma", "pizza", "Parma", 18, "Tomatensauce, Mozzarella, Parmaschinken, Büffelmozzarella, Rucola", "Salsa di pomodoro, mozzarella, prosciutto di Parma, mozzarella di bufala, rucola", "Tomato sauce, mozzarella, Parma ham, buffalo mozzarella, rocket", ["tomatensauce", "mozzarella", "parmaschinken", "bueffelmozzarella", "rucola"], "prosciutto"),
      d("pizza-mortadella-pistacchio", "pizza", "Mortadella Pistacchio", 18, "Ohne Tomatensauce: Mortadella, Pistazien, Büffelmozzarella", "Senza pomodoro: mortadella, pistacchi, mozzarella di bufala", "No tomato sauce: mortadella, pistachios, buffalo mozzarella", ["mortadella", "pistazien", "bueffelmozzarella"], "mortadella-hoch"),
      d("vegetaria", "pizza", "Vegetaria", 15, "Tomatensauce, Mozzarella, gemischtes Gemüse", "Salsa di pomodoro, mozzarella, verdure miste", "Tomato sauce, mozzarella, mixed vegetables", ["tomatensauce", "mozzarella", "gemuese"]),
      d("parmigiana-salsiccia", "pizza", "Parmigiana e Salsiccia", 17, "Mozzarella, Auberginen, Parmesan, Salsiccia", "Mozzarella, melanzane, parmigiano, salsiccia", "Mozzarella, aubergine, Parmesan, salsiccia", ["mozzarella", "auberginen", "parmesan", "salsiccia"]),
      d("salmone", "pizza", "Salmone", 16, "Ohne Tomatensauce: Lachs, Kirschtomaten, Rucola", "Senza pomodoro: salmone, pomodorini, rucola", "No tomato sauce: salmon, cherry tomatoes, rocket", ["lachs", "kirschtomaten", "rucola"]),
      d("salsiccia-paprika", "pizza", "Salsiccia e Paprika", 15, "Ohne Tomatensauce: Mozzarella, Paprika, Salsiccia", "Senza pomodoro: mozzarella, peperoni, salsiccia", "No tomato sauce: mozzarella, peppers, salsiccia", ["mozzarella", "paprika", "salsiccia"]),
      d("calzone", "pizza", "Calzone", 14, "Tomatensauce, Mozzarella, Schinken, Salami", "Salsa di pomodoro, mozzarella, prosciutto cotto, salame", "Tomato sauce, mozzarella, ham, salami", ["tomatensauce", "mozzarella", "schinken", "salami"], "calzone"),
      d("prosciutto-funghi", "pizza", "Prosciutto Funghi", 13.5, "Tomatensauce, Mozzarella, Schinken, Champignons", "Salsa di pomodoro, mozzarella, prosciutto cotto, champignon", "Tomato sauce, mozzarella, ham, mushrooms", ["tomatensauce", "mozzarella", "schinken", "champignons"], "funghi"),
      d("salami", "pizza", "Salami", 13, "Tomatensauce, Mozzarella, Salami", "Salsa di pomodoro, mozzarella, salame", "Tomato sauce, mozzarella, salami", ["tomatensauce", "mozzarella", "salami"]),
      d("friarielli-salsiccia", "pizza", "Friarielli e Salsiccia", null, "Fior-di-Latte-Mozzarella, neapolitanischer Brokkoli, würzige italienische Wurst", "Fior di latte, friarielli, salsiccia", "Fior di latte mozzarella, Neapolitan friarielli greens, spicy Italian sausage", ["mozzarella", "friarielli", "salsiccia"], "friarielli", promo),

      d("panuozzo-maradona", "panuozzi", "Maradona", 18, "Auberginen-Parmigiana und Salsiccia", "Parmigiana di melanzane e salsiccia", "Aubergine parmigiana and salsiccia", ["auberginen", "salsiccia"]),
      d("panuozzo-parma", "panuozzi", "Parma", 18, "Parmaschinken, Büffelmozzarella, Rucola", "Prosciutto di Parma, mozzarella di bufala, rucola", "Parma ham, buffalo mozzarella, rocket", ["parmaschinken", "bueffelmozzarella", "rucola"]),
      d("panuozzo-primavera", "panuozzi", "Primavera", 16, "Mozzarella, Tomaten, Rucola, Oliven", "Mozzarella, pomodori, rucola, olive", "Mozzarella, tomatoes, rocket, olives", ["mozzarella", "tomaten", "rucola", "oliven"]),
      d("panuozzo-mortadella-pistacchio", "panuozzi", "Mortadella Pistacchio", 18, "Büffelmozzarella, Mortadella, Pistaziencreme", "Mozzarella di bufala, mortadella, crema di pistacchio", "Buffalo mozzarella, mortadella, pistachio cream", ["bueffelmozzarella", "mortadella", "pistazie"], "panuozzo"),

      d("cannelloni", "pasta", "Cannelloni al Forno", 16, "Rinderhackfleisch, Ricotta, Mozzarella", "Carne macinata di manzo, ricotta, mozzarella", "Minced beef, ricotta, mozzarella", ["rinderhack", "ricotta", "mozzarella"]),
      d("spaghetti-bolognese", "pasta", "Spaghetti Bolognese", 13, "Tomatensauce, Rinderhackfleisch", "Salsa di pomodoro, carne macinata di manzo", "Tomato sauce, minced beef", ["tomatensauce", "rinderhack"]),
      d("gnocchi-sorrentina", "pasta", "Gnocchi Sorrentina", 13.5, "Tomatensauce, Mozzarella, Basilikum, Parmesan", "Salsa di pomodoro, mozzarella, basilico, parmigiano", "Tomato sauce, mozzarella, basil, Parmesan", ["tomatensauce", "mozzarella", "basilikum", "parmesan"]),
      d("lasagna", "pasta", "Lasagna al Forno", 15.8, "Tomatensauce, Rinderhackfleisch, Béchamelsauce, Parmesan", "Salsa di pomodoro, carne macinata di manzo, besciamella, parmigiano", "Tomato sauce, minced beef, béchamel sauce, Parmesan", ["tomatensauce", "rinderhack", "bechamel", "parmesan"], "lasagne", haus),
      d("genovese", "pasta", "Genovese Napoletana", 15.5, "Zwiebelsauce, Rinderhackfleisch", "Salsa di cipolle, carne macinata di manzo", "Onion sauce, minced beef", ["zwiebel", "rinderhack"], "genovese", haus),
      d("frutti-di-mare", "pasta", "Spaghetti Frutti di Mare", 16.8, "Meeresfrüchte, Knoblauch, Kirschtomaten", "Frutti di mare, aglio, pomodorini", "Seafood, garlic, cherry tomatoes", ["meeresfruechte", "knoblauch", "kirschtomaten"], "frutti-mare", haus),
      d("norma", "pasta", "Penne alla Norma", 13.5, "Tomatensauce, Auberginen", "Salsa di pomodoro, melanzane", "Tomato sauce, aubergine", ["tomatensauce", "auberginen"]),
      d("aglio-olio", "pasta", "Aglio e Olio", 10.5, "Knoblauch, Chili, Petersilie", "Aglio, peperoncino, prezzemolo", "Garlic, chilli, parsley", ["knoblauch", "chili", "petersilie"]),
      d("penne-bolognese", "pasta", "Penne alla Bolognese", null, "Bolognese-Sauce aus Rindfleisch und Gemüse", "Ragù di manzo e verdure", "Bolognese sauce with beef and vegetables", ["rind", "gemuese"], "bolognese", promo),

      d("filetto-salmone", "carne-pesce", "Filetto di Salmone", 18, "Lachsfilet mit Gemüse oder Salat", "Filetto di salmone con verdure o insalata", "Salmon fillet with vegetables or salad", ["lachs"]),
      d("petto-pollo", "carne-pesce", "Petto di Pollo", 16, "Gegrillte Hähnchenbrust mit Pommes oder Salat", "Petto di pollo alla griglia con patatine fritte o insalata", "Grilled chicken breast with fries or salad", ["haehnchen"], "pollo"),
      d("cotoletta-maiale", "carne-pesce", "Cotoletta di Maiale", 18, "Schweineschnitzel mit Pommes oder Salat", "Cotoletta di maiale con patatine fritte o insalata", "Breaded pork cutlet with fries or salad", ["schwein"]),
      d("cotoletta-pollo", "carne-pesce", "Cotoletta di Pollo", 18, "Hähnchenschnitzel mit Pommes oder Salat", "Cotoletta di pollo con patatine fritte o insalata", "Breaded chicken cutlet with fries or salad", ["haehnchen"]),
      d("bistecca", "carne-pesce", "Bistecca di Manzo 350/400 g", 35, "Rindsteak mit Ofenkartoffeln oder Salat", "Bistecca di manzo con patate al forno o insalata", "Beef steak with roast potatoes or salad", ["rind"]),
      d("fritto-di-mare", "carne-pesce", { de: "Fritto di Mare", it: "Fritto di mare", en: "Fritto di mare" }, null, "Frittierte Sardellen, Calamari und Garnelen", "Alici, calamari e gamberi fritti", "Fried anchovies, calamari and prawns", ["sardellen", "calamari", "garnelen"], "fritto-mare", promo),

      d("piccola-mista", "insalate", "Piccola Mista", 4.4, "Kleiner gemischter Salat", "Piccola insalata mista", "Small mixed salad", ["blattsalat"]),
      d("insalata-mista", "insalate", "Insalata Mista", 8.9, "Gemischter Salat", "Insalata mista", "Mixed salad", ["blattsalat"]),
      d("insalata-tonno", "insalate", "Insalata di Tonno", 13, "Blattsalat, Tomaten, Thunfisch, Zwiebel, schwarze Oliven", "Insalata verde, pomodori, tonno, cipolla, olive nere", "Leaf salad, tomatoes, tuna, onion, black olives", ["blattsalat", "tomaten", "thunfisch", "zwiebel", "oliven"], "tonno", haus),
      d("insalata-greca", "insalate", "Insalata Greca", 13, "Blattsalat, Gurken, Oliven, Tomaten, Fetakäse, Zwiebel", "Insalata verde, cetrioli, olive, pomodori, feta, cipolla", "Leaf salad, cucumber, olives, tomatoes, feta, onion", ["blattsalat", "gurken", "oliven", "tomaten", "feta", "zwiebel"]),
      d("insalata-pollo", "insalate", "Insalata di Pollo", 16, "Gemischter Salat mit Hähnchen", "Insalata mista con pollo", "Mixed salad with chicken", ["blattsalat", "haehnchen"]),
      d("caprese", "insalate", "Caprese", 10, "Blattsalat, Mozzarella, Tomaten", "Insalata verde, mozzarella, pomodori", "Leaf salad, mozzarella, tomatoes", ["blattsalat", "mozzarella", "tomaten"]),
      d("insalata-mare", "insalate", "Insalata di Mare", 16, "Blattsalat mit Meeresfrüchten", "Insalata verde con frutti di mare", "Leaf salad with seafood", ["blattsalat", "meeresfruechte"]),

      d("patatine", "contorni", "Patatine Fritte", 4.8, "Pommes frites", "Patatine fritte", "French fries", ["kartoffeln"]),
      d("verdure-miste", "contorni", "Verdure Miste", 5, "Gemischtes Gemüse", "Verdure miste", "Mixed vegetables", []),
      d("patate-forno", "contorni", "Patate al Forno", 5, "Ofenkartoffeln", "Patate al forno", "Oven-roasted potatoes", ["kartoffeln"]),

      d("tiramisu", "dolci", "Tiramisù", 6, null, null, null, [], "tiramisu"),
      d("tartufo", "dolci", "Tartufo", 5, "Mit Kakao bestäubt", "Spolverato di cacao", "Dusted with cocoa", [], "tartufo"),
      d("panna-cotta", "dolci", "Panna Cotta", 5, null, null, null, []),
      d("sorbetto", "dolci", "Sorbetto al Limone", 6.8, "Zitronensorbet", "Sorbetto al limone", "Lemon sorbet", [])
    ]
  };
})();
