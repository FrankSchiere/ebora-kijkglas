/* Extra talen voor alle configuratoren (Frank 26-12-2026: Frans, Spaans, Italiaans en Pools eerst). Nederlands, Engels en Duits staan in de
   configurator zelf; de andere talen zijn een woordenlijst met de Engelse tekst als sleutel (talen/<taal>.json, gemaakt door configurator_talen.py).
   Getallen en codes staan in de sleutel als #, zodat een zin met een ander getal dezelfde vertaling gebruikt. Ontbreekt een tekst, dan blijft het Engels. */
window.EBORA_TALEN = (function () {
  "use strict";
  const LIJST = { fr: "Français", es: "Español", it: "Italiano", pl: "Polski" }, VERSIE = "ab5b9d5025", BASIS = (document.currentScript && document.currentScript.src) || location.href;
  // alleen bij deze talen: aan de telefoon spreken wij Nederlands, Engels en Duits (Frank 26-12), en bij twijfel geldt de Engelse tekst
  const BIJ = {
    fr: { bel: "Au téléphone, nous parlons uniquement anglais, allemand et néerlandais.", engels: "En cas de doute, le texte anglais fait foi." },
    es: { bel: "Por teléfono solo hablamos inglés, alemán y neerlandés.", engels: "En caso de duda, prevalece el texto en inglés." },
    it: { bel: "Al telefono parliamo solo inglese, tedesco e olandese.", engels: "In caso di dubbio fa fede il testo inglese." },
    pl: { bel: "Przez telefon rozmawiamy tylko po angielsku, niemiecku i niderlandzku.", engels: "W razie wątpliwości obowiązuje tekst angielski." },
  };
  const NAAM_NL = { nl: "Nederlands", en: "Engels", de: "Duits", fr: "Frans", es: "Spaans", it: "Italiaans", pl: "Pools" };
  const woorden = {}, bezig = {}, mist = new Set(), diepte = {}, GETAL = /#|\d+(?:[.,]\d+)*/g;
  const EENHEID = /(\d)\.(\d+)(?=\s?(?:mm|cm|m|bar|barg|mbar|°C|%|V|mA|A|W|kg|l)(?![\p{L}\d]))/gu;
  const is = (t) => Object.prototype.hasOwnProperty.call(LIJST, t);
  function laad(t) {                   // altijd een geslaagde belofte: lukt het niet, dan blijft de tekst Engels
    if (!is(t) || woorden[t]) return Promise.resolve();
    return bezig[t] = bezig[t] || fetch(new URL("talen/" + t + ".json?v=" + VERSIE, BASIS)).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((w) => { woorden[t] = w; }).catch((e) => { console.warn("taal niet geladen", t, e); }).then(() => { delete bezig[t]; });
  }
  function tekst(en, t) {
    if (typeof en !== "string" || !is(t) || !woorden[t]) return en;
    const w = woorden[t][en.replace(GETAL, "#")];
    if (w === undefined) { if (/\p{L}{3}/u.test(en)) mist.add(en); return en.replace(EENHEID, "$1,$2"); }
    const l = en.match(GETAL) || []; let n = 0;
    return w.replace(/#/g, () => l[n++]).replace(EENHEID, "$1,$2");
  }
  function diep(x, t) {                // hetzelfde voor een lijst of een object met teksten
    if (typeof x === "string") return tekst(x, t);
    if (Array.isArray(x)) return x.map((y) => diep(y, t));
    if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).map((k) => [k, diep(x[k], t)]));
    return x;
  }
  // schermteksten van een configurator {nl, en, de}: een keer vertalen en bewaren
  function scherm(T, t) {
    if (T[t]) return T[t];
    if (!is(t) || !woorden[t]) return T.en || T.nl;
    const l = diepte[t] = diepte[t] || new Map(); if (!l.has(T)) l.set(T, diep(T.en, t)); return l.get(T);
  }
  // label {nl, en, de}
  const label = (o, t) => (o ? o[t] || (is(t) && o.en ? diep(o.en, t) : o.nl || o.en) || "" : "");
  // begintaal: wat in het adres staat (de pagina op ebora.nl), anders de taal van de browser, anders Engels
  function begin(gevraagd) {
    const kan = (x) => ["nl", "en", "de"].includes(x) || is(x), eigen = String(navigator.language || "").slice(0, 2).toLowerCase();
    return kan(gevraagd) ? gevraagd : kan(eigen) ? eigen : "en";
  }
  function noot(t) {                   // onderaan de pagina
    const v = document.querySelector(".voet"); if (!v) return;
    let p = document.getElementById("taal-noot");
    if (!is(t)) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("span"); p.id = "taal-noot"; v.append(p); }
    p.textContent = BIJ[t].engels + " " + BIJ[t].bel;
  }
  return { LIJST, NAAM_NL, is, laad, tekst, diep, scherm, label, begin, noot, bel: (t) => (is(t) ? BIJ[t].bel : ""), mist: () => [...mist] };
})();

/* Verbinding voor samen kijken: twee openbare MQTT-diensten tegelijk (valt er een uit, dan loopt het door). Pas verbinding na een klik;
   er gaan alleen keuzes uit de configurator overheen en er wordt niets bewaard (geen 'retain'). Iedereen kan meelezen of iets sturen:
   de configurator accepteert daarom alleen waarden die daar bestaan. Ander doorgeefpunt: ADRESSEN wijzigen. */
window.EBORA_KANAAL = function (configurator, nummer, opBericht, opStand) {
  "use strict";
  const ADRESSEN = ["wss://broker.hivemq.com:8884/mqtt", "wss://broker.emqx.io:8084/mqtt"];
  const onderwerp = "cfgkijk/v1/" + configurator + "/" + nummer, enc = new TextEncoder(), dec = new TextDecoder(), open = new Set(), gezien = new Set();
  let gestopt = false;
  const tekst = (s) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const pakket = (soort, inhoud) => { let n = inhoud.length; const l = []; do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; l.push(d); } while (n); return new Uint8Array([soort, ...l, ...inhoud]); };
  const stand = () => { if (!gestopt) opStand(open.size > 0); };
  function verbind(adres, poging) {
    if (gestopt) return;
    let ws, klok = 0, laatst = Date.now(), buffer = new Uint8Array(0), klaar = false;
    const opnieuw = () => {
      if (klaar) return;
      klaar = true; clearInterval(klok);
      if (open.delete(ws)) { poging = 0; stand(); }
      if (!gestopt) setTimeout(() => verbind(adres, poging + 1), Math.min(15000, 1000 * Math.pow(2, poging)));
    };
    try { ws = new WebSocket(adres, "mqtt"); } catch (e) { return opnieuw(); }
    ws.binaryType = "arraybuffer";
    ws.onopen = () => { if (gestopt) return ws.close(); ws.send(pakket(0x10, [...tekst("MQTT"), 4, 2, 0, 30, ...tekst("k" + Math.random().toString(36).slice(2, 14))])); };
    ws.onclose = opnieuw;
    ws.onerror = () => { try { ws.close(); } catch (e) { /* al dicht */ } opnieuw(); };
    klok = setInterval(() => { if (gestopt || Date.now() - laatst > 40000) { ws.close(); return opnieuw(); } if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 12000);
    ws.onmessage = (ev) => {
      laatst = Date.now();
      const nieuw = new Uint8Array(ev.data), alles = new Uint8Array(buffer.length + nieuw.length);
      alles.set(buffer); alles.set(nieuw, buffer.length); buffer = alles;
      for (;;) {                       // een bericht kan in stukken komen, of met meer tegelijk
        let n = 0, p = 1, f = 1, b;
        do { if (p >= buffer.length) return; b = buffer[p++]; n += (b & 127) * f; f *= 128; } while (b & 128 && p < 5);
        if (n > 8000) return ws.close();
        if (buffer.length < p + n) return;
        const soort = buffer[0], inhoud = buffer.slice(p, p + n);
        buffer = buffer.slice(p + n);
        if (soort === 0x20) { if (inhoud[1]) return ws.close(); ws.send(pakket(0x82, [0, 1, ...tekst(onderwerp), 0])); }
        else if (soort === 0x90) { if (gestopt) return ws.close(); open.add(ws); stand(); }
        else if (soort >> 4 === 3) {
          let d;
          try { d = JSON.parse(dec.decode(inhoud.slice(2 + inhoud[0] * 256 + inhoud[1]))); } catch (e) { continue; }
          if (!d || typeof d !== "object" || typeof d.u !== "string" || gezien.has(d.u)) continue;      // zelfde bericht via de andere dienst
          gezien.add(d.u);
          if (gezien.size > 500) gezien.delete(gezien.values().next().value);
          if (!gestopt) opBericht(d);
        }
      }
    };
  }
  ADRESSEN.forEach((a) => verbind(a, 0));
  return {
    stuur(d) {
      const u = Math.random().toString(36).slice(2, 12);
      gezien.add(u);
      const p = pakket(0x30, [...tekst(onderwerp), ...enc.encode(JSON.stringify(Object.assign({ u }, d)))]);
      open.forEach((ws) => { if (ws.readyState === 1) ws.send(p); });
    },
    stop() { gestopt = true; open.forEach((ws) => { try { ws.send(new Uint8Array([0xe0, 0])); ws.close(); } catch (e) { /* al dicht */ } }); },
  };
};

/* Algemene vragen voor alle configuratoren (Frank 26-12-2026). Per vraag en taal: [vraag, waarom het belangrijk is]; tip = alleen voor de
   medewerker. Over de verbinding gaat alleen de naam van de vraag. Een configurator kan een vraag vervangen door hem zelf op te nemen. */
