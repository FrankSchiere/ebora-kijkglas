/* Ebora kijkglas-configurator in een Logic4-pagina (ebora.nl).
 *
 * Plaatsing:
 *  1. Contentpagina (bijv. /merken/aci.html), op de plek waar de configurator moet komen:
 *       <div id="ebora-kijkglas" data-src="https://<plek van de configurator>/"></div>
 *     Standaard toont dit een blok met een grote knop; de configurator opent dan in een venster.
 *     Optioneel: data-weergave="ingebed" (configurator zelf op de pagina), data-taal="de" (anders de taal van de pagina),
 *                data-formulier-pagina="/contact" (pagina met het Logic4-contactformulier; dit is de standaard).
 *  2. Deze code in het scriptveld van Logic4, binnen een script-tag.
 *     (Nooit de letterlijke sluit-tag van een script in dit commentaar zetten: die breekt de pagina.)
 *     Logic4 zet de code op één regel: daarom geen regelcommentaar met twee schuine strepen gebruiken,
 *     alleen blokcommentaar, en elke opdracht met een puntkomma afsluiten.
 *     Doet niets op pagina's zonder het blok "ebora-kijkglas", en niets zolang data-src geen echt adres is.
 *
 * Werking: de configurator (in een iframe) stuurt bij "Offerte aanvragen" een bericht naar deze pagina.
 * Dit script controleert dat het bericht uit dat iframe komt, laadt het Logic4-contactformulier (/contact,
 * zelfde domein) onzichtbaar, vult het in en verstuurt het. Logic4 mailt de aanvraag zoals elk contactformulier.
 * Pas als Logic4 het formulier verwerkt heeft, krijgt de configurator "gelukt" terug.
 *
 * Productpagina's van ACI-artikelen (merk ACI + Model in de specificaties): onder "Toevoegen aan offertelijst"
 * komt een knop die de configurator in een venster opent met het type van het artikel vooraf gekozen
 * (alleen als dat type in data/typen.json staat). Het artikel gaat mee in de aanvraag.
 */
