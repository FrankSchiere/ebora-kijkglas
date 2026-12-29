/* Kijkglas-configurator (Ebora) op basis van de configuratiegegevens van ACI Industriearmaturen.
 *
 * De keuzelogica volgt die van ACI's eigen configurator (config-logic.js / script.js op
 * konfigurator.aci24.com), zodat precies dezelfde combinaties mogelijk zijn:
 *  - een optie is zichtbaar als haar visibleWhen-regels kloppen met de eerdere keuzes;
 *  - voor elke al gekozen eerdere stap MOET de optie een regel hebben (anders verborgen);
 *  - een optie is alleen kiesbaar als er daarna nog minstens één producttype mogelijk is;
 *  - een stap wordt overgeslagen als alle nog mogelijke typen die stap op "__SKIP__" hebben.
 *
 * Drietalig (NL/DE/EN): Duits en Engels komen uit ACI's gegevens, Nederlands uit onze vertaaltabel.
 */
(function () {
  "use strict";

  const S = window.KIJKGLAS || {};
  let config = null;
  let tabel = {};
  let correcties = {};  // {de: {bron: tekst}, en: {...}} — fouten in ACI's eigen teksten
  let keuzes = {};      // stapsleutel -> optie-object
  let huidig = 0;       // index in config.steps
  let vastType = null;
  let bestelcodes = {};
  let webshop = {};     // {codesleutel: {id, code}}: ACI-artikelen met prijs op ebora.nl // ACI-bestelcode per type (uit de ACI-databladen): segmenten vast of uit een stap  // ?type=typ-318 (vanaf een productpagina): alleen opties die bij dit type passen
  const URLP = new URLSearchParams(location.search);
  const ARTIKEL = {     // productpagina waar de klant vandaan kwam (gaat mee in de aanvraag)
    code: (URLP.get("artikel") || "").slice(0, 60), naam: (URLP.get("artikelnaam") || "").slice(0, 200),
    pagina: (URLP.get("pagina") || "").slice(0, 300),
  };

  const $ = (id) => document.getElementById(id);
  const el = (tag, cls, tekst) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (tekst != null) e.textContent = tekst;
    return e;
  };

  // ── Taal ────────────────────────────────────────────────────────────────────────────────────────
  // extra talen (Frans, Spaans, Italiaans, Pools): configurator_samen/talen.js; zonder dat bestand blijft het bij Nederlands, Engels en Duits
  const TL = window.EBORA_TALEN || { LIJST: {}, is: () => false, laad: () => Promise.resolve(), scherm: (T, x) => T[x] || T.nl, label: (o, x) => (o && (o[x] || o.nl || o.en)) || "", tekst: (x) => x, begin: (x) => (["nl", "en", "de"].includes(x) ? x : "en"), noot() {}, bel: () => "" };
  const TALEN = Object.assign({ nl: "Nederlands", en: "English", de: "Deutsch" }, TL.LIJST);
  // teksten bij het materiaalcertificaat (Frank 26-12)
  const CT = {
    nl: { help: "Help mij bepalen", c22: "2.2, verklaring van de fabrikant", c31: "3.1, keuring van deze partij", c32: "3.2, met onafhankelijke keuring", inhoud: "Hoeveel liter past er in de tank?", liter: "liter", reken: "Bereken", m3: "1 m³ is 1000 liter",
      mist: "Beantwoord ook deze vragen, dan rekenen wij het uit:", mDruk: "de hoogste druk", mProduct: "het product", mTemp: "de hoogste temperatuur", mMaat: "de maat van de leiding", mPlek: "leiding of tank",
      laag: "Tot 0,5 bar geldt de Europese richtlijn voor drukapparatuur niet. Een certificaat is dan niet wettelijk verplicht.", k0: "Dit valt onder de laagste klasse van de Europese richtlijn. Een certificaat is dan niet wettelijk verplicht.", k1: "Categorie I: een 3.1 is niet verplicht. Meestal is een 2.2 genoeg.",
      k2: "Categorie {c}: een 3.1 is verplicht voor de metalen delen die de druk dragen.", als: "Gerekend als: {x}.", g1: "gevaarlijk gas of damp", g2: "ander gas of damp", v1: "gevaarlijke vloeistof", v2: "andere vloeistof", ketel: "stoomketel", twijfel: "Of dit product als gevaarlijk telt, hangt van de samenstelling af. Wij rekenen veilig: alsof het zo is.",
      indicatie: "Dit is een indicatie. De bouwer van de tank of leiding bepaalt de categorie.", neem: "Neem {x} over", geen: "Geen certificaat", te: "Volgens de berekening is een {x} nodig. Controleer dit bij de bouwer van de tank of leiding.", vraag: "Wij vragen bij ACI na of dit kan. Het kan extra kosten en een langere levertijd geven.", kort: "Materiaalcertificaat", navraag: "wij vragen dit na bij ACI", open: "Nog te bepalen", ind: "indicatie: {x}" },
    en: { help: "Help me decide", c22: "2.2, manufacturer's declaration", c31: "3.1, inspection of this batch", c32: "3.2, with independent inspection", inhoud: "How many litres does the tank hold?", liter: "litres", reken: "Calculate", m3: "1 m³ is 1000 litres",
      mist: "Please also answer these questions, then we can calculate it:", mDruk: "the highest pressure", mProduct: "the product", mTemp: "the highest temperature", mMaat: "the pipe size", mPlek: "pipe or tank",
      laag: "Up to 0.5 bar the European Pressure Equipment Directive does not apply. A certificate is then not required by law.", k0: "This falls in the lowest class of the European directive. A certificate is then not required by law.", k1: "Category I: a 3.1 is not mandatory. A 2.2 is usually sufficient.",
      k2: "Category {c}: a 3.1 is mandatory for the metal parts that bear the pressure.", als: "Calculated as: {x}.", g1: "hazardous gas or vapour", g2: "other gas or vapour", v1: "hazardous liquid", v2: "other liquid", ketel: "steam boiler", twijfel: "Whether this product counts as hazardous depends on its composition. We calculate on the safe side, as if it does.",
      indicatie: "This is an indication. The manufacturer of the tank or pipe determines the category.", neem: "Use {x}", geen: "No certificate", te: "According to the calculation a {x} is needed. Please check this with the manufacturer of the tank or pipe.", vraag: "We will ask ACI whether this is possible. It may mean extra cost and a longer delivery time.", kort: "Material certificate", navraag: "we will check this with ACI", open: "Still to be determined", ind: "indication: {x}" },
    de: { help: "Helfen Sie mir bei der Entscheidung", c22: "2.2, Erklärung des Herstellers", c31: "3.1, Prüfung dieser Charge", c32: "3.2, mit unabhängiger Prüfung", inhoud: "Wie viele Liter fasst der Behälter?", liter: "Liter", reken: "Berechnen", m3: "1 m³ sind 1000 Liter",
      mist: "Beantworten Sie bitte auch diese Fragen, dann berechnen wir es:", mDruk: "der höchste Druck", mProduct: "das Produkt", mTemp: "die höchste Temperatur", mMaat: "die Größe der Leitung", mPlek: "Leitung oder Behälter",
      laag: "Bis 0,5 bar gilt die europäische Druckgeräterichtlinie nicht. Ein Zeugnis ist dann nicht gesetzlich vorgeschrieben.", k0: "Das fällt in die niedrigste Klasse der europäischen Richtlinie. Ein Zeugnis ist dann nicht gesetzlich vorgeschrieben.", k1: "Kategorie I: Ein 3.1 ist nicht vorgeschrieben. Meist genügt ein 2.2.",
      k2: "Kategorie {c}: Ein 3.1 ist für die drucktragenden Metallteile vorgeschrieben.", als: "Berechnet als: {x}.", g1: "gefährliches Gas oder Dampf", g2: "anderes Gas oder Dampf", v1: "gefährliche Flüssigkeit", v2: "andere Flüssigkeit", ketel: "Dampfkessel", twijfel: "Ob dieses Produkt als gefährlich gilt, hängt von der Zusammensetzung ab. Wir rechnen sicherheitshalber so.",
      indicatie: "Dies ist ein Richtwert. Der Hersteller des Behälters oder der Leitung bestimmt die Kategorie.", neem: "{x} übernehmen", geen: "Kein Zeugnis", te: "Laut Berechnung ist ein {x} nötig. Bitte klären Sie das mit dem Hersteller des Behälters oder der Leitung.", vraag: "Wir fragen bei ACI nach, ob das möglich ist. Es kann Mehrkosten und eine längere Lieferzeit bedeuten.", kort: "Werkstoffzeugnis", navraag: "wir klären das mit ACI", open: "Noch zu klären", ind: "Richtwert: {x}" },
  };
  const UI = {
    nl: {
      paginatitel: "Kijkglas-configurator — Ebora", titel: "Kijkglas-configurator", distributeur: "Distributeur van", sub: "Stel uw kijkglas op maat samen", alleTypen: "← Alle kijkglazen bekijken",
      titelType: "Configuratie voor {t}", laatsteStap: "Uw configuratie afronden", vorige: "← Vorige stap",
      aanzichten: ["Vooraanzicht", "Bovenaanzicht", "Perspectief"], afspelen: "Autoplay", stop: "Stop",
      taal: "Taal", opnieuw: "Opnieuw beginnen", mailOns: "Vragen? Mail ons",
      zoek: "Optie zoeken…", geenResultaat: "Geen opties gevonden.",
      geenOpties: "Met deze keuzes is er geen standaarduitvoering. Wij denken graag mee over een oplossing op maat.",
      bel: "Bel", ofMail: "of mail", mail: "Mail",
      uwConfig: "Uw configuratie", code: "ACI-bestelcode", nietMogelijk: "Niet mogelijk door uw keuze", werksstandaard: "Werksstandaard", standaardKeuze: "Standaard", meestVerkocht: "Meest verkocht", alleenBij: "Alleen bij", voorafGekozen: "De standaardkeuze is al geselecteerd. Klik op uw keuze om verder te gaan.", bestellen: "Direct bestellen", inWebshop: "Dit kijkglas staat in onze webshop (art. {c}).", apart: "Toebehoren, apart te offreren", codeControle: "ter controle", codeOpen: "wordt bij de offerte bepaald", prijs: "Prijs:", prijsAanvraag: "Wordt op aanvraag berekend",
      resKop: "Reserveglas meebestellen?", resUitleg: "Glas kan breken en slijt door gebruik. Met een reserveglas op voorraad kunt u het meteen vervangen.", resZit: "In dit kijkglas zitten {n} glazen.", resVe: "Dit glas gaat per {n} stuks.", resJa: "Ja, {n} erbij", resNee: "Toch geen reserveglas", resKort: "Reserveglas", stuk: "stuk", stuks: "stuks", resMeer: "Meer reserveglazen", resMinder: "Minder reserveglazen",
      kortKleur: "Kleur zien", kortTril: "Trillingen of drukstoten", kortLeeg: "Helemaal leeglopen", kortNorm: "Norm van de flenzen", a_norm: "Past op flenzen van een andere norm", zonderDit: "Geen standaardtype past bij al uw antwoorden. Zonder een van deze kan het wel:", kortKijk: "Zicht rondom", kortBouw: "Levering", kortVenster: "Ruimte in de leiding", kortDraad: "Schroefdraad op de tank", kortKader: "Vorm van het frame", kortAansluit: "Aansluiting", psType: "Dit type mag tot {n} bar", kleurGoed: "Door helder glas ziet u ook de kleur van het product", kleurReflex: "Door reflexglas ziet u wel het niveau, maar niet goed de kleur", aTril: "Glas mag geen trillingen of drukstoten opvangen", aLeeg: "Er blijft wat vloeistof achter in het kijkglas", vwTril: "Zet de leiding aan beide kanten vast: dit kijkglas mag geen trillingen, drukstoten of krachten uit de leiding opvangen", vwLeeg530: "Loopt vrijwel helemaal leeg als u hem liggend inbouwt", vwLeeg620: "Bijna zonder dode ruimte kan, met een precisieglas. Dat vragen wij voor u na", psPak: "Deze pakking mag tot {n} bar", psGlas: "Dit glas mag tot {n} bar", psWisser: "Met deze wisser hoogstens {n} bar bij deze maat", psMax: "Bij deze maat hoogstens {n} bar", a_kijk_rondom: "Geen zicht rondom", a_kijk_vensters: "Glazen buis, dus gevoeliger voor stoten", a_bouw_compleet: "Alleen een glasring, zonder flenzen en bouten", a_bouw_ring: "Compleet kijkglas, geen losse glasring", a_venster_v50: "Langer in te bouwen: 200 mm", a_venster_v200: "Kleiner venster: 50 mm", a_draad: "Heeft niet de schroefdraad die bij uw tank past", a_kader_wij: "Rechthoekig frame, iets zwaarder dan ovaal", a_asme: "Aansluiting volgens de Amerikaanse norm", a_gewinde: "Schroefdraad in plaats van flenzen", a_kader: "Frame met een andere vorm", aZwaar: "Zwaarder uitgevoerd, tot {n} bar, en daardoor meestal duurder", aApart: "Alleen voor een bijzondere toepassing", aVac: "Speciaal voor vacuüm, dat is hier niet gevraagd", aPak: "De pakkingen zijn minder goed bestand tegen {m}", aNietHyg: "Geen hygiënische uitvoering", aHyg: "Hygiënische uitvoering, dat is hier niet nodig", aLang: "Langwerpig, terwijl een rond kijkglas vaak genoeg is", aGlas: "Niet leverbaar met het glas dat hier het beste werkt", aBescherm: "Het glas is niet te beschermen tegen uw product", aBuis: "Glazen buis: bij een brandbaar product liever een ander type",
      prijsNoot: "De prijs ontvangt u in de vorm van een persoonlijke, kosteloze offerte van ons.",
      aanvraagTitel: "Aanvraag versturen",
      aanvraagIntro: "Verstuur nu uw aanvraag en ontvang snel een persoonlijke, kosteloze en vrijblijvende offerte van ons.",
      aanhef: "Aanhef", aanhefOpties: ["Dhr.", "Mevr.", "Anders"], kies: "Maak een keuze",
      voornaam: "Voornaam", achternaam: "Achternaam", bedrijf: "Bedrijf", land: "Land", landPh: "bijv. Nederland",
      email: "E-mail", emailPh: "naam@bedrijf.nl", telefoon: "Telefoon", telPh: "+31 6 12345678", aantal: "Aantal",
      bericht: "Bericht", berichtPh: "Medium, toepassing, gewenste levertijd…",
      akkoord: ["Ik heb de ", "privacyverklaring", " gelezen en ga akkoord met de verwerking van mijn gegevens (naam, e-mail, telefoon) door Ebora en fabrikant ACI Industriearmaturen GmbH (die een kopie van mijn aanvraag ontvangt) voor het behandelen van mijn aanvraag. Ik ken mijn rechten (inzage, verwijdering, bezwaar) volgens art. 15–22 AVG."],
      knop: "Gratis offerte aanvragen", bezig: "Bezig met versturen…", mislukt: "Versturen is niet gelukt",
      bedankt: "Bedankt voor uw aanvraag!", bedanktTekst: "Wij hebben uw aanvraag ontvangen (referentie {r}). U ontvangt zo snel mogelijk een offerte van ons.",
      offlineTitel: "Tijdelijk niet beschikbaar", offlineTekst: "De kijkglas-configurator wordt bijgewerkt. Wij helpen u graag persoonlijk verder.",
      voet: "Productgegevens: ACI Industriearmaturen GmbH",
      situatie: "Uw situatie", situatieUitleg: "Met deze antwoorden vallen de kijkglazen af die niet passen. Weet u iets niet? Sla de vraag dan over.", verder: "Verder", kortProduct: "Product", kortHelder: "Helder of troebel", kortVacuum: "Vacuüm", kortVuil: "Glas wordt vuil of beslaat", kortZicht: "Zicht minstens", kortDn: "Maat van de leiding", zichtBij: "Zicht van {n} mm bij {x}", zichtMm: "Zicht {n} mm", geenType: "Nee, of type niet bekend",
      vacNiet: "Geen standaarduitvoering die ook tegen vacuüm kan", rvsNiet: "RVS is meestal niet geschikt voor {m}. Overleg met ons over het materiaal.", rvsMits: "Of RVS geschikt is voor {m}, hangt af van de concentratie en temperatuur. Laat dit toetsen.", pakKies: "Kies als pakking: {x}", reflexGoed: "Bij een helder product ziet u het niveau hiermee het duidelijkst. U ziet niet het product zelf.", transparantGoed: "Bij een donker of troebel product: er kan licht doorheen vallen", glasBescherm: "Het glas heeft hier bescherming nodig. Overleg met ons wat bij dit type kan", advFep: "FEP-scherm: beschermt het glas tegen loog en een hoge pH, tot 120 °C", advMica: "Mica: beschermt het glas tegen stoom, hitte en aantasting, tot 320 °C", advWisser: "Wisser: het glas schoonmaken zonder de installatie te openen", advSproei: "Sproei-inrichting: spoelt het glas schoon waar een wisser niet kan", licht: "Bij een donker of troebel product is extra licht nodig om goed te kunnen kijken. Wij nemen dat mee in ons voorstel.",
    },
    de: {
      paginatitel: "Schauglas-Konfigurator — Ebora", titel: "Schauglas-Konfigurator", distributeur: "Vertriebspartner von", sub: "Konfigurieren Sie Ihr individuelles Schauglas nach Maß", alleTypen: "← Alle Schaugläser anzeigen",
      titelType: "Konfiguration für {t}", laatsteStap: "Ihre Konfiguration abschließen", vorige: "← Zurück",
      aanzichten: ["Frontansicht", "Draufsicht", "Perspektive"], afspelen: "Autoplay", stop: "Stop",
      taal: "Sprache", opnieuw: "Neu starten", mailOns: "Fragen? Schreiben Sie uns",
      zoek: "Option suchen…", geenResultaat: "Keine Optionen gefunden.",
      geenOpties: "Für diese Auswahl gibt es keine Standardausführung. Gerne finden wir gemeinsam mit Ihnen eine individuelle Lösung.",
      bel: "Rufen Sie an:", ofMail: "oder schreiben Sie an", mail: "Schreiben Sie an",
      uwConfig: "Ihre Konfiguration", code: "ACI-Bestellcode", nietMogelijk: "Nicht möglich wegen Ihrer Auswahl", werksstandaard: "Werksstandard", standaardKeuze: "Standard", meestVerkocht: "Meistverkauft", alleenBij: "Nur bei", voorafGekozen: "Die Standardauswahl ist bereits markiert. Klicken Sie auf Ihre Auswahl, um fortzufahren.", bestellen: "Direkt bestellen", inWebshop: "Dieses Schauglas finden Sie in unserem Webshop (Art. {c}).", apart: "Zubehör, separat angeboten", codeControle: "zur Kontrolle", codeOpen: "wird im Angebot festgelegt", prijs: "Preis:", prijsAanvraag: "Wird nach Anfrage kalkuliert",
      resKop: "Ersatzglas mitbestellen?", resUitleg: "Glas kann brechen und verschleißt im Betrieb. Mit einem Ersatzglas auf Lager können Sie es sofort austauschen.", resZit: "Diese Armatur enthält {n} Gläser.", resVe: "Dieses Glas gibt es in Packungen zu {n} Stück.", resJa: "Ja, {n} dazu", resNee: "Doch kein Ersatzglas", resKort: "Ersatzglas", stuk: "Stück", stuks: "Stück", resMeer: "Mehr Ersatzgläser", resMinder: "Weniger Ersatzgläser",
      kortKleur: "Farbe sehen", kortTril: "Vibrationen oder Druckstöße", kortLeeg: "Vollständig leerlaufen", kortNorm: "Norm der Flansche", a_norm: "Passt auf Flansche einer anderen Norm", zonderDit: "Kein Standardtyp passt zu allen Ihren Antworten. Ohne eine dieser Antworten geht es:", kortKijk: "Rundumsicht", kortBouw: "Lieferung", kortVenster: "Platz in der Leitung", kortDraad: "Gewinde am Behälter", kortKader: "Form des Rahmens", kortAansluit: "Anschluss", psType: "Dieser Typ darf bis {n} bar", kleurGoed: "Durch klares Glas sehen Sie auch die Farbe des Produkts", kleurReflex: "Durch Reflexglas sehen Sie zwar den Füllstand, aber die Farbe schlecht", aTril: "Glas darf keine Vibrationen oder Druckstöße aufnehmen", aLeeg: "Im Schauglas bleibt etwas Flüssigkeit zurück", vwTril: "Befestigen Sie die Leitung auf beiden Seiten: Dieses Schauglas darf keine Vibrationen, Druckstöße oder Kräfte aus der Leitung aufnehmen", vwLeeg530: "Läuft bei liegendem Einbau fast vollständig leer", vwLeeg620: "Mit einem Präzisionsglas ist es fast totraumfrei möglich. Das fragen wir für Sie an", psPak: "Diese Dichtung darf bis {n} bar", psGlas: "Dieses Glas darf bis {n} bar", psWisser: "Mit diesem Wischer höchstens {n} bar bei dieser Größe", psMax: "Bei dieser Größe höchstens {n} bar", a_kijk_rondom: "Keine Rundumsicht", a_kijk_vensters: "Glasrohr, daher stoßempfindlicher", a_bouw_compleet: "Nur ein Glasring, ohne Flansche und Schrauben", a_bouw_ring: "Komplettes Schauglas, kein einzelner Glasring", a_venster_v50: "Längere Baulänge: 200 mm", a_venster_v200: "Kleineres Fenster: 50 mm", a_draad: "Hat nicht das passende Gewinde für Ihren Behälter", a_kader_wij: "Rechteckiger Rahmen, etwas schwerer als oval", a_asme: "Anschluss nach amerikanischer Norm", a_gewinde: "Gewinde statt Flanschen", a_kader: "Rahmen mit anderer Form", aZwaar: "Mit bis zu {n} bar schwerer gebaut und dadurch meist teurer", aApart: "Nur für eine besondere Anwendung", aVac: "Speziell für Vakuum, das ist hier nicht gefragt", aPak: "Die Dichtungen sind weniger beständig gegen {m}", aNietHyg: "Keine hygienische Ausführung", aHyg: "Hygienische Ausführung, das ist hier nicht nötig", aLang: "Länglich, obwohl ein rundes Schauglas oft genügt", aGlas: "Nicht mit dem Glas lieferbar, das hier am besten passt", aBescherm: "Das Glas lässt sich nicht vor Ihrem Produkt schützen", aBuis: "Glasrohr: bei einem brennbaren Produkt lieber ein anderer Typ",
      prijsNoot: "Den Endpreis erhalten Sie in Form eines individuellen und kostenlosen Angebots von uns.",
      aanvraagTitel: "Anfrage senden",
      aanvraagIntro: "Senden Sie jetzt Ihre Anfrage und erhalten Sie zeitnah ein individuelles, kostenloses und unverbindliches Angebot von uns.",
      aanhef: "Anrede", aanhefOpties: ["Herr", "Frau", "Divers"], kies: "Bitte wählen",
      voornaam: "Vorname", achternaam: "Nachname", bedrijf: "Firma", land: "Land", landPh: "z. B. Deutschland",
      email: "E-Mail", emailPh: "name@firma.de", telefoon: "Telefon", telPh: "+49 123 456789", aantal: "Menge",
      bericht: "Nachricht", berichtPh: "Medium, Anwendung, gewünschte Lieferzeit…",
      akkoord: ["Ich habe die ", "Datenschutzerklärung", " gelesen und stimme der Verarbeitung meiner Daten (Name, E-Mail, Telefon) durch Ebora und den Hersteller ACI Industriearmaturen GmbH (der eine Kopie meiner Anfrage erhält) zur Bearbeitung meiner Anfrage zu. Mir sind meine Betroffenenrechte (Auskunft, Löschung, Widerspruch) gemäß Art. 15–22 DSGVO bekannt."],
      knop: "Kostenloses Angebot anfordern", bezig: "Wird gesendet…", mislukt: "Senden fehlgeschlagen",
      bedankt: "Vielen Dank für Ihre Anfrage!", bedanktTekst: "Wir haben Ihre Anfrage erhalten (Referenz {r}). Sie erhalten schnellstmöglich ein Angebot von uns.",
      offlineTitel: "Vorübergehend nicht verfügbar", offlineTekst: "Der Schauglas-Konfigurator wird aktualisiert. Gerne helfen wir Ihnen persönlich weiter.",
      voet: "Produktdaten: ACI Industriearmaturen GmbH",
      situatie: "Ihre Situation", situatieUitleg: "Mit diesen Antworten fallen die Schaugläser weg, die nicht passen. Wissen Sie etwas nicht? Dann überspringen Sie die Frage.", verder: "Weiter", kortProduct: "Produkt", kortHelder: "Klar oder trüb", kortVacuum: "Vakuum", kortVuil: "Glas verschmutzt oder beschlägt", kortZicht: "Sicht mindestens", kortDn: "Größe der Leitung", zichtBij: "Sicht von {n} mm bei {x}", zichtMm: "Sicht {n} mm", geenType: "Nein, oder Typ nicht bekannt",
      vacNiet: "Keine Standardausführung, die auch Vakuum aushält", rvsNiet: "Edelstahl ist für {m} meist nicht geeignet. Bitte sprechen Sie den Werkstoff mit uns ab.", rvsMits: "Ob Edelstahl für {m} geeignet ist, hängt von Konzentration und Temperatur ab. Bitte prüfen lassen.", pakKies: "Als Dichtung wählen: {x}", reflexGoed: "Bei einem klaren Produkt sehen Sie damit den Füllstand am deutlichsten. Das Produkt selbst sehen Sie nicht.", transparantGoed: "Bei einem dunklen oder trüben Produkt: Licht kann hindurchfallen", glasBescherm: "Das Glas braucht hier einen Schutz. Fragen Sie uns, was bei diesem Typ möglich ist", advFep: "FEP-Scheibe: schützt das Glas vor Lauge und hohem pH-Wert, bis 120 °C", advMica: "Glimmer: schützt das Glas vor Dampf, Hitze und Angriff, bis 320 °C", advWisser: "Wischer: das Glas reinigen, ohne die Anlage zu öffnen", advSproei: "Sprühvorrichtung: spült das Glas sauber, wo ein Wischer nicht möglich ist", licht: "Bei einem dunklen oder trüben Produkt ist zusätzliches Licht nötig, um gut sehen zu können. Wir berücksichtigen das in unserem Vorschlag.",
    },
    en: {
      paginatitel: "Sight glass configurator — Ebora", titel: "Sight glass configurator", distributeur: "Distributor of", sub: "Configure your custom sight glass", alleTypen: "← View all sight glasses",
      titelType: "Configuration for {t}", laatsteStap: "Complete your configuration", vorige: "← Back",
      aanzichten: ["Front view", "Top view", "Perspective"], afspelen: "Autoplay", stop: "Stop",
      taal: "Language", opnieuw: "Start over", mailOns: "Questions? Email us",
      zoek: "Search option…", geenResultaat: "No options found.",
      geenOpties: "There is no standard version for this selection. We are happy to work out a custom solution with you.",
      bel: "Call", ofMail: "or email", mail: "Email",
      uwConfig: "Your configuration", code: "ACI order code", nietMogelijk: "Not possible due to your selection", werksstandaard: "Factory standard", standaardKeuze: "Standard", meestVerkocht: "Best seller", alleenBij: "Only with", voorafGekozen: "The standard choice is already selected. Click your choice to continue.", bestellen: "Order now", inWebshop: "This sight glass is available in our webshop (item {c}).", apart: "Accessory, quoted separately", codeControle: "for verification", codeOpen: "determined in the quotation", prijs: "Price:", prijsAanvraag: "Calculated on request",
      resKop: "Add spare glass to your order?", resUitleg: "Glass can break and wears in use. With a spare glass in stock you can replace it straight away.", resZit: "This sight glass contains {n} glasses.", resVe: "This glass is sold in packs of {n}.", resJa: "Yes, add {n}", resNee: "No spare glass after all", resKort: "Spare glass", stuk: "piece", stuks: "pieces", resMeer: "More spare glasses", resMinder: "Fewer spare glasses",
      kortKleur: "See the colour", kortTril: "Vibration or pressure surges", kortLeeg: "Drain completely", kortNorm: "Flange standard", a_norm: "Fits flanges of another standard", zonderDit: "No standard type matches all your answers. Without one of these it is possible:", kortKijk: "All-round view", kortBouw: "Supply", kortVenster: "Space in the pipe", kortDraad: "Thread on the tank", kortKader: "Shape of the frame", kortAansluit: "Connection", psType: "This type is suitable up to {n} bar", kleurGoed: "Through clear glass you also see the colour of the product", kleurReflex: "Reflex glass shows the level, but the colour is hard to see", aTril: "Glass must not absorb vibration or pressure surges", aLeeg: "Some liquid stays behind in the sight glass", vwTril: "Support the pipe on both sides: this sight glass must not absorb vibration, pressure surges or pipe forces", vwLeeg530: "Drains almost completely when installed horizontally", vwLeeg620: "Almost free of dead space is possible with a precision glass. We will ask for you", psPak: "This gasket is suitable up to {n} bar", psGlas: "This glass is suitable up to {n} bar", psWisser: "With this wiper at most {n} bar in this size", psMax: "At most {n} bar in this size", a_kijk_rondom: "No all-round view", a_kijk_vensters: "Glass tube, so more sensitive to impact", a_bouw_compleet: "Only a glass ring, without flanges and bolts", a_bouw_ring: "Complete sight glass, not a separate glass ring", a_venster_v50: "Longer to install: 200 mm", a_venster_v200: "Smaller window: 50 mm", a_draad: "Does not have the thread that matches your tank", a_kader_wij: "Rectangular frame, slightly heavier than oval", a_asme: "Connection to the American standard", a_gewinde: "Thread instead of flanges", a_kader: "Frame with a different shape", aZwaar: "Heavier design, up to {n} bar, and therefore usually more expensive", aApart: "Only for a special application", aVac: "Specially for vacuum, which was not asked for", aPak: "The gaskets are less resistant to {m}", aNietHyg: "Not a hygienic version", aHyg: "Hygienic version, which is not needed here", aLang: "Oblong, while a round sight glass is often enough", aGlas: "Not available with the glass that works best here", aBescherm: "The glass cannot be protected against your product", aBuis: "Glass tube: with a flammable product we prefer another type",
      prijsNoot: "You will receive the final price as a personal, free quotation from us.",
      aanvraagTitel: "Send request",
      aanvraagIntro: "Send your request now and promptly receive a personal, free and non-binding quotation from us.",
      aanhef: "Salutation", aanhefOpties: ["Mr", "Ms", "Other"], kies: "Please select",
      voornaam: "First name", achternaam: "Last name", bedrijf: "Company", land: "Country", landPh: "e.g. Netherlands",
      email: "Email", emailPh: "name@company.com", telefoon: "Phone", telPh: "+31 6 12345678", aantal: "Quantity",
      bericht: "Message", berichtPh: "Medium, application, required delivery time…",
      akkoord: ["I have read the ", "privacy policy", " and agree to Ebora and the manufacturer ACI Industriearmaturen GmbH (which receives a copy of my request) processing my data (name, email, phone) to handle my request. I am aware of my rights (access, erasure, objection) under Art. 15–22 GDPR."],
      knop: "Request free quotation", bezig: "Sending…", mislukt: "Sending failed",
      bedankt: "Thank you for your request!", bedanktTekst: "We have received your request (reference {r}). You will receive a quotation from us as soon as possible.",
      offlineTitel: "Temporarily unavailable", offlineTekst: "The sight glass configurator is being updated. We are happy to help you personally.",
      voet: "Product data: ACI Industriearmaturen GmbH",
      situatie: "Your situation", situatieUitleg: "Your answers remove the sight glasses that do not fit. Not sure about something? Then skip the question.", verder: "Continue", kortProduct: "Product", kortHelder: "Clear or cloudy", kortVacuum: "Vacuum", kortVuil: "Glass gets dirty or fogs up", kortZicht: "Viewing area at least", kortDn: "Pipe size", zichtBij: "Viewing area of {n} mm with {x}", zichtMm: "Viewing area {n} mm", geenType: "No, or type unknown",
      vacNiet: "No standard version that also withstands vacuum", rvsNiet: "Stainless steel is usually not suitable for {m}. Please discuss the material with us.", rvsMits: "Whether stainless steel is suitable for {m} depends on concentration and temperature. Please have this checked.", pakKies: "Choose as gasket: {x}", reflexGoed: "With a clear product this shows the level most clearly. You do not see the product itself.", transparantGoed: "For a dark or cloudy product: light can pass through", glasBescherm: "The glass needs protection here. Ask us what is possible with this type", advFep: "FEP disc: protects the glass against alkali and a high pH, up to 120 °C", advMica: "Mica: protects the glass against steam, heat and attack, up to 320 °C", advWisser: "Wiper: clean the glass without opening the installation", advSproei: "Spray device: rinses the glass clean where a wiper is not possible", licht: "A dark or cloudy product needs extra light for a good view. We will include that in our proposal.",
    },
  };

  function begintaal() {
    const uitUrl = new URLSearchParams(location.search).get("lang");
    if (TALEN[uitUrl]) return uitUrl;
    try { const b = localStorage.getItem("kijkglas_taal"); if (TALEN[b]) return b; } catch (e) { /* geen opslag */ }
    return TL.begin("");
  }
  let taal = begintaal();

  function t(sleutel, vars) {
    let s = TL.scherm(UI, taal)[sleutel] ?? UI.nl[sleutel];
    if (typeof s === "string" && vars) Object.keys(vars).forEach((k) => { s = s.replace("{" + k + "}", vars[k]); });
    return s;
  }

  // ── Vertalen van ACI-teksten ───────────────────────────────────────────────────────────────────
  // NL: zelfde regels als vertaal() in aci_kijkglas_sync.py — bij wijzigen beide aanpassen.
  const PATRONEN = [
    [/^bis (.+) bar$/, "tot $1 bar"],
    [/^bis (.+) °C$/, "tot $1 °C"],
    [/^Baulänge (.+)$/, "Inbouwlengte $1"],
    [/^Typ (.+)$/, "Type $1"],
    [/^Entspricht PS max\. (.+)$/, "Komt overeen met PS max. $1"],
    [/^max\. Temperatur (.+)$/, "max. temperatuur $1"],
  ];
  const ONVERTAALBAAR = /^(DN|PN|Class|G|NPS|NPT|Ø|EPDM|FKM|NBR|PTFE|KLINGERSIL|novaflon|Metaglas)(?![\p{L}\p{N}_])/u;
  const norm = (s) => String(s || "").split(/\s+/).filter(Boolean).join(" ");

  // EN: ACI's eigen Engelse veld, behalve waar dat aantoonbaar fout is (zie correcties en dit patroon:
  // bij "Baulänge … mm" staat in ACI's gegevens "Neue Option" als Engelse naam).
  const PATRONEN_EN = [[/^Baulänge (.+)$/, "Overall length $1"]];
  const heeft = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // i18n = ACI's {de, en}-veld; vrij = ACI's losse veld (title/name). ACI's eigen Duitse weergave gebruikt
  // het losse veld (bv. "Flanschanschluss EN 1092-1" terwijl name_i18n.de alleen "Flansch" is), dus dat is
  // onze bron — ook als sleutel voor de NL-tabel en de correcties (zelfde als bron_de() in aci_kijkglas_sync.py).
  function vertaal(i18n, vrij) {
    if (TL.is(taal)) return TL.tekst(inTaal("en", i18n, vrij), taal);
    i18n = i18n || {};
    const bron = norm(vrij || i18n.de);
    if (!bron) return "";
    const corr = correcties[taal] || {};
    if (taal !== "nl" && heeft(corr, bron)) return corr[bron];
    if (taal === "de") return bron;
    if (taal === "en") {
      for (const [p, v] of PATRONEN_EN) if (p.test(bron)) return bron.replace(p, v);
      return norm(i18n.en) || bron;
    }
    if (heeft(tabel, bron)) return tabel[bron];
    for (const [p, v] of PATRONEN) if (p.test(bron)) return bron.replace(p, v);
    if (ONVERTAALBAAR.test(bron)) return bron;
    // nog niet vertaald: Engels (gecorrigeerd waar nodig), anders Duits
    return (correcties.en && correcties.en[bron]) || norm(i18n.en) || bron;
  }

  // ── Keuzelogica (overgenomen van ACI) ───────────────────────────────────────────────────────────
  const stapVolgorde = () => config.steps.map((s) => s.key);
  const stapMet = (key) => config.steps.find((s) => s.key === key) || null;
  const heeftRegels = (o) => o && o.visibleWhen && typeof o.visibleWhen === "object"
    && !Array.isArray(o.visibleWhen) && Object.keys(o.visibleWhen).length > 0;
  const gekozenId = (x) => (x && typeof x === "object" ? x.id : (typeof x === "string" ? x : null));

  // Vacuüm naast een bedrijfsdruk (Frank 26-12): alleen typen waarvan het ACI-datablad beide noemt, met de hoogste druk in bar.
  // 318V: -0,9 tot 2,5 barg; 390V: -0,9 tot 16 barg; 550V: -0,998 tot 40 barg. In ACI's eigen gegevens staan 318V en 390V alleen bij "Vakuum".
  // hoogste druk bij deze maat volgens het datablad; Infinity = geen aparte grens
  const psVan = (type, maat, acryl) => { const P = (window.ACI_PS || {})[type + (acryl ? "+acryl" : "")] || {}; return P[maat] ?? P["*"] ?? Infinity; };
  const isSgw = (o) => !!o && ["ptfe-wischer", "silikon-wischer"].includes(o.id);      // wisser door het glas; de SW2 met flexibele as is los toebehoren
  const wisserMax = (type, maat) => ((window.ACI_PS || {})[type + "+wisser"] || {})[maat] ?? Infinity;
  const pakMax = (type, id) => { const P = window.ACI_PAK || {}; return (P[type] || {})[id] ?? (P["*"] || {})[id] ?? Infinity; };
  const glasMax = (type, id) => ((window.ACI_GLASDRUK || {})[type] || {})[id] ?? Infinity;
  const barTekst = (n) => String(n).replace(".", taal === "en" ? "." : ",");
  const VACUUM_BAR = { "typ-318v": 2.5, "typ-390v": 16, "typ-550v": 40 };
  let zonderVacuum = false;            // even rekenen alsof er geen vacuüm is, om te weten waarom iets afvalt
  const drukBar = (id) => (id === "vakuum" || id.startsWith("drucklos") ? 0.49 : parseFloat(id.replace(/^bis-/, "").replace(/-bar$/, "").replace("-", ".")));
  const metVacuum = () => eis.vacuum === "ja" && !zonderVacuum;
  function vacuumTypen(l) {
    if (!metVacuum()) return l;
    const druk = (stapMet("pressure_ps") || {}).options || [];
    return l.filter((o) => VACUUM_BAR[o.id]).map((o) => Object.assign({}, o, { visibleWhen: Object.assign({}, o.visibleWhen, { pressure_ps: druk.map((d) => d.id).filter((d) => drukBar(d) <= VACUUM_BAR[o.id]) }) }));
  }

  function typePool(sel) {
    const t = stapMet("type");
    if (!t || !t.options) return [];
    const cat = sel.category ? sel.category.id : null;
    const pool = vacuumTypen(cat && Array.isArray(t.options[cat]) ? t.options[cat] : Object.values(t.options).filter(Array.isArray).flat());
    return vastType ? pool.filter((x) => x.id === vastType) : pool;
  }

  // Bij een vast type: stappen met maar één mogelijke keuze vooraf invullen, beginnen bij de eerste echte keuze
  function vulVooraf() {
    if (!vastType) return;
    for (let i = 0; i < config.steps.length; i++) {
      const s = config.steps[i];
      if (s.isFinal) { huidig = i; return; }
      if (overslaan(s.key)) continue;
      const opts = optiesVoor(s).filter(kiesbaar);
      if (opts.length === 1 && (!s.isExtra || optiesVoor(s).length === 1)) { keuzes[s.key] = opts[0]; continue; }
      huidig = i;
      return;
    }
    vulStandaardExtras();
  }

  function vastTypeNaam() {
    if (!vastType) return "";
    const t = stapMet("type");
    const o = Object.values((t && t.options) || {}).filter(Array.isArray).flat().find((x) => x.id === vastType);
    return o ? vertaal(o.name_i18n, o.name) : "";
  }

  function klopt(optie, sel, strikt, voorStap) {
    if (!heeftRegels(optie)) return true;
    const volgorde = stapVolgorde();
    const voorIdx = voorStap ? volgorde.indexOf(voorStap) : -1;
    return Object.keys(optie.visibleWhen).every((regel) => {
      const toegestaan = Array.isArray(optie.visibleWhen[regel]) ? optie.visibleWhen[regel] : [];
      if (!toegestaan.length || toegestaan.includes("__SKIP__")) return true;
      const gekozen = sel[regel];
      if (!strikt && !gekozen) return true;
      if (!gekozen && voorIdx >= 0) {
        const regelIdx = volgorde.indexOf(regel);
        if (regelIdx >= 0 && regelIdx > voorIdx) return true;
      }
      if (!gekozen && overslaan(regel, voorStap)) return true;
      const id = gekozenId(gekozen);
      return Boolean(id && toegestaan.includes(id));
    });
  }

  function haalbaar(optie, stap) {
    if (stap.key === "type") return true;
    const idx = config.steps.findIndex((s) => s.key === stap.key);
    const test = {};
    config.steps.forEach((s, i) => { if (i < idx && keuzes[s.key]) test[s.key] = keuzes[s.key]; });
    test[stap.key] = optie;
    return typePool(test).some((t) => klopt(t, test, false, stap.key));
  }

  // ── Extra stappen van Ebora (wisser, uitvoering, mantel): opties per type uit de ACI-databladen ──
  const vooraf = new Set();   // stappen met een automatisch voorgestelde standaardkeuze: die tonen we wel
  let bcExtra = {}, bcCatalogus = {}, bcAfbeeldingAci = {}, bcWerksstandaard = {}, bcMeestVerkocht = {};
  const extraOptieCache = {};
  function extraOpties(key) {
    const typeId = keuzes.type ? keuzes.type.id : vastType;
    const ids = ((typeId && bcExtra[typeId]) || {})[key] || [];
    return ids.filter((id) => bcCatalogus[id]).map((id) => {
      const c = bcCatalogus[id];
      if (!extraOptieCache[id]) {
        extraOptieCache[id] = { id, name: c.de, name_i18n: { de: c.de, en: c.en }, images: c.afbeelding ? [c.afbeelding] : [],
          toebehoren: !!c.toebehoren, regel: c.regel || null };
      }
      // welke eerdere keuzes deze optie blokkeren (regels uit de ACI-databladen)
      const redenen = [];
      Object.entries(c.alleen_bij || {}).forEach(([st, mag]) => { if (!keuzes[st] || !mag.includes(keuzes[st].id)) redenen.push(st); });
      Object.entries(c.niet_bij || {}).forEach(([st, lijst]) => { if (keuzes[st] && lijst.includes(keuzes[st].id)) redenen.push(st); });
      const sterk = isSgw({ id }) && keuzes.nominal_size ? wisserMax(typeId, keuzes.nominal_size.id) : Infinity;
      if (!redenen.length && drukNu() > sterk) return Object.assign({}, extraOptieCache[id], { geblokkeerd: ["_eis"], eis: t("psWisser", { n: barTekst(sterk) }) });
      return redenen.length ? Object.assign({}, extraOptieCache[id], { geblokkeerd: redenen }) : extraOptieCache[id];
    });
  }
  const kiesbaar = (o) => !(o.geblokkeerd && o.geblokkeerd.length);

  // ── Antwoorden op de vragen (Frank 26-12: "zodat er een deel van het programma afvalt") ─────────────
  // plek/vorm/montage bepalen welke productcategorie overblijft; product welke pakkingen (algemene bestendigheid, toelichting Ebora)
  let eis = {};
  const EIS = { plek: ["leiding", "tank"], vorm: ["rond", "lang"], montage: ["lassen", "schroeven"], product: [], helder: ["helder", "troebel"], vacuum: ["ja", "nee"],
    druk: ["drucklos-max-0-49-bar", "bis-2-5-bar", "bis-6-bar", "bis-10-bar", "bis-16-bar", "bis-25-bar", "bis-40-bar", "bis-100-bar", "bis-160-bar", "bis-400-bar"], temp: ["bis-80-c", "bis-130-c", "bis-200-c", "bis-300-c", "bis-400-c"],
    aansluit: ["flanschanschluss-en-1092-1", "flanschanschluss-asme-b-16-5", "zwischenflansch", "gewinde-bsp", "gewinde-npt", "schweissende"], vuil: ["ja", "nee"], cert: ["nee", "c22", "c31", "c32"], inhoud: [], dn: ["15", "25", "32", "50", "65", "80", "100", "150", "200", "250", "300", "350", "400", "500", "20", "40"], zicht: ["z40", "z50", "z80", "z100", "z125", "z150", "z200", "z300", "z400", "z500", "z600", "z800"], kijk: ["rondom", "vensters"], bouw: ["compleet", "ring"], venster: ["v50", "v200"], draad: ["buiten", "binnen"], kader: ["recht", "ovaal"], norm: ["en", "asme"], kleur: ["ja", "nee"], tril: ["ja", "nee"], leeg: ["ja", "nee"] };      // volgorde ligt vast (referentie): alleen aanvullen, ook in aci_kijkglas_publiceer.py
  const EIS_STAP = { druk: "pressure_ps", temp: "temperature", aansluit: "connection" };
  const EIS_VRAAG = { plek: "k-category", vorm: "k-vorm", montage: "k-montage", product: "product", helder: "helder", vacuum: "vacuum", druk: "k-pressure_ps", temp: "k-temperature", aansluit: "k-connection", vuil: "k-wisser", cert: "cert", dn: "dn", zicht: "zicht", kijk: "kijk", bouw: "bouw", venster: "venster", draad: "draad", kader: "kader", norm: "norm", kleur: "kleur", tril: "tril", leeg: "leeg" }, VRAAG_EIS = Object.fromEntries(Object.entries(EIS_VRAAG).map(([a, b]) => [b, a]));
  let sitGezien = false;               // stap "Uw situatie" (rechts, zoals bij Dinel) doorlopen
  let viaAdvies = false, adviesGezien = false, codeWens = {}, melding = "";      // type gekozen uit ons advies; advies overgeslagen; keuzes uit een ingevulde bestelcode
  // Aanpassen mag geen andere keuzes kosten (Frank 26-12): wat gekozen is, wordt als wens onthouden (codeWens) en na elke wijziging opnieuw ingevuld als het nog kan
  let compleet = false, adviesTop = "";      // eindscherm al eens bereikt: dan na een wijziging meteen terug, of naar de keuze die nog open staat
  const eersteOpen = () => config.steps.findIndex((s) => s.isFinal || !s.isSit && !s.isAdv && !keuzes[s.key] && !overslaan(s.key));
  function onthoud(zonder) { config.steps.forEach((s) => { if (keuzes[s.key] && !vooraf.has(s.key)) codeWens[s.key] = [keuzes[s.key].id]; }); (zonder || []).forEach((k) => delete codeWens[k]); }
  function meldVerlies(oud, zonder) {      // zeggen wat er door de wijziging veranderde; standaardkeuzes (vooraf) vult de configurator zelf in
    const open = eersteOpen(), l = config.steps.filter((s, i) => oud[s.key] && s.key !== zonder && (keuzes[s.key] ? keuzes[s.key].id !== oud[s.key].id : i === open || !config.steps[open].isFinal && i < open || config.steps[open].isFinal));
    if (l.length) melding = (melding ? melding + " " : "") + C.t("veranderd", { x: l.map((s) => vertaal(s.title_i18n, s.title)).join(", ") });
  }
  const gekozenNu = () => { const x = {}; config.steps.forEach((s) => { if (keuzes[s.key] && !vooraf.has(s.key)) x[s.key] = keuzes[s.key]; }); return x; };
  const eisMag = (k, w) => (k === "inhoud" ? typeof w === "string" && /^[1-9]\d{0,6}$/.test(w) : EIS[k].includes(w)) || w === "onbekend";
  // volgorde op het scherm, en welke maten er bij de vorm passen
  let reserve = 0, glasLijst = {};      // reserveglas: gewenst aantal; besteleenheden uit data/glas.json
  const SOORT = ["kijk", "bouw", "venster", "draad", "kader", "norm"];      // extra vragen bij een gelijke stand (ACI_SOORT in vragen.js)
  const SPANNINGSVRIJ = ["typ-550", "typ-550v", "typ-620", "typ-620a", "typ-622", "typ-640", "typ-640a", "typ-641", "typ-670", "typ-671"];      // datablad: geen leidingkrachten, trillingen of drukstoten
  const LEEGT = ["typ-530", "typ-640", "typ-640a", "typ-641"];      // datablad: vrijwel geen restvloeistof (530, liggend) of zonder dode ruimte
  const EIS_SCHERM = ["plek", "vorm", "zicht", "montage", "aansluit", "dn", ...SOORT, "product", "helder", "kleur", "vuil", "tril", "leeg", "vacuum", "druk", "temp", "cert"];
  const eisKeuzes = (k) => (k === "aansluit" && eis.plek === "tank" ? EIS.aansluit.filter((w) => ["flanschanschluss-en-1092-1", "flanschanschluss-asme-b-16-5", "gewinde-bsp"].includes(w)) : k === "dn" ? EIS.dn.slice().sort((a, b) => a - b) : k !== "zicht" ? EIS[k] : EIS.zicht.filter((w) => (eis.vorm === "lang" || vastType && !viaAdvies && /^typ-33/.test(vastType) ? +w.slice(1) >= 100 && !["z125", "z150"].includes(w) : +w.slice(1) <= 300)));
  const NIEUW = ["kleur", "tril", "leeg"];      // uit de databladen (Frank 27-12: zelf nalopen welke vragen ontbreken); in de referentie altijd achteraan
  const inLang = () => (vastType && !viaAdvies ? /^typ-33/.test(vastType) : eis.plek === "tank" && eis.vorm === "lang");
  const geldt = (k) => (k === "inhoud" ? false : k === "kleur" ? inLang() : k === "tril" ? inLeiding() && !(vastType && !viaAdvies && !SPANNINGSVRIJ.includes(vastType)) : k === "leeg" ? inLeiding() && !(vastType && !viaAdvies) : SOORT.includes(k) ? !!eis[k] && !(vastType && !viaAdvies) : k === "dn" ? inLeiding() : k === "zicht" ? (vastType && !viaAdvies ? !!(window.ACI_ZICHT || {})[vastType] : eis.plek === "tank") : k === "vuil" ? (vastType && !viaAdvies ? !!(bcExtra[vastType] || {}).wisser : eis.plek === "tank") : vastType && !viaAdvies ? !["plek", "vorm", "montage", "aansluit"].includes(k) : k === "aansluit" ? eis.plek === "leiding" || eis.plek === "tank" && (eis.montage === "schroeven" || !!eis.aansluit) : k === "vorm" ? eis.plek === "tank" : k === "montage" ? eis.plek === "tank" && eis.vorm !== "lang" : true);
  const EIS_TEKST = {
    nl: { leiding: "In een leiding", tank: "In een tank", rond: "Rond", lang: "Langwerpig", lassen: "Lassen", schroeven: "Schroeven", helder: "Helder", troebel: "Donker of troebel", ja: "Ja", nee: "Nee", onbekend: "Weet ik niet", en: "EN 1092-1", asme: "ASME B16.5", rondom: "Ja, rondom", vensters: "Nee, liever sterker", compleet: "Compleet", ring: "Alleen de glasring", v50: "Kort, tot 175 mm", v200: "200 mm of meer", buiten: "Binnendraad", binnen: "Buitendraad", recht: "Rechthoekig", ovaal: "Ovaal", niet: "Past niet bij uw antwoord" },
    en: { leiding: "Into a pipe", tank: "Into a tank", rond: "Round", lang: "Oblong", lassen: "Welding", schroeven: "Screwing", helder: "Clear", troebel: "Dark or cloudy", ja: "Yes", nee: "No", onbekend: "I do not know", en: "EN 1092-1", asme: "ASME B16.5", rondom: "Yes, all round", vensters: "No, stronger is better", compleet: "Complete", ring: "Glass ring only", v50: "Short, up to 175 mm", v200: "200 mm or more", buiten: "Female thread", binnen: "Male thread", recht: "Rectangular", ovaal: "Oval", niet: "Does not match your answer" },
    de: { leiding: "In eine Leitung", tank: "In einen Behälter", rond: "Rund", lang: "Länglich", lassen: "Schweißen", schroeven: "Schrauben", helder: "Klar", troebel: "Dunkel oder trüb", ja: "Ja", nee: "Nein", onbekend: "Weiß ich nicht", en: "EN 1092-1", asme: "ASME B16.5", rondom: "Ja, rundum", vensters: "Nein, lieber robuster", compleet: "Komplett", ring: "Nur der Glasring", v50: "Kurz, bis 175 mm", v200: "200 mm oder mehr", buiten: "Innengewinde", binnen: "Außengewinde", recht: "Rechteckig", ovaal: "Oval", niet: "Passt nicht zu Ihrer Antwort" } };
  const X = window.EBORA_EXTRA({ taal: () => taal, prefix: "KG", tabel: { lijst: {}, bits: {} }, codePh: "11-550-4-2-3-1-4-000 / KG-…", open: (x) => openInvoer(x) });
  const eisTekst = (k) => TL.scherm(EIS_TEKST, taal)[k] || (/^c\d\d$/.test(k) ? ct(k) : /^z\d+$/.test(k) ? k.slice(1) + " mm" : /^\d+$/.test(k) ? "DN " + k : "") || X.naam(k) || naamVan("pressure_ps", k) || naamVan("temperature", k) || naamVan("connection", k);
  // hoe goed een pakking of glas tegen het product kan (media_bestendig.py, indicatie van Ebora): 0, 1, 2 of null
  const PAKKING_MAT = { "novaflon-500": "novaflon", ptfe: "ptfe", fkm: "fkm", nbr: "nbr", "klingersil-c4400": "klinger", silikon: "sil", epdm: "epdm", "graphit-edelstahl": "graf" };
  const bestendig = (stap, id) => { const p = eisBekend().product; if (!p) return null; return stap === "gasket" ? X.oordeel(p, PAKKING_MAT[id]) : stap === "glass" ? X.oordeel(p, id === "acrylglas" ? "acryl" : "glas") : null; };
  const eisBekend = () => Object.fromEntries(Object.entries(eis).filter(([, w]) => w !== "onbekend"));
  // antwoorden als regels in het overzicht, de aanvraag en de offerte
  const EIS_KORT = [["product", "kortProduct"], ["helder", "kortHelder"], ["vacuum", "kortVacuum"], ["vuil", "kortVuil"], ["zicht", "kortZicht"], ["dn", "kortDn"], ["kijk", "kortKijk"], ["bouw", "kortBouw"], ["venster", "kortVenster"], ["draad", "kortDraad"], ["kader", "kortKader"], ["norm", "kortNorm"], ["kleur", "kortKleur"], ["tril", "kortTril"], ["leeg", "kortLeeg"]];
  const eisRegels = () => EIS_KORT.filter(([k]) => eis[k] && eis[k] !== "onbekend").map(([k, n]) => [t(n), eisTekst(eis[k])]).concat(certRegel());
  // ── Materiaalcertificaat (Frank 26-12: "help me bepalen of dit nodig is"). Richtlijn 2014/68/EU: artikel 4 en 13, bijlage I punt 4.3 en de
  // diagrammen van bijlage II. Vanaf categorie II is voor de drukdragende metalen delen een 3.1 verplicht; een kijkglas met houder is een onderdeel
  // van het drukvat (leidraad A-08), dus de tank of leiding bepaalt de categorie. Altijd een indicatie; ACI kijkt per order na of een certificaat kan ──
  const ct = (k, v) => { let x = TL.scherm(CT, taal)[k]; Object.keys(v || {}).forEach((n) => { x = x.replace("{" + n + "}", v[n]); }); return x; };
  // ── Zichtmaat (tank) of leidingmaat: welke aansluitmaten van een type voldoen. undefined = niet gevraagd of niet bekend, null = kan niet ──
  const DN_MAAT = { 15: ["1-2", "21-3"], 20: ["3-4", "26-9"], 25: ["1", "33-7"], 32: ["1-1-4", "42-2"], 40: ["1-1-2", "48-3"], 50: ["2", "60-3"], 65: ["2-1-2", "76-1"], 80: ["3", "88-9"], 100: ["4", "114-3"], 125: ["5", "139-7"], 150: ["6", "168-3"], 200: ["8", "219-1"], 250: ["10", "273"], 300: ["12", "323-9"], 350: ["14", "355-6"], 400: ["16", ""], 500: ["20", ""] };
  const zichtVan = (type, id) => ((window.ACI_ZICHT || {})[type] || {})[id] || null;
  function maatVoor(type, ids) {
    const e = eisBekend(), tb = (window.ACI_ZICHT || {})[type];
    if (e.zicht && tb) {               // kleinste maat die groot genoeg is
      const w = +e.zicht.slice(1), l = ids.filter((id) => tb[id] >= w).sort((a, b) => tb[a] - tb[b] || ids.indexOf(a) - ids.indexOf(b)); return l.length ? l : null;
    }
    if (e.dn) { const [i, od] = DN_MAAT[e.dn] || ["", ""], l = ids.filter((id) => ["dn-" + e.dn, "dn" + e.dn, "nps-" + i, "g-" + i, "npt-" + i, od].includes(id)); return l.length ? l : null; }
    return undefined;
  }
  const inLeiding = () => (vastType && !viaAdvies ? ((Object.entries(stapMet("type").options).find(([, l]) => Array.isArray(l) && l.some((o) => o.id === vastType)) || [""])[0]).startsWith("durchfluss") : eis.plek === "leiding");
  function categorie(leiding, ketel, gas, g1, ps, m) {      // m = liter of DN; 0 = onder de grens van artikel 4 (lid 3)
    const p = ps * m;
    if (leiding) {
      if (gas && g1) return m <= 25 ? 0 : m <= 100 && p <= 1000 ? 1 : m <= 100 || m <= 350 && p <= 3500 ? 2 : 3;
      if (gas) return m <= 32 || p <= 1000 ? 0 : m <= 100 || p <= 3500 ? 1 : m <= 250 || p <= 5000 ? 2 : 3;
      if (g1) return m <= 25 || p <= 2000 ? 0 : ps <= 10 ? 1 : ps <= 500 ? 2 : 3;
      return ps <= 10 || m <= 200 || p <= 5000 ? 0 : ps <= 500 ? 1 : 2;
    }
    if (ketel) return m <= 2 ? 0 : ps > 32 || m > 1000 || p > 3000 ? 4 : p > 200 ? 3 : p > 50 ? 2 : 1;
    if (gas && g1) return m <= 1 ? (ps > 1000 ? 4 : ps > 200 ? 3 : 0) : p > 1000 ? 4 : p > 200 ? 3 : p > 50 ? 2 : p > 25 ? 1 : 0;
    if (gas) return m <= 1 ? (ps > 3000 ? 4 : ps > 1000 ? 3 : 0) : p > 3000 && ps > 4 ? 4 : p > 1000 ? 3 : p > 200 ? 2 : p > 50 ? 1 : 0;
    if (g1) return m <= 1 ? (ps > 500 ? 2 : 0) : p <= 200 && ps <= 500 ? 0 : ps <= 10 ? 1 : ps <= 500 ? 2 : 3;
    return ps > 1000 ? (m < 10 ? 1 : 2) : ps <= 10 || p <= 10000 ? 0 : ps <= 500 ? 1 : 2;
  }
  function certOordeel() {             // {mist: [...]} of {laag} of {cat, soort, twijfel, nodig}
    const e = eisBekend(), m = X.medium(e.product), lei = inLeiding(), mist = [];
    if (!lei && !(vastType && !viaAdvies) && e.plek !== "tank") mist.push("mPlek"); if (!e.druk) mist.push("mDruk");
    if (e.druk && drukBar(e.druk) <= 0.5) return { laag: true, nodig: "nee" };
    if (!m) mist.push("mProduct"); if (!e.temp) mist.push("mTemp"); if (lei && !e.dn) mist.push("mMaat"); if (mist.length) return { mist };
    const maat = +(lei ? e.dn : e.inhoud); if (!maat) return { mist: [] };
    const w = graden(e.temp), [groep, vlam, damp] = m.ped || [0, null, 0], gas = damp != null && w > damp, g1 = groep !== 2 || vlam != null && w > vlam, ketel = !lei && m.id === "ketelwater";
    const cat = categorie(lei, ketel, gas, g1, drukBar(e.druk), maat);
    return { cat, soort: ketel ? "ketel" : (gas ? "g" : "v") + (g1 ? 1 : 2), twijfel: groep === 0, nodig: cat >= 2 ? "c31" : cat === 1 ? "c22" : "nee" };
  }
  const nummer = (c) => ({ c22: "2.2", c31: "3.1", c32: "3.2" })[c] || "";
  const certUitleg = (r) => (r.laag ? ct("laag") : r.cat >= 2 ? ct("k2", { c: ["", "I", "II", "III", "IV"][r.cat] }) : ct(r.cat ? "k1" : "k0"));
  function certRegel() {               // regel in het overzicht, de aanvraag en de offerte; nooit een toezegging
    const c = eis.cert; if (!c || c === "nee") return [];
    if (c !== "onbekend") return [[ct("kort"), ct(c) + " (" + ct("navraag") + ")"]];
    const r = certOordeel(); return [[ct("kort"), ct("open") + (r.nodig ? " (" + ct("ind", { x: r.nodig === "nee" ? ct("geen") : ct(r.nodig) }) + ")" : "")]];
  }
  function certHulp(v) {
    const c = eis.cert, r = certOordeel(), open = c === "onbekend";
    if (!c) return v.append(X.knop("link-knop cert-help", ct("help"), () => zetEis("cert", "onbekend")));
    if (c !== "nee" && !open) v.append(el("p", "vraag-waarom", ct("vraag")));
    if (!open) { if (r.nodig && r.nodig !== "nee" && (c === "nee" || c === "c22" && r.nodig === "c31")) v.append(el("p", "let-op", ct("te", { x: nummer(r.nodig) }))); return; }
    const b = el("div", "cert-vak"); v.append(b);
    if (!r.laag && !inLeiding()) {
      const f2 = el("form", "code-rij"), i = el("input", "form-invoer"), k = el("button", "knop-verder", ct("reken")), l = el("label", "cert-label", ct("inhoud"));
      i.type = "text"; i.inputMode = "numeric"; i.id = l.htmlFor = "cert-inhoud"; i.value = eis.inhoud || ""; k.type = "submit"; i.autocomplete = "off";
      f2.onsubmit = (ev) => { ev.preventDefault(); const n = String(Math.round(parseFloat(i.value.replace(/[.\s](?=\d{3}(\D|$))/g, "").replace(",", ".")) || 0)); if (eisMag("inhoud", n)) eis.inhoud = n; else delete eis.inhoud; zetStaat(staatNu()); };
      f2.append(i, el("span", null, ct("liter")), k); b.append(l, f2, el("p", "vraag-waarom", ct("m3")));
    }
    if (r.mist && r.mist.length) b.append(el("p", "cert-mist", ct("mist") + " " + r.mist.map((x) => ct(x)).join(", ") + "."));
    if (!r.nodig) return;
    b.append(el("p", "cert-uitslag" + (r.cat >= 2 ? " verplicht" : ""), certUitleg(r)));
    if (r.soort) b.append(el("p", "vraag-waarom", ct("als", { x: ct(r.soort) }) + (r.twijfel ? " " + ct("twijfel") : "")));
    b.append(el("p", "vraag-waarom", ct("indicatie")), X.knop("keus-kies", r.nodig === "nee" ? ct("geen") : ct("neem", { x: nummer(r.nodig) }), () => zetEis("cert", r.nodig)));
  }

  // ── FEP, mica, wisser of sproeier (Frank 26-12). Grenzen uit ACI's databladen: FEP-scherm bij hoge pH tot 120 °C; mica bij stoom, hitte en
  // aantasting tot 320 °C en nooit samen met een wisser; wisser SGW tot 200 °C en 25 bar ──
  const graden = (id) => parseInt(String(id).replace("bis-", ""), 10);
  const warmte = () => { const id = keuzes.temperature ? keuzes.temperature.id : eisBekend().temp; return id ? graden(id) : null; };
  const drukNu = () => { const id = keuzes.pressure_ps ? keuzes.pressure_ps.id : eisBekend().druk; return id ? drukBar(id) : null; };
  function bescherming() {             // "fep", "mica" of ""
    const m = X.medium(eisBekend().product), w = warmte(); if (w > 320) return ""; if (drukNu() > 160) return "mica";      // datablad 520 tot en met 522: boven 160 bar altijd mica
    if (w > 280 || m && ["heet", "bitumen"].includes(m.klasse)) return "mica";
    return m && ["loog", "ammonia", "bleek"].includes(m.klasse) && X.oordeel(m.id, "glas") != null ? (w > 120 ? "mica" : m.klasse === "bleek" ? "" : "fep") : "";
  }
  const wisserMag = () => !bescherming() && !(warmte() > 200) && !(drukNu() > 25);
  function extraAdvies(stap, id) {     // tekst waarom wij dit aanraden, of ""
    const b = bescherming(), vuil = eisBekend().vuil === "ja", p = eisBekend().product;
    if (stap === "glass") return b === "mica" && id.endsWith("mit-glimmer") ? "advMica" : "";
    if (stap === "wisser") return vuil && wisserMag() && id === (p && X.oordeel(p, "sil") === 2 ? "silikon-wischer" : "ptfe-wischer") ? "advWisser" : "";
    if (b === "fep" && ["fep", "fep-zubehoer"].includes(id)) return "advFep";
    if (b === "mica" && ["glimmer", "glimmer-lose"].includes(id)) return "advMica";
    const zelfde = extraOpties(stap).some((o) => kiesbaar(o) && (b === "fep" ? ["fep", "fep-zubehoer"] : b === "mica" ? ["glimmer", "glimmer-lose"] : []).includes(o.id));
    return vuil && !wisserMag() && !zelfde && ["sv1", "sv2", "sv3"].includes(id) ? "advSproei" : "";
  }
  // helder of troebel bepaalt het glas (Frank 26-12: "bij een helder medium kan reflexglas beter zijn"); niet als het product het glas aantast
  const glasAdvies = (id) => { const e = eisBekend(), sterk = !e.product || X.oordeel(e.product, "glas") === 2; if (bescherming() === "mica") return extraAdvies("glass", id); if (e.kleur === "ja") return id.endsWith("7081-transparent") ? "kleurGoed" : ""; return e.helder === "helder" && id.endsWith("7081-reflex") && sterk ? "reflexGoed" : e.helder === "troebel" && id.endsWith("7081-transparent") ? "transparantGoed" : ""; };
  function eisReden(stap, o) {
    const eis = eisBekend();
    if (stap.key === "category") {
      const buis = o.id.startsWith("durchfluss"), lang = o.id.startsWith("laengs"), schroef = o.id.includes("aufschrauben");
      if (eis.plek && (eis.plek === "leiding") !== buis || !buis && (eis.vorm && (eis.vorm === "lang") !== lang || !lang && eis.montage && (eis.montage === "schroeven") !== schroef)) return eisTekst("niet");
    }
    if (stap.key === "category" && (eis.druk || eis.temp || eis.vacuum === "ja")) {      // geen enkel type in deze groep haalt de druk en temperatuur, een andere groep wel
      const kan = (l) => l.some((x) => { const v = x.visibleWhen || {}; return (eis.vacuum !== "ja" || !!VACUUM_BAR[x.id]) && (!eis.druk || Math.min(Math.max(VACUUM_BAR[x.id] || 0, maxVan(v.pressure_ps || [], barVan)), psVan(x.id, "*")) >= barVan(eis.druk)) && (!eis.temp || maxVan(v.temperature || [], graden) >= graden(eis.temp)); }), groepen = stapMet("type").options;
      if (Array.isArray(groepen[o.id]) && !kan(groepen[o.id]) && Object.values(groepen).some((l) => Array.isArray(l) && kan(l))) return eisTekst("niet");
    }
    if (eis.vacuum === "nee" && (stap.key === "type" && VACUUM_BAR[o.id] || o.id === "vakuum")) return eisTekst("niet");      // Frank 26-12: "Nee" is ook echt geen vacuümuitvoering
    if (metVacuum() && ["temperature", "glass", "gasket"].includes(stap.key)) {      // ACI noemt vacuüm niet bij deze temperatuur, dit glas of deze pakking
      const r = (o.visibleWhen || {}).pressure_ps; if (Array.isArray(r) && r.length && !r.includes("vakuum")) return t("vacNiet");
    }
    if (stap.key === "pressure_ps" && vastType && drukBar(o.id) > psVan(vastType, "*")) return t("psType", { n: barTekst(psVan(vastType, "*")) });      // hoger dan het datablad van dit type
    // lager dan de druk of temperatuur die de klant zelf noemde: niet aanbieden, tenzij het gekozen type niet hoger gaat (dan meldt de eindcontrole het)
    for (const [k, w, meet] of [["pressure_ps", eis.druk, barVan], ["temperature", eis.temp, graden]]) {
      if (stap.key !== k || !w || o.id === "vakuum" || meet(o.id) >= meet(w)) continue;
      const ty = keuzes.type || vastType && alleTypen().find((x) => x.id === vastType), tot = ty ? maxVan(((ty.visibleWhen || {})[k]) || [], meet) : Infinity; if (tot >= meet(w) && stap.options.some((x) => x.id !== "vakuum" && meet(x.id) >= meet(w) && !(metVacuum() && k === "temperature" && ((x.visibleWhen || {}).pressure_ps || []).length && !x.visibleWhen.pressure_ps.includes("vakuum")) && klopt(x, keuzes, true, stap.key) && haalbaar(x, stap))) return eisTekst("niet");
    }
    // type dat niet bij alle antwoorden past (druk per maat, pakking bij deze temperatuur, vacuüm), terwijl een ander type in deze groep wel past
    if (stap.key === "type" && !vastType && keuzes.category && sitGezien) { const l = stap.options[keuzes.category.id] || []; if (!typeOordeel(o, keuzes.category.id) && l.some((x) => typeOordeel(x, keuzes.category.id) && klopt(x, keuzes, true, "type"))) return eisTekst("niet"); }
    if (stap.key === "nominal_size" && eis.dn && inLeiding() && o.id !== "sondergroesse") {      // andere maat dan de leiding
      const [i, od] = DN_MAAT[eis.dn] || ["", ""]; if (i && !["dn-" + eis.dn, "dn" + eis.dn, "nps-" + i, "g-" + i, "npt-" + i, od].includes(o.id)) return eisTekst("niet");
    }
    const bar = drukNu(), ty = keuzes.type ? keuzes.type.id : vastType, ma = keuzes.nominal_size && keuzes.nominal_size.id;
    if (bar) { const m = stap.key === "nominal_size" && ty ? psVan(ty, o.id) : stap.key === "type" && ma ? psVan(o.id, ma) : stap.key === "glass" && o.id === "acrylglas" && ty && ma ? psVan(ty, ma, true) : Infinity; if (bar > m) return t("psMax", { n: barTekst(m) }); }
    if (bar && ty) { const m = stap.key === "gasket" ? pakMax(ty, o.id) : stap.key === "glass" ? glasMax(ty, o.id) : Infinity; if (bar > m) return t(stap.key === "gasket" ? "psPak" : "psGlas", { n: barTekst(m) }); }
    if (bestendig(stap.key, o.id) === 0) return X.t("niet", { m: X.inZin(eis.product) });
    return "";
  }

  function blokkadeTekst(o) {
    if (o.eis) return o.eis + ".";
    const wat = o.geblokkeerd.map((st) => {
      const s = stapMet(st);
      const titel = s ? vertaal(s.title_i18n, s.title) : st;
      return keuzes[st] ? titel + ": " + vertaal(keuzes[st].name_i18n, keuzes[st].name) : titel;
    }).join(", ");
    let regel = o.regel ? vertaal({ de: o.regel.de, en: o.regel.en }, o.regel.de) : "";
    if (!regel && o.toegestaan) {
      regel = Object.entries(o.toegestaan).map(([st, ids]) => {
        const namen = ids.map((id) => naamVan(st, id)).filter(Boolean);
        return namen.length ? t("alleenBij") + ": " + namen.slice(0, 6).join(", ") + (namen.length > 6 ? ", …" : "") : "";
      }).filter(Boolean).join("; ");
    }
    return t("nietMogelijk") + " (" + wat + ")" + (regel ? ". " + regel + "." : ".");
  }

  function naamVan(stapKey, id) {
    const s = stapMet(stapKey);
    if (!s || !s.options) return "";
    const alle = Array.isArray(s.options) ? s.options : Object.values(s.options).filter(Array.isArray).flat();
    const o = alle.find((x) => x.id === id);
    return o ? vertaal(o.name_i18n, o.name) : "";
  }

  function overslaan(stapKey, bezig) {
    if (stapKey === "situatie") return sitGezien;
    if (stapKey === "advies") return adviesGezien || !!vastType;
    if (!stapKey || stapKey === "type") return false;
    const st = stapMet(stapKey);
    if (st && st.isExtra) {
      const opts = extraOpties(stapKey);
      return opts.filter(kiesbaar).length <= 1 && !opts.some((o) => !kiesbaar(o));
    }
    const pool = typePool(keuzes).filter((t) => klopt(t, keuzes, false, bezig || null));
    if (!pool.length) return false;
    return pool.every((t) => t.visibleWhen && Array.isArray(t.visibleWhen[stapKey])
      && t.visibleWhen[stapKey].includes("__SKIP__"));
  }

  function optiesVoor(stap) {
    if (stap.isExtra) return extraOpties(stap.key);
    let lijst;
    if (Array.isArray(stap.options)) lijst = stap.options;
    else {
      const cat = keuzes.category ? keuzes.category.id : null;
      if (!cat || !stap.options || !Array.isArray(stap.options[cat])) return [];
      lijst = stap.options[cat];
    }
    if (stap.key === "type") lijst = vacuumTypen(lijst);
    if (stap.key === "type" && vastType) lijst = lijst.filter((o) => o.id === vastType);
    const volgorde = stapVolgorde();
    const idx = volgorde.indexOf(stap.key);
    const verleden = volgorde.slice(0, Math.max(idx, 0)).filter((k) => keuzes[k]);
    const uit = [];
    lijst.forEach((o) => {
      if (past(o)) { const r = eisReden(stap, o); uit.push(r ? Object.assign({}, o, { geblokkeerd: ["_eis"], eis: r }) : o); return; }
      if (metVacuum()) {               // valt af door het vacuüm: grijs laten staan, met de reden
        zonderVacuum = true;
        let kon = false; try { kon = past(o); } finally { zonderVacuum = false; }
        if (kon) return uit.push(Object.assign({}, o, { geblokkeerd: ["_eis"], eis: t("vacNiet") }));
      }
      // Niet mogelijk: tonen (grijs) als het aan een eerdere keuze ligt, met de toegestane waarden erbij
      const regels = (o && o.visibleWhen && typeof o.visibleWhen === "object") ? o.visibleWhen : {};
      const redenen = verleden.filter((k) => {
        const rg = regels[k];
        return Array.isArray(rg) && rg.length && !rg.includes("__SKIP__") && !rg.includes(gekozenId(keuzes[k]));
      });
      // alleen als de optie bij deze productgroep/dit type hoort (anders is het ruis)
      if (redenen.length && !redenen.includes("category") && !redenen.includes("type")) {
        const toegestaan = {};
        redenen.forEach((k) => { toegestaan[k] = regels[k]; });
        uit.push(Object.assign({}, o, { geblokkeerd: redenen, toegestaan }));
      }
    });
    return uit;

    function past(o) {
      if (heeftRegels(o) && !klopt(o, keuzes, true, stap.key)) return false;
      const regels = (o && o.visibleWhen && typeof o.visibleWhen === "object") ? o.visibleWhen : {};
      for (const k of verleden) {
        const r = regels[k];
        if (Array.isArray(r) && r.includes("__SKIP__")) continue;
        if (!r && overslaan(k, stap.key)) continue;
        if (!Array.isArray(r) || !r.length) return false;
      }
      return haalbaar(o, stap);
    }
  }

  function wisNa(key) {
    const i = config.steps.findIndex((s) => s.key === key);
    for (let j = i + 1; j < config.steps.length; j++) {
      if (!config.steps[j].isFinal) { delete keuzes[config.steps[j].key]; vooraf.delete(config.steps[j].key); }
    }
  }

  // Volgende stap die getoond moet worden (overgeslagen stappen overspringen)
  function volgendeVanaf(i) {
    while (i < config.steps.length - 1 && (overslaan(config.steps[i].key)
      || (keuzes[config.steps[i].key] && !vooraf.has(config.steps[i].key)))) i++;   // alleen echt vaststaande keuzes overslaan
    return i;
  }

  // Extra stappen (wisser, uitvoering, mantel, toebehoren) krijgen vooraf de standaardkeuze zodra alle
  // ACI-stappen gekozen zijn; de klant kan ze via de stappenbalk nog wijzigen.
  function vulStandaardPakking() {
    const gs = stapMet("gasket");
    if (!gs || keuzes.gasket || overslaan("gasket")) return;
    const idx = config.steps.indexOf(gs);
    if (!config.steps.slice(0, idx).every((s) => keuzes[s.key] || overslaan(s.key))) return;
    const typeNu = keuzes.type ? keuzes.type.id : vastType;
    let mogelijk = optiesVoor(gs).filter(kiesbaar);
    const top = Math.max(-1, ...mogelijk.map((o) => bestendig("gasket", o.id) ?? -1));
    if (top >= 0) mogelijk = mogelijk.filter((o) => bestendig("gasket", o.id) === top);
    const kandidaten = [(bcMeestVerkocht[typeNu] || {}).gasket, (bcWerksstandaard[typeNu] || {}).gasket];
    const keus = kandidaten.map((id) => mogelijk.find((o) => o.id === id)).find(Boolean);
    if (keus || top >= 0 && mogelijk.length) { keuzes.gasket = keus || mogelijk[0]; vooraf.add("gasket"); }
  }

  const wensVan = (stap) => { const k = Object.keys(EIS_STAP).find((x) => EIS_STAP[x] === stap), w = k && eisBekend()[k];
    const maat = stap === "nominal_size" && vastType ? maatVoor(vastType, optiesVoor(stapMet(stap)).filter(kiesbaar).map((o) => o.id)) : null;
    return (codeWens[stap] || []).concat(w ? [w] : [], maat || []); };
  function vulUit() {
    for (const s of config.steps) {
      if (s.isFinal) break;
      if (s.isSit || s.isAdv) { if (!overslaan(s.key)) break; continue; }
      if (keuzes[s.key] || overslaan(s.key)) continue;
      const alle = optiesVoor(s), l = alle.filter(kiesbaar);
      const o = wensVan(s.key).map((id) => l.find((x) => x.id === id)).find(Boolean) || (vastType && l.length === 1 && (!s.isExtra || alle.length === 1) ? l[0] : null);
      if (!o) break;
      keuzes[s.key] = o;
    }
    vulStandaardExtras();
  }
  function vulStandaardExtras() {
    vulStandaardPakking();
    const acKlaar = config.steps.every((s) => s.isFinal || s.isExtra || keuzes[s.key] || overslaan(s.key));
    if (!acKlaar) return;
    config.steps.forEach((s) => {
      if (!s.isExtra || keuzes[s.key] || overslaan(s.key)) return;
      const opts = extraOpties(s.key).filter(kiesbaar);
      const std = opts.find((o) => extraAdvies(s.key, o.id)) || opts.find((o) => bcCatalogus[o.id] && bcCatalogus[o.id].standaard) || opts[0];
      if (std) { keuzes[s.key] = std; vooraf.add(s.key); }
    });
  }


  // ── Weergave (opbouw zoals ACI: stap-iconen, lijstkaarten, zwevend productbeeld) ─────────────────
  // ACI-afbeeldingen ("/assets/...") via afbeeldingBasis; eigen afbeeldingen ("eigen/...") staan naast de configurator
  const afb = (pad) => (!pad ? null : pad.startsWith("/") ? (S.afbeeldingBasis || "") + pad : (/^eigen\/[\w.-]+$/.test(pad) ? pad : null));
  const svg = (inhoud) => {
    const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.innerHTML = inhoud;
    return s;
  };

  // Enkele iconen geeft ACI als Lucide-naam i.p.v. als bestand; die tekenen we zelf.
  const LUCIDE = {
    gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
    repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14"/><path d="m7 22-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
    database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/>',
    ster: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
    circle: '<circle cx="12" cy="12" r="10"/>',
    camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
    play: '<polygon points="6 3 20 12 6 21 6 3"/>',
    pause: '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
    sliders: '<line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/>',
    package: '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  };
  function icoon(naam) {
    const pad = afb(naam);
    if (pad) { const i = el("img"); i.src = pad; i.alt = ""; return i; }
    return svg(LUCIDE[naam] || LUCIDE.circle);
  }

  let aanzicht = 0;
  let heldSleutel = "";
  let heldPaden = [];
  let diashow = null;

  function kies(stap, optie) {
    const vorige = keuzes[stap.key], oud = gekozenNu(), anders = !vorige || vorige.id !== optie.id;
    onthoud();
    keuzes[stap.key] = optie; codeWens[stap.key] = [optie.id];
    vooraf.delete(stap.key);
    if (anders) wisNa(stap.key);
    vulUit();                          // latere keuzes die nog kunnen, komen hier terug
    if (anders && vorige) meldVerlies(oud, stap.key);
    huidig = compleet ? eersteOpen() : volgendeVanaf(Math.min(huidig + 1, config.steps.length - 1));
    const held = $("held");
    held.classList.add("puls");
    setTimeout(() => held.classList.remove("puls"), 300);
    document.querySelectorAll("#opties .kaart").forEach((k) => k.classList.toggle("gekozen", k.dataset.id === optie.id));
    setTimeout(teken, 250);   // even het vinkje laten zien, net als bij ACI
  }

  function tekenStappen() {
    const nav = $("stappen");
    nav.textContent = "";
    let bereikbaar = true;
    config.steps.forEach((s, i) => {
      const overgeslagen = !s.isFinal && !s.isSit && !s.isAdv && !keuzes[s.key] && overslaan(s.key);
      const b = el("button", "stapblok" + (i === huidig ? " actief" : "") + (keuzes[s.key] ? " klaar" : "")
        + (overgeslagen ? " overgeslagen" : ""));
      b.type = "button";
      if (s.isSit) b.classList.toggle("klaar", sitGezien);
      if (s.isAdv) { b.classList.toggle("klaar", viaAdvies); b.hidden = sitGezien && overslaan("advies") && !viaAdvies; }
      b.title = stapNaam(s) + (keuzes[s.key] ? ": " + vertaal(keuzes[s.key].name_i18n, keuzes[s.key].name) : "");
      b.setAttribute("aria-label", b.title);
      b.append(icoon(s.icon));
      b.disabled = !bereikbaar || overgeslagen;
      if (s.isExtra && overgeslagen) b.hidden = true;   // extra stap die bij dit type niet bestaat: niet tonen
      b.addEventListener("click", () => { if (s.isAdv) return naarAdvies(); huidig = i; teken(); });
      nav.append(b);
      if (s.isSit ? !sitGezien : s.isAdv ? !overslaan("advies") : !s.isFinal && !keuzes[s.key] && !overgeslagen) bereikbaar = false;
    });
    const actief = nav.children[huidig];
    if (actief) actief.scrollIntoView({ block: "nearest", inline: "nearest" });
  }

  // ── Uw situatie: de vragen staan rechts op het scherm, online en lokaal (Frank 26-12: zoals bij Dinel) ──
  const stapNaam = (s) => (s.isSit ? t("situatie") : s.isAdv ? X.t("onsAdvies") : vertaal(s.title_i18n, s.title));
  const vraagVan = (id) => { const v = (window.ACI_VRAGEN || {})[id] || {}; return { tekst: TL.label(v, taal) || ["", ""], tip: S.intern ? v.tip : "" }; };
  function vraagBlok(id, opties, nu, zet) {
    const { tekst: [vraag, waarom], tip } = vraagVan(id), v = el("div", "vraag"), r = el("div", "bereik-suggesties");
    v.setAttribute("role", "group"); v.setAttribute("aria-label", vraag);
    opties.forEach(([w, naam]) => { const b = el("button", nu === w ? "actief" : "", naam); b.type = "button"; b.setAttribute("aria-pressed", String(nu === w)); b.onclick = () => zet(w); r.append(b); });
    v.append(el("h4", null, vraag), el("p", "vraag-waarom", waarom)); if (tip) v.append(el("p", "vraag-tip", "Tip: " + tip));
    v.append(r); return v;
  }
  function tekenSituatie() {
    const doos = $("opties"); doos.textContent = ""; doos.className = "situatie";
    doos.append(X.codeVak(), el("p", "situatie-uitleg", t("situatieUitleg")));
    EIS_SCHERM.filter(geldt).forEach((k) => {
      if (k === "product") {           // zoeken in alle media, zoals bij Dinel
        const v = vraagBlok("product", [], null, null); v.append(X.zoekvak(eis.product, (id) => { zetProduct(id); if (!id) { const i = document.querySelector(".medium-vak input"); if (i) i.focus(); } }));
        const m = X.medium(eis.product), rvs = m && X.oordeel(m.id, "rvs");
        if (m && rvs < 2) v.append(el("p", "let-op", t(rvs ? "rvsMits" : "rvsNiet", { m: X.inZin(m.id) })));
        if (m && m.voedsel) v.append(el("p", "vraag-waarom", X.t("voedsel")));
        if (m) v.append(el("p", "vraag-waarom", X.t("bron")));
        return doos.append(v);
      }
      const v = vraagBlok(EIS_VRAAG[k], eisKeuzes(k).concat("onbekend").map((w) => [w, eisTekst(w)]), eis[k], (w) => zetEis(k, w));
      if (k === "helder" && eis.helder === "troebel") v.append(el("p", "let-op", t("licht")));
      if (k === "cert") certHulp(v);
      if (k === "vacuum" && vastType && eis.vacuum === "ja" && !VACUUM_BAR[vastType]) v.append(el("p", "let-op", t("vacNiet") + "."));
      doos.append(v);
    });
    const v = vraagBlok("vervang", [], null, null), s = el("select", "form-invoer form-select"), leeg = el("option", null, t("geenType")); leeg.value = ""; s.append(leeg);
    s.setAttribute("aria-label", vraagVan("vervang").tekst[0]);
    alleTypen().forEach((o) => { const x = el("option", null, vertaal(o.name_i18n, o.name)); x.value = o.id; x.selected = o.id === vastType && !viaAdvies; s.append(x); });
    s.onchange = () => { onthoud(["type", "category"]); vastType = s.value || null; viaAdvies = false; keuzes = {}; vooraf.clear(); teken(); };
    v.append(s); doos.append(v);
    const verder = el("button", "knop-verder", t("verder")); verder.type = "button"; verder.onclick = naSituatie; doos.append(verder);
  }
  function zetEis(k, w) {              // nog een keer klikken = antwoord weg; wat niet meer past, valt weg
    const st = EIS_STAP[k] || (["dn", "zicht"].includes(k) ? "nominal_size" : ""), was = eisBekend()[k];
    onthoud(st && was && (st === "nominal_size" || (codeWens[st] || [])[0] === was || keuzes[st] && keuzes[st].id === was) ? [st] : []);      // kwam die keuze uit het vorige antwoord, dan volgt hij het nieuwe
    if (st && !codeWens[st]) delete keuzes[st];
    if (eis[k] === w) delete eis[k]; else eis[k] = w;
    if (k === "plek") { delete eis.vorm; delete eis.montage; delete eis.aansluit; delete eis.vuil; delete eis.zicht; delete eis.dn; SOORT.concat(NIEUW).forEach((x) => delete eis[x]); } else if (k === "montage") { delete eis.aansluit; delete eis.draad; } else if (k === "vorm") { delete eis.zicht; delete eis.kleur; if (eis.vorm === "lang") delete eis.montage; }
    eisVerwerkt();
  }
  function eisVerwerkt() {             // standaardkeuzes opnieuw bepalen, eigen keuzes terugzetten
    vooraf.forEach((k) => delete keuzes[k]); vooraf.clear(); zetStaat(staatNu());
    if (sitGezien) { vulUit(); teken(); }
  }
  function zetProduct(id) { onthoud(); if (id) eis.product = id; else delete eis.product; eisVerwerkt(); }
  function kiesUitAdvies(o) {          // zelfde type: alles blijft staan; ander type: overnemen wat daar ook kan
    const l = adviesLijst(); adviesTop = l.length ? l[0].o.id : "";
    if (vastType === o.id && Object.keys(keuzes).length) { viaAdvies = true; huidig = eersteOpen(); teken(); document.querySelector(".configpaneel").scrollTop = 0; return; }
    const oud = gekozenNu(); onthoud(["type", "category"]);
    vastType = o.id; viaAdvies = true; keuzes = {}; vooraf.clear(); vulUit(); meldVerlies(oud, "type"); verderNa();
  }
  function naarAdvies() {              // terug naar ons advies; het gekozen type blijft staan tot er een ander gekozen wordt
    adviesGezien = false; huidig = config.steps.findIndex((s) => s.isAdv); teken(); document.querySelector(".configpaneel").scrollTop = 0;
  }
  function verderNa() {                // eerste stap die nog open staat
    vulUit(); huidig = config.steps.findIndex((s) => s.isFinal || !keuzes[s.key] && !overslaan(s.key)); teken();
    document.querySelector(".configpaneel").scrollTop = 0;
  }

  // ── Ons advies: welke typen passen, en waarom (zoals bij Dinel) ──
  const barVan = (id) => drukBar(id), maxVan = (l, w) => Math.max(0, ...l.filter((x) => x !== "vakuum").map(w));
  function typeOordeel(o, cat) {       // null = past niet
    const e = eisBekend(), v = o.visibleWhen || {}, ps = v.pressure_ps || [], ts = v.temperature || [], kn = (window.ACI_TYPEN || {})[o.id] || { plus: [], min: [] };
    if (eisReden(stapMet("category"), { id: cat })) return null;
    if (e.vacuum === "ja" && !VACUUM_BAR[o.id] || e.vacuum === "nee" && VACUUM_BAR[o.id]) return null;
    let maat = maatVoor(o.id, v.nominal_size || []); if (maat === null) return null;
    if (maat && e.druk) { maat = maat.filter((id) => psVan(o.id, id) >= barVan(e.druk)); if (!maat.length) return null; }      // grotere maat, lagere druk
    const pmax = Math.min(VACUUM_BAR[o.id] || maxVan(ps, barVan), psVan(o.id, "*"), maat ? Math.max(...maat.map((id) => psVan(o.id, id))) : Infinity), tmax = maxVan(ts, graden);
    if (e.druk && pmax < barVan(e.druk) || e.temp && tmax < graden(e.temp) || e.aansluit && !(v.connection || []).includes(e.aansluit)) return null;
    const pak = stapMet("gasket").options.filter((g) => PAKKING_MAT[g.id] && klopt(g, { type: o, category: { id: cat }, temperature: e.temp ? { id: e.temp } : null }, false)
      && (!e.vacuum || e.vacuum !== "ja" || ((g.visibleWhen || {}).pressure_ps || ["vakuum"]).includes("vakuum")));
    if (e.druk) for (let i = pak.length - 1; i >= 0; i--) if (pakMax(o.id, pak[i].id) < barVan(e.druk)) pak.splice(i, 1);      // pakking die deze druk niet mag hebben
    if ((e.temp || e.druk || e.vacuum === "ja") && !pak.length && stapMet("gasket").options.some((g) => PAKKING_MAT[g.id] && klopt(g, { type: o, category: { id: cat } }, false))) return null;      // geen pakking bij deze temperatuur en vacuüm
    const cijfer = pak.map((g) => [bestendig("gasket", g.id), g]), best = e.product ? Math.max(-1, ...cijfer.map((x) => x[0] ?? -1)) : 2;
    if (e.product && best === 0) return null;
    const K = window.ACI_KENMERKEN || {}, tekst = (k) => TL.label(K[k], taal).replace("{n}", String(pmax).replace(".", taal === "en" ? "." : ",")), plus = kn.plus.slice(), min = kn.min.slice(), vw = [];
    if (e.tril === "ja" && SPANNINGSVRIJ.includes(o.id)) vw.push(t("vwTril")); if (e.leeg === "ja") { if (o.id === "typ-530") vw.push(t("vwLeeg530")); else if (/^typ-620/.test(o.id)) vw.push(t("vwLeeg620")); else if (LEEGT.includes(o.id)) plus.unshift("leeg"); }
    const inShop = Object.keys(webshop).filter((c) => c.split("-")[1] === o.id.replace("typ-", "").toUpperCase()).length;
    if (e.helder === "troebel" && plus.includes("tweezijdig")) plus.unshift(plus.splice(plus.indexOf("tweezijdig"), 1)[0]);
    const glas = stapMet("glass").options.filter((g) => klopt(g, { type: o, category: { id: cat }, temperature: e.temp ? { id: e.temp } : null }, false)).map((g) => glasAdvies(g.id)).find((x) => ["reflexGoed", "transparantGoed", "kleurGoed"].includes(x));
    if (glas) plus.unshift(glas === "reflexGoed" ? "reflex" : glas === "kleurGoed" ? "kleurglas" : "transparant");
    if (pmax <= 6 && pmax > 0.5) min.unshift("lagedruk");
    if (inShop) plus.push("webshop");
    const zichtMm = maat && e.zicht ? zichtVan(o.id, maat[0]) : null;
    if (e.product && best > 0 && (best === 1 || cijfer.some((x) => x[0] !== best))) vw.push(t("pakKies", { x: cijfer.filter((x) => x[0] === best).map((x) => vertaal(x[1].name_i18n, x[1].name)).join(", ") }) + (best === 1 ? ". " + X.t("mits", { m: X.inZin(e.product) }) : ""));
    const rvs = e.product ? X.oordeel(e.product, "rvs") : 2; if (rvs < 2) vw.push(t(rvs ? "rvsMits" : "rvsNiet", { m: X.inZin(e.product) }));
    const extra = Object.values(bcExtra[o.id] || {}).flat(), b = bescherming(), heeft = b === "fep" ? extra.some((x) => x.startsWith("fep")) : extra.some((x) => x.startsWith("glimmer")) || stapMet("glass").options.some((g) => g.id.endsWith("mit-glimmer") && ((g.visibleWhen || {}).type || []).includes(o.id));
    if (b) vw.push(t(heeft ? (b === "fep" ? "advFep" : "advMica") : "glasBescherm")); else if (e.product && X.oordeel(e.product, "glas") === 1) vw.push(t("glasBescherm"));
    const wisserKan = !e.druk || !(window.ACI_PS || {})[o.id + "+wisser"] || (maat || v.nominal_size || []).some((id) => { const n = window.ACI_PS[o.id + "+wisser"][id]; return n && n >= barVan(e.druk); });
    const metWisser = e.vuil === "ja" && wisserMag() && wisserKan && extra.includes("ptfe-wischer"), sproei = e.vuil === "ja" && !wisserMag() && b !== "mica" && extra.some((x) => /^sv\d$/.test(x)); if (metWisser) plus.unshift("wisser"); else if (sproei) plus.unshift("sproeier"); else if (e.vuil === "ja") min.push("geenwisser");
    // volgorde: zo min mogelijk zwaarder dan nodig, geen bijzondere uitvoering als dat niet gevraagd is; alleen techniek, de webshop telt niet mee (Frank 26-12)
    const nodig = Math.max(e.druk ? barVan(e.druk) : 6, 0.5), voedsel = X.medium(e.product) && X.medium(e.product).voedsel;
    const vraagGlas = ["helder", "troebel"].includes(e.helder), med = X.medium(e.product), bar = String(pmax).replace(".", taal === "en" ? "." : ",");
    const deel = [["zwaar", Math.max(0, Math.log2(Math.max(pmax, 0.5) / nodig)) * 0.4, t("aZwaar", { n: bar })], ["apart", kn.apart ? 3 : 0, kn.min.find((x) => x.startsWith("alleen")) ? tekst(kn.min.find((x) => x.startsWith("alleen"))) : t("aApart")],
      ["vac", VACUUM_BAR[o.id] && e.vacuum !== "ja" ? 2 : 0, t("aVac")], ["pak", e.product && best === 1 ? 1 : 0, e.product ? t("aPak", { m: X.inZin(e.product) }) : ""], ["licht", e.helder === "troebel" && min.includes("enkelglas") ? 0.6 : 0, tekst("enkelglas")],
      ["hyg", voedsel ? (kn.hygienisch ? 0 : 1.5) : kn.hygienisch ? 1 : 0, t(voedsel ? "aNietHyg" : "aHyg")], ["laag", !e.druk ? (pmax < 1 ? 0.8 : pmax < 6 ? 0.5 : 0) : 0, tekst(pmax < 1 ? "drukloos" : "lagedruk")], ["lang", !e.vorm && cat.startsWith("laengs") ? 0.6 : 0, t("aLang")],
      // "Adviseer mij": dan kiezen wij. Metaal is sterker dan een glazen buis, compleet is zonder zoekwerk, een groter venster laat meer zien, ovaal is lichter
      ...SOORT.map((q) => { const heeft2 = ((window.ACI_SOORT || {})[o.id] || {})[q], wij = eis[q] === "onbekend" && { kijk: "vensters", bouw: "compleet", venster: "v200", kader: "ovaal", norm: "en" }[q], wil = e[q] || wij;
        return [q, wil && heeft2 && heeft2 !== wil ? (wij ? 0.2 : 3) : 0, wil ? t(q === "kader" && wij ? "a_kader_wij" : ["draad", "kader", "norm"].includes(q) ? "a_" + q : "a_" + q + "_" + wil) : ""]; }),
      ["tril", e.tril === "ja" && kn.min.includes("buis") ? 1.5 : e.tril === "ja" && SPANNINGSVRIJ.includes(o.id) ? 0.3 : 0, t("aTril")], ["leeg", e.leeg === "ja" && !LEEGT.includes(o.id) ? (/^typ-620/.test(o.id) ? 0.5 : 1) : 0, t("aLeeg")],
      ["aansluit", eis.aansluit === "onbekend" ? (o.id.endsWith("a") ? 0.25 : (v.connection || []).some((x) => x.startsWith("gewinde")) ? 0.2 : 0) : 0, t(o.id.endsWith("a") ? "a_asme" : "a_gewinde")],
      ["glas", glas ? 0 : 0.3, vraagGlas ? t("aGlas") : ""], ["bescherm", b && !heeft ? 0.6 : 0, t("aBescherm")], ["vuil", e.vuil === "ja" && !metWisser && !sproei ? 0.6 : 0, tekst("geenwisser")], ["buis", med && med.brandbaar && min.includes("buis") ? 0.8 : 0, t("aBuis")]];      // brandbaar: liever geen glazen buis
    const straf = X.som(deel);
    return { o, cat, deel, straf, pmax, tmax, plus: (zichtMm ? [t("zichtBij", { n: zichtMm, x: naamVan("nominal_size", maat[0]) })] : []).concat(plus.map(tekst)), min: min.map(tekst), vw };
  }
  function adviesLijst() {
    const uit = [];
    Object.entries(stapMet("type").options).forEach(([cat, l]) => { if (Array.isArray(l)) l.forEach((o) => { const r = typeOordeel(o, cat); if (r) uit.push(r); }); });
    return uit.sort((a, b) => a.straf - b.straf || a.pmax - b.pmax);
  }
  // alleen lokaal: ligt er iets dat bij deze antwoorden past? null = voldoet niet, anders aandachtspunten
  function voorraadPast(a) {
    const c = leesCode(a.code), e = eisBekend(), uit = []; if (!c) return null;
    const vak = Object.entries(stapMet("type").options).find(([, l]) => Array.isArray(l) && l.some((o) => o.id === c.type)); if (!vak) return null;
    const o = vak[1].find((x) => x.id === c.type), r = typeOordeel(o, vak[0]), w = c.wens, maat = maatVoor(o.id, (o.visibleWhen || {}).nominal_size || []); if (!r) return null;
    if (maat && w.nominal_size && !w.nominal_size.some((x) => maat.includes(x))) return null;
    if (e.druk && w.pressure_ps && !w.pressure_ps.some((x) => barVan(x) >= barVan(e.druk))) return null;
    const bij = { type: o, category: { id: vak[0] }, temperature: e.temp ? { id: e.temp } : null };
    for (const k of ["gasket", "glass"]) {
      if (!w[k]) continue; const mag = w[k].filter((id) => bestendig(k, id) !== 0 && stapMet(k).options.some((x) => x.id === id && klopt(x, bij, false))); if (!mag.length) return null;
      if (mag.every((id) => bestendig(k, id) === 1)) uit.push(X.t("mits", { m: X.inZin(e.product) }) + " (" + naamVan(k, mag[0]) + ")");
    }
    if (e.druk && !w.pressure_ps) uit.push("de drukklasse staat niet in de code, op het typeplaatje nakijken");
    return uit;
  }
  // gelijke stand: de open vraag die het meeste onderscheid maakt (Frank 26-12)
  function verschilBlok(l) {
    // eerst wat een expert altijd wil weten: product, druk en temperatuur
    const mist = ["product", "druk", "temp"].find((k) => !eis[k]), weetNiet = ["onbekend", eisTekst("onbekend")];
    if (mist) {
      const zetIn = (w) => { eis[mist] = w; teken(); }, v = mist === "product" ? vraagBlok("product", [weetNiet], null, zetIn) : vraagBlok(EIS_VRAAG[mist], EIS[mist].filter((w) => { eis[mist] = w; try { return adviesLijst().length; } finally { delete eis[mist]; } }).map((w) => [w, eisTekst(w)]).concat([weetNiet]), null, zetIn);
      if (mist === "product") v.insertBefore(X.zoekvak(null, zetIn), v.lastChild);
      v.eerst = true; return v;
    }
    const groep = l.filter((r) => X.evenGoed(r, l[0])); if (groep.length < 2) return null;
    const kan = Object.keys(EIS).filter((k) => !eis[k] && (SOORT.includes(k) || ["druk", "temp", "helder", "vacuum", "vuil", "dn", "zicht", "aansluit", "montage", "vorm"].includes(k) && (geldt(k) || k === "aansluit" && groep.every((r) => r.cat.includes("aufschrauben"))))).map((k) => [k, eisKeuzes(k)]);
    const met = (k, w, doe) => { eis[k] = w; try { return doe(); } finally { delete eis[k]; } };
    const b = X.verschilVraag(groep.length, kan, (k, w) => met(k, w, () => { const u = groep.map((r) => typeOordeel(r.o, r.cat)).filter(Boolean), m = Math.min(...u.map((x) => x.straf)); return u.filter((x) => x.straf - m < 0.0005).length; }));
    if (!b) return null;
    const mag = b.opties.filter((w, n) => b.over[n] || met(b.k, w, () => adviesLijst().length));      // antwoorden waarbij er niets overblijft niet aanbieden
    return vraagBlok(EIS_VRAAG[b.k], mag.map((w) => [w, eisTekst(w)]).concat([["onbekend", X.t("maaktNiet")]]), null, (w) => { eis[b.k] = w; teken(); });
  }
  function tekenAdvies() {
    if (S.intern && window.EBORA_VOORRAAD) window.EBORA_VOORRAAD.toon({ past: voorraadPast, kies: (a) => openInvoer(a.code) });
    const doos = $("opties"), l = adviesLijst(), rij = el("div", "advies-links"); doos.textContent = ""; doos.className = "opties";
    rij.append(X.knop("link-knop", X.t("wijzig"), () => { huidig = 0; teken(); }), X.knop("link-knop", t("alleTypen").replace("← ", ""), () => { adviesGezien = true; verderNa(); }));
    doos.append(rij);
    if (!l.length) { const m = el("div", "melding"); 
      const weg = Object.keys(EIS).filter((k) => eisBekend()[k] && !["plek", "cert", "inhoud"].includes(k)).filter((k) => { const w = eis[k]; delete eis[k]; try { return adviesLijst().length; } finally { eis[k] = w; } }), rijtje = el("div", "bereik-suggesties");
      weg.forEach((k) => rijtje.append(X.knop("", (["ja", "nee"].includes(eis[k]) && EIS_KORT.some((x) => x[0] === k) ? t(EIS_KORT.find((x) => x[0] === k)[1]) + ": " : "") + eisTekst(eis[k]) + " ×", () => { delete eis[k]; teken(); })));
      m.append(...(weg.length ? [el("p", null, t("zonderDit")), rijtje] : [el("p", null, t("geenOpties"))]), contactRegel()); doos.append(m); return; }
    X.advies(doos, l.slice(0, 8).map((r, n) => ({ top: X.evenGoed(r, l[0]), achter: n ? X.achter(r, l[0]) : null, titel: vertaal(r.o.name_i18n, r.o.name), oms: vertaal(r.o.description_i18n), foto: optieFoto(r.o), plus: r.plus, min: r.min, voorwaarden: r.vw,
      meta: naamVan("category", r.cat) + " · " + naamVan("pressure_ps", stapMet("pressure_ps").options.filter((d) => barVan(d.id) <= r.pmax && d.id !== "vakuum").sort((a, b) => barVan(b.id) - barVan(a.id))[0].id) + " · " + naamVan("temperature", "bis-" + r.tmax + "-c"),
      kies: () => kiesUitAdvies(r.o) })), verschilBlok(l));
    if (eisBekend().product) doos.append(el("p", "prijs-noot", X.t("bron")));
  }

  // ── Referentie: alles wat gekozen is in een korte code. Volgorde ligt vast, alleen achteraan aanvullen ──
  const KM_EIS = ["plek", "vorm", "montage", "product", "helder", "vacuum", "druk", "temp", "aansluit"], KM_STAP = ["category", "pressure_ps", "temperature", "connection", "pressure", "nominal_size", "type", "glass", "gasket", "wisser", "variante", "mantel", "zubehoer"];
  function maakKenmerk() {
    const w = X.schrijver();
    KM_EIS.forEach((k) => w.uit("eis_" + k, eisBekend()[k])); [sitGezien, viaAdvies, adviesGezien].forEach((x) => w.zet(x ? 1 : 0, 1));
    w.uit("type", vastType); KM_STAP.forEach((k) => w.uit(k, keuzes[k] && !vooraf.has(k) ? keuzes[k].id : null));
    w.uit("eis_vuil", eisBekend().vuil);      // later toegevoegd: altijd achteraan
    w.uit("eis_cert", eis.cert); w.zet(eis.inhoud ? 1 : 0, 1); if (eis.inhoud) w.zet(+eis.inhoud, 24); w.uit("eis_dn", eisBekend().dn); w.uit("eis_zicht", eisBekend().zicht);
    w.zet(reserve ? 1 : 0, 1); if (reserve) w.zet(reserve, 10);
    SOORT.concat(NIEUW).forEach((k) => w.uit("eis_" + k, eisBekend()[k]));
    return w.klaar();
  }
  function openKenmerk(code) {         // "" = gelukt, anders de foutmelding
    let d;
    try {
      const r = X.lezer(code); if (!r) return X.t("fout");
      d = { e: {}, k: [], f: [], p: "contact" };
      KM_EIS.forEach((k) => { const w = r.uit("eis_" + k); if (w) d.e[k] = w; }); d.g = !!r.lees(1); d.a = [!!r.lees(1), !!r.lees(1)];
      d.v = r.uit("type") || null; KM_STAP.forEach((k) => { const w = r.uit(k); if (w) d.k.push([k, w]); });
      try { const w = r.uit("eis_vuil"); if (w) d.e.vuil = w; const c = r.uit("eis_cert"); if (c) d.e.cert = c; if (r.lees(1)) d.e.inhoud = String(r.lees(24)); const n = r.uit("eis_dn"); if (n) d.e.dn = n; const zi = r.uit("eis_zicht"); if (zi) d.e.zicht = zi; if (r.lees(1)) d.r = r.lees(10); SOORT.concat(NIEUW).forEach((k) => { const q = r.uit("eis_" + k); if (q) d.e[k] = q; }); } catch (e) { /* referentie van voor deze vraag */ }
    } catch (e) { return X.t("fout"); }
    codeWens = {}; compleet = false; zetStaat(d);
    if (d.k.some(([k, w]) => !keuzes[k] || keuzes[k].id !== w)) { melding = X.t("oud"); teken(); }
    return "";
  }
  // ── Bestelcode invullen: type en alles wat in de code staat; druk en temperatuur staan er meestal niet in ──
  function leesCode(tekst) {
    const schoon = tekst.toUpperCase().replace(/[\u2010-\u2015]/g, "-").replace(/^\s*ACI[\s-]*/, "").replace(/\s+/g, ""), d = schoon.split("-"), n = (x) => (/^\d+$/.test(x) ? String(parseInt(x, 10)) : x.toUpperCase());
    for (const [type, segs] of Object.entries(bestelcodes)) {
      if (!alleTypen().some((x) => x.id === type) || segs.length !== d.length) continue;
      const wens = {}; let goed = true;
      segs.forEach((sg, i) => {
        if (!goed || /^[_?]*$/.test(d[i])) { if (d[i] === "" && sg.waarde) goed = false; return; }
        if (sg.waarde != null) { if (n(sg.waarde) !== n(d[i])) goed = false; return; }
        const ids = Object.keys(sg.map || {}).filter((id) => n(sg.map[id]) === n(d[i])), regel = (sg.regels || []).find((r) => n(r.waarde) === n(d[i]));
        if (ids.length) wens[sg.stap] = ids; else if (regel) Object.entries(regel.als).forEach(([s, id]) => { wens[s] = [id]; }); else if (sg.standaard == null || n(sg.standaard) !== n(d[i])) goed = false;
      });
      if (goed) { if (wens.pressure_ps) { const mag = wens.pressure_ps.filter((x) => drukBar(x) <= psVan(type, "*")); wens.pressure_ps = (mag.length ? mag : wens.pressure_ps).sort((a, b) => drukBar(b) - drukBar(a)); } return { type, wens }; }
    }
    const m = /^(?:TYPE?|11-)?-?(\d{3}[AV]?)(?:-|$)/.exec(schoon), id = m && "typ-" + m[1].toLowerCase();      // geen codetabel van ACI: dan alleen het type
    return id && alleTypen().some((x) => x.id === id) ? { type: id, wens: {} } : null;
  }
  function openInvoer(x) {
    if (samen && samen.isNummer(x)) { samen.open(x.trim()); return ""; }
    if (X.lijkt(x)) return openKenmerk(x);
    const c = leesCode(x); if (!c) return X.t("codeFout");
    vastType = c.type; viaAdvies = false; codeWens = c.wens; reserve = 0; sitGezien = adviesGezien = true; keuzes = {}; vooraf.clear();
    vulUit(); if (!config.steps.every((s) => s.isFinal || s.isSit || s.isAdv || keuzes[s.key] || overslaan(s.key))) melding = X.t("codeDeel");
    verderNa(); return "";
  }
  function naSituatie(blijf) {         // blijf = beantwoord vanuit de eindcontrole: dan ook op dezelfde plek blijven
    const had = Object.keys(keuzes).length, oud = gekozenNu(), paneel = document.querySelector(".configpaneel"), plek = [paneel.scrollTop, window.scrollY];
    onthoud(); sitGezien = true;
    if (viaAdvies) {
      const l = adviesLijst(), nu = l.find((x) => x.o.id === vastType);
      if (!nu) {                       // alleen dan een ander type kiezen; de overige keuzes blijven onthouden
        melding = C.t("past_niet", { x: vastTypeNaam() }); vastType = null; viaAdvies = false; keuzes = {}; vooraf.clear(); delete codeWens.type; delete codeWens.category;
        return naarAdvies();
      }
      if (adviesTop && l[0].o.id !== adviesTop && !X.evenGoed(nu, l[0])) melding = C.t("ander_advies", { x: vastTypeNaam(), b: vertaal(l[0].o.name_i18n, l[0].o.name) });
      adviesTop = l[0].o.id;
    } else if (!vastType && !had) { adviesGezien = !eisBekend().plek; if (!adviesGezien) return naarAdvies(); }
    keuzes = {}; vooraf.clear(); vulUit();
    if (!keuzes.category) {            // blijft er een productgroep over, dan die meteen nemen
      const over = optiesVoor(stapMet("category")).filter(kiesbaar);
      if (over.length === 1) { keuzes.category = over[0]; vulUit(); }
    }
    meldVerlies(oud); huidig = eersteOpen(); teken();
    if (blijf && config.steps[huidig].isFinal) { paneel.scrollTop = plek[0]; window.scrollTo(0, plek[1]); } else paneel.scrollTop = 0;
  }

  function optieFoto(o) { return afb((o.images || [])[0] || bcAfbeeldingAci[o.id]); }

  function optieKaart(stap, o, metFotos = true) {
    const kaart = el("button", "kaart" + (keuzes[stap.key] && keuzes[stap.key].id === o.id ? " gekozen" : ""));
    kaart.type = "button";
    kaart.dataset.id = o.id;
    const foto = metFotos ? optieFoto(o) : "";
    if (foto) {
      const m = el("div", "media");
      const i = el("img"); i.src = foto; i.alt = ""; i.loading = "lazy";
      m.append(i);
      kaart.append(m);
    } else {
      const m = el("div", "icoon");
      m.append(icoon((o.icon && o.icon.startsWith("/")) ? o.icon : (stap.optionIconDefault || o.icon || stap.icon)));
      kaart.append(m);
    }
    const tekst = el("div", "details");
    tekst.append(el("div", "naam", vertaal(o.name_i18n, o.name)));
    const oms = vertaal(o.description_i18n);
    if (oms) tekst.append(el("div", "oms", oms));
    const tip = vertaal(o.tip_i18n) || vertaal(o.hint_i18n);
    if (tip) tekst.append(el("div", "tip", tip));
    if (o.toebehoren) tekst.append(el("div", "oms", t("apart")));
    const ga = stap.key === "glass" ? glasAdvies(o.id) : stap.isExtra && kiesbaar(o) ? extraAdvies(stap.key, o.id) : "";
    if (ga) { tekst.prepend(el("span", "label-standaard", X.t("onsAdvies"))); tekst.append(el("div", "bestendig bestendig-2", t(ga))); }
    const typeNu = keuzes.type ? keuzes.type.id : vastType;
    if (stap.key === "nominal_size" && zichtVan(typeNu, o.id)) tekst.append(el("div", "bestendig bestendig-2", t("zichtMm", { n: zichtVan(typeNu, o.id) })));
    const best = bestendig(stap.key, o.id);
    if (best) tekst.append(el("div", "bestendig bestendig-" + best, X.t(best === 2 ? "goed" : "mits", { m: X.inZin(eis.product) })));
    if (typeNu && (bcWerksstandaard[typeNu] || {})[stap.key] === o.id) tekst.prepend(el("span", "label-standaard", t("werksstandaard")));
    if (typeNu && (bcMeestVerkocht[typeNu] || {})[stap.key] === o.id) tekst.prepend(el("span", "label-standaard label-verkocht", t("meestVerkocht")));
    if (stap.isExtra && bcCatalogus[o.id] && bcCatalogus[o.id].standaard) tekst.prepend(el("span", "label-standaard", t("standaardKeuze")));
    kaart.append(tekst);
    if (!kiesbaar(o)) {
      const uitleg = blokkadeTekst(o);
      kaart.classList.add("geblokkeerd");
      kaart.disabled = true;
      kaart.title = uitleg;
      tekst.append(el("div", "blokkade", uitleg));
      return kaart;
    }
    kaart.addEventListener("click", () => kies(stap, o));
    // Zoals ACI: bij aanwijzen van een type (of categorie) het grote productbeeld als voorbeeld tonen
    if (foto && (stap.key === "type" || stap.key === "category")) {
      kaart.addEventListener("mouseenter", () => toonVoorbeeld(foto));
      kaart.addEventListener("mouseleave", stopVoorbeeld);
    }
    return kaart;
  }

  function toonVoorbeeld(src) {
    const held = $("held");
    stopVoorbeeld();
    const img = el("img", "voorbeeld-img");
    img.src = src; img.alt = "";
    held.append(img);
    held.classList.add("voorbeeld");
  }

  function stopVoorbeeld() {
    const held = $("held");
    held.classList.remove("voorbeeld");
    held.querySelectorAll(".voorbeeld-img").forEach((i) => i.remove());
  }

  const ZOEK_VANAF = 11;   // zelfde drempel als ACI
  function zoekveld(doos) {
    const w = el("div", "zoek");
    const i = el("input");
    i.type = "search";
    i.placeholder = t("zoek");
    i.setAttribute("aria-label", t("zoek"));
    const geen = el("div", "geen-resultaat", t("geenResultaat"));
    geen.hidden = true;
    i.addEventListener("input", () => {
      const q = i.value.trim().toLowerCase();
      let zichtbaar = 0;
      doos.querySelectorAll(".kaart").forEach((k) => {
        const ok = !q || k.textContent.toLowerCase().includes(q);
        k.hidden = !ok;
        if (ok) zichtbaar++;
      });
      doos.querySelectorAll(".groep").forEach((g) => {
        let n = g.nextElementSibling, iets = false;
        while (n && !n.classList.contains("groep")) { if (n.classList.contains("kaart") && !n.hidden) iets = true; n = n.nextElementSibling; }
        g.hidden = !iets;
      });
      geen.hidden = zichtbaar > 0;
    });
    w.append(svg(LUCIDE.search), i);
    return [w, geen];
  }

  function tekenOpties(stap) {
    const doos = $("opties");
    doos.textContent = "";
    doos.className = "opties" + (stap.optionLayout === "grid-2" ? " raster-2" : "");
    const lijst = optiesVoor(stap);
    if (stap.key === "type" && eis.helder === "troebel") doos.append(el("p", "let-op", t("licht")));
    if (!lijst.length) {
      const leeg = el("div", "melding");
      leeg.append(el("p", null, t("geenOpties")), contactRegel());
      doos.append(leeg);
      return;
    }
    if (vooraf.has(stap.key) && keuzes[stap.key]) doos.append(el("div", "vooraf-melding", t("voorafGekozen")));
    if (stap.isExtra) lijst.sort((x, y) => Number(!extraAdvies(stap.key, x.id)) - Number(!extraAdvies(stap.key, y.id)));
    if (stap.key === "glass") lijst.sort((x, y) => Number(!glasAdvies(x.id)) - Number(!glasAdvies(y.id)));
    lijst.sort((x, y) => Number(!kiesbaar(x)) - Number(!kiesbaar(y)));   // niet-mogelijke opties onderaan
    const groepen = new Map();
    lijst.forEach((o) => {
      const g = o.group ? vertaal({ de: o.group }) : "";
      if (!groepen.has(g)) groepen.set(g, []);
      groepen.get(g).push(o);
    });
    // Eenheid per stap: heeft maar een enkele optie een foto (bv. alleen Ø 21,3 bij de aansluitmaat), dan overal het icoon
    const metFotos = lijst.filter(optieFoto).length * 2 > lijst.length;
    let geen = null;
    if (lijst.length >= ZOEK_VANAF) {
      const [zoek, melding] = zoekveld(doos);
      doos.append(zoek);
      geen = melding;
    }
    groepen.forEach((opts, g) => {
      if (g && groepen.size > 1) doos.append(el("div", "groep", g));
      opts.forEach((o) => doos.append(optieKaart(stap, o, metFotos)));
    });
    if (geen) doos.append(geen);
  }

  function contactRegel() {
    const p = el("p", "contact");
    const email = S.contactEmail || "info@ebora.nl";
    if (S.contactTelefoon) {
      const a = el("a", null, S.contactTelefoon);
      a.href = "tel:" + S.contactTelefoon.replace(/[^+\d]/g, "");
      p.append(t("bel") + " ", a, " " + t("ofMail") + " ");
    } else p.append(t("mail") + " ");
    const m = el("a", null, email);
    m.href = "mailto:" + email;
    p.append(m); if (S.contactTelefoon && TL.is(taal)) p.append(". " + TL.bel(taal));
    return p;
  }

  // ── Laatste stap: zoals ACI een kaart "Uw configuratie" naast een kaart "Aanvraag versturen" ──────
  function groep(label, invoer, verplicht) {
    const g = el("div", "form-groep");
    const l = el("label", null, label + (verplicht ? " *" : ""));
    l.htmlFor = invoer.id;
    invoer.required = !!verplicht;
    g.append(l, invoer);
    return g;
  }

  function invoer(naam, type, placeholder) {
    const i = el(type === "textarea" ? "textarea" : "input", "form-invoer");
    if (type !== "textarea") i.type = type;
    i.name = naam;
    i.id = "f-" + naam;
    if (placeholder) i.placeholder = placeholder;
    return i;
  }

  function keuzelijst(naam, opties) {
    const s = el("select", "form-invoer form-select");
    s.name = naam;
    s.id = "f-" + naam;
    const leeg = el("option", null, t("kies"));
    leeg.value = ""; leeg.disabled = true; leeg.selected = true;
    s.append(leeg);
    opties.forEach((o) => { const x = el("option", null, o); x.value = o; s.append(x); });
    return s;
  }

  // ── ACI-bestelcode: groeit per stap mee; null als het type (nog) geen codetabel heeft ──────────
  function bestelcode() {
    const typeId = keuzes.type ? keuzes.type.id : vastType;
    const segs = typeId && bestelcodes[typeId];
    if (!segs) return null;
    let compleet = true, onbekend = false;
    const delen = segs.map((sg) => {
      if (sg.waarde != null) return { tekst: sg.waarde, staat: "vast" };
      const regel = (sg.regels || []).find((r) => Object.entries(r.als).every(([st, id]) => keuzes[st] && keuzes[st].id === id));
      if (regel) return { tekst: regel.waarde, staat: "gekozen" };
      const k = keuzes[sg.stap];
      if (!k && sg.standaard != null && (!stapMet(sg.stap) || overslaan(sg.stap))) return { tekst: sg.standaard, staat: "vast" };
      if (!k) { compleet = false; return { tekst: sg.plek || "_", staat: "open" }; }
      const w = sg.map[k.id];
      if (w == null) { compleet = false; onbekend = true; return { tekst: "?", staat: "onbekend" }; }
      return { tekst: w, staat: "gekozen" };
    });
    return { delen, compleet, onbekend, tekst: delen.map((d) => d.tekst).join("-") };
  }

  // Zelfde vergelijking als code_sleutel() in aci_kijkglas_publiceer.py: 050 = 50, variant 0/00/000 = 000
  function codeSleutel(code) {
    const d = code.split("-").map((x) => x.trim().toUpperCase());
    if (d.length && /^0+$/.test(d[d.length - 1])) d[d.length - 1] = "000";
    return d.map((x, i) => (/^\d+$/.test(x) && i < d.length - 1 ? String(parseInt(x, 10)) : x)).join("-");
  }
  function webshopArtikel() {
    const bc = bestelcode();
    return bc && bc.compleet ? webshop[codeSleutel(bc.tekst)] || null : null;
  }
  function bestelLink(art) {
    const pad = taal === "en" || TL.is(taal) ? "/en/product/" : taal === "de" ? "/de/artikel/" : "/artikel/";
    const a = el("a", "knop-bestellen", t("bestellen") + "  →");
    a.href = "https://ebora.nl" + pad + art.id + "/kijkglas.html";
    a.target = "_top";   // in het venster/iframe op ebora.nl: de hele pagina naar het artikel
    a.rel = "noopener";
    return a;
  }

  function tekenBestelcode() {
    const doos = $("bestelcode");
    if (!doos) return;
    const bc = bestelcode();
    doos.hidden = !bc;
    if (!bc) return;
    doos.textContent = "";
    const code = el("span", "bestelcode-code");
    bc.delen.forEach((d, i) => {
      if (i) code.append(el("span", "bc-streep", "-"));
      code.append(el("span", "bc-" + d.staat, d.tekst));
    });
    doos.append(el("span", "bestelcode-label", t("code")), code,
      el("span", "bestelcode-noot", bc.onbekend ? t("codeOpen") : t("codeControle")));
    const art = webshopArtikel();
    if (art) doos.append(bestelLink(art));
  }

  // ── Reserveglas (Frank 26-12): glas breekt en slijt. Alleen aanbieden als het glas bij ons een artikelnummer heeft ("anders de optie niet
  // weergeven"). Maat uit ACI_GLAS in vragen.js, besteleenheid uit ACI's glaslijst (data/glas.json). Een glas met wisser heeft een gat ──
  function reserveInfo() {             // null = niet aanbieden; {maat, code, ve, zit, eerste, art, naam}
    if (!keuzes.type || !keuzes.glass) return null;
    const glas = keuzes.glass.id, wis = keuzes.wisser && !/^(ohne|kein|geen)/.test(keuzes.wisser.id), g = ((window.ACI_GLAS || {})[keuzes.type.id] || {})[keuzes.nominal_size && keuzes.nominal_size.id];
    if (!g || wis || keuzes.variante && keuzes.variante.id === "doppelverglasung") return null;
    const uit = { zit: g.n || 1, naam: keuzes.glass };
    if (g.d) {
      const w = keuzes.pressure_ps ? drukBar(keuzes.pressure_ps.id) : 99, s = w <= 10 ? g.s10 || g.s16 : w <= 16 ? g.s16 : 0;      // 320 heeft geen PN-keuze: de druk bepaalt de dikte
      if (!s || glas !== "borosilikatglas-din-7080") return null;
      Object.assign(uit, { maat: "Ø " + g.d + " × " + s + " mm", ve: (glasLijst.rond || {})[g.d + "x" + s], code: "12-7080-" + String(g.d).padStart(3, "0") + "-" + String(s).padStart(3, "0") + "-0000" });
    } else {
      const reflex = glas.endsWith("reflex"); if (!reflex && !/din-7081-transparent/.test(glas)) return null;
      if (glas.endsWith("mit-glimmer")) uit.naam = optiesVoor(stapMet("glass")).find((x) => x.id === "borosilikatglas-din-7081-transparent") || uit.naam;      // het losse glas is zonder mica
      Object.assign(uit, { maat: g.l + " × 34 × 17 mm", ve: (glasLijst[reflex ? "reflex" : "transparant"] || {})[g.l + "x34x17"], code: "12-7081-" + g.l + "-34-17-" + (reflex ? "01" : "00") });
    }
    uit.art = webshop[codeSleutel(uit.code)]; if (!uit.ve || !uit.art) return null;
    uit.eerste = Math.ceil(uit.zit / uit.ve) * uit.ve; uit.oms = uit.maat + ", " + vertaal(uit.naam.name_i18n, uit.naam.name);
    return uit;
  }
  const reserveAantal = (r) => Math.ceil(reserve / r.ve) * r.ve;
  const stuks = (n) => n + " " + t(n === 1 ? "stuk" : "stuks");
  function reserveRegel() {            // regel in het overzicht, de aanvraag en de offerte
    const r = reserve ? reserveInfo() : null; return r ? [[t("resKort"), stuks(reserveAantal(r)) + ", " + r.oms + (S.intern ? " (art. " + r.art.code + ")" : "")]] : [];
  }
  function reserveBlok() {
    const r = reserveInfo(); if (!r) return null;
    const v = el("div", "reserve-blok"), stap = r.ve, n = reserve ? reserveAantal(r) : 0;
    const zet = (x, focus) => { reserve = Math.max(0, Math.min(990, x)); const oud = document.querySelector(".samenvatting-kaart"), nw = samenvattingKaart(); if (oud) oud.replaceWith(nw); if (l4) l4.kaart(); const f = nw.querySelector(focus); if (f) f.focus({ preventScroll: true }); if (samen) samen.naTeken(); };
    v.append(el("h4", null, t("resKop")), el("p", null, t("resUitleg")));
    v.append(el("p", "reserve-maat", r.oms));
    v.append(el("p", null, [r.zit > 1 ? t("resZit", { n: r.zit }) : "", r.ve > 1 ? t("resVe", { n: r.ve }) : ""].filter(Boolean).join(" ")));
    if (!n) { v.append(X.knop("keus-kies reserve-ja", t("resJa", { n: stuks(r.eerste) }), () => zet(r.eerste, ".reserve-meer"))); return v; }
    const rij = el("div", "reserve-rij"), min = X.knop("keus-kies reserve-min", "−", () => zet(n - stap, n - stap > 0 ? ".reserve-min" : ".reserve-ja")), meer = X.knop("keus-kies reserve-meer", "+", () => zet(n + stap, ".reserve-meer"));
    min.setAttribute("aria-label", t("resMinder")); meer.setAttribute("aria-label", t("resMeer"));
    rij.append(min, el("strong", "reserve-aantal", stuks(n)), meer, X.knop("link-knop", t("resNee"), () => zet(0, ".reserve-ja"))); v.append(rij); return v;
  }

  // ── Technische eindcontrole: alles nog een keer uit de databladregels en de antwoorden, los van hoe er gekozen is (Frank 26-12) ──
  const C = window.EBORA_CONTROLE({ taal: () => taal });
  function controle() {
    const e = eisBekend(), id = keuzes.type && keuzes.type.id, uit = []; if (!id) return uit;
    const kn = (k) => vertaal(keuzes[k].name_i18n, keuzes[k].name), ma = keuzes.nominal_size && keuzes.nominal_size.id, add = (soort, k, v, ga, vraag) => uit.push(C.punt(soort, k, v, ga, vraag));
    // antwoord meteen hier geven; de rest van de keuzes blijft staan
    const vr = (k) => () => (k === "product" ? (() => { const b = vraagBlok("product", [], null, null); b.append(X.zoekvak(eis.product, (w) => { if (w) { zetProduct(w); naSituatie(true); } })); return b; })()
      : vraagBlok(EIS_VRAAG[k], eisKeuzes(k).concat("onbekend").map((w) => [w, eisTekst(w)]), eis[k], (w) => { if (eis[k] !== w) zetEis(k, w); naSituatie(true); }));
    const naar = (k) => () => { huidig = Math.max(0, config.steps.findIndex((x) => x.key === k)); teken(); }, sit = () => { huidig = 0; teken(); }, echt = config.steps.filter((x) => !x.isFinal && !x.isSit && !x.isAdv);
    const o = alleTypen().find((x) => x.id === id), v = (o && o.visibleWhen) || {}, bron = (k) => keuzes[k] && (stapMet(k).options || []).find((x) => x.id === keuzes[k].id);
    // elke keuze opnieuw langs de regels van ACI
    const mis = echt.filter((x) => keuzes[x.key] && !optiesVoor(x).some((y) => y.id === keuzes[x.key].id && kiesbaar(y)));
    mis.forEach((x) => add("fout", "combiFout", { x: vertaal(x.title_i18n, x.title) + " (" + kn(x.key) + ")" }, naar(x.key))); if (!mis.length) add("ok", "combi");
    echt.filter((x) => !keuzes[x.key] && !overslaan(x.key)).forEach((x) => add("fout", "openStap", { x: vertaal(x.title_i18n, x.title) }, naar(x.key)));
    // druk: het hoogste van gekozen en gevraagde druk tegen het type, de drukklasse en de grens bij deze maat
    const ps = keuzes.pressure_ps, acryl = !!keuzes.glass && keuzes.glass.id === "acrylglas", pn = keuzes.pressure && /^pn-(\d+)$/.exec(keuzes.pressure.id), typeMax = VACUUM_BAR[id] || maxVan(v.pressure_ps || [], barVan) || Infinity;
    const max = Math.min(typeMax, psVan(id, "*"), ma ? psVan(id, ma, acryl) : Infinity, ma && isSgw(keuzes.wisser) ? wisserMax(id, ma) : Infinity, keuzes.gasket ? pakMax(id, keuzes.gasket.id) : Infinity, keuzes.glass ? glasMax(id, keuzes.glass.id) : Infinity, pn ? +pn[1] : Infinity), wil = Math.max(ps && ps.id !== "vakuum" ? barVan(ps.id) : 0, e.druk ? barVan(e.druk) : 0), maxT = barTekst(max) + " bar";
    if (max !== Infinity) {
      if (wil > max + 0.001) add("fout", "drukFout", { a: barTekst(wil) + " bar", b: maxT }, naar("pressure_ps")); else if (eis.druk === "onbekend" || !ps && !e.druk) add("let", "drukOpen", { b: maxT }, sit, vr("druk")); else add("ok", "druk", { a: e.druk ? eisTekst(e.druk) : kn("pressure_ps"), b: maxT });
    }
    if (isSgw(keuzes.wisser) && ma && wisserMax(id, ma) === Infinity && wil > 0.5) add("let", "wisserDruk");
    // temperatuur: type, pakking en glas moeten alle drie zo warm mogen worden
    const tk = keuzes.temperature && keuzes.temperature.id, wilT = Math.max(tk ? graden(tk) : 0, e.temp ? graden(e.temp) : 0), grens = [v.temperature].concat(["gasket", "glass"].map((k) => ((bron(k) || {}).visibleWhen || {}).temperature)).filter((x) => Array.isArray(x) && x.length && !x.includes("__SKIP__")), maxG = grens.length ? Math.min(...grens.map((x) => maxVan(x, graden))) : 0;
    if (maxG) { if (wilT > maxG) add("fout", "tempFout", { a: wilT + " °C", b: maxG + " °C" }, sit, vr("temp")); else if (eis.temp === "onbekend" || !tk && !e.temp) add("let", "tempOpen", { b: maxG + " °C" }, sit, vr("temp")); else add("ok", "temp", { a: wilT + " °C" }); }
    // product tegen pakking, glas en RVS
    if (!e.product) add("let", "productOpen", {}, sit, vr("product"));
    else {
      const m = X.inZin(e.product), b = bescherming(), min = ["gasket", "glass"].filter((k) => keuzes[k]).map((k) => [bestendig(k, keuzes[k].id), kn(k), k]).concat([[X.oordeel(e.product, "rvs"), "RVS", null]]).filter((x) => x[0] != null && x[0] < 2);
      min.forEach(([c, x, k]) => { if (!(k === "glass" && c === 1 && b)) add(c ? "let" : "fout", c ? "productMits" : "productFout", { x, m }, k ? naar(k) : null); }); if (!min.length) add("ok", "product", { m });
      if (b && !["variante", "zubehoer", "glass"].some((k) => keuzes[k] && (b === "fep" ? /fep|halar/ : /glimmer/).test(keuzes[k].id))) add("let", "glas", { x: b === "fep" ? "FEP" : "mica" });
    }
    if (e.tril === "ja" && SPANNINGSVRIJ.includes(id)) uit.push({ soort: "let", tekst: t("vwTril") }); if (e.leeg === "ja" && !LEEGT.includes(id)) uit.push({ soort: "let", tekst: t(/^typ-620/.test(id) ? "vwLeeg620" : "aLeeg") });
    if (e.kleur === "ja" && keuzes.glass && keuzes.glass.id.endsWith("reflex")) uit.push({ soort: "let", tekst: t("kleurReflex"), ga: naar("glass") });
    const vac = !!VACUUM_BAR[id] || !!keuzes.variante && keuzes.variante.id === "vakuum";
    if (e.vacuum === "ja") add(vac ? "ok" : "fout", vac ? "vacuum" : "vacuumFout", {}, sit, vr("vacuum")); else if (e.vacuum !== "nee") add("let", "vacuumOpen", {}, sit, vr("vacuum"));
    if (ma && (e.dn || e.zicht)) { const goed = maatVoor(id, [ma]); if (goed !== undefined) add(goed ? "ok" : "fout", goed ? "maat" : "maatFout", { a: kn("nominal_size"), b: eisTekst(e.zicht || e.dn) }, naar("nominal_size")); }
    if (keuzes.connection) {
      const norm = ((window.ACI_SOORT || {})[id] || {}).norm, botst = e.aansluit && keuzes.connection.id !== e.aansluit ? e.aansluit : e.norm && norm && norm !== e.norm ? e.norm : "";
      add(botst ? "fout" : "ok", botst ? "aansluitFout" : "aansluit", { a: kn("connection"), b: botst ? eisTekst(botst) : "" }, naar("connection"));
    }
    const cr = certOordeel();
    if (eis.cert === "nee" && cr.nodig && cr.nodig !== "nee") uit.push({ soort: "let", tekst: ct("te", { x: nummer(cr.nodig) }).replace(/\.$/, ""), ga: sit }); else if (eis.cert && eis.cert !== "nee") uit.push({ soort: "let", tekst: certRegel()[0].join(": ") });
    return uit;
  }
  const controleNl = () => { const oud = taal; taal = "nl"; try { return C.regels(controle()); } finally { taal = oud; } };

  function samenvattingKaart() {
    const kaart = el("div", "samenvatting-kaart");
    kaart.append(el("h3", null, t("uwConfig")), C.kaart(controle()));
    const lijst = el("ul", "samenvatting-lijst");
    eisRegels().forEach(([a, b]) => { const li = el("li", "samenvatting-item"); li.append(el("span", "samenvatting-label", a), el("span", "samenvatting-waarde", b)); lijst.append(li); });
    config.steps.forEach((s) => {
      if (!keuzes[s.key]) return;
      const li = el("li", "samenvatting-item");
      li.append(el("span", "samenvatting-label", vertaal(s.title_i18n, s.title)),
        el("span", "samenvatting-waarde", vertaal(keuzes[s.key].name_i18n, keuzes[s.key].name)));
      lijst.append(li);
    });
    const bc = bestelcode();
    if (bc) {
      const li = el("li", "samenvatting-item");
      li.append(el("span", "samenvatting-label", t("code") + " (" + t("codeControle") + ")"),
        el("span", "samenvatting-waarde bestelcode-waarde", bc.compleet ? bc.tekst : t("codeOpen")));
      lijst.append(li);
    }
    reserveRegel().forEach(([a, b]) => { const li = el("li", "samenvatting-item"); li.append(el("span", "samenvatting-label", a), el("span", "samenvatting-waarde", b)); lijst.append(li); });
    const art = webshopArtikel();
    if (art) {
      const blok = el("div", "webshop-blok");
      blok.append(el("p", null, t("inWebshop", { c: art.code })), bestelLink(art));
      kaart.append(lijst, blok);
    }
    const prijs = el("div", "prijs-totaal");
    prijs.append(el("span", "prijs-label", t("prijs")), el("span", "prijs-bedrag", t("prijsAanvraag")));
    kaart.append(lijst, reserveBlok() || "", prijs, el("p", "prijs-noot", t("prijsNoot")), X.kenmerkRegel(maakKenmerk()));
    return kaart;
  }

  function tekenAanvraag() {
    compleet = true;
    const doos = $("opties");
    doos.textContent = "";
    doos.className = "laatste-stap";

    if (S.intern) {                    // lokale versie: geen aanvraagformulier, dat verstuurt de klant op de website
      doos.append(samenvattingKaart(), l4 ? l4.kaart() : el("div"));
      return;
    }
    const kaart = el("div", "aanvraag-kaart");
    kaart.append(el("h3", null, t("aanvraagTitel")), el("p", null, t("aanvraagIntro")));

    const f = el("form", "aanvraag-form");
    const namen = el("div", "form-rij");
    namen.append(groep(t("voornaam"), invoer("voornaam", "text"), true), groep(t("achternaam"), invoer("achternaam", "text"), true));
    const telAantal = el("div", "form-rij");
    const aantal = invoer("aantal", "number");
    aantal.min = "1"; aantal.value = "1";
    telAantal.append(groep(t("telefoon"), invoer("telefoon", "tel", t("telPh")), false), groep(t("aantal"), aantal, true));

    const akkoord = el("div", "form-akkoord");
    const vink = el("input");
    vink.type = "checkbox"; vink.name = "akkoord"; vink.id = "f-akkoord"; vink.required = true; vink.value = "ja";
    const tekst = el("label");
    tekst.htmlFor = "f-akkoord";
    const [voor, link, na] = t("akkoord");
    tekst.append(voor);
    if (S.privacyUrl) {
      const a = el("a", null, link);
      a.href = S.privacyUrl; a.target = "_blank"; a.rel = "noopener noreferrer";
      tekst.append(a);
    } else tekst.append(link);
    tekst.append(na);
    akkoord.append(vink, tekst);

    const knop = el("button", "knop-aanvraag");
    knop.type = "submit";
    knop.append(t("knop"), svg(LUCIDE.mail));
    const uitkomst = el("p", "uitkomst");

    f.append(
      groep(t("aanhef"), keuzelijst("aanhef", t("aanhefOpties")), true),
      namen,
      groep(t("bedrijf"), invoer("bedrijf", "text"), true),
      groep(t("land"), invoer("land", "text", t("landPh")), true),
      groep(t("email"), invoer("email", "email", t("emailPh")), true),
      telAantal,
      groep(t("bericht"), invoer("toelichting", "textarea", t("berichtPh")), false),
      akkoord, knop, uitkomst);

    f.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      knop.disabled = true;
      uitkomst.textContent = "";
      const contact = Object.fromEntries(new FormData(f).entries());
      const keuzeIds = {};
      Object.keys(keuzes).forEach((k) => { keuzeIds[k] = keuzes[k].id; });
      try {
        let d;
        if (S.aanvraagVia === "ouderpagina") {
          d = await viaOuderpagina(contact);
        } else {
          const r = await fetch(S.aanvraagUrl, {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ keuzes: keuzeIds, contact, taal }),
          });
          d = await r.json();
          if (!r.ok || !d.ok) throw new Error(d.fout || r.statusText);
        }
        const klaar = el("div", "aanvraag-klaar");
        klaar.append(el("div", "klaar-vink"), el("h4", null, t("bedankt")), el("p", null, t("bedanktTekst", { r: d.referentie })));
        f.replaceWith(klaar);
      } catch (e) {
        knop.textContent = ""; knop.append(t("knop"), svg(LUCIDE.mail));
        uitkomst.textContent = t("mislukt") + " (" + e.message + "). ";
        uitkomst.append(contactRegel());
        knop.disabled = false;
      }
    });
    kaart.append(f);
    doos.append(samenvattingKaart(), kaart);
    // Ouderpagina (ebora.nl) laat het contactformulier alvast laden (Logic4 weigert te snel verstuurde formulieren)
    if (S.aanvraagVia === "ouderpagina" && window.parent !== window) {
      const ouder = new URLSearchParams(location.search).get("ouder") || "";
      if ((S.ouderOrigins || []).includes(ouder)) window.parent.postMessage({ type: "ebora-kijkglas-laatste-stap" }, ouder);
    }
  }

  // ── Aanvraag via het Logic4-contactformulier van de pagina eromheen (iframe op ebora.nl) ────────
  // De configurator stuurt de aanvraag als bericht naar de ouderpagina; het laadscript daar
  // (aci_kijkglas_logic4_laden.js) vult het Logic4-formulier en verstuurt het.
  function inTaal(lang, i18n, vrij) {
    const oud = taal;
    taal = lang;
    try { return vertaal(i18n, vrij); } finally { taal = oud; }
  }

  function aanvraagTekst(c, referentie) {
    const regels = ["Kijkglas-configurator — aanvraag " + referentie, ""];
    config.steps.forEach((s) => {
      const o = keuzes[s.key];
      if (!o) return;
      const nl = inTaal("nl", o.name_i18n, o.name), de = inTaal("de", o.name_i18n, o.name);
      regels.push(inTaal("nl", s.title_i18n, s.title) + ": " + nl + (de !== nl ? "  |  ACI: " + de : "") + "  [" + o.id + "]");
    });
    const oudeTaal = taal; taal = "nl";
    const er = eisRegels(); taal = oudeTaal;
    if (er.length) regels.push("", ...er.map(([a, b]) => a + ": " + b));
    if (eis.cert && eis.cert !== "nee") { const r = certOordeel(); taal = "nl"; regels.push("LET OP, materiaalcertificaat: " + (eis.cert === "onbekend" ? "klant weet het niet" : ct(eis.cert) + " gevraagd") + ". Eerst bij ACI navragen of het kan, met prijs en levertijd; nog niets toegezegd."
      + (r.nodig ? " Berekening: " + certUitleg(r) + (r.soort ? " (" + ct(r.soort) + ", " + (inLeiding() ? "DN " + eis.dn : eis.inhoud + " liter") + ")" : "") : "")); taal = oudeTaal; }
    if (eis.vacuum === "ja") regels.push("Let op: er kan vacuüm ontstaan naast de bedrijfsdruk.");
    if (eis.helder === "troebel") regels.push("Let op: donker of troebel product, verlichting meenemen in het voorstel.");
    const res = reserve ? reserveInfo() : null;
    if (res) { taal = "nl"; const [[a, b]] = reserveRegel(); taal = oudeTaal;
      regels.push("", a + " meebestellen: " + b, "Ons artikel " + res.art.code + ", glascode ACI " + res.code + ", besteleenheid " + res.ve + "."
        + (/7081/.test(res.code) ? " Maat afgeleid uit de zichtlengte in het datablad, bij de bestelling controleren." : " Dikte volgens het datablad bij de gekozen druk (PN 10 of PN 16), bij de bestelling controleren."));
      if (/glimmer/.test(keuzes.glass.id) || keuzes.variante && keuzes.variante.id === "glimmer") regels.push("Uitvoering met mica: ook een los mica-plaatje aanbieden.");
      regels.push(""); }
    regels.push("", "Technische controle:", ...controleNl().map((x) => "- " + x), "");
    regels.push("Referentie: " + maakKenmerk());
    const bc = bestelcode();
    if (bc) regels.push("", "ACI-bestelcode (ter controle): " + (bc.compleet ? bc.tekst : bc.tekst + "  (niet compleet: bij offerte bepalen)"));
    const wsArt = webshopArtikel();
    if (wsArt) regels.push("Staat in de webshop: artikel " + wsArt.code + " (https://ebora.nl/artikel/" + wsArt.id + "/kijkglas.html)");
    if (ARTIKEL.code || ARTIKEL.pagina) {
      regels.push("", "Vanaf artikel: " + [ARTIKEL.code, ARTIKEL.naam].filter(Boolean).join(" — "));
      if (ARTIKEL.pagina) regels.push(ARTIKEL.pagina);
    }
    regels.push("", "Aantal: " + (c.aantal || "1"),
      "Aanhef: " + (c.aanhef || "-"), "Naam: " + [c.voornaam, c.achternaam].filter(Boolean).join(" "),
      "Land: " + (c.land || "-"), "Taal klant: " + taal.toUpperCase(),
      "Privacy-akkoord (Ebora + kopie ACI): " + (c.akkoord === "ja" ? "ja" : "nee"));
    if (c.toelichting) regels.push("", "Bericht van de klant:", c.toelichting);
    return regels.join("\n");
  }

  function viaOuderpagina(c) {
    const nu = new Date(), p = (n) => String(n).padStart(2, "0");
    const referentie = "KG-" + nu.getFullYear() + p(nu.getMonth() + 1) + p(nu.getDate()) + "-" + p(nu.getHours()) + p(nu.getMinutes()) + p(nu.getSeconds());
    if (!keuzes.type) return Promise.reject(new Error("configuratie is niet compleet"));
    if (window.parent === window) return Promise.reject(new Error("geen Logic4-pagina gevonden"));
    // Persoonsgegevens alleen naar een vooraf toegestane pagina (S.ouderOrigins), nooit naar "*"
    const doel = new URLSearchParams(location.search).get("ouder") || "";
    if (!(S.ouderOrigins || []).includes(doel)) return Promise.reject(new Error("pagina niet toegestaan: " + (doel || "onbekend")));
    return new Promise((klaar, fout) => {
      let wacht;
      const wachtOp = (ms) => { clearTimeout(wacht); wacht = setTimeout(() => { window.removeEventListener("message", ontvang); fout(new Error("geen antwoord van de pagina")); }, ms); };
      wachtOp(5000);
      function ontvang(ev) {
        if (ev.origin !== doel || ev.source !== window.parent) return;
        const m = ev.data || {};
        if (m.referentie !== referentie) return;
        if (m.type === "ebora-kijkglas-bezig") {  // contactformulier wordt op de achtergrond verstuurd
          const k = document.querySelector(".knop-aanvraag");
          if (k) { k.textContent = t("bezig"); }
          return wachtOp(45000);
        }
        if (m.type !== "ebora-kijkglas-antwoord") return;
        clearTimeout(wacht);
        window.removeEventListener("message", ontvang);
        if (m.ok) klaar({ ok: true, referentie }); else fout(new Error(m.fout || "formulier niet gevonden"));
      }
      window.addEventListener("message", ontvang);
      window.parent.postMessage({
        type: "ebora-kijkglas-aanvraag", referentie, taal,
        naam: [c.voornaam, c.achternaam].filter(Boolean).join(" "), bedrijf: c.bedrijf || "",
        email: c.email || "", telefoon: c.telefoon || "", land: c.land || "",
        bericht: aanvraagTekst(c, referentie),
      }, doel);
    });
  }

  // Hoogte doorgeven aan de ouderpagina (op smalle schermen groeit de configurator mee met de inhoud)
  if (window.parent !== window) {
    // Escape in de configurator: venster op de productpagina sluiten (de toets komt anders niet bij de pagina)
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") window.parent.postMessage({ type: "ebora-kijkglas-esc" }, "*");  // geen persoonsgegevens
    });
    const meld = () => window.parent.postMessage({ type: "ebora-kijkglas-hoogte",
      hoogte: document.documentElement.scrollHeight, smal: window.innerWidth <= 760 }, "*");  // geen persoonsgegevens
    try { new ResizeObserver(meld).observe(document.body); } catch (e) { /* oude browser */ }
    window.addEventListener("load", meld);
  }

  // ── Groot productbeeld, aanzichten en slideshow (zoals ACI: voor-/boven-/perspectief, 3 s) ───────
  function toonAanzicht(i) {
    if (!heldPaden.length) return;
    aanzicht = (i + heldPaden.length) % heldPaden.length;
    $("held").querySelectorAll("img:not(.voorbeeld-img)").forEach((img, j) => img.classList.toggle("actief", j === aanzicht));
    $("aanzichten").querySelectorAll(".zijknop").forEach((b, j) => b.classList.toggle("actief", j === aanzicht && j < heldPaden.length));
  }

  function zetDiashow(aan) {
    if (heldPaden.length <= 1) aan = false;
    clearInterval(diashow);
    diashow = aan ? setInterval(() => toonAanzicht(aanzicht + 1), 3000) : null;
    $("afspelen").hidden = aan;
    $("stoppen").hidden = !aan;
    $("afspelen").disabled = heldPaden.length <= 1;
  }

  function tekenHeld() {
    const vast = vastType && !keuzes.type
      ? Object.values((stapMet("type") || {}).options || {}).filter(Array.isArray).flat().find((x) => x.id === vastType) : null;
    const bron = keuzes.type || vast || keuzes.category;
    heldPaden = bron ? (bron.images || []).filter(Boolean).slice(0, 3) : [];
    const sleutel = heldPaden.join("|");
    const held = $("held");
    if (sleutel !== heldSleutel) {
      heldSleutel = sleutel;
      aanzicht = 0;
      held.textContent = "";
      heldPaden.forEach((p, i) => {
        const img = el("img", i === 0 ? "actief" : "");
        img.src = afb(p); img.alt = "";
        held.append(img);
      });
      if (diashow && heldPaden.length <= 1) zetDiashow(false);
    }
    stopVoorbeeld();
    const knoppen = $("aanzichten");
    knoppen.textContent = "";
    t("aanzichten").forEach((naam, i) => {
      const b = el("button", "zijknop" + (heldPaden.length && i === aanzicht ? " actief" : ""));
      b.type = "button";
      b.disabled = i >= heldPaden.length;
      b.setAttribute("aria-label", naam);
      b.append(icoon("camera"), el("span", "zijlabel", naam));
      b.addEventListener("click", () => { zetDiashow(false); toonAanzicht(i); });
      knoppen.append(b);
    });
    $("afspelen").disabled = heldPaden.length <= 1;
  }

  // ── Taal wisselen ───────────────────────────────────────────────────────────────────────────────
  function vasteTeksten() {
    document.documentElement.lang = taal;
    document.title = t("paginatitel");
    document.querySelectorAll("[data-t]").forEach((e) => { e.textContent = t(e.dataset.t); });
    document.querySelectorAll("[data-t-label]").forEach((e) => { e.setAttribute("aria-label", t(e.dataset.tLabel)); });
    $("taal-code").textContent = taal.toUpperCase(); TL.noot(taal);
    $("taal-menu").querySelectorAll("button").forEach((b) => b.classList.toggle("actief", b.dataset.taal === taal));
  }

  async function zetTaal(nieuw) {
    if (!TALEN[nieuw]) return;
    await TL.laad(nieuw);
    taal = nieuw;
    try { localStorage.setItem("kijkglas_taal", taal); } catch (e) { /* geen opslag */ }
    vasteTeksten();
    if (config) teken();
  }

  function taalMenu() {
    const menu = $("taal-menu");
    Object.entries(TALEN).forEach(([code, naam]) => {
      const b = el("button");
      b.type = "button";
      b.dataset.taal = code;
      b.append(el("span", "taal-code", code.toUpperCase()), el("span", null, naam));
      b.addEventListener("click", () => { zetTaal(code); menu.hidden = true; $("taal-knop").setAttribute("aria-expanded", "false"); });
      menu.append(b);
    });
    $("taal-knop").addEventListener("click", (ev) => {
      ev.stopPropagation();
      menu.hidden = !menu.hidden;
      $("taal-knop").setAttribute("aria-expanded", String(!menu.hidden));
    });
    document.addEventListener("click", (ev) => { if (!menu.contains(ev.target)) menu.hidden = true; });
  }

  function teken() {
    if (window.EBORA_VOORRAAD) window.EBORA_VOORRAAD.weg();
    if (window.EBORA_DOCUMENTEN) window.EBORA_DOCUMENTEN.type(keuzes.type ? keuzes.type.id : vastType || "");
    const stap = config.steps[huidig];
    tekenStappen();
    tekenBestelcode();
    const type = keuzes.type ? vertaal(keuzes.type.name_i18n, keuzes.type.name) : "";
    const titelType = type || (vastType ? vastTypeNaam() : "");
    $("kop-titel").textContent = (stap.isFinal || vastType) && titelType ? t("titelType", { t: titelType }) : t("titel");
    $("alle-typen").hidden = !vastType;
    $("stap-titel").textContent = stap.isFinal ? t("laatsteStap") : `${huidig + 1}. ${stapNaam(stap)}`;
    $("terug").hidden = huidig === 0;
    if (stap.isFinal) tekenAanvraag(); else if (stap.isSit) tekenSituatie(); else if (stap.isAdv) tekenAdvies(); else { tekenOpties(stap); X.vast($("opties"), () => { huidig = 0; teken(); }); }
    if (melding) { $("opties").prepend(el("p", "let-op", melding)); melding = ""; }
    tekenHeld();
    if (samen) samen.naTeken();
  }

  // ── Samen kijken en vragen voor de klant: gedeelde kern in configurator_samen/ (Frank 26-12) ──────
  const staatNu = () => ({ v: vastType, k: config.steps.filter((s) => keuzes[s.key]).map((s) => [s.key, keuzes[s.key].id]), f: [...vooraf].sort(), e: Object.fromEntries(Object.keys(EIS).filter((k) => eis[k]).map((k) => [k, eis[k]])), g: sitGezien, a: [viaAdvies, adviesGezien], r: reserve, p: config.steps[huidig].key });
  function zetStaat(d) {               // alleen keuzes die hier bestaan en mogelijk zijn; de eerste die niet kan, stopt de rij
    if (!d || !Array.isArray(d.k) || !Array.isArray(d.f)) return false;
    const typen = Object.values((stapMet("type") || {}).options || {}).filter(Array.isArray).flat();
    const wil = new Map(d.k.slice(0, 40).filter((x) => Array.isArray(x) && typeof x[0] === "string" && typeof x[1] === "string"));
    vastType = typen.some((x) => x.id === d.v) ? d.v : null;
    keuzes = {}; vooraf.clear(); eis = {}; reserve = Number.isInteger(d.r) && d.r > 0 && d.r <= 990 ? d.r : 0;
    Object.keys(EIS).forEach((k) => { if (d.e && eisMag(k, d.e[k])) eis[k] = d.e[k]; });
    sitGezien = d.g === true; viaAdvies = !!vastType && Array.isArray(d.a) && d.a[0] === true; adviesGezien = Array.isArray(d.a) && d.a[1] === true;
    for (const s of config.steps) {
      if (s.isFinal || !wil.has(s.key)) continue;
      const o = optiesVoor(s).find((x) => x.id === wil.get(s.key) && kiesbaar(x));
      if (!o) break;
      keuzes[s.key] = o;
      if (d.f.includes(s.key)) vooraf.add(s.key);
    }
    vulStandaardExtras();
    const p = config.steps.findIndex((s) => s.key === d.p), eerst = config.steps.findIndex((s) => s.isFinal || (!keuzes[s.key] && !overslaan(s.key)));
    huidig = Math.max(0, p < 0 ? eerst : Math.min(p, eerst));
    teken();
    return true;
  }
  const l4 = window.EBORA_LOGIC4 ? window.EBORA_LOGIC4({      // artikel en offerte in Logic4: configurator_samen/intern.js (alleen lokaal)
    S, prijs: true, bestaand: () => { const w = webshopArtikel(); return w ? { product_id: w.id, artikelcode: w.code } : null; }, sleutel: () => JSON.stringify(keuzeIds()), body: () => ({ keuzes: keuzeIds() }),
    offerte: () => { const bc = bestelcode(); return { code: bc && bc.compleet ? bc.tekst : naamVan("type", keuzes.type.id), gesprek: samen ? samen.gesprek() : [],
      samenvatting: eisRegels().concat(config.steps.filter((s) => keuzes[s.key]).map((s) => [vertaal(s.title_i18n, s.title), vertaal(keuzes[s.key].name_i18n, keuzes[s.key].name)]), reserveRegel(), controleNl().map((x) => ["Technische controle", x])) }; },
    los: () => { const r = reserve ? reserveInfo() : null; return r ? [{ product_id: r.art.id, code: r.art.code, naam: "Reserveglas " + r.oms, aantal: reserveAantal(r) }] : []; },      // bestaand artikel, eigen regel op de offerte
    uitleg: () => "Maakt deze uitvoering aan met het eerste vrije artikelnummer: prijs zodra de nieuwe ACI-prijslijst is ingelezen, leverancier ACI, foto, datablad, teksten NL/EN/DE en kenmerken. Toebehoren zijn aparte artikelen.",
    pdfMap: "Dashboard\\ACI\\Configuraties bij offertes",
  }) : null;
  const keuzeIds = () => Object.fromEntries(config.steps.filter((s) => keuzes[s.key]).map((s) => [s.key, keuzes[s.key].id]));
  const alleTypen = () => Object.values((stapMet("type") || {}).options || {}).filter(Array.isArray).flat();
  function vraagKnoppen(id) {          // mogelijke antwoorden; dezelfde lijst bij de klant en bij Ebora
    if (!config) return [];
    const nu = config.steps[huidig];
    if (["product", "helder", "vacuum", "cert"].includes(id)) return EIS[id];
    if (id === "vervang") return nu.key === "category" && !vastType ? alleTypen().map((x) => x.id) : [];
    if (nu.key === "category" && ["k-category", "k-vorm", "k-montage"].includes(id)) return EIS[{ "k-category": "plek", "k-vorm": "vorm", "k-montage": "montage" }[id]];
    return id === "k-" + nu.key && !nu.isFinal ? optiesVoor(nu).filter(kiesbaar).map((o) => o.id) : [];
  }
  function vraagAntwoord(id, w) {
    if (!vraagKnoppen(id).includes(w)) return;
    const nu = config.steps[huidig], k = nu.key === "category" || !id.startsWith("k-") ? VRAAG_EIS[id] : undefined;
    if (id === "vervang") { onthoud(["type", "category"]); vastType = w; keuzes = {}; vooraf.clear(); vulVooraf(); return teken(); }
    if (!k) return kies(nu, optiesVoor(nu).find((o) => o.id === w));
    if (id === "vacuum") return zetEis(k, w);
    eis[k] = eis[k] === w ? undefined : w; if (!eis[k]) delete eis[k];      // nog een keer klikken = antwoord weg
    if (id === "product" && keuzes.gasket && eisReden(stapMet("gasket"), keuzes.gasket)) { onthoud(["gasket"]); delete keuzes.gasket; vooraf.delete("gasket"); wisNa("gasket"); vulUit(); if (!keuzes.gasket) huidig = Math.min(huidig, config.steps.indexOf(stapMet("gasket"))); }
    const over = nu.key === "category" && id !== "product" ? optiesVoor(nu).filter(kiesbaar) : [];
    if (over.length === 1) return kies(nu, over[0]);                          // nog een mogelijkheid: meteen gekozen
    vulStandaardExtras();                    // net als zetStaat bij de ander: anders ontbreekt hier de aanbevolen pakking
    teken();
  }
  function stapVragen() {
    const s = config.steps[huidig], uit = (id) => ({ id, knoppen: vraagKnoppen(id), gekozen: (w) => w === (id === "product" ? eis.product : keuzes[s.key] && keuzes[s.key].id) });
    if (s.isFinal) return ["stuks", "wanneer", "mail"].map((id) => ({ id }));
    if (s.isSit || s.isAdv) return [];            // de vragen staan rechts op het scherm, bij de klant en bij Ebora
    const pak = config.steps.indexOf(stapMet("gasket")), l = [];
    const al = (id) => samen && samen.beantwoord(id);
    if (s.key === "category") {        // eerst leiding of tank, dan vorm en montage; 'weet ik niet' gaat door naar de volgende vraag
      const q = !eis.plek && !al("k-category") ? "k-category" : eis.plek !== "leiding" && !eis.vorm && !al("k-vorm") ? "k-vorm" : eis.plek !== "leiding" && eis.vorm !== "lang" && !eis.montage && !al("k-montage") ? "k-montage" : "";
      if (q) l.push(q);
    } else l.push("k-" + s.key);
    if (!al("product") && !eis.product && huidig <= pak) l.push("product");
    if (!al("helder") && !eis.helder && s.key === "type") l.push("helder");
    if (!al("cert") && !eis.cert && ["type", "gasket"].includes(s.key)) l.push("cert");
    return l.map((id) => (["k-category", "k-vorm", "k-montage", "product", "helder", "vacuum", "cert"].includes(id) && id !== "k-" + (s.key === "category" ? "" : s.key) ? { id, knoppen: vraagKnoppen(id) } : uit(id)));
  }
  const samen = window.EBORA_SAMEN ? window.EBORA_SAMEN({
    onderwerp: "aci", naam: "kijkglas-configurator", S, taal: () => taal, zetTaal: (x) => { taal = x; }, klaar: () => !!config && !$("app").hidden,
    staat: staatNu,
    zet: (d) => { codeWens = {}; return zetStaat(d); }, begin: (d) => !(d.k || []).length && !d.v && !d.g && !Object.keys(d.e || {}).length, stap: () => config.steps[huidig].key, teken: () => teken(), teksten: window.ACI_VRAGEN,
    vragen: stapVragen, knoppen: vraagKnoppen, antwoord: vraagAntwoord,
    terug: (id) => { const k = { "k-category": ["plek", "vorm", "montage"], "k-vorm": ["vorm"], "k-montage": ["montage"], product: ["product"], helder: ["helder"], vacuum: ["vacuum"], cert: ["cert"] }[id]; if (k) { k.forEach((x) => delete eis[x]); teken(); } },
    anders: (x) => openInvoer(x), antwoordTekst: (w, id) => { if (id === "product") return X.naam(w); if (EIS_TEKST.nl[w] || id === "cert") return eisTekst(w); const o = id === "vervang" ? alleTypen().find((x) => x.id === w) : optiesVoor(config.steps[huidig]).find((x) => x.id === w); return o ? vertaal(o.name_i18n, o.name) : w; },
    verder: () => (!config.steps[huidig].isFinal ? [] : keuzes.category && keuzes.category.id.startsWith("durchfluss") ? ["v-flow", "v-leiding", "v-filter"] : ["v-niveau", "v-druktemp", "v-veilig"]),
    notitie: () => { const bc = bestelcode(); return eisRegels().concat(reserveRegel()).map(([a, b]) => a + ": " + b).concat([keuzes.type ? "Type: " + (keuzes.type.name || keuzes.type.id) : "", bc ? "Bestelcode: " + bc.tekst : ""].filter(Boolean)); },
  }) : null;

  function vorige() {
    let i = huidig - 1;
    while (i > 0 && !keuzes[config.steps[i].key] && overslaan(config.steps[i].key)) i--;
    if (viaAdvies && !config.steps[huidig].isAdv && (config.steps[Math.max(0, i)].isSit || config.steps[i].isAdv)) return naarAdvies();
    huidig = Math.max(0, i);
    teken();
  }

  function toonOffline() {
    $("offline").hidden = false;
    $("app").hidden = true;
    $("offline-contact").textContent = "";
    $("offline-contact").append(contactRegel());
  }

  async function start() {
    if (S.contactEmail) $("zij-mail").href = "mailto:" + S.contactEmail;
    await TL.laad(taal);
    taalMenu();
    vasteTeksten();
    $("afspelen").addEventListener("click", () => zetDiashow(true));
    $("stoppen").addEventListener("click", () => zetDiashow(false));
    try {
      if (S.statusUrl) {
        const st = await (await fetch(S.statusUrl, { cache: "no-store" })).json();
        if (!st.online) return toonOffline();
      }
      const json = (url) => (url ? fetch(url, { cache: "no-store" }).then((r) => r.json()).catch(() => ({})) : {});
      const [c, v, k, bc, ws, md, km, gl] = await Promise.all([
        fetch(S.dataUrl, { cache: "no-store" }).then((r) => r.json()),
        json(S.vertalingenUrl),
        json(S.correctiesUrl),
        json(S.bestelcodesUrl),
        json(S.webshopUrl),
        json("data/media.json"), json("data/kenmerk.json"), json("data/glas.json"),
      ]);
      webshop = ws || {}; glasLijst = gl || {};
      X.media(md || {}); EIS.product = X.alle().map((m) => m.id); X.tabel(km);
      bestelcodes = (bc && bc.typen) || {};
      bcExtra = (bc && bc.extra) || {};
      bcCatalogus = (bc && bc.catalogus) || {};
      bcAfbeeldingAci = (bc && bc.afbeelding_aci) || {};
      bcWerksstandaard = (bc && bc.werksstandaard) || {};
      bcMeestVerkocht = (bc && bc.meest_verkocht) || {};
      // extra stappen vóór de laatste stap invoegen, met Nederlandse namen in de vertaaltabel
      const laatste = c.steps.findIndex((x) => x.isFinal);
      const extraStappen = ((bc && bc.volgorde_extra) || []).filter((k) => bc.stappen && bc.stappen[k]).map((k) => {
        const d = bc.stappen[k];
        return { key: k, title: d.de, title_i18n: { de: d.de, en: d.en }, icon: d.icon, isExtra: true, options: [] };
      });
      if (extraStappen.length) c.steps.splice(laatste < 0 ? c.steps.length : laatste, 0, ...extraStappen);
      const nlErbij = (de, nl) => { if (de && nl && !(v && Object.prototype.hasOwnProperty.call(v, de))) (v || {})[de] = nl; };
      Object.values((bc && bc.stappen) || {}).forEach((d) => nlErbij(d.de, d.nl));
      Object.values(bcCatalogus).forEach((d) => { nlErbij(d.de, d.nl); if (d.regel) nlErbij(d.regel.de, d.regel.nl); });
      c.steps.unshift({ key: "situatie", title: "Situation", icon: "sliders", isSit: true, options: [] }, { key: "advies", title: "Advice", icon: "ster", isAdv: true, options: [] });      // onze eigen eerste stappen, geen keuze voor ACI
      config = c;
      tabel = v || {};
      correcties = k || {};
      if (!config || !Array.isArray(config.steps)) return toonOffline();
    } catch (e) {
      return toonOffline();
    }
    $("app").hidden = false;
    $("terug").addEventListener("click", vorige);
    $("opnieuw").addEventListener("click", () => { if (samen) samen.wisAntwoorden(); if (l4) l4.opnieuw(); eis = {}; reserve = 0; sitGezien = viaAdvies = adviesGezien = compleet = false; adviesTop = ""; codeWens = {}; if (!URLP.get("type")) vastType = null; keuzes = {}; vooraf.clear(); huidig = 0; zetDiashow(false); vulVooraf(); teken(); });
    $("alle-typen").addEventListener("click", () => { vastType = null; keuzes = {}; vooraf.clear(); sitGezien = viaAdvies = adviesGezien = compleet = false; adviesTop = ""; codeWens = {}; huidig = 0; zetDiashow(false); teken(); });
    const gevraagd = (URLP.get("type") || "").toLowerCase();
    const typeStap = stapMet("type");
    if (gevraagd && typeStap && Object.values(typeStap.options || {}).filter(Array.isArray).flat().some((x) => x.id === gevraagd)) {
      vastType = gevraagd;
      vulVooraf();
    }
    if (!(URLP.get("kenmerk") && openKenmerk(URLP.get("kenmerk")) === "")) teken();
    if (window.EBORA_MEDIUM) window.EBORA_MEDIUM.koppel("aci", (r) => { X.voeg(r.bestendig); EIS.product = X.alle().map((m) => m.id); huidig = 0; zetProduct(r.bestendig.id); });
  }

  start();
})();