window.EBORA_VRAGEN = {
  "vervang": {
    nl: ["Vervangt u iets wat er nu al zit? Welk merk en type?", "Dan zijn de maten en aansluitingen meteen bekend."], tip: "Vraag ook wat er niet beviel, en om een foto van het typeplaatje.",
    en: ["Are you replacing something that is already there? Which make and type?", "Then the sizes and connections are known straight away."],
    de: ["Ersetzen Sie etwas, das schon eingebaut ist? Welche Marke und welcher Typ?", "Dann sind Maße und Anschlüsse sofort bekannt."] },
  "stuks": {
    nl: ["Hoeveel stuks hebt u nodig, en hebt u er elders nog meer nodig?", "Dan kan alles in één offerte."],
    en: ["How many do you need, and do you need more elsewhere?", "Then everything can go in one quotation."],
    de: ["Wie viele Stück brauchen Sie, und brauchen Sie an anderer Stelle noch mehr?", "Dann passt alles in ein Angebot."] },
  "wanneer": {
    nl: ["Wanneer hebt u het nodig?", "Zo weten we of de levertijd past."],
    en: ["When do you need it?", "That way we know whether the delivery time is suitable."],
    de: ["Wann brauchen Sie es?", "So wissen wir, ob die Lieferzeit passt."] },
  "mail": {
    nl: ["Naar welk mailadres mag de offerte?", "Dan sturen we hem meteen naar de juiste persoon."],
    en: ["To which email address can we send the quotation?", "Then we can send it straight to the right person."],
    de: ["An welche E-Mail-Adresse dürfen wir das Angebot senden?", "Dann schicken wir es gleich an die richtige Person."] },

  /* verder in gesprek als de configuratie klaar is (Frank 26-12): andere productgroepen en projecten; keuze per branche in app.js */
  "v-storing": {
    nl: ["Is er iets in uw installatie dat vaak storing geeft of vaak wordt vervangen?", "Dan kijken we of er een oplossing is die langer meegaat."], tip: "Vraag door: wat gaat er stuk, hoe vaak, en wat kost de stilstand?",
    en: ["Is there anything in your installation that often fails or is often replaced?", "Then we can see whether there is a solution that lasts longer."],
    de: ["Gibt es in Ihrer Anlage etwas, das oft ausfällt oder oft ersetzt wird?", "Dann prüfen wir, ob es eine Lösung gibt, die länger hält."] },
  "v-project": {
    nl: ["Staan er binnenkort nog projecten of uitbreidingen op de planning?", "Dan kunnen we op tijd meedenken over de materialen."], tip: "Vraag ook wat het is, wanneer het start en wie erover beslist. Spreek meteen af wanneer u terugbelt.",
    en: ["Do you have any projects or extensions planned in the near future?", "Then we can think along about the materials in good time."],
    de: ["Sind demnächst weitere Projekte oder Erweiterungen geplant?", "Dann können wir rechtzeitig bei den Materialien mitdenken."] },
  "v-afsluiter": {
    nl: ["Moeten er ook afsluiters automatisch open of dicht?", "Met een elektrische of pneumatische aandrijving hoeft niemand erheen om te bedienen."], tip: "Kogelkranen, vlinderkleppen en regelkleppen met aandrijving, bijvoorbeeld van Bürkert, Georg Fischer, ARI of J+J.",
    en: ["Do any valves also need to open or close automatically?", "With an electric or pneumatic actuator, nobody has to go there to operate them."],
    de: ["Sollen auch Armaturen automatisch öffnen oder schließen?", "Mit einem elektrischen oder pneumatischen Antrieb muss niemand zur Bedienung hingehen."] },
  "v-flow": {
    nl: ["Wilt u ook weten hoeveel er door de leiding stroomt?", "Dan ziet u meteen of de doorstroming afneemt of wegvalt."], tip: "Flowmeters van Bürkert, FIP FLS of IFM.",
    en: ["Would you also like to know how much flows through the pipe?", "Then you see straight away if the flow drops or stops."],
    de: ["Möchten Sie auch wissen, wie viel durch die Leitung fließt?", "Dann sehen Sie sofort, ob der Durchfluss abnimmt oder ausfällt."] },
  "v-druktemp": {
    nl: ["Meet u bij deze installatie ook de druk of de temperatuur?", "Die meters kunnen we in dezelfde levering meenemen."], tip: "Manometers, thermometers en sensoren van WIKA, IFM of Hengesbach.",
    en: ["Do you also measure pressure or temperature in this installation?", "We can include those instruments in the same delivery."],
    de: ["Messen Sie bei dieser Anlage auch Druck oder Temperatur?", "Diese Messgeräte können wir in derselben Lieferung mitschicken."] },
  "v-leiding": {
    nl: ["Moet er ook leidingwerk of een afsluiter worden vervangen of aangelegd?", "Dan stemmen we het materiaal af op uw product."], tip: "Kunststof leidingsystemen van Georg Fischer, FIP, Akatherm of FRANK.",
    en: ["Does any pipework or a valve also need to be replaced or installed?", "Then we match the material to your product."],
    de: ["Müssen auch Rohrleitungen oder eine Armatur ersetzt oder installiert werden?", "Dann stimmen wir das Material auf Ihr Produkt ab."] },
  "v-kijkglas": {
    nl: ["Wilt u ook in de tank of leiding kunnen kijken?", "Met een kijkglas ziet u schuim, kleur en vervuiling zonder iets te openen."], tip: "Kijkglazen van ACI, ook met verlichting. Er is een aparte kijkglas-configurator.",
    en: ["Would you also like to be able to look inside the tank or pipe?", "With a sight glass you can see foam, colour and contamination without opening anything."],
    de: ["Möchten Sie auch in den Behälter oder die Leitung hineinsehen können?", "Mit einem Schauglas sehen Sie Schaum, Farbe und Verschmutzung, ohne etwas zu öffnen."] },
  "v-stoom": {
    nl: ["Gebruikt u ook stoom of heet water in uw proces?", "Daar horen vaak condenspotten, afsluiters en regelkleppen bij die slijten."], tip: "ARI-Armaturen en Spirax Sarco. Vraag wanneer de condenspotten voor het laatst zijn nagekeken.",
    en: ["Do you also use steam or hot water in your process?", "That often involves steam traps, valves and control valves, which wear over time."],
    de: ["Verwenden Sie in Ihrem Prozess auch Dampf oder Heißwasser?", "Dazu gehören oft Kondensatableiter, Absperr- und Regelventile, die verschleißen."] },
  "v-perslucht": {
    nl: ["Gebruikt u ook perslucht, bijvoorbeeld voor cilinders of ventielen?", "Ook daarvoor kunt u bij ons terecht."], tip: "Festo, Norgren en Camozzi: cilinders, ventielen, luchtverzorging en koppelingen.",
    en: ["Do you also use compressed air, for example for cylinders or valves?", "We can supply that as well."],
    de: ["Verwenden Sie auch Druckluft, zum Beispiel für Zylinder oder Ventile?", "Auch dafür sind wir Ihr Ansprechpartner."] },
  "v-veilig": {
    nl: ["Moet er bij de tank of leiding ook een beveiliging tegen te hoge druk komen of worden vervangen?", "Een veiligheidsventiel moet passen bij de druk en het product."], tip: "Veiligheidsventielen van Goetze en ARI. Vraag naar de insteldruk en het product.",
    en: ["Does the tank or pipe also need new or replacement protection against excess pressure?", "A safety valve must match the pressure and the product."],
    de: ["Braucht der Behälter oder die Leitung auch einen neuen Schutz gegen zu hohen Druck?", "Ein Sicherheitsventil muss zum Druck und zum Produkt passen."] },
  "v-filter": {
    nl: ["Zitten er filters in uw installatie die op tijd schoon of vervangen moeten worden?", "Een verschildrukmeter laat zien wanneer een filter vol raakt."], tip: "Verschildrukmeters van Mid-West Instrument. Er is een aparte Mid-West-configurator.",
    en: ["Are there filters in your installation that need to be cleaned or replaced in time?", "A differential pressure gauge shows when a filter is getting clogged."],
    de: ["Gibt es in Ihrer Anlage Filter, die rechtzeitig gereinigt oder ersetzt werden müssen?", "Ein Differenzdruckmanometer zeigt, wann ein Filter verschmutzt ist."] },
  "v-slangafsluiter": {
    nl: ["Gaat er ook korrelig, schurend of dik product door uw leidingen?", "Een slangafsluiter heeft een vrije doorgang en raakt daardoor minder snel verstopt."], tip: "Slangafsluiters van AKO.",
    en: ["Does granular, abrasive or thick product also pass through your pipes?", "A pinch valve has a full bore and is therefore less likely to clog."],
    de: ["Fließt auch körniges, scheuerndes oder dickes Produkt durch Ihre Leitungen?", "Ein Quetschventil hat freien Durchgang und verstopft deshalb nicht so schnell."] },
  "v-slang": {
    nl: ["Gebruikt u ook slangen of koppelingen voor het laden, lossen of tanken?", "Die slijten door gebruik en zijn eenvoudig mee te leveren."], tip: "Slangen en koppelingen van ELAFLEX.",
    en: ["Do you also use hoses or couplings for loading, unloading or refuelling?", "They wear with use and are easy to include."],
    de: ["Verwenden Sie auch Schläuche oder Kupplungen zum Laden, Entladen oder Tanken?", "Sie verschleißen im Gebrauch und lassen sich einfach mitliefern."] },
  "v-analyse": {
    nl: ["Meet u ook de pH of de geleidbaarheid van het water of product?", "Zo houdt u naast de hoeveelheid ook de kwaliteit in de gaten."], tip: "Analysesensoren van Bürkert.",
    en: ["Do you also measure the pH or conductivity of the water or product?", "That way you monitor quality as well as quantity."],
    de: ["Messen Sie auch den pH-Wert oder die Leitfähigkeit des Wassers oder Produkts?", "So behalten Sie neben der Menge auch die Qualität im Blick."] },
  "v-niveau": {
    nl: ["Wilt u ook weten hoe vol de tank is, of een signaal bij vol of leeg?", "Dan hoeft u niet meer te gaan kijken en loopt de tank niet over of droog."], tip: "Niveaumeters en niveauschakelaars van Dinel. Er is een aparte Dinel-configurator.",
    en: ["Would you also like to know how full the tank is, or get a signal when full or empty?", "Then you no longer need to go and look, and the tank will not overflow or run dry."],
    de: ["Möchten Sie auch wissen, wie voll der Behälter ist, oder ein Signal bei voll oder leer?", "Dann müssen Sie nicht mehr nachsehen, und der Behälter läuft nicht über oder leer."] },
  "v-filterdeel": {
    nl: ["Moeten de filters of filterelementen zelf ook worden vervangen?", "Dan komen de meter en de filters in één levering."], tip: "Vraag naar merk, type en hoe vaak ze worden vervangen.",
    en: ["Do the filters or filter elements themselves also need replacing?", "Then the gauge and the filters arrive in one delivery."],
    de: ["Müssen die Filter oder Filterelemente selbst auch ersetzt werden?", "Dann kommen das Messgerät und die Filter in einer Lieferung."] },
};

/* Wat Dinel al had, nu gedeeld voor de andere configuratoren (Frank 26-12-2026: "Alle 4"): advies met uitleg, medium zoeken, referentie en
   bestelcode invullen. Gebruik: const X = window.EBORA_EXTRA({ taal: () => taal, prefix: "KG", tabel, codePh, open(tekst) -> "" of foutmelding }).
   - X.media(data): lijst uit data/media.json (media_bestendig.py); X.zoekvak(nu, kies), X.medium(id), X.oordeel(id, materiaal) 0/1/2
   - X.schrijver() / X.lezer(code): bits van de referentie, in de vaste volgorde van de tabel (configurator_kenmerk.py)
   - X.advies(doos, lijst): [{titel, oms, foto, meta, plus, min, voorwaarden, achter, kies}], beste eerst; achter = X.achter(x, eerste): redenen waarom hij niet bovenaan staat
   - X.codeVak(), X.kenmerkRegel(code) */