(function () {
  "use strict";
  var VELDEN = { naam: "txtNaam", bedrijf: "txtBedrijfsnaam", email: "txtEmail", telefoon: "txtTelNr", land: "drpdwnCountry", bericht: "txtOpmerkingen", knop: "btnSend" };
  var BEDANKT = {
    nl: "Uw aanvraag is verstuurd (referentie {r}). U ontvangt zo snel mogelijk een offerte van ons.",
    de: "Ihre Anfrage wurde gesendet (Referenz {r}). Sie erhalten schnellstmöglich ein Angebot von uns.",
    en: "Your request has been sent (reference {r}). You will receive a quotation from us as soon as possible."
  };
  /* Landnamen zoals klanten ze typen -> tekst in de Logic4-landenlijst (Nederlands) */
  var LANDEN = {
    "allemagne": "Duitsland", "alemania": "Duitsland", "germania": "Duitsland", "niemcy": "Duitsland", "pays-bas": "Nederland", "países bajos": "Nederland", "paises bajos": "Nederland", "paesi bassi": "Nederland", "olanda": "Nederland", "holandia": "Nederland", "niderlandy": "Nederland",
    "bélgica": "België", "belgica": "België", "belgio": "België", "belgia": "België", "autriche": "Oostenrijk", "austriche": "Oostenrijk", "suiza": "Zwitserland", "svizzera": "Zwitserland", "szwajcaria": "Zwitserland",
    "francia": "Frankrijk", "francja": "Frankrijk", "luxemburgo": "Luxemburg", "lussemburgo": "Luxemburg", "luksemburg": "Luxemburg", "polska": "Polen", "pologne": "Polen", "polonia": "Polen", "danemark": "Denemarken", "dinamarca": "Denemarken", "danimarca": "Denemarken", "dania": "Denemarken",
    "spanje": "Spanje", "spain": "Spanje", "españa": "Spanje", "espana": "Spanje", "espagne": "Spanje", "spagna": "Spanje", "hiszpania": "Spanje", "spanien": "Spanje", "es": "Spanje",
    "italië": "Italië", "italie": "Italië", "italy": "Italië", "italia": "Italië", "italien": "Italië", "włochy": "Italië", "wlochy": "Italië", "it": "Italië",
    "nederland": "Nederland", "niederlande": "Nederland", "netherlands": "Nederland", "the netherlands": "Nederland", "holland": "Nederland", "nl": "Nederland",
    "duitsland": "Duitsland", "deutschland": "Duitsland", "germany": "Duitsland", "de": "Duitsland",
    "belgie": "België", "belgië": "België", "belgien": "België", "belgium": "België", "belgique": "België", "be": "België",
    "oostenrijk": "Oostenrijk", "österreich": "Oostenrijk", "oesterreich": "Oostenrijk", "austria": "Oostenrijk", "at": "Oostenrijk",
    "zwitserland": "Zwitserland", "schweiz": "Zwitserland", "switzerland": "Zwitserland", "suisse": "Zwitserland", "ch": "Zwitserland",
    "luxemburg": "Luxemburg", "luxembourg": "Luxemburg", "lu": "Luxemburg",
    "frankrijk": "Frankrijk", "frankreich": "Frankrijk", "france": "Frankrijk", "fr": "Frankrijk",
    "denemarken": "Denemarken", "dänemark": "Denemarken", "daenemark": "Denemarken", "denmark": "Denemarken", "dk": "Denemarken",
    "polen": "Polen", "poland": "Polen", "pl": "Polen",
    "verenigd koninkrijk": "Verenigd Koninkrijk", "united kingdom": "Verenigd Koninkrijk", "uk": "Verenigd Koninkrijk", "großbritannien": "Verenigd Koninkrijk", "england": "Verenigd Koninkrijk"
  };

  /* Plek van de configurator: dezelfde map als dit script (GitHub Pages) */
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || "";
  var KNOP = {
    nl: "Andere uitvoering? Stel uw kijkglas samen",
    de: "Andere Ausführung? Schauglas konfigurieren",
    en: "Other version? Configure your sight glass"
  };
  var SLUITEN = { nl: "Sluiten", de: "Schließen", en: "Close" };
  /* Frans, Spaans, Italiaans en Pools: teksten komen uit de woordenlijsten (configurator_talen.py vult dit bij het bouwen) */
  var EXTRA = {"fr": {"KNOP": "Une autre version ? Configurez votre hublot", "SLUITEN": "Fermer", "BLOK": {"titel": "Configurateur de hublots", "tekst": "Configurez votre hublot ACI en quelques étapes et recevez une offre sans engagement.", "knop": "Démarrer le configurateur"}, "BEDANKT": "Votre demande a été envoyée (référence {r}). Vous recevrez une offre de notre part dès que possible."}, "es": {"KNOP": "¿Otra versión? Configure su mirilla", "SLUITEN": "Cerrar", "BLOK": {"titel": "Configurador de mirillas", "tekst": "Configure su mirilla ACI en unos pocos pasos y reciba una oferta sin compromiso.", "knop": "Iniciar el configurador"}, "BEDANKT": "Su solicitud se ha enviado (referencia {r}). Recibirá nuestra oferta lo antes posible."}, "it": {"KNOP": "Un'altra versione? Configuri la Sua specola", "SLUITEN": "Chiudi", "BLOK": {"titel": "Configuratore di specole", "tekst": "Configuri la Sua specola ACI in pochi passi e riceva un'offerta senza impegno.", "knop": "Avvia il configuratore"}, "BEDANKT": "La Sua richiesta è stata inviata (riferimento {r}). Riceverà una nostra offerta il prima possibile."}, "pl": {"KNOP": "Inna wersja? Skonfiguruj wziernik", "SLUITEN": "Zamknij", "BLOK": {"titel": "Konfigurator wzierników", "tekst": "Skonfiguruj wziernik ACI w kilku krokach i otrzymaj niezobowiązującą ofertę.", "knop": "Uruchom konfigurator"}, "BEDANKT": "Zapytanie zostało wysłane (numer {r}). Ofertę otrzymają Państwo jak najszybciej."}};
  Object.keys(EXTRA).forEach(function (t) { KNOP[t] = EXTRA[t].KNOP; SLUITEN[t] = EXTRA[t].SLUITEN; BEDANKT[t] = EXTRA[t].BEDANKT; });

  /* ACI-productpagina van de Logic4-webshop: merk ACI en een Model in de specificatietabel */
  function aciProduct() {
    if (!document.body || !document.body.classList.contains("page-product")) return null;
    var merk = "", model = "", code = "";
    Array.prototype.forEach.call(document.querySelectorAll("tr"), function (tr) {
      var c = tr.children;
      if (c.length < 2) return;
      var label = c[0].textContent.trim().toLowerCase(), waarde = c[1].textContent.trim();
      if (/^(brand|merk|marke)$/.test(label)) merk = waarde;
      else if (/^(model|modell)$/.test(label)) model = waarde;
      else if (/^(product code|productcode|artikelnummer|produktcode)$/.test(label)) code = waarde;
    });
    if (merk.toUpperCase() !== "ACI" || !model) return null;
    var h1 = document.querySelector("h1");
    return {
      type: "typ-" + model.toLowerCase().replace(/^typ(e)?\s*/, "").replace(/\s+/g, ""),
      model: model, code: code, naam: h1 ? h1.textContent.trim() : "", pagina: location.href.split("#")[0]
    };
  }

  function start() {
    if (document.documentElement.getAttribute("data-eb-kijkglas")) return;
    var doos = document.getElementById("ebora-kijkglas");
    var product = doos ? null : aciProduct();
    if (!doos && !product) return;
    document.documentElement.setAttribute("data-eb-kijkglas", "1");
    var bron = doos ? doos.getAttribute("data-src") : (SCRIPT_SRC ? new URL(".", SCRIPT_SRC).href : "");
    /* Alleen een echt adres (https, of lokaal voor tests); anders niets tonen op de openbare pagina */
    if (!bron || !/^(https:\/\/[^.\s]+\.[^\s]+|http:\/\/(127\.0\.0\.1|localhost)[:\/][^\s]*)$/.test(bron)) return;
    var basisUrl = new URL(bron);
    var bronUrl = new URL(bron);
    var taal = (doos && doos.getAttribute("data-taal")) || (document.documentElement.lang || "nl").slice(0, 2);
    /* de eigen taal van de klant als ebora.nl die niet heeft (Frank 26-12-2026) */
    var eigenTaal = String(navigator.language || "").slice(0, 2).toLowerCase();
    if (EXTRA[eigenTaal] && !(doos && doos.getAttribute("data-taal"))) taal = eigenTaal;
    if (!KNOP[taal]) taal = "en";
    bronUrl.searchParams.set("lang", taal);
    bronUrl.searchParams.set("ouder", location.origin);
    bronUrl.searchParams.set("v", String(Math.floor(Date.now() / 600000)));   /* nieuwe versie uiterlijk na 10 minuten */
    var formulierPagina = (doos && doos.getAttribute("data-formulier-pagina")) || "/contact";
    var frames = [];   /* alle configurator-iframes op deze pagina: { frame, inline } */

    function veld(doc, eind) {
      return doc.getElementById(eind) || doc.querySelector("[name$='$" + eind + "'], [id$='_" + eind + "']");
    }

    function maakFrame(extra) {
      var u = new URL(bronUrl.href);
      Object.keys(extra || {}).forEach(function (k) { if (extra[k]) u.searchParams.set(k, String(extra[k]).slice(0, 300)); });
      var f = document.createElement("iframe");
      f.src = u.href;
      f.title = "Kijkglas-configurator";
      f.style.cssText = "display:block;width:100%;border:0;background:#122d49";
      return f;
    }

    var smal = false, gemeld = 0, inlineFrame = null;
    function hoogte() {
      if (inlineFrame) inlineFrame.style.height = (smal && gemeld ? gemeld : Math.max(640, Math.min(920, window.innerHeight - 40))) + "px";
    }

    /* Onderkant van de blauwe balk met het Ebora-logo (Frank 26-12: configurator over de volle breedte daaronder). Zoekt een donkerblauwe
       strook over de hele breedte bovenaan de pagina, en anders de strook waar het logo in staat; niets gevonden = bovenaan beginnen. */
    function onderBalk() {
      var breed = window.innerWidth, y = window.pageYOffset || 0, laagste = 0;
      function past(r) { return r.width >= breed * 0.9 && r.top + y < 200 && r.bottom + y <= 320 && r.height >= 30; }
      Array.prototype.forEach.call(document.body.querySelectorAll("*"), function (e) {
        if (vensterVan(e)) return;
        var r = e.getBoundingClientRect();
        if (!past(r)) return;
        var c = (getComputedStyle(e).backgroundColor.match(/[0-9.]+/g) || []).map(Number);
        if (c.length < 3 || (c.length > 3 && c[3] < 0.5)) return;
        if (c[0] < 60 && c[1] < 90 && c[2] > 45 && c[2] < 140 && c[2] > c[0] + 20) laagste = Math.max(laagste, r.bottom + y);
      });
      if (!laagste) Array.prototype.forEach.call(document.images, function (img) {
        if (laagste || !/logo|ebora/i.test(img.src + " " + img.alt + " " + img.className) || img.getBoundingClientRect().top + y > 200) return;
        for (var e = img.parentElement; e && e !== document.body; e = e.parentElement) { var r = e.getBoundingClientRect(); if (past(r)) { laagste = r.bottom + y; return; } }
      });
      return Math.round(laagste);
    }
    function vensterVan(e) { return Object.keys(vensters).some(function (k) { return vensters[k].scherm.contains(e); }); }

    /* Venster over de pagina heen met de configurator (productknop en blok op de merkpagina) */
    var vensters = {};
    function openVenster(sleutel, extra) {
      var v = vensters[sleutel];
      if (!v) {
        v = vensters[sleutel] = { scherm: document.createElement("div"), overflow: "" };
        var scherm = v.scherm;
        var sluit = function () { scherm.style.display = "none"; document.body.style.overflow = v.overflow; window.scrollTo(0, v.y || 0); };
        scherm.setAttribute("role", "dialog");
        scherm.setAttribute("aria-modal", "true");
        scherm.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:rgba(13,34,56,.65);display:none;align-items:center;justify-content:center";
        var paneel = document.createElement("div");
        var klein = window.innerWidth <= 760;
        paneel.style.cssText = "position:relative;background:#122d49;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35);" +
          (klein ? "width:100vw;height:100vh;border-radius:0" : "width:100%;height:100%");
        v.plaats = function () { scherm.style.top = (window.innerWidth <= 760 ? 0 : onderBalk()) + "px"; };
        window.addEventListener("resize", function () { if (scherm.style.display !== "none") v.plaats(); });
        var dicht = document.createElement("button");
        dicht.type = "button";
        dicht.setAttribute("aria-label", SLUITEN[taal]);
        dicht.title = SLUITEN[taal];
        dicht.textContent = "×";
        dicht.style.cssText = "position:absolute;top:8px;right:10px;z-index:2;width:38px;height:38px;border:0;border-radius:50%;background:#fff;color:#122d49;font:700 24px/38px Arial,sans-serif;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.25)";
        dicht.addEventListener("click", sluit);
        scherm.addEventListener("click", function (e) { if (e.target === scherm) sluit(); });
        document.addEventListener("keydown", function (e) { if (e.key === "Escape" && scherm.style.display !== "none") sluit(); });
        var f = maakFrame(extra);
        f.style.height = "100%";
        frames.push({ frame: f, inline: false, sluit: sluit });
        paneel.appendChild(f);
        paneel.appendChild(dicht);
        scherm.appendChild(paneel);
        document.body.appendChild(scherm);
      }
      v.overflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      v.y = window.pageYOffset || 0;
      window.scrollTo(0, 0);      /* de balk hoort in beeld: het venster begint eronder */
      v.scherm.style.display = "flex";
      v.plaats();
    }

    var BLOK = {
      nl: { titel: "Kijkglas-configurator", tekst: "Stel in een paar stappen uw ACI-kijkglas samen en ontvang een vrijblijvende offerte.", knop: "Start de configurator" },
      de: { titel: "Schauglas-Konfigurator", tekst: "Konfigurieren Sie Ihr ACI-Schauglas in wenigen Schritten und erhalten Sie ein unverbindliches Angebot.", knop: "Konfigurator starten" },
      en: { titel: "Sight glass configurator", tekst: "Configure your ACI sight glass in a few steps and receive a no-obligation quotation.", knop: "Start the configurator" }
    };

    if (doos && doos.getAttribute("data-weergave") === "ingebed") {
      inlineFrame = maakFrame();
      inlineFrame.style.borderRadius = "12px";
      frames.push({ frame: inlineFrame, inline: true });
      hoogte();
      window.addEventListener("resize", hoogte);
      doos.appendChild(inlineFrame);
    } else if (doos) {
      /* Standaard: een opvallend blok met een grote knop; de configurator opent in een venster */
      var bt = BLOK[taal] || (EXTRA[taal] && EXTRA[taal].BLOK) || BLOK.nl;
      var blok = document.createElement("div");
      blok.className = "eb-kijkglas-blok";
      blok.style.cssText = "display:flex;align-items:center;gap:24px;flex-wrap:wrap;margin:16px 0;padding:22px 26px;border-radius:12px;" +
        "background:radial-gradient(circle at 15% 50%,#1d4266 0%,#122d49 65%);color:#fff;box-sizing:border-box;cursor:pointer";
      var foto = document.createElement("img");
      foto.src = new URL("banner.webp", basisUrl).href;
      foto.alt = "";
      foto.style.cssText = "width:130px;height:130px;object-fit:contain;flex:none;filter:drop-shadow(0 12px 18px rgba(0,0,0,.35))";
      foto.onerror = function () { foto.style.display = "none"; };
      var tekst = document.createElement("div");
      tekst.style.cssText = "flex:1 1 280px;min-width:0";
      var kop = document.createElement("div");
      kop.textContent = bt.titel;
      kop.style.cssText = "font-size:24px;font-weight:700;line-height:1.2;margin-bottom:6px;color:#fff";
      var uitleg = document.createElement("div");
      uitleg.textContent = bt.tekst;
      uitleg.style.cssText = "font-size:15px;line-height:1.45;color:rgba(255,255,255,.85)";
      tekst.appendChild(kop);
      tekst.appendChild(uitleg);
      var start = document.createElement("button");
      start.type = "button";
      start.textContent = bt.knop + "  →";
      start.style.cssText = "flex:none;padding:16px 28px;border:0;border-radius:6px;background:#c64061;color:#fff;font-family:inherit;font-size:17px;font-weight:700;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,.25);transition:background .2s";
      start.addEventListener("mouseenter", function () { start.style.background = "#a9324f"; });
      start.addEventListener("mouseleave", function () { start.style.background = "#c64061"; });
      blok.appendChild(foto);
      blok.appendChild(tekst);
      blok.appendChild(start);
      blok.addEventListener("click", function (ev) { ev.preventDefault(); openVenster("algemeen", {}); });
      doos.appendChild(blok);
    }

    /* Productpagina: knop onder "Toevoegen aan offertelijst" die de configurator in een venster opent,
       met het type van dit artikel vooraf gekozen. Alleen als dat type in de configurator bestaat. */
    if (product) {
      fetch(new URL("data/typen.json", basisUrl).href, { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (typen) {
        if (!Array.isArray(typen) || typen.indexOf(product.type) < 0) return;
        var anker = document.querySelector(".btn-prodaanvraag");
        if (!anker) return;
        var knop = document.createElement("a");
        knop.href = "#";
        knop.className = "btn eb-kijkglas-knop";
        /* zelfde opmaak als "Toevoegen aan offertelijst" (Ubuntu 14px/500, 8px 16px, geen ronding), in grijs */
        var stijlAnker = getComputedStyle(anker);
        var icoon = document.createElement("i");
        icoon.className = "fa fa-sliders";
        icoon.setAttribute("aria-hidden", "true");
        icoon.style.marginRight = "8px";
        knop.appendChild(icoon);
        knop.appendChild(document.createTextNode(KNOP[taal]));
        knop.style.cssText = "display:block;width:100%;box-sizing:border-box;margin-top:" + (stijlAnker.marginTop || "10px") +
          ";padding:" + (stijlAnker.padding || "8px 16px") + ";min-height:" + anker.getBoundingClientRect().height + "px" +
          ";text-align:center;border:0;border-radius:" + (stijlAnker.borderRadius || "0") + ";background:#7d8a93;color:#fff" +
          ";font-family:" + stijlAnker.fontFamily + ";font-size:" + stijlAnker.fontSize + ";font-weight:" + stijlAnker.fontWeight +
          ";line-height:" + stijlAnker.lineHeight + ";text-decoration:none;cursor:pointer;transition:background .2s";
        knop.addEventListener("mouseenter", function () { knop.style.background = "#6a767f"; });
        knop.addEventListener("mouseleave", function () { knop.style.background = "#7d8a93"; });
        anker.parentNode.insertBefore(knop, anker.nextSibling);
        knop.addEventListener("click", function (ev) {
          ev.preventDefault();
          openVenster("product", { type: product.type, artikel: product.code, artikelnaam: product.naam, pagina: product.pagina });
        });
      }).catch(function () { /* configurator niet bereikbaar: geen knop */ });
    }

    function zet(el, waarde) {
      if (!el) return;
      el.value = waarde;
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    function kiesLand(sel, land) {
      if (!sel || !land || !sel.options) return false;
      var l = land.trim().toLowerCase();
      var doel = (LANDEN[l] || land).trim().toLowerCase();
      for (var i = 0; i < sel.options.length; i++) {
        var o = sel.options[i];
        if (o.text.trim().toLowerCase() === doel || o.text.trim().toLowerCase() === l) { zet(sel, o.value); return true; }
      }
      return false;
    }
    function vul(doc, d) {
      var knopEl = veld(doc, VELDEN.knop), naamEl = veld(doc, VELDEN.naam), mailEl = veld(doc, VELDEN.email), berichtEl = veld(doc, VELDEN.bericht);
      if (!knopEl || !naamEl || !mailEl || !berichtEl) return null;
      zet(naamEl, String(d.naam || "").slice(0, 200));
      zet(veld(doc, VELDEN.bedrijf), String(d.bedrijf || "").slice(0, 200));
      zet(mailEl, String(d.email || "").slice(0, 200));
      zet(veld(doc, VELDEN.telefoon), String(d.telefoon || "").slice(0, 50));
      kiesLand(veld(doc, VELDEN.land), String(d.land || ""));
      zet(berichtEl, String(d.bericht || "").slice(0, 4000));
      return knopEl;
    }

    /* Versturen via het contactformulier op een andere pagina van ebora.nl, in een onzichtbaar venster.
       Logic4 weigert een formulier dat te snel na het laden wordt verstuurd (verborgen veld hdPageLoad):
       daarom wordt /contact al geladen zodra de klant bij de laatste stap komt, en pas verstuurd als het
       formulier minstens MIN_WACHT geladen is. Met ?kijkglasdebug=1 is het venster zichtbaar. */
    var MIN_WACHT = 15000, MAX_OUD = 20 * 60000;
    var debug = /[?&]kijkglasdebug=1\b/.test(location.search);
    var voor = null, logvak = null, t0 = Date.now();
    function log(tekst) {
      if (!debug) return;
      try { console.log("[kijkglas]", tekst); } catch (e) { /* */ }
      if (!logvak) {
        logvak = document.createElement("pre");
        logvak.style.cssText = "position:fixed;left:10px;bottom:396px;width:520px;max-height:200px;overflow:auto;margin:0;padding:8px 10px;background:#111827;color:#a7f3d0;font:12px/1.4 Consolas,monospace;z-index:2147483647;white-space:pre-wrap;border:3px solid #cf222e;border-bottom:0";
        document.body.appendChild(logvak);
      }
      logvak.textContent += ((Date.now() - t0) / 1000).toFixed(1) + " s  " + tekst + String.fromCharCode(10);
      logvak.scrollTop = logvak.scrollHeight;
    }
    function voorbereid() {
      if (voor && Date.now() - voor.start < MAX_OUD) return voor;
      if (voor && voor.f.parentNode) voor.f.parentNode.removeChild(voor.f);
      var f = document.createElement("iframe");
      f.setAttribute("aria-hidden", "true");
      f.tabIndex = -1;
      f.style.cssText = debug
        ? "position:fixed;left:10px;bottom:10px;width:520px;height:380px;border:3px solid #cf222e;background:#fff;z-index:2147483647"
        : "position:absolute;left:-10000px;top:0;width:1000px;height:800px;border:0;visibility:hidden";
      var v = { f: f, start: Date.now(), klaarOp: 0 };
      f.addEventListener("load", function () {
        var dl = null; try { dl = f.contentDocument; } catch (e) { /* */ }
        log("venster geladen: " + (dl ? (dl.title || "(geen titel)") + " | formulier: " + (dl.getElementById ? !!veld(dl, VELDEN.naam) : "?") + " | 'verzonden' in tekst: " + /bericht is verzonden/i.test((dl.body && dl.body.innerText) || "") : "geen toegang"));
        if (!v.klaarOp) v.klaarOp = Date.now();
      });
      log("contactformulier laden: " + formulierPagina);
      f.src = formulierPagina;
      document.body.appendChild(f);
      voor = v;
      return v;
    }

    function viaContactpagina(d, klaar) {
      var v = voorbereid();
      voor = null;   /* elke aanvraag een eigen formulier */
      var f = v.f;
      var fase = "laden", tikken = 0, gedaan = false;
      function einde(ok, fout) {
        if (gedaan) return;
        gedaan = true;
        clearInterval(t);
        log("UITKOMST: " + (ok ? "gelukt" : "NIET gelukt: " + (fout || "")));
        klaar(ok, fout);
        if (!debug) setTimeout(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 1000);
      }
      function doc() { try { return f.contentDocument; } catch (e) { return null; } }
      var t = setInterval(function () {
        tikken++;
        var dc = doc();
        if (fase === "laden") {
          var klaarVoor = dc && dc.readyState === "complete" && veld(dc, VELDEN.naam) && v.klaarOp;
          if (klaarVoor && Date.now() - v.klaarOp >= MIN_WACHT) {
            var knop = vul(dc, d);
            if (!knop) return einde(false, "contactformulier niet compleet");
            var hd = dc.querySelector("[name$='hdPageLoad']");
            log("ingevuld, nu versturen (formulier " + Math.round((Date.now() - v.klaarOp) / 1000) + " s geladen; hdPageLoad=" + (hd ? hd.value : "?") + "; berichtlengte " + String(d.bericht || "").length + ")");
            /* Zelf versturen (een kunstmatige klik in het venster werd op ebora.nl niet verstuurd, 15-11):
               dezelfde velden als bij een klik, inclusief __VIEWSTATE/__EVENTVALIDATION/hdPageLoad en de knop. */
            fase = "fetch";
            clearInterval(t);
            var form = knop.form;
            var gegevens = new URLSearchParams();
            Array.prototype.forEach.call(form.elements, function (el) {
              if (!el.name || el.disabled) return;
              if ((el.type === "submit" || el.type === "button" || el.type === "image") && el !== knop) return;
              if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
              if (el.tagName === "SELECT" && el.multiple) {
                Array.prototype.forEach.call(el.options, function (o) { if (o.selected) gegevens.append(el.name, o.value); });
                return;
              }
              gegevens.append(el.name, el.value);
            });
            var actie = form.getAttribute("action") ? new URL(form.getAttribute("action"), dc.location.href).href : dc.location.href;
            log("versturen naar " + actie + " (" + gegevens.toString().length + " tekens)");
            fetch(actie, {
              method: "POST", credentials: "same-origin", redirect: "follow",
              headers: { "Content-Type": "application/x-www-form-urlencoded" },
              body: gegevens.toString()
            }).then(function (r) {
              return r.text().then(function (html) {
                log("antwoord Logic4: status " + r.status + (r.redirected ? " (doorverwezen naar " + r.url + ")" : "") + ", " + html.length + " tekens");
                beoordeel(r.status, html);
              });
            }).catch(function (e) {
              log("versturen mislukt: " + e);
              einde(false, "versturen mislukt");
            });
          } else if (tikken > 70) einde(false, "contactformulier niet bereikbaar");
          return;
        }
      }, 500);

      /* Antwoord van Logic4 beoordelen: alleen "gelukt" bij de melding "Het bericht is verzonden!" */
      function beoordeel(status, html) {
        var pd = new DOMParser().parseFromString(html, "text/html");
        var tekst = ((pd.title || "") + " " + ((pd.body && pd.body.textContent) || "")).replace(/\s+/g, " ");
        if (/bericht is verzonden|nachricht wurde (gesendet|versendet|verschickt)|message has been sent/i.test(tekst)) return einde(true);
        if (status === 403 || /attention required|you have been blocked|just a moment|beveiliging wordt geverifieerd|cloudflare/i.test(tekst))
          return einde(false, "geblokkeerd door de beveiliging van de website (status " + status + ")");
        if (status >= 400) return einde(false, "fout van de website (status " + status + ")");
        var samenvatting = pd.querySelector("[id*='validationSummary']");
        var melding = samenvatting && samenvatting.textContent.replace(/\s+/g, " ").trim();
        if (melding) log("melding van Logic4: " + melding.slice(0, 300));
        var naamNa = pd.getElementById(VELDEN.naam) || pd.querySelector("[name$='$" + VELDEN.naam + "']");
        log("formulier na versturen nog aanwezig: " + !!naamNa + (naamNa ? " (naam-veld: '" + (naamNa.getAttribute("value") || "") + "')" : ""));
        einde(false, melding ? "Logic4: " + melding.slice(0, 150) : "het formulier is niet verwerkt");
      }
    }

    window.addEventListener("message", function (ev) {
      if (ev.origin !== bronUrl.origin) return;
      var bijFrame = null;
      for (var i = 0; i < frames.length; i++) if (frames[i].frame.contentWindow === ev.source) bijFrame = frames[i];
      if (!bijFrame) return;
      var venster = bijFrame.frame.contentWindow;
      var d = ev.data || {};
      if (d.type === "ebora-kijkglas-hoogte") {
        if (bijFrame.inline) { smal = !!d.smal; gemeld = Math.max(400, Math.min(6000, Number(d.hoogte) || 0)); hoogte(); }
        return;
      }
      if (d.type === "ebora-kijkglas-laatste-stap") { voorbereid(); return; }
      if (d.type === "ebora-kijkglas-esc") { if (bijFrame.sluit) bijFrame.sluit(); return; }
      if (d.type !== "ebora-kijkglas-aanvraag") return;
      var antwoord = function (ok, fout) {
        venster.postMessage({ type: "ebora-kijkglas-antwoord", referentie: d.referentie, ok: ok, fout: fout || "" }, bronUrl.origin);
      };
      venster.postMessage({ type: "ebora-kijkglas-bezig", referentie: d.referentie }, bronUrl.origin);
      viaContactpagina(d, antwoord);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