window.EBORA_EXTRA = function (o) {
  "use strict";
  const TL = window.EBORA_TALEN, taal = o.taal;
  const TEKST = {
    nl: { zoek: "Zoek uw product, bijvoorbeeld melk of diesel", zoekLeeg: "Niet gevonden. Kies wat er het meest op lijkt, of mail ons.", anders: "Ander product kiezen", goed: "Goed bestand tegen {m}", mits: "Onder voorwaarden bij {m}", niet: "Niet geschikt voor {m}",
      bron: "Of een materiaal tegen uw product kan, is een indicatie van Ebora. Laat het bij agressieve producten altijd toetsen.", voedsel: "Bij voeding is voor de afdichting een voedselverklaring nodig. Vermeld dit in uw aanvraag.", onsAdvies: "Ons advies", waarom: "Waarom deze?", min: "Nadelen",
vast: "Met uw antwoorden is hier geen keuze mogelijk. Wijzig uw situatie, of mail ons. Wij denken graag mee.",       eerstVraag: "Voor een goed advies willen wij dit nog weten.", gelijkVraag: "Er passen nog {n} even goed. Met één antwoord maken wij het advies scherper.", maaktNiet: "Adviseer mij",
      gelijken: "Deze {n} zijn voor uw situatie even geschikt. Bekijk de verschillen en kies wat u het beste uitkomt.",
      achter: "Waarom niet bovenaan?", duurder: "Duurder: {d} meer", goedkoper: "Wel {d} goedkoper", gelijk: "Vrijwel gelijkwaardig aan ons advies",
      voorwaarden: "Alleen onder deze voorwaarden", rest: "Andere mogelijkheden, in onze volgorde van voorkeur", kies: "Kies {s}", wijzig: "Situatie wijzigen", codeVraag: "Hebt u al een bestelcode of referentie?", codeKnop: "Openen", codeFout: "Deze code herkennen wij niet. Controleer de code.",
      codeDeel: "Nog niet compleet: kies wat er ontbreekt.", kenmerk: "Referentie", uitleg: "Bewaar deze referentie om later met deze keuzes verder te gaan.", kopieer: "Kopieer referentie", gekopieerd: "Gekopieerd", product: "Product", fout: "Deze referentie klopt niet. Controleer de letters en cijfers; de O, 0, I en 1 komen er niet in voor.",
      oud: "Deze referentie bevat een keuze die niet meer leverbaar is. De rest is overgenomen." },
    en: { zoek: "Search your product, for example milk or diesel", zoekLeeg: "Not found. Choose the closest match, or mail us.", anders: "Choose another product", goed: "Resists {m} well", mits: "Conditional with {m}", niet: "Not suitable for {m}",
      bron: "Whether a material can withstand your product is an indication by Ebora. With aggressive products, always have it checked.", voedsel: "For food, the seal needs a declaration for food contact. Mention this in your request.", onsAdvies: "Our advice", waarom: "Why this one?", min: "Disadvantages",
vast: "Your answers leave no option here. Change your situation, or mail us. We are happy to help.",       eerstVraag: "To advise you well, we would like to know this.", gelijkVraag: "{n} are still equally suitable. One answer lets us sharpen our advice.", maaktNiet: "Advise me",
      gelijken: "These {n} are equally suitable for your situation. Look at the differences and choose what suits you best.",
      achter: "Why not at the top?", duurder: "More expensive: {d} more", goedkoper: "But {d} cheaper", gelijk: "Practically equal to our advice",
      voorwaarden: "Only under these conditions", rest: "Other options, in our order of preference", kies: "Choose {s}", wijzig: "Change situation", codeVraag: "Do you already have an order code or reference?", codeKnop: "Open", codeFout: "We do not recognise this code. Please check it.",
      codeDeel: "Not complete yet: choose what is missing.", kenmerk: "Reference", uitleg: "Keep this reference to continue with these choices later.", kopieer: "Copy reference", gekopieerd: "Copied", product: "Product", fout: "This reference is not correct. Check the letters and digits; O, 0, I and 1 are never used.",
      oud: "This reference contains a choice that is no longer available. The rest has been restored." },
    de: { zoek: "Suchen Sie Ihr Produkt, zum Beispiel Milch oder Diesel", zoekLeeg: "Nicht gefunden. Wählen Sie das ähnlichste Produkt oder mailen Sie uns.", anders: "Anderes Produkt wählen", goed: "Gut beständig gegen {m}", mits: "Bedingt geeignet für {m}", niet: "Nicht geeignet für {m}",
      bron: "Ob ein Werkstoff Ihrem Produkt standhält, ist ein Richtwert von Ebora. Bei aggressiven Produkten bitte immer prüfen lassen.", voedsel: "Bei Lebensmitteln braucht die Dichtung eine Konformitätserklärung. Bitte in der Anfrage angeben.", onsAdvies: "Unsere Empfehlung", waarom: "Warum diese?", min: "Nachteile",
vast: "Mit Ihren Antworten ist hier keine Auswahl möglich. Ändern Sie Ihre Situation oder mailen Sie uns. Wir helfen gern.",       eerstVraag: "Für eine gute Empfehlung möchten wir das noch wissen.", gelijkVraag: "Noch {n} passen gleich gut. Mit einer Antwort wird unsere Empfehlung genauer.", maaktNiet: "Beraten Sie mich",
      gelijken: "Diese {n} sind für Ihre Situation gleich gut geeignet. Vergleichen Sie die Unterschiede und wählen Sie, was Ihnen am besten passt.",
      achter: "Warum nicht ganz oben?", duurder: "Teurer: {d} mehr", goedkoper: "Aber {d} günstiger", gelijk: "Nahezu gleichwertig mit unserer Empfehlung",
      voorwaarden: "Nur unter diesen Bedingungen", rest: "Weitere Möglichkeiten, in unserer Reihenfolge", kies: "{s} wählen", wijzig: "Situation ändern", codeVraag: "Haben Sie schon einen Bestellcode oder eine Referenz?", codeKnop: "Öffnen", codeFout: "Diesen Code erkennen wir nicht. Bitte prüfen Sie ihn.",
      codeDeel: "Noch nicht vollständig: Bitte wählen Sie, was fehlt.", kenmerk: "Referenz", uitleg: "Bewahren Sie diese Referenz auf, um später mit dieser Auswahl weiterzumachen.", kopieer: "Referenz kopieren", gekopieerd: "Kopiert", product: "Produkt", fout: "Diese Referenz stimmt nicht. Prüfen Sie Buchstaben und Ziffern; O, 0, I und 1 kommen nicht vor.",
      oud: "Diese Referenz enthält eine Auswahl, die nicht mehr lieferbar ist. Der Rest wurde übernommen." },
  };
  const t = (k, v) => { let x = (TL ? TL.scherm(TEKST, taal()) : TEKST[taal()] || TEKST.nl)[k]; Object.keys(v || {}).forEach((n) => { x = x.replace("{" + n + "}", v[n]); }); return x; };
  const lab = (x) => (TL ? TL.label(x, taal()) : (x && (x[taal()] || x.nl)) || "");
  const el = (tag, cls, tekst) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tekst != null) e.textContent = tekst; return e; };
  const knop = (cls, x, doe) => { const b = el("button", cls, x); b.type = "button"; b.onclick = doe; return b; };

  // ── medium ──
  let lijst = [], klasse = {}, term = "";
  const medium = (id) => lijst.find((m) => m.id === id) || null;
  const naam = (id) => { const m = medium(id); return m ? lab(m.naam) : ""; };
  const inZin = (id) => { const n = naam(id); return taal() === "de" || /^[A-Z][a-z]*[A-Z]/.test(n) ? n : n.charAt(0).toLowerCase() + n.slice(1); };
  const oordeel = (id, mat) => { const m = medium(id), k = m && klasse[m.klasse]; return k && k[mat] != null ? k[mat] : null; };
  const kaal = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");
  function zoekvak(nu, kies) {         // gekozen: naam met 'ander product'; anders zoeken in alle geladen talen
    const doos = el("div", "medium-vak");
    if (nu && medium(nu)) { doos.append(el("span", "medium-gekozen", naam(nu)), knop("link-knop", t("anders"), () => kies(null))); return doos; }
    const i = el("input", "form-invoer"), uit = el("div", "bereik-suggesties"); i.type = "search"; i.placeholder = t("zoek"); i.setAttribute("aria-label", t("zoek")); i.value = term;
    const teken = () => {
      term = i.value; uit.textContent = ""; const q = kaal(term.trim()); if (!q) return;
      const talen = ["nl", "en", "de"].concat(TL ? Object.keys(TL.LIJST) : []), s = q.length > 4 ? q.slice(0, -1) : q;
      const l = lijst.filter((m) => talen.some((c) => kaal(TL ? TL.label(m.naam, c) : m.naam[c]).includes(s)));
      l.slice(0, 10).forEach((m) => uit.append(knop("", lab(m.naam), () => { term = ""; kies(m.id); })));
      if (!l.length) uit.append(el("p", "prijs-noot", t("zoekLeeg")));
    };
    i.oninput = teken; doos.append(i, uit); teken(); return doos;
  }

  // ── referentie: zelfde tekens en controle als bij Dinel, zonder O, 0, I en 1 ──
  const KM = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const controle = (x) => { let s = 7; for (const c of o.prefix + x) s = (s * 33 + c.charCodeAt(0)) % 1021; return KM[s >> 5] + KM[s & 31]; };
  function schrijver() {
    let b = "001";                     // versie 1
    const zet = (n, l) => { b += n.toString(2).padStart(l, "0"); };
    return {
      zet,
      uit(naam, w) { const l = o.tabel.lijst[naam] || [], n = w == null ? -1 : l.indexOf(w); zet(n < 0 ? 0 : 1, 1); if (n >= 0) zet(n, o.tabel.bits[naam.split(":")[0]]); return w == null || n >= 0; },
      klaar() { while (b.length % 5) b += "0"; let x = ""; for (let n = 0; n < b.length; n += 5) x += KM[parseInt(b.slice(n, n + 5), 2)]; return o.prefix + "-" + (x + controle(x)).match(/.{1,4}/g).join("-"); },
    };
  }
  const lijkt = (x) => new RegExp("^\\s*" + o.prefix + "[-\\s]?[2-9A-Z]", "i").test(x);
  function lezer(code) {               // null als het niet klopt
    const x = String(code).toUpperCase().replace(/[^0-9A-Z]/g, "").replace(new RegExp("^" + o.prefix), ""), rest = x.slice(0, -2);
    if (x.length < 4 || [...x].some((c) => !KM.includes(c)) || controle(rest) !== x.slice(-2)) return null;
    const b = [...rest].map((c) => KM.indexOf(c).toString(2).padStart(5, "0")).join(""); let p = 0;
    const lees = (l) => { const v = b.slice(p, p + l); p += l; if (v.length < l) throw new Error("te kort"); return parseInt(v, 2); };
    if (lees(3) !== 1) return null;
    return { lees, uit(naam) { if (!lees(1)) return undefined; const n = lees(o.tabel.bits[naam.split(":")[0]]); const w = (o.tabel.lijst[naam] || [])[n]; if (w === undefined) throw new Error("onbekend"); return w; } };
  }
  function kenmerkRegel(code) {
    const p = el("p", "kenmerk-regel prijs-noot"), c = el("strong", "kenmerk-code", code);
    const k = knop("link-knop", t("kopieer"), async () => { try { await navigator.clipboard.writeText(code); k.textContent = t("gekopieerd"); } catch (e) { const s = getSelection(), g = document.createRange(); g.selectNodeContents(c); s.removeAllRanges(); s.addRange(g); } });
    p.append(t("kenmerk") + ": ", c, " ", k, el("span", "klein", t("uitleg"))); return p;
  }
  function codeVak() {
    const f = el("form", "code-vak"), l = el("label", null, t("codeVraag")), rij = el("div", "code-rij"), i = el("input", "form-invoer"), b = el("button", "knop-verder", t("codeKnop")), uit = el("p", "code-uit");
    i.type = "text"; i.id = l.htmlFor = "code-invoer"; i.placeholder = o.codePh; i.autocomplete = "off"; i.spellcheck = false; b.type = "submit"; uit.setAttribute("role", "alert");
    f.onsubmit = (ev) => { ev.preventDefault(); uit.textContent = ""; if (!i.value.trim()) return i.focus(); uit.textContent = o.open(i.value) || ""; };
    rij.append(i, b); f.append(l, rij, uit); return f;
  }

  // ── advies ──
  const regels = (cls, teken, l) => l.map((x) => { const r = el("span", "keus-regel keus-" + cls); r.append(el("span", "keus-teken", teken), el("span", null, x)); return r; });
  const vwBlok = (l) => { if (!l.length) return []; const v = el("div", "keus-voorwaarden"); v.append(el("span", "keus-kop", t("voorwaarden") + ":"), ...regels("min", "!", l)); return [v]; };
  const beeld = (x, cls) => { const m = el("div", cls), i = el("img"); i.src = x.foto; i.alt = ""; i.loading = "lazy"; m.append(i); return m; };
  // waarom staat dit niet bovenaan (Frank 26-12)? deel = [[sleutel, strafpunten, reden]]: dezelfde punten die de volgorde bepalen
  const som = (deel) => deel.reduce((n, d) => n + d[1], 0);
  function achter(x, top) {            // de zwaarste redenen eerst, hoogstens drie
    const l = x.deel.map(([k, v, tekst]) => [v - (top.deel.find((d) => d[0] === k) || [0, 0])[1], tekst]).filter((d) => d[0] > 0.0005 && d[1]).sort((a, b) => b[0] - a[0]).slice(0, 3).map((d) => d[1]);
    return l.length ? l : [t("gelijk")];
  }
  const evenGoed = (x, top) => som(x.deel) - som(top.deel) < 0.0005;      // geen onderscheid in techniek of prijs: dan adviseren wij ze allemaal
  const achterBlok = (l) => { if (!l || !l.length) return []; const v = el("div", "keus-achter"); v.append(el("strong", null, t("achter")), " " + l.join(". ") + "."); return [v]; };
  // Welke open vraag maakt het beste onderscheid tussen de gelijk geeindigde producten (Frank 26-12)? kandidaten = [[sleutel, [antwoorden]]],
  // tel(sleutel, antwoord) = hoeveel er dan nog gelijk staan, 0 = geen van deze. Geeft { k, opties } of null als geen enkele vraag helpt
  function verschilVraag(n, kandidaten, tel) {
    let beste = null;
    kandidaten.forEach(([k, l]) => {
      const u = l.map((w) => tel(k, w)), telt = u.filter((x) => x > 0); if (!telt.length || Math.min(...telt) >= n) return;
      const gem = telt.reduce((a, b) => a + b, 0) / telt.length; if (!beste || gem < beste.gem - 0.001) beste = { k, gem, opties: l, over: u };
    });
    return beste;
  }
  function vast(doos, terug) {         // alles in deze stap is geblokkeerd: nooit een dood spoor laten staan
    const k = [...doos.querySelectorAll(".kaart")]; if (!k.length || k.some((x) => !x.disabled && !x.classList.contains("geblokkeerd"))) return;
    const p = el("p", "let-op", t("vast") + " "); p.append(knop("link-knop", t("wijzig"), terug)); doos.prepend(p);
  }
  function advies(doos, l, vraag) {     // vraag: element met de vraag die het verschil maakt, of met .eerst = een onmisbaar gegeven dat nog ontbreekt
    const top = l.filter((x, n) => !n || x.top).length;                    // meer dan een: gelijke stand
    if (vraag) { const v = el("div", "keus-vraag"); v.append(el("p", "keus-gelijk", vraag.eerst ? t("eerstVraag") : t("gelijkVraag", { n: top })), vraag); doos.append(v); } else if (top > 1) doos.append(el("p", "keus-gelijk", t("gelijken", { n: top })));
    l.forEach((x, nr) => {
      const n = nr < top ? 0 : nr; if (nr === top) doos.append(el("div", "groep", t("rest")));
      const k = el("div", "keus-kaart" + (n ? "" : " keus-top")), kop = el("div", "keus-hoofd"), d = el("div", "keus-tekst");
      if (x.foto) kop.append(beeld(x, "keus-foto"));
      if (!n) d.append(el("span", "keus-label", t("onsAdvies")));
      d.append(el("h3", null, (n ? n + 1 + ". " : "") + x.titel)); if (x.oms) d.append(el("p", "oms", x.oms)); if (x.meta) d.append(el("p", "model-meta", x.meta));
      kop.append(d); k.append(kop);
      const kol = el("div", "keus-kolommen"), a = el("div"), b = el("div");
      if (!n) { a.append(el("h4", null, t("waarom"))); if (x.min.length) b.append(el("h4", null, t("min"))); }
      a.append(...regels("plus", n ? "+" : "✓", x.plus.slice(0, n ? 2 : 6))); b.append(...regels("min", "−", x.min.slice(0, n ? 2 : 6)));
      kol.append(a, b); k.append(...(n ? achterBlok(x.achter) : []), kol, ...vwBlok(x.voorwaarden), knop(n ? "keus-kies" : "knop-verder", t("kies", { s: x.kort || x.titel }), x.kies));
      doos.append(k);
    });
  }
  return { t, lijst: (n) => o.tabel.lijst[n] || [], tabel(d) { if (d && d.lijst) o.tabel = d; }, media(d) { lijst = d.media || []; klasse = d.klasse || {}; }, voeg(m) { lijst = lijst.filter((x) => x.id !== m.id).concat([m]); klasse[m.klasse] = m.materialen; }, alle: () => lijst, medium, naam, inZin, oordeel, zoekvak, schrijver, lezer, lijkt, kenmerkRegel, codeVak, advies, som, achter, evenGoed, verschilVraag, vast, knop };
};

/* Technische eindcontrole in alle configuratoren (Frank 26-12-2026: "nog een keer controleren of alles klopt en technisch klopt").
   const C = EBORA_CONTROLE({ taal }); de configurator levert een lijst punten, opnieuw uitgerekend uit de gekozen uitvoering en de antwoorden:
   C.punt(soort, sleutel, waarden, ga, vraag)   soort: "ok" | "let" (nakijken) | "fout" (klopt niet); ga = functie naar het scherm waar het te wijzigen is;
                                         vraag = functie die de vraag met antwoordknoppen maakt: die opent hier, zodat de klant op het eindscherm blijft; punt.open = true: staat meteen open
   C.kaart(lijst)      blok voor het laatste scherm          C.regels(lijst)  dezelfde uitkomst als regels voor de aanvraag en de offerte */
window.EBORA_CONTROLE = function (o) {
  "use strict";
  const TL = window.EBORA_TALEN;
  const TEKST = {
    nl: { titel: "Technische controle", allesOk: "Wij hebben al uw keuzes nagelopen: alles klopt.", nakijken: "Uw keuzes passen bij elkaar. Punten om nog na te kijken: {n}.", foutKop: "Dit klopt nog niet. Punten om aan te passen: {n}.", noot: "Dit is een automatische controle. Bij uw aanvraag kijken wij alles zelf nog na.", wijzig: "Aanpassen", goed: "Wat klopt ({n})",
      veranderd: "Door deze wijziging is dit vervallen of aangepast: {x}. De rest van uw keuzes blijft staan.", past_niet: "{x} past niet bij uw nieuwe antwoorden. Kies hieronder een ander. Uw overige keuzes houden wij vast.", ander_advies: "{x} past nog, maar bij uw nieuwe antwoorden raden wij {b} aan. U ziet dat bij ons advies.",
      combi: "Alle onderdelen passen bij elkaar", combiFout: "{x} past niet bij de andere keuzes", openStap: "Nog niet gekozen: {x}",
      vacMax: "Onderdruk {a} is te veel: toegestaan tot {b}. Kies een spiraal of ring", tempLaag: "Temperatuur: {a} is te koud, deze uitvoering kan vanaf {b}", trekMet: "Met trekstangen: moeren borgen en de grootste uitrekking niet overschrijden", trekNiet: "Vaste punten aanwezig: trekstangen zijn niet nodig", trekVast: "Zonder trekstangen moet de leiding aan beide kanten vast zitten", taIsoleert: "Witte PTFE is isolerend: voor brandbare media in een Ex-zone de geleidende uitvoering kiezen", isoleert: "{x} is elektrisch isolerend: niet voor brandbare media in een Ex-zone", toelating: "Spiraal, ring of bekleding in drinkwater: wij vragen na of de toelating dan nog geldt", ped: "Gasvormig product: de indeling volgens de Drukapparatenrichtlijn 2014/68/EU moet worden nagekeken", druk: "Druk: {a}, deze uitvoering mag tot {b}", drukFout: "Druk: u hebt {a} nodig, maar deze uitvoering mag tot {b}", drukOpen: "De hoogste druk is niet bekend. Deze uitvoering mag tot {b}", wisserDruk: "Met een wisser mag er minder druk op het glas. Wij kijken na of deze druk kan", afdLaag: "Afdichting: de standaard afdichting mag hier tot {b}. Voor {a} is een sterkere nodig; die nemen wij mee in de offerte", afdVraag: "Afdichting: controleren of de standaard afdichting tegen {m} kan bij {a}. Wij kijken dit na", drukLoos: "Druk: deze sensor is alleen voor een open tank of een tank zonder druk", drukGeen: "Druk: er staat geen druk op de tank", drukNavraag: "Druk: Dinel noemt geen grens voor deze uitvoering. Wij vragen dit na ({a})", exDruk: "ATEX: in zone 0 mag er bij veel sensoren geen overdruk zijn. Geef de zone door bij uw aanvraag", drukVraag: "Vermeld de hoogste druk in de tank bij uw aanvraag",
      temp: "Temperatuur: {a} is geen probleem", tempFout: "Temperatuur: u hebt {a} nodig, maar deze uitvoering mag tot {b}", tempOpen: "De hoogste temperatuur is niet bekend. Deze uitvoering mag tot {b}", tempKoel: "Het product is warmer dan de meter mag worden ({b}). Het moet afkoelen in de leiding naar de meter",
      product: "Materialen zijn bestand tegen {m}", productMits: "{x} is alleen onder voorwaarden bestand tegen {m}", productFout: "{x} is niet bestand tegen {m}", productOpen: "Het product is niet bekend, dus de materialen zijn niet getoetst", glas: "Dit product kan het glas aantasten. Neem een bescherming van {x} erbij",
      vacuum: "Geschikt voor vacuüm", vacuumFout: "Niet geschikt voor vacuüm", vacuumOpen: "Het is niet bekend of er vacuüm kan ontstaan", vacuumLet: "Er kan vacuüm ontstaan. Wij kijken na of deze uitvoering daartegen kan",
      maat: "Maat: {a} past bij uw vraag", maatFout: "Maat: {a} past niet bij uw vraag ({b})", aansluit: "Aansluiting: {a}", aansluitFout: "Aansluiting: u vroeg {b}, maar gekozen is {a}",
      signaal: "Signaal: {a}", signaalFout: "Signaal: u vroeg {b}, maar gekozen is {a}", ex: "Geschikt voor de ATEX-zone", exFout: "Niet geschikt voor de ATEX-zone", exOpen: "Het is niet bekend of de meter in een ATEX-zone komt",
      bereik: "Meetbereik: {a} past bij {b}", bereikKlein: "Meetbereik: {a} is te klein voor {b}", bereikGroot: "Meetbereik: {a} is erg ruim voor {b}. Dat leest minder nauwkeurig af", bereikOpen: "Het meetbereik is nog niet gekozen", eis: "Bijzondere eis zit erin: {x}", eisFout: "Deze eis zit er nog niet in: {x}", prijsOpen: "Deze combinatie staat niet in de prijslijst. Wij kijken na of hij leverbaar is",
      montage: "De montageplek past bij deze sensor", montageFout: "De montageplek past niet bij deze sensor", lengte: "Lengte en bereik passen bij uw tank", lengteKrap: "Lengte of bereik is korter dan de grootste hoogte die u koos ({b}). Controleer de echte hoogte van de tank", lengteFout: "De sensor is te kort voor uw tank ({b})", hoogteOpen: "De hoogte van de tank is niet bekend, dus de lengte is niet getoetst" },
    en: { titel: "Technical check", allesOk: "We have gone through all your choices: everything is correct.", nakijken: "Your choices match. Points still to be checked: {n}.", foutKop: "This is not correct yet. Points to change: {n}.", noot: "This is an automatic check. We check everything ourselves when we receive your request.", wijzig: "Change", goed: "What is correct ({n})",
      veranderd: "This change removed or adjusted: {x}. Your other choices stay as they are.", past_niet: "{x} does not match your new answers. Please choose another one below. We keep your other choices.", ander_advies: "{x} still fits, but with your new answers we recommend {b}. You can see it in our recommendation.",
      combi: "All parts match", combiFout: "{x} does not match the other choices", openStap: "Not chosen yet: {x}",
      vacMax: "Vacuum of {a} is too much: allowed up to {b}. Choose a spiral or ring", tempLaag: "Temperature: {a} is too cold, this version is suitable from {b}", trekMet: "With tie rods: lock the nuts and do not exceed the maximum elongation", trekNiet: "Fixed points are present: tie rods are not needed", trekVast: "Without tie rods the pipe must be fixed on both sides", taIsoleert: "White PTFE is insulating: for flammable media in an Ex zone choose the conductive version", isoleert: "{x} is electrically insulating: not for flammable media in an Ex zone", toelating: "Spiral, ring or lining in drinking water: we will check whether the approval still applies", ped: "Gaseous product: the classification under the Pressure Equipment Directive 2014/68/EU has to be checked", druk: "Pressure: {a}, this version is suitable up to {b}", drukFout: "Pressure: you need {a}, but this version is suitable up to {b}", drukOpen: "The highest pressure is not known. This version is suitable up to {b}", wisserDruk: "With a wiper the glass withstands less pressure. We will check whether this pressure is possible", afdLaag: "Seal: the standard seal is suitable up to {b} here. For {a} a stronger one is needed; we will include it in the quotation", afdVraag: "Seal: check whether the standard seal withstands {m} at {a}. We will check this", drukLoos: "Pressure: this sensor is only for an open tank or a tank without pressure", drukGeen: "Pressure: there is no pressure in the tank", drukNavraag: "Pressure: Dinel does not state a limit for this version. We will check this ({a})", exDruk: "ATEX: in zone 0 many sensors do not allow overpressure. Please state the zone in your request", drukVraag: "Please state the highest pressure in the tank in your request",
      temp: "Temperature: {a} is no problem", tempFout: "Temperature: you need {a}, but this version is suitable up to {b}", tempOpen: "The highest temperature is not known. This version is suitable up to {b}", tempKoel: "The product is hotter than the gauge may become ({b}). It has to cool down in the line to the gauge",
      product: "Materials withstand {m}", productMits: "{x} withstands {m} only under conditions", productFout: "{x} does not withstand {m}", productOpen: "The product is not known, so the materials have not been checked", glas: "This product can attack the glass. Please add {x} protection",
      vacuum: "Suitable for vacuum", vacuumFout: "Not suitable for vacuum", vacuumOpen: "It is not known whether a vacuum can occur", vacuumLet: "A vacuum can occur. We will check whether this version can withstand it",
      maat: "Size: {a} matches your request", maatFout: "Size: {a} does not match your request ({b})", aansluit: "Connection: {a}", aansluitFout: "Connection: you asked for {b}, but {a} was chosen",
      signaal: "Signal: {a}", signaalFout: "Signal: you asked for {b}, but {a} was chosen", ex: "Suitable for the ATEX zone", exFout: "Not suitable for the ATEX zone", exOpen: "It is not known whether the gauge will be in an ATEX zone",
      bereik: "Range: {a} matches {b}", bereikKlein: "Range: {a} is too small for {b}", bereikGroot: "Range: {a} is very wide for {b}. The reading will be less accurate", bereikOpen: "The range has not been chosen yet", eis: "Special requirement included: {x}", eisFout: "This requirement is not included yet: {x}", prijsOpen: "This combination is not in the price list. We will check whether it can be supplied",
      montage: "The mounting position suits this sensor", montageFout: "The mounting position does not suit this sensor", lengte: "Length and range suit your tank", lengteKrap: "Length or range is shorter than the largest height you chose ({b}). Check the actual height of the tank", lengteFout: "The sensor is too short for your tank ({b})", hoogteOpen: "The height of the tank is not known, so the length has not been checked" },
    de: { titel: "Technische Prüfung", allesOk: "Wir haben alle Ihre Angaben geprüft: Alles stimmt.", nakijken: "Ihre Auswahl passt zusammen. Noch zu prüfende Punkte: {n}.", foutKop: "Das stimmt noch nicht. Zu ändernde Punkte: {n}.", noot: "Das ist eine automatische Prüfung. Bei Ihrer Anfrage prüfen wir alles noch einmal selbst.", wijzig: "Ändern", goed: "Was stimmt ({n})",
      veranderd: "Durch diese Änderung entfallen oder angepasst: {x}. Ihre übrige Auswahl bleibt bestehen.", past_niet: "{x} passt nicht zu Ihren neuen Angaben. Bitte wählen Sie unten etwas anderes. Ihre übrige Auswahl behalten wir.", ander_advies: "{x} passt noch, aber mit Ihren neuen Angaben empfehlen wir {b}. Sie sehen das in unserer Empfehlung.",
      combi: "Alle Teile passen zusammen", combiFout: "{x} passt nicht zur übrigen Auswahl", openStap: "Noch nicht gewählt: {x}",
      vacMax: "Unterdruck {a} ist zu hoch: zulässig bis {b}. Spirale oder Ring wählen", tempLaag: "Temperatur: {a} ist zu kalt, diese Ausführung ist ab {b} geeignet", trekMet: "Mit Zugstangen: Muttern kontern und die größte Dehnung nicht überschreiten", trekNiet: "Festpunkte vorhanden: Zugstangen sind nicht nötig", trekVast: "Ohne Zugstangen muss die Leitung auf beiden Seiten fixiert sein", taIsoleert: "Weißes PTFE ist isolierend: für brennbare Medien in einer Ex-Zone die leitfähige Ausführung wählen", isoleert: "{x} ist elektrisch isolierend: nicht für brennbare Medien in einer Ex-Zone", toelating: "Spirale, Ring oder Auskleidung bei Trinkwasser: wir prüfen, ob die Zulassung dann noch gilt", ped: "Gasförmiges Medium: die Einstufung nach Druckgeräterichtlinie 2014/68/EU ist zu prüfen", druk: "Druck: {a}, diese Ausführung darf bis {b}", drukFout: "Druck: Sie brauchen {a}, aber diese Ausführung darf bis {b}", drukOpen: "Der höchste Druck ist nicht bekannt. Diese Ausführung darf bis {b}", wisserDruk: "Mit einem Wischer hält das Glas weniger Druck aus. Wir prüfen, ob dieser Druck möglich ist", afdLaag: "Dichtung: Die Standarddichtung darf hier bis {b}. Für {a} ist eine stärkere nötig; wir nehmen sie ins Angebot auf", afdVraag: "Dichtung: Prüfen, ob die Standarddichtung {m} bei {a} standhält. Wir klären das", drukLoos: "Druck: Dieser Sensor ist nur für offene oder drucklose Behälter", drukGeen: "Druck: Der Behälter steht nicht unter Druck", drukNavraag: "Druck: Dinel nennt keine Grenze für diese Ausführung. Wir klären das ({a})", exDruk: "ATEX: In Zone 0 ist bei vielen Sensoren kein Überdruck erlaubt. Bitte nennen Sie die Zone in Ihrer Anfrage", drukVraag: "Bitte nennen Sie den höchsten Druck im Behälter in Ihrer Anfrage",
      temp: "Temperatur: {a} ist kein Problem", tempFout: "Temperatur: Sie brauchen {a}, aber diese Ausführung darf bis {b}", tempOpen: "Die höchste Temperatur ist nicht bekannt. Diese Ausführung darf bis {b}", tempKoel: "Das Produkt ist heißer, als das Messgerät werden darf ({b}). Es muss in der Leitung zum Messgerät abkühlen",
      product: "Werkstoffe sind beständig gegen {m}", productMits: "{x} ist nur bedingt beständig gegen {m}", productFout: "{x} ist nicht beständig gegen {m}", productOpen: "Das Produkt ist nicht bekannt, daher sind die Werkstoffe nicht geprüft", glas: "Dieses Produkt kann das Glas angreifen. Nehmen Sie einen Schutz aus {x} dazu",
      vacuum: "Für Vakuum geeignet", vacuumFout: "Nicht für Vakuum geeignet", vacuumOpen: "Es ist nicht bekannt, ob ein Vakuum entstehen kann", vacuumLet: "Es kann ein Vakuum entstehen. Wir prüfen, ob diese Ausführung dem standhält",
      maat: "Größe: {a} passt zu Ihrer Angabe", maatFout: "Größe: {a} passt nicht zu Ihrer Angabe ({b})", aansluit: "Anschluss: {a}", aansluitFout: "Anschluss: Sie wünschten {b}, gewählt ist aber {a}",
      signaal: "Signal: {a}", signaalFout: "Signal: Sie wünschten {b}, gewählt ist aber {a}", ex: "Für die ATEX-Zone geeignet", exFout: "Nicht für die ATEX-Zone geeignet", exOpen: "Es ist nicht bekannt, ob das Gerät in eine ATEX-Zone kommt",
      bereik: "Messbereich: {a} passt zu {b}", bereikKlein: "Messbereich: {a} ist zu klein für {b}", bereikGroot: "Messbereich: {a} ist sehr groß für {b}. Das lässt sich weniger genau ablesen", bereikOpen: "Der Messbereich ist noch nicht gewählt", eis: "Besondere Anforderung enthalten: {x}", eisFout: "Diese Anforderung fehlt noch: {x}", prijsOpen: "Diese Kombination steht nicht in der Preisliste. Wir prüfen, ob sie lieferbar ist",
      montage: "Der Montageort passt zu diesem Sensor", montageFout: "Der Montageort passt nicht zu diesem Sensor", lengte: "Länge und Messbereich passen zu Ihrem Behälter", lengteKrap: "Länge oder Messbereich ist kürzer als die größte gewählte Höhe ({b}). Prüfen Sie die tatsächliche Höhe des Behälters", lengteFout: "Der Sensor ist zu kurz für Ihren Behälter ({b})", hoogteOpen: "Die Höhe des Behälters ist nicht bekannt, daher ist die Länge nicht geprüft" },
  };
  const el = (tag, cls, tekst) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tekst != null) e.textContent = tekst; return e; };
  const t = (k, v) => { const x = o.taal(); let s = (TL ? TL.scherm(TEKST, x) : TEKST[x] || TEKST.nl)[k]; Object.keys(v || {}).forEach((n) => { s = s.split("{" + n + "}").join(v[n]); }); return s; };
  const punt = (soort, k, v, ga, vraag) => ({ soort, tekst: t(k, v), ga, vraag });
  function kaart(l) {
    const van = (s) => l.filter((x) => x.soort === s), fout = van("fout"), let_ = van("let"), ok = van("ok"), stand = fout.length ? "fout" : let_.length ? "let" : "ok", TEKEN = { ok: "✓", let: "!", fout: "✕" };
    const d = el("div", "controle controle-" + stand); d.setAttribute("role", "status");
    d.append(el("h4", null, TEKEN[stand] + " " + t("titel")), el("p", null, stand === "fout" ? t("foutKop", { n: fout.length }) : stand === "let" ? t("nakijken", { n: let_.length }) : t("allesOk")));
    const rij = (x) => {
      const r = el("div", "controle-rij controle-rij-" + x.soort), s = el("span", null, x.tekst + "."); r.append(el("span", "controle-teken", TEKEN[x.soort]), s);
      if ((x.ga || x.vraag) && x.soort !== "ok") { const b = el("button", "link-knop", t("wijzig")); b.type = "button"; s.append(" ", b); let open = null;
        b.onclick = !x.vraag ? x.ga : () => { if (open) { open.remove(); open = null; } else { open = el("div", "controle-vraag"); open.append(x.vraag()); s.append(open); } b.setAttribute("aria-expanded", String(!!open)); }; if (x.open && x.vraag) b.onclick(); } return r;
    };
    fout.concat(let_).forEach((x) => d.append(rij(x)));
    if (ok.length) { const u = el("details"); u.append(el("summary", null, t("goed", { n: ok.length })), ...ok.map(rij)); d.append(u); }
    d.append(el("p", "controle-noot", t("noot"))); return d;
  }
  // voor de aanvraag en de offerte (altijd Nederlands): eerst wat niet klopt, dan wat nagekeken moet worden
  function regels(l) {
    const x = l.filter((q) => q.soort === "fout").map((q) => "KLOPT NIET: " + q.tekst).concat(l.filter((q) => q.soort === "let").map((q) => "Nakijken: " + q.tekst));
    return x.length ? x : ["Alles klopt (" + l.length + " punten gecontroleerd)"];
  }
  return { t, punt, kaart, regels };
};

/* Samen kijken voor alle Ebora-configuratoren (Frank 26-12-2026): klant en medewerker doorlopen samen de stappen.
   - Meekijk-ID van 4 cijfers, van beide kanten te maken; staat bovenaan in het blauwe vlak, de vragen onderaan.
   - Intern: vragen per stap met uitleg, vinkje "Toon bij de klant", teksten in de taal van de klant, na afloop "Verder in gesprek".
   Een configurator koppelt zichzelf met een klein stukje code, zie README.md in deze map. Alles wat binnenkomt gaat door o.zet():
   die mag alleen waarden overnemen die in de configurator bestaan. Werkt ook zonder dit bestand (dan is er geen samen kijken). */
window.EBORA_SAMEN = function (o) {
  "use strict";
  const S = o.S || {}, TEL = S.telefoon || S.contactTelefoon || "+31 26 370 68 30", TL = window.EBORA_TALEN, TALEN = o.talen || ["nl", "en", "de"].concat(TL ? Object.keys(TL.LIJST) : []), $ = (id) => document.getElementById(id);
  const TEKST = {
    nl: { id: "Meekijk-ID", titel: "Samen kijken met Ebora", uitleg: "Bel ons eerst op {t}. Daarna lopen we de configurator samen met u door.", knop: "Nummer krijgen", vul: "Of vul het nummer in dat u van ons kreeg", ph: "4 cijfers", mee: "Meedoen", cijfers: "Vul de 4 cijfers in die u van ons kreeg.", verbinden: "Verbinden…",
      noem: "Noem dit nummer aan de telefoon. Nog niet gebeld? Bel ons eerst op {t}. Alleen uw keuzes worden gedeeld, niet wat u in het formulier invult.", wacht: "Wacht op Ebora", wachtKlant: "Wacht op de klant", er: "Ebora kijkt mee", klant: "U kijkt mee met de klant", weg: "De ander is niet verbonden",
      niet: "Niet gevonden. Klopt het nummer, en staat de pagina bij de ander nog open?", stop: "Stoppen", fout: "Samen kijken lukt nu niet. Bel {t}, dan helpen wij u verder.", docs: "Documenten van Ebora", docUitleg: "Tik op een document. Het opent in een nieuw venster, bij de fabrikant.", docM: "Montagehandleiding", docD: "Datablad", docT: "Maattekening", docE: "Elektrische aansluiting", docA: "Aanvulling", vraagt: "Ebora vraagt", zeg: "Geef uw antwoord aan de telefoon.", ja: "Ja", nee: "Nee", onbekend: "Weet ik niet", kies: "Kies het antwoord" },
    en: { id: "Session ID", titel: "View together with Ebora", uitleg: "Please call us first on {t}. We will then go through the configurator together with you.", knop: "Get a number", vul: "Or enter the number you received from us", ph: "4 digits", mee: "Join", cijfers: "Enter the 4 digits you received from us.", verbinden: "Connecting…",
      noem: "Mention this number on the phone. Not called yet? Please call us first on {t}. Only your choices are shared, not what you enter in the form.", wacht: "Waiting for Ebora", wachtKlant: "Waiting for the customer", er: "Ebora is viewing with you", klant: "You are viewing with the customer", weg: "The other side is not connected",
      niet: "Not found. Is the number correct and is the page still open on the other side?", stop: "Stop", fout: "Viewing together is not possible right now. Call {t} and we will help you.", docs: "Documents from Ebora", docUitleg: "Tap a document. It opens in a new window, at the manufacturer.", docM: "Installation manual", docD: "Datasheet", docT: "Dimension drawing", docE: "Electrical connection", docA: "Additional document", vraagt: "Ebora asks", zeg: "Please answer on the phone.", ja: "Yes", nee: "No", onbekend: "I do not know", kies: "Choose the answer" },
    de: { id: "Sitzungs-ID", titel: "Gemeinsam mit Ebora ansehen", uitleg: "Rufen Sie uns zuerst unter {t} an. Danach gehen wir den Konfigurator gemeinsam mit Ihnen durch.", knop: "Nummer erhalten", vul: "Oder geben Sie die Nummer ein, die Sie von uns erhalten haben", ph: "4 Ziffern", mee: "Teilnehmen", cijfers: "Geben Sie die 4 Ziffern ein, die Sie von uns erhalten haben.", verbinden: "Verbinden…",
      noem: "Nennen Sie diese Nummer am Telefon. Noch nicht angerufen? Rufen Sie uns zuerst unter {t} an. Nur Ihre Auswahl wird geteilt, nicht Ihre Eingaben im Formular.", wacht: "Warten auf Ebora", wachtKlant: "Warten auf den Kunden", er: "Ebora sieht mit", klant: "Sie sehen beim Kunden mit", weg: "Die andere Seite ist nicht verbunden",
      niet: "Nicht gefunden. Stimmt die Nummer und ist die Seite auf der anderen Seite noch geöffnet?", stop: "Beenden", fout: "Gemeinsames Ansehen ist gerade nicht möglich. Rufen Sie {t} an, wir helfen Ihnen weiter.", docs: "Dokumente von Ebora", docUitleg: "Tippen Sie auf ein Dokument. Es öffnet sich in einem neuen Fenster, beim Hersteller.", docM: "Montageanleitung", docD: "Datenblatt", docT: "Maßzeichnung", docE: "Elektrischer Anschluss", docA: "Ergänzung", vraagt: "Ebora fragt", zeg: "Bitte antworten Sie am Telefon.", ja: "Ja", nee: "Nein", onbekend: "Weiß ich nicht", kies: "Antwort wählen" },
  };
  const VRAGEN = Object.assign({}, window.EBORA_VRAGEN || {}, o.teksten || {});
  const heeft = (x, k) => Object.prototype.hasOwnProperty.call(x, k);
  const t = (k) => (TL ? TL.scherm(TEKST, o.taal()) : TEKST[o.taal()] || TEKST.nl)[k];
  const el = (tag, cls, tekst) => { const e = document.createElement(tag); if (cls) e.className = cls; if (tekst != null) e.textContent = tekst; return e; };
  const klein = (x) => x[0].toLowerCase() + x.slice(1);
  const tekst = (x) => JSON.stringify(x);

  // ── plek in het blauwe vlak ──
  const paneel = document.querySelector(".beeldpaneel");
  paneel.removeAttribute("aria-hidden"); paneel.classList.add("met-samen");
  document.body.classList.toggle("intern", !!S.intern);
  if (!$("samen")) { const b = el("div", "samen"); b.id = "samen"; paneel.prepend(b); }
  if ($("held") && !$("held").closest(".held-plek")) { const p = el("div", "held-plek"); paneel.append(p); p.append($("held")); }
  if (!$("slim")) { const b = el("div", "slim"); b.id = "slim"; b.hidden = true; paneel.append(b); }

  // ── verbinding en gelijk houden ──
  const leeg = () => ({ n: 0, laatst: "", online: false, anderen: {}, fout: false, hoi: 0, vraag: [], vraagKlaar: [], antw: null, beantwoord: {}, klantTaal: "", taalWeg: "" });
  const sm = Object.assign(leeg(), { kanaal: null, nr: "", ik: Math.random().toString(36).slice(2, 10), gast: false, bezig: false, klok: 0, sinds: 0, tweede: true, uitgeklapt: false, doc: [] });
  // documenten die Ebora bij de klant toont (Frank 27-12): alleen pdf's bij de fabrikant. Het nummer heeft maar 4 cijfers, dus de klantkant vertrouwt
  // het bericht niet: vaste adressen, vaste soorten, en geen vrije tekst op het scherm
  const DOC_OK = /^https:\/\/(www\.)?(dinel\.cz|midwestinstrument\.com|elaflex\.de)\/[\w\-./%()+]{1,220}\.pdf$/i, DOC_SOORT = { M: "docM", D: "docD", T: "docT", E: "docE", A: "docA" };
  const docGoed = (l) => (Array.isArray(l) ? l : []).slice(0, 8).filter((d) => d && typeof d.u === "string" && DOC_OK.test(d.u) && !d.u.includes("..") && heeft(DOC_SOORT, d.s) && typeof d.t === "string" && /^[\w .\-]{1,20}$/.test(d.t)).map((d) => ({ u: d.u, s: d.s, t: d.t }));
  const eigen = () => (o.eigen && o.eigen()) || "";          // tekst als dit scherm niet gedeeld kan worden
  const klaarVoor = () => !o.klaar || o.klaar();             // gegevens geladen?
  const erbij = () => !!sm.kanaal && Object.keys(sm.anderen).length > 0;
  const sleutel = (id) => (heeft(VRAGEN, id) ? id : (o.sleutel && o.sleutel(id, VRAGEN)) || null);
  const vraagTekst = (id, taal, n) => { const v = VRAGEN[sleutel(id)]; return (TL ? TL.label(v, taal) : v[taal] || v.nl).map((x) => x.replace("{n}", n == null ? "" : n)); };
  const knoppenVoor = (id) => (id.startsWith("v-") ? ["ja", "nee"] : (o.knoppen && o.knoppen(id)) || []);
  const antwoordTekst = (w, id) => (["ja", "nee", "onbekend"].includes(w) ? t(w) : (o.antwoordTekst && o.antwoordTekst(w, id)) || w);
  function antwoorden(doos, l, id, naam, kies, gekozen) {      // knoppen, en bij veel antwoorden een keuzelijst
    if (l.length <= 8) return l.forEach((w) => { const kn = el("button", "slim-knop" + (gekozen(w) ? " gekozen" : ""), naam(w)); kn.type = "button"; kn.onclick = () => kies(w); doos.append(kn); });
    const s = el("select", "slim-lijst"), leegte = el("option", null, t("kies")); leegte.value = ""; s.append(leegte); s.setAttribute("aria-label", vraagTekst(id, o.taal())[0]);
    l.forEach((w) => { const x = el("option", null, naam(w)); x.value = w; x.selected = gekozen(w); s.append(x); });
    s.onchange = () => { if (s.value) kies(s.value); }; doos.append(s);
  }
  // elk bericht: wie (i), rol (r: e = Ebora, k = klant), taal (l) en, van Ebora, de vraag die de klant te zien krijgt (q)
  function stuur(soort, extra) {
    if (!sm.kanaal) return;
    sm.taalWeg = o.taal();
    sm.kanaal.stuur(Object.assign({ i: sm.ik, a: soort, r: S.intern ? "e" : "k", l: o.taal() }, S.intern ? { q: sm.vraag, dd: sm.doc } : {}, soort === "staat" ? { n: sm.n, d: o.staat() } : {}, extra || {}));
  }
  function overnemen(d) {              // half ingevuld formulier niet kwijtraken als het scherm opnieuw wordt opgebouwd
    const vak = {}, oud = tekst(o.stap ? o.stap() : "");
    document.querySelectorAll("#opties [id^='f-']").forEach((i) => { vak[i.id] = i.type === "checkbox" ? i.checked : i.value; });
    let goed = false; try { goed = o.zet(d); } catch (e) { console.warn("samen kijken: bericht geweigerd", e); }
    if (!goed) return false;
    Object.keys(vak).forEach((i) => { const v = $(i); if (v) { if (v.type === "checkbox") v.checked = vak[i]; else v.value = vak[i]; } });
    if (o.stap && tekst(o.stap()) !== oud) document.querySelector(".configpaneel").scrollTop = 0;
    return true;
  }
  function bericht(d) {
    if (typeof d.i !== "string" || d.i.length > 12 || d.i === sm.ik || !klaarVoor()) return;
    const nieuw = !sm.anderen[d.i];
    if (d.a === "weg") delete sm.anderen[d.i]; else sm.anderen[d.i] = Date.now();
    if (S.intern && d.r === "k" && d.a !== "weg" && sm.geteld !== sm.nr) { sm.geteld = sm.nr; if (window.EBORA_GEBRUIK) window.EBORA_GEBRUIK.samen(); }      // alleen lokaal: hoe vaak keken we mee
    if (d.a === "hoi") stuur(sm.n && !eigen() ? "staat" : "leef");
    else if (d.a === "staat" && nieuw) stuur("leef");
    if (S.intern && d.r === "k" && TALEN.includes(d.l) && d.l !== sm.klantTaal) { sm.klantTaal = d.l; if (TL && TL.is(d.l)) TL.laad(d.l).then(() => o.teken()); else o.teken(); }
    // nieuwste wijziging wint; tegelijk gewijzigd: vaste volgorde, zodat beide kanten op hetzelfde uitkomen
    if (d.a === "staat" && d.d && typeof d.d === "object" && Number.isInteger(d.n) && d.n > 0 && d.n < 1e9 && (d.n > sm.n || d.n === sm.n && d.i > sm.ik)) {
      if (sm.gast && !S.intern && !sm.n && o.begin(d.d) && !o.begin(o.staat())) { sm.n = d.n; sm.laatst = ""; }      // klant had al gekozen en Ebora begint net: keuzes van de klant houden
      else if (tekst(d.d) === tekst(o.staat()) || overnemen(d.d)) { sm.n = d.n; sm.laatst = tekst(o.staat()); }
    }
    if (!S.intern && d.r === "e" && "q" in d) {        // vraag van Ebora: alleen een naam uit de vaste lijst, de tekst komt uit onze eigen bestanden
      const goed = (Array.isArray(d.q) ? d.q : []).slice(0, 6).filter((q) => q && typeof q === "object" && typeof q.i === "string" && q.i.length < 60 && Number.isInteger(q.s) && sleutel(q.i) && !sm.vraagKlaar.includes(q.s)).map((q) => ({ i: q.i, s: q.s, n: Number.isInteger(q.n) && q.n >= 0 && q.n < 1000 ? q.n : "" }));
      const nr = (l) => l.map((q) => q.s).join(), erbijgekomen = goed.some((q) => !sm.vraag.some((x) => x.s === q.s));
      if (nr(goed) !== nr(sm.vraag)) { sm.vraag = goed; tekenVragen(); if (erbijgekomen) $("slim").scrollIntoView({ block: "nearest", behavior: "smooth" }); }
    }
    if (!S.intern && d.r === "e" && "dd" in d) {
      const goed = docGoed(d.dd), nieuwDoc = goed.some((x) => !sm.doc.some((y) => y.u === x.u));
      if (tekst(goed) !== tekst(sm.doc)) { sm.doc = goed; tekenVragen(); if (nieuwDoc) $("slim").scrollIntoView({ block: "start", behavior: "smooth" }); }
    }
    const gevraagd = S.intern && d.a === "antwoord" && sm.vraag.find((q) => q.s === d.s);
    if (gevraagd && knoppenVoor(gevraagd.i).concat("onbekend").includes(d.w)) {      // de klant past zijn eigen scherm aan, dat komt vanzelf hier; wij noteren het antwoord
      sm.antw = { id: gevraagd.i, n: gevraagd.n, w: d.w }; noteer(gevraagd.i, d.w, gevraagd.n); if (o.naAntwoord) o.naAntwoord(gevraagd.i, d.w); vanScherm(gevraagd.i); tekenVragen();
    }
    tekenSamen();
  }
  function tik() {                     // eigen wijziging doorgeven; elke 6 s laten weten dat we er nog zijn
    if (!sm.kanaal || !klaarVoor()) return;
    const nu = tekst(o.staat()), tijd = Date.now(), oud = erbij();
    if (sm.online && nu !== sm.laatst && (sm.n || !sm.gast) && !eigen()) { sm.laatst = nu; sm.n++; stuur("staat"); }
    if (sm.online && (tijd - sm.hoi > 6000 || sm.taalWeg !== o.taal())) { sm.hoi = tijd; stuur(sm.n ? "leef" : "hoi"); }
    Object.keys(sm.anderen).forEach((i) => { if (tijd - sm.anderen[i] > 20000) delete sm.anderen[i]; });
    if (oud !== erbij()) tekenVragen();
    tekenSamen();
  }
  function open(nr, gast) {
    if (sm.kanaal) stop();
    Object.assign(sm, leeg(), { nr, gast, sinds: Date.now(), beantwoord: sm.beantwoord, vraag: S.intern ? sm.vraag : [] });      // alvast aangevinkte vragen meenemen
    sm.kanaal = window.EBORA_KANAAL(o.onderwerp, nr, bericht, (aan) => { const eerst = aan && !sm.online; sm.online = aan; if (eerst) { sm.hoi = Date.now(); stuur("hoi"); } tekenSamen(); });
    clearInterval(sm.klok); sm.klok = setInterval(tik, 300);
    tekenSamen();
  }
  async function begin() {             // vrij nummer zoeken: reageert er iemand, dan is het in gebruik
    sm.bezig = true; sm.fout = false; tekenSamen();
    const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let p = 0; p < 5; p++) {
      const nr = String(1000 + Math.floor(Math.random() * 9000)), tot = Date.now() + 9000;
      let bezet = false, aan = false;
      const proef = window.EBORA_KANAAL(o.onderwerp, nr, () => { bezet = true; }, (x) => { if (x && !aan) { aan = true; proef.stuur({ i: sm.ik, a: "hoi" }); } });
      while (!aan && Date.now() < tot) await wacht(100);
      if (aan) await wacht(900);
      proef.stop();
      if (!aan) break;
      if (!bezet) { sm.bezig = false; return open(nr, false); }
    }
    sm.bezig = false; sm.fout = true; tekenSamen();
  }
  function stop() {
    if (sm.kanaal) { sm.vraag = []; if (!S.intern) stuur("weg"); else { stuur("weg"); sm.doc = []; } sm.kanaal.stop(); }
    clearInterval(sm.klok); const tweede = !!andereTaal();
    sm.kanaal = null; sm.nr = ""; Object.assign(sm, leeg(), { beantwoord: sm.beantwoord });      // antwoorden uit het gesprek blijven staan na ophangen
    tekenSamen(true); if (tweede) o.teken(); else tekenVragen();
  }
  window.addEventListener("pagehide", () => { if (sm.kanaal) stuur("weg"); });

  // ── bovenaan: Meekijk-ID ──
  const isNummer = (x) => /^\s*\d{4}\s*$/.test(x);
  const metTel = (k) => { const p = el("p", "samen-noot"), [a, b] = t(k).split("{t}"), l = el("a", null, TEL); l.href = "tel:" + TEL.replace(/[^+\d]/g, ""); p.append(a); if (b != null) p.append(l, b); if (TL && TL.is(o.taal())) p.append(" " + TL.bel(o.taal())); return p; };
  let beeldOud = "";
  function tekenSamen(altijd) {
    const b = $("samen"), er = erbij(), zoekt = sm.kanaal && sm.gast && !sm.n, lang = zoekt && Date.now() - sm.sinds > 7000, ander = S.intern && er && sm.klantTaal && sm.klantTaal !== o.taal();
    const extra = sm.fout && o.bijFout && klaarVoor() ? o.bijFout() : null;
    const beeld = [o.taal(), sm.nr, sm.bezig, sm.online, er, zoekt, lang, sm.fout, extra && extra.textContent, !!sm.kanaal, klaarVoor() && eigen(), ander && sm.klantTaal].join("|");
    if (!altijd && beeld === beeldOud) return;         // niet hertekenen terwijl iemand typt
    beeldOud = beeld; b.textContent = ""; b.className = "samen" + (sm.kanaal ? " aan" : "") + (er && !zoekt ? " samen-er" : "");
    const knop = (cls, x, doe) => { const q = el("button", cls, x); q.type = "button"; q.onclick = doe; return q; };
    const invul = (label, ph, naam, anders) => {
      const f = el("form", "meekijken"), l = el("label", null, label), i = el("input", "form-invoer"), k2 = el("button", "samen-knop", naam), fout = el("p", "meekijk-fout");
      i.type = "text"; i.id = l.htmlFor = "meekijk-invoer"; i.placeholder = ph; i.autocomplete = "off"; i.spellcheck = false; k2.type = "submit"; fout.setAttribute("role", "alert");
      f.onsubmit = (ev) => { ev.preventDefault(); fout.textContent = ""; if (!i.value.trim()) return i.focus(); if (isNummer(i.value)) return open(i.value.trim(), true); fout.textContent = anders(i.value) || ""; };
      f.append(l, i, k2, fout); return f;
    };
    if (sm.kanaal) {
      const st = el("span", "samen-stand", t(!sm.online ? "verbinden" : lang ? "niet" : zoekt ? "verbinden" : er ? (S.intern ? "klant" : "er") : sm.gast ? "weg" : S.intern ? "wachtKlant" : "wacht")), rij = el("div", "samen-rij");
      st.setAttribute("role", "status"); rij.append(el("strong", "samen-nr", sm.nr), knop("link-knop", t("stop"), stop));
      b.append(el("span", "samen-kop", t("id")), rij, st);
      if (!sm.gast && !er) b.append(S.intern ? el("p", "samen-noot", "Geef dit nummer door aan de klant. De klant vult het op de website in, bovenaan in het blauwe vlak.") : metTel("noem"));
      if (ander) { const l = el("label", "samen-taal"), v = el("input"); v.type = "checkbox"; v.checked = sm.tweede; v.onchange = () => { sm.tweede = v.checked; o.teken(); }; l.append(v, "De klant kijkt in het " + (TL ? TL.NAAM_NL : { nl: "Nederlands", en: "Engels", de: "Duits" })[sm.klantTaal] + ". Toon ook die teksten."); b.append(l); }
      if (S.intern && eigen()) b.append(el("p", "let-op", eigen()));
      return;
    }
    b.append(el("span", "samen-kop", S.intern ? "Samen kijken met de klant" : t("titel")));
    const maak = knop(S.intern ? "samen-los" : "samen-knop", sm.bezig ? t("verbinden") : S.intern ? "Of maak een nummer voor de klant" : t("knop"), begin); maak.disabled = sm.bezig;
    if (S.intern) {
      b.append(invul("Nummer van de klant", "Meekijk-ID, 4 cijfers", "Meekijken", (w) => (o.anders ? o.anders(w) : "Dit klopt niet. Een Meekijk-ID heeft 4 cijfers.")), maak);
      if (sm.fout) b.append(el("p", "meekijk-fout", "Verbinden lukt nu niet. Probeer het zo nog eens."));
    } else {
      b.append(metTel(sm.fout ? "fout" : "uitleg"), maak, invul(t("vul"), t("ph"), t("mee"), () => t("cijfers")));
      if (extra) b.append(extra);
    }
  }

  // ── intern: kijkt de klant in een andere taal, dan staat die tekst er klein onder ──
  const andereTaal = () => (S.intern && sm.kanaal && sm.tweede && sm.klantTaal && sm.klantTaal !== o.taal() ? sm.klantTaal : "");
  let dubbel = false;                  // bezig met tekenen in de tweede taal: dan niet nog eens
  const letters = (x) => x.replace(/[^\p{L}]/gu, "").toLowerCase();
  function tekenTweede() {
    const a = andereTaal(); if (!a) return;
    const mij = o.taal(); let k = null;
    dubbel = true;
    try { o.zetTaal(a); if (o.tweede) k = o.tweede(); else { o.teken(); const u = $("stap-uitleg"); k = { titel: $("stap-titel").textContent, uitleg: u && !u.hidden ? u.textContent : "", doos: $("opties").cloneNode(true) }; } }
    catch (e) { console.warn("tweede taal", e); }
    finally { o.zetTaal(mij); if (!o.tweede) o.teken(); dubbel = false; }
    if (!k) return;
    const bij = (na, x) => { const s = el("span", "andere-taal", x.trim()); s.lang = a; na.after(s); }, werk = [];
    const paar = (x, y) => {
      if (x.nodeType === 3 && y.nodeType === 3) { if (letters(y.textContent) && letters(x.textContent) !== letters(y.textContent)) werk.push([x, y.textContent]); return; }
      if (x.nodeType !== 1 || y.nodeType !== 1 || x.tagName !== y.tagName || /^(INPUT|SELECT|TEXTAREA|SVG|IMG)$/i.test(x.tagName) || x.classList.contains("ai-vak")) return;
      const p = [...x.childNodes], q = [...y.childNodes]; if (p.length === q.length) p.forEach((c, n) => paar(c, q[n]));
    };
    const deel = k.deel ? [$("opties").querySelector(k.deel), k.doos.querySelector(k.deel)] : [$("opties"), k.doos];
    if (deel[0] && deel[1]) paar(deel[0], deel[1]);
    werk.forEach(([x, y]) => bij(x, y));
    const kop = $("stap-titel"), u = $("stap-uitleg");
    if (kop.firstChild && letters(k.titel) !== letters(kop.textContent)) bij(kop.firstChild, k.titel);
    if (k.uitleg && u && !u.hidden && u.lastChild && letters(k.uitleg) !== letters(u.textContent)) bij(u.lastChild, k.uitleg);
  }

  // ── onderaan: vragen ──
  // sm.beantwoord[id] = { w: antwoord, tekst: leesbaar in het Nederlands, n, open: zelf getypt }
  const JNO = { ja: "Ja", nee: "Nee", onbekend: "Weet de klant niet" };
  function noteer(id, w, n, open) { sm.beantwoord[id] = { w, n, open: !!open, tekst: open ? w : JNO[w] || antwoordTekst(w, id) }; }
  function vanScherm(id) { const oud = sm.vraag.length; sm.vraag = sm.vraag.filter((q) => q.i !== id); if (sm.vraag.length !== oud) stuur("leef"); }
  function verwerk(id, w) {            // antwoord van de klant op de website, of een klik van de medewerker
    if (S.intern) {
      const v = lijst().find((x) => x.id === id) || {};
      if (!v.gekozen || w === "onbekend") noteer(id, w, v.n);      // bij stappen van de configuratie staat de keuze al op het scherm
      vanScherm(id);
    }
    if (id.startsWith("v-") || w === "onbekend" || !o.antwoord) return tekenVragen();
    o.antwoord(id, w); tekenVragen();
  }
  function lijst() {                   // [{id, n, controle, knoppen, label(w), gekozen(w), naar, extra, verder}]
    const l = (o.vragen() || []).filter((v) => sleutel(v.id)), v = (o.verder && o.verder()) || [];
    return v.length ? l.concat(["v-storing"].concat(v, "v-project").filter((id) => heeft(VRAGEN, id)).map((id) => ({ id, verder: true, knoppen: ["ja", "nee"] }))) : l;
  }
  const antwoordRegels = () => Object.keys(sm.beantwoord).filter((id) => sleutel(id) && String(sm.beantwoord[id].w).trim()).map((id) => [vraagTekst(id, "nl", sm.beantwoord[id].n)[0], sm.beantwoord[id].tekst, sm.beantwoord[id].w === "onbekend"]);
  function notitie() {
    const r = antwoordRegels(), regel = ([v, a]) => "- " + v + " " + a, open = r.filter((x) => x[2]);
    return ["Gespreksnotitie " + (o.naam || "configurator") + ", " + new Date().toLocaleDateString("nl-NL")].concat((o.notitie && o.notitie()) || [], r.filter((x) => !x[2]).map(regel), open.length ? ["Nog navragen:"].concat(open.map(([v]) => "- " + v)) : []).join(String.fromCharCode(10));
  }
  async function kopieer(kn) {
    const x = notitie();
    try { await navigator.clipboard.writeText(x); } catch (e) { const h = el("textarea"); h.value = x; document.body.append(h); h.select(); document.execCommand("copy"); h.remove(); }
    kn.textContent = "Gekopieerd";
  }
  let klok = 0;
  function tekenVragen() {
    const b = $("slim");
    clearTimeout(klok);
    if (!klaarVoor()) return;
    if (!S.intern) {                   // website: de vragen die Ebora aanvinkt, met antwoordknoppen
      const qs = sm.kanaal ? sm.vraag : []; b.textContent = ""; b.hidden = !qs.length && !sm.doc.length; if (b.hidden) return;
      if (sm.doc.length) {             // blijft staan na ophangen, zodat de klant het nog kan openen
        b.append(el("h3", null, t("docs")), el("p", "klein", t("docUitleg"))); const ul = el("div", "slim-docs");
        sm.doc.forEach((d) => { const a = el("a", "slim-doc", d.t + ": " + t(DOC_SOORT[d.s])); a.href = d.u; a.target = "_blank"; a.rel = "noopener noreferrer"; ul.append(a); }); b.append(ul);
      }
      b.setAttribute("role", "status"); if (!qs.length) return;
      b.append(el("h3", null, t("vraagt")));
      qs.forEach((q) => {
        const vak = el("div", "slim-klant"), kn = el("div", "slim-knoppen"), l = knoppenVoor(q.i), [v, w] = vraagTekst(q.i, o.taal(), q.n);
        const klaar = (x) => { sm.vraagKlaar.push(q.s); sm.vraag = sm.vraag.filter((y) => y.s !== q.s); stuur("antwoord", { s: q.s, w: x }); tekenVragen(); verwerk(q.i, x); };
        if (l.length) { antwoorden(kn, l, q.i, (x) => antwoordTekst(x, q.i), klaar, () => false); antwoorden(kn, ["onbekend"], q.i, antwoordTekst, klaar, () => false); }
        vak.append(el("strong", "slim-vraag", v), el("p", "klein", w), l.length ? kn : el("p", "slim-noot", t("zeg"))); b.append(vak);
      });
      b.setAttribute("role", "status"); return;
    }
    const typt = document.activeElement;
    if (typt && typt.classList.contains("slim-antwoord") && b.contains(typt)) { typt.onblur = () => setTimeout(tekenVragen, 150); return; }      // niet hertekenen terwijl iemand typt
    klok = setTimeout(() => {          // na het tekenen: het scherm mag er niet op wachten
      const l = lijst(), ol = el("ol"), ol2 = el("ol"), a = andereTaal(), er = erbij(), link = (x, doe) => { const kn = el("button", "link-knop", x); kn.type = "button"; kn.onclick = () => doe(kn); return kn; };
      sm.vraag.filter((q) => !l.some((v) => v.id === q.i)).forEach((q) => vanScherm(q.i));      // niet meer van belang: ook bij de klant weg
      b.textContent = "";
      if (sm.antw) { const p = el("p", "klant-antwoord"); p.append(el("strong", null, "Klant antwoordt: " + (JNO[sm.antw.w] || antwoordTekst(sm.antw.w, sm.antw.id))), el("span", "klein", vraagTekst(sm.antw.id, o.taal(), sm.antw.n)[0])); b.append(p); }
      l.forEach((v) => {
        const li = el("li"), [vr, wr] = vraagTekst(v.id, o.taal(), v.n), tip = VRAGEN[sleutel(v.id)].tip, al = sm.beantwoord[v.id];
        li.append(el("strong", null, v.controle ? "Even controleren: " + klein(vr) : vr), el("span", "klein", wr + (v.extra ? " " + v.extra : "")), ...(tip ? [el("span", "klein slim-tip", "Tip: " + tip)] : []));
        if (a) { const x = vraagTekst(v.id, a, v.n), s = el("span", "andere-taal"); s.lang = a; s.append(el("strong", null, x[0]), " " + x[1]); li.append(s); }
        const kv = el("div", "slim-knoppen"), aan = (w) => (w === "onbekend" || !v.gekozen ? !!al && al.w === w : v.gekozen(w));
        if ((v.knoppen || []).length) {
          antwoorden(kv, v.knoppen, v.id, (w) => (v.label && v.label(w)) || antwoordTekst(w, v.id), (w) => verwerk(v.id, w), aan);
          antwoorden(kv, ["onbekend"], v.id, antwoordTekst, (w) => verwerk(v.id, w), aan);
        } else {                       // open vraag: antwoord intypen, komt in de gespreksnotitie en op de pdf bij de offerte
          const i = el("input", "slim-antwoord"); i.type = "text"; i.maxLength = 200; i.placeholder = "Antwoord van de klant"; i.value = al ? al.w : ""; i.setAttribute("aria-label", "Antwoord op: " + vr);
          i.oninput = () => { if (i.value.trim()) noteer(v.id, i.value, v.n, true); else delete sm.beantwoord[v.id]; }; kv.append(i);
        }
        // vinkje: vraag op het scherm van de klant zetten, in de taal van de klant; ook alvast, voordat de klant meekijkt
        const lb = el("label", "toon-klant"), c = el("input"); c.type = "checkbox"; c.checked = sm.vraag.some((q) => q.i === v.id);
        c.onchange = () => { sm.antw = null; if (c.checked) sm.vraag = sm.vraag.concat({ i: v.id, n: v.n == null ? "" : v.n, s: Math.floor(Math.random() * 1e9) + 1 }).slice(-6); else sm.vraag = sm.vraag.filter((q) => q.i !== v.id); stuur("leef"); tekenVragen(); };
        lb.append(c, "Toon bij de klant"); kv.append(lb); li.append(kv);
        (v.verder ? ol2 : ol).append(li);
      });
      if (ol.childNodes.length) b.append(el("h3", null, "Vraag dit aan de klant"), el("p", "slim-noot", er ? "De klant ziet een vraag alleen als u het vinkje zet." : sm.vraag.length ? "De klant ziet de aangevinkte vragen zodra hij meekijkt." : "Zet een vinkje om een vraag bij de klant te tonen."), ol);
      if (ol2.childNodes.length) b.append(el("h3", "slim-verder", "Verder in gesprek"), el("p", "slim-noot", "De configuratie is klaar. Met deze vragen hoort u wat de klant nog meer nodig heeft."), ol2);
      // wat al beantwoord is en niet meer in de lijst staat: terug te lezen en te wijzigen
      const weg = Object.keys(sm.beantwoord).filter((id) => sleutel(id) && !l.some((v) => v.id === id)), blok = (kop, ids, cls) => {
        if (!ids.length) return;
        const d = el("details", "slim-beantwoord " + cls), ul = el("ul"); d.open = cls === "open" || sm.uitgeklapt; d.ontoggle = () => { if (cls !== "open") sm.uitgeklapt = d.open; };
        ids.forEach((id) => { const li = el("li"), x = sm.beantwoord[id]; li.append(vraagTekst(id, o.taal(), x.n)[0] + " ", el("strong", null, cls === "open" ? "" : x.tekst), " ", link("wijzig", () => { delete sm.beantwoord[id]; if (o.terug) o.terug(id); tekenVragen(); })); ul.append(li); });
        d.append(el("summary", null, kop + " (" + ids.length + ")"), ul); b.append(d);
      };
      blok("Nog navragen", weg.filter((id) => sm.beantwoord[id].w === "onbekend"), "open");
      blok("Beantwoord", weg.filter((id) => sm.beantwoord[id].w !== "onbekend"), "klaar");
      if (antwoordRegels().length) b.append(link("Kopieer gespreksnotitie", kopieer));
      b.hidden = !b.childNodes.length;
    }, 30);
  }
  tekenSamen();
  if (S.intern) window.EBORA_SAMEN_DOC = {      // voor de lade Documenten en tips
    kan: () => erbij() && sm.online, staat: (u) => sm.doc.some((d) => d.u === u),
    zet(d, aan) { const l = sm.doc.filter((x) => x.u !== d.u); if (aan && !docGoed([d]).length) return false; sm.doc = (aan ? l.concat(d) : l).slice(-8); stuur("leef"); return true; },
  };
  return {
    naTeken() { if (dubbel) return; tekenSamen(); tekenVragen(); tekenTweede(); },      // aanroepen aan het eind van elke teken()
    open: (nr) => open(nr, true), isNummer,
    // bij opnieuw beginnen alles weg; deels = alleen de aangeklikte antwoorden (ander medium), getypte antwoorden blijven
    wisAntwoorden(deels) { sm.antw = null; Object.keys(sm.beantwoord).forEach((id) => { if (!deels || !sm.beantwoord[id].open) delete sm.beantwoord[id]; }); if (!deels && sm.vraag.length) { sm.vraag = []; stuur("leef"); } },
    beantwoord: (id) => sm.beantwoord[id] || null,
    vragen: () => lijst().map((v) => { const [vraag, waarom] = vraagTekst(v.id, o.taal(), v.n); return { id: v.id, vraag, waarom, knoppen: v.knoppen || [] }; }),
    gesprek: () => antwoordRegels().map((x) => x.slice(0, 2)),      // voor de pdf bij de offerte
    info: () => ({ nr: sm.nr, n: sm.n, online: sm.online, anderen: Object.keys(sm.anderen).length, klantTaal: sm.klantTaal, vraag: sm.vraag.map((q) => q.i) }),
  };
};
