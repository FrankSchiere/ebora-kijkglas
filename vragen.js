/* Vragen bij de stappen van de kijkglas-configurator (Frank 26-12-2026). Per vraag en taal: [vraag, waarom het belangrijk is];
   tip = alleen voor de medewerker. Algemene vragen: scripts/configurator_samen/vragen.js. "k-<stap>" = de stap in config.steps. */
window.ACI_VRAGEN = {
  "product": {
    nl: ["Welk product stroomt erdoor of zit erin?", "Het product bepaalt welk glas, welke pakking en welk materiaal geschikt zijn."],
    en: ["Which product flows through it or is inside it?", "The product determines which glass, gasket and material are suitable."],
    de: ["Welches Produkt fließt hindurch oder ist darin?", "Das Produkt bestimmt, welches Glas, welche Dichtung und welches Material geeignet sind."] },
  "helder": {
    nl: ["Is het product helder, of donker of troebel?", "Dit bepaalt welk glas het beste is, en of er extra licht nodig is."],
    en: ["Is the product clear, or dark or cloudy?", "This determines which glass is best, and whether extra light is needed."],
    de: ["Ist das Produkt klar, oder dunkel oder trüb?", "Das bestimmt, welches Glas am besten ist und ob zusätzliches Licht nötig ist."] },
  "kleur": {
    nl: ["Wilt u ook de kleur van het product kunnen zien?", "Voor alleen het niveau is reflexglas het duidelijkst. Voor de kleur is helder glas nodig, liefst met licht erachter."],
    en: ["Do you also want to see the colour of the product?", "For the level only, reflex glass is clearest. For the colour you need clear glass, preferably with light behind it."],
    de: ["Möchten Sie auch die Farbe des Produkts sehen?", "Nur für den Füllstand ist Reflexglas am deutlichsten. Für die Farbe ist klares Glas nötig, am besten mit Licht dahinter."] },
  "tril": {
    nl: ["Trilt de leiding, of komen er drukstoten voor?", "Een glazen buis kan daar niet tegen. Vensters in een metalen huis zijn dan veiliger."],
    en: ["Does the pipe vibrate, or do pressure surges occur?", "A glass tube cannot withstand that. Windows in a metal body are then safer."],
    de: ["Vibriert die Leitung, oder treten Druckstöße auf?", "Ein Glasrohr hält das nicht aus. Fenster in einem Metallgehäuse sind dann sicherer."] },
  "leeg": {
    nl: ["Moet de leiding helemaal leeg kunnen lopen?", "In veel kijkglazen blijft een beetje vloeistof staan. Dat telt bij voedsel, of als u vaak van product wisselt."],
    en: ["Must the pipe be able to drain completely?", "In many sight glasses a little liquid stays behind. That matters with food, or if you often change products."],
    de: ["Muss die Leitung vollständig leerlaufen können?", "In vielen Schaugläsern bleibt etwas Flüssigkeit stehen. Das zählt bei Lebensmitteln oder bei häufigem Produktwechsel."] },
  "zicht": {
    nl: ["Hoe groot moet het zicht minstens zijn?", "Dit is het deel waar u doorheen kijkt. De aansluitmaat is vaak anders; die zoeken wij erbij."],
    en: ["How large must the viewing area be at least?", "This is the part you look through. The connection size is often different; we will match it for you."],
    de: ["Wie groß muss die Sicht mindestens sein?", "Das ist der Teil, durch den Sie schauen. Die Anschlussgröße ist oft anders; wir suchen sie passend aus."] },
  "kijk": {
    nl: ["Wilt u rondom in het product kunnen kijken?", "Rondom kijken kan door een glazen buis. Twee vensters in een metalen huis zijn sterker."],
    en: ["Do you want an all-round view of the product?", "An all-round view needs a glass tube. Two windows in a metal body are stronger."],
    de: ["Möchten Sie das Produkt rundum sehen können?", "Rundumsicht geht nur mit einem Glasrohr. Zwei Fenster in einem Metallgehäuse sind robuster."] },
  "bouw": {
    nl: ["Zoekt u een compleet kijkglas of alleen een glasring?", "De glasring klemt u tussen uw eigen flenzen. Bouten, pakkingen en flenzen zitten er niet bij."],
    en: ["Do you need a complete sight glass or only a glass ring?", "You clamp the glass ring between your own flanges. Bolts, gaskets and flanges are not included."],
    de: ["Suchen Sie ein komplettes Schauglas oder nur einen Glasring?", "Den Glasring klemmen Sie zwischen Ihre eigenen Flansche. Schrauben, Dichtungen und Flansche sind nicht dabei."] },
  "venster": {
    nl: ["Hoeveel ruimte is er in de leiding?", "Het korte kijkglas heeft een venster van 50 mm. Het lange laat meer van het product zien."],
    en: ["How much space is there in the pipe?", "The short sight glass has a 50 mm window. The long one shows more of the product."],
    de: ["Wie viel Platz ist in der Leitung?", "Das kurze Schauglas hat ein Fenster von 50 mm. Das lange zeigt mehr vom Produkt."] },
  "norm": {
    nl: ["Volgens welke norm zijn uw flenzen?", "In Europa is dat meestal EN. De Amerikaanse maten zijn anders en passen er niet op."],
    en: ["To which standard are your flanges made?", "In Europe this is usually EN. American sizes differ and do not fit."],
    de: ["Nach welcher Norm sind Ihre Flansche?", "In Europa ist das meist EN. Amerikanische Maße sind anders und passen nicht."] },
  "draad": {
    nl: ["Welke schroefdraad zit er op de tank?", "Het kijkglas moet de tegenhanger hebben."],
    en: ["Which thread is on the tank?", "The sight glass needs the matching one."],
    de: ["Welches Gewinde hat der Behälter?", "Das Schauglas braucht das Gegenstück."] },
  "kader": {
    nl: ["Welke vorm moet het frame hebben?", "Belangrijk als het in een bestaande opening moet passen."],
    en: ["Which shape should the frame have?", "Important if it has to fit an existing opening."],
    de: ["Welche Form soll der Rahmen haben?", "Wichtig, wenn er in eine vorhandene Öffnung passen muss."] },
  "dn": {
    nl: ["Welke maat heeft de leiding (DN)?", "Het kijkglas moet dezelfde maat hebben. De maat van de leiding bepaalt ook hoe groot het zicht is."],
    en: ["What size is the pipe (DN)?", "The sight glass must have the same size. The pipe size also determines how large the view is."],
    de: ["Welche Größe hat die Leitung (DN)?", "Das Schauglas muss dieselbe Größe haben. Die Leitungsgröße bestimmt auch, wie groß die Sicht ist."] },
  "cert": {
    nl: ["Is een materiaalcertificaat nodig?", "Bij drukvaten is dat vaak verplicht. Het moet vooraf worden besteld, want achteraf kan het meestal niet."], tip: "Niets toezeggen: ACI kijkt per order na of het kan. Weet de klant het niet, klik dan op 'Weet ik niet' en reken het samen uit.",
    en: ["Is a material certificate required?", "For pressure vessels it is often mandatory. It must be ordered in advance, because afterwards it is usually not possible."],
    de: ["Wird ein Werkstoffzeugnis benötigt?", "Bei Druckbehältern ist es oft vorgeschrieben. Es muss vorab bestellt werden, nachträglich ist es meist nicht möglich."] },
  "vacuum": {
    nl: ["Kan er ook vacuüm ontstaan?", "Niet elk kijkglas kan zowel tegen druk als tegen vacuüm."], tip: "Dat gebeurt ook bij leegpompen, of als een tank na stomen afkoelt.",
    en: ["Can a vacuum also occur?", "Not every sight glass can withstand both pressure and vacuum."],
    de: ["Kann auch Vakuum entstehen?", "Nicht jedes Schauglas hält sowohl Druck als auch Vakuum aus."] },
  "k-category": {
    nl: ["Wilt u in een leiding kijken of in een tank?", "Voor een leiding en voor een tank zijn er verschillende kijkglazen."],
    en: ["Do you want to look into a pipe or into a tank?", "There are different sight glasses for pipes and for tanks."],
    de: ["Möchten Sie in eine Leitung oder in einen Behälter schauen?", "Für Leitungen und für Behälter gibt es verschiedene Schaugläser."] },
  "k-vorm": {
    nl: ["Wilt u een rond kijkglas of een langwerpig kijkglas?", "Door een langwerpig glas ziet u over een grotere hoogte hoe vol de tank is."],
    en: ["Would you like a round or an oblong sight glass?", "An oblong glass shows the level in the tank over a greater height."],
    de: ["Möchten Sie ein rundes oder ein längliches Schauglas?", "Durch ein längliches Glas sehen Sie den Füllstand über eine größere Höhe."] },
  "k-montage": {
    nl: ["Kan er aan de tank worden gelast, of moet het kijkglas erop worden geschroefd?", "Bij lassen wordt het vast met de tank verbonden. Schroeven kan op een bestaande flens of draad."],
    en: ["Can the tank be welded, or must the sight glass be screwed on?", "Welding makes a permanent connection to the tank. Screwing is possible on an existing flange or thread."],
    de: ["Kann am Behälter geschweißt werden, oder muss das Schauglas aufgeschraubt werden?", "Beim Schweißen wird es fest mit dem Behälter verbunden. Schrauben geht auf einem vorhandenen Flansch oder Gewinde."] },
  "vervang": {
    nl: ["Vervangt u een bestaand kijkglas van ACI? Welk type is het?", "Dan blijven alleen de keuzes over die bij dat type horen."], tip: "Het typenummer staat vaak op het kijkglas of op de oude bestelling. Ander merk? Vraag om een foto en de maten.",
    en: ["Are you replacing an existing ACI sight glass? Which type is it?", "Then only the choices that belong to that type remain."],
    de: ["Ersetzen Sie ein vorhandenes ACI-Schauglas? Welcher Typ ist es?", "Dann bleiben nur die Auswahlmöglichkeiten übrig, die zu diesem Typ gehören."] },
  "k-pressure_ps": {
    nl: ["Wat is de hoogste druk, ook bij een drukstoot?", "Het kijkglas moet die piek aankunnen, niet alleen de normale druk."],
    en: ["What is the highest pressure, including pressure surges?", "The sight glass must withstand that peak, not only the normal pressure."],
    de: ["Wie hoch ist der höchste Druck, auch bei einem Druckstoß?", "Das Schauglas muss diese Spitze aushalten, nicht nur den normalen Druck."] },
  "k-temperature": {
    nl: ["Hoe warm wordt het maximaal, ook bij het reinigen of stomen?", "De hoogste temperatuur bepaalt welk glas en welke pakking kunnen."],
    en: ["How hot does it get at most, including during cleaning or steaming?", "The highest temperature determines which glass and gasket are possible."],
    de: ["Wie heiß wird es höchstens, auch beim Reinigen oder Dämpfen?", "Die höchste Temperatur bestimmt, welches Glas und welche Dichtung möglich sind."] },
  "k-connection": {
    nl: ["Welke aansluiting zit er nu op de leiding of tank?", "Dan past het kijkglas zonder aanpassingen."], tip: "Een foto van de aansluiting voorkomt vergissingen.",
    en: ["Which connection is on the pipe or tank now?", "Then the sight glass fits without modifications."],
    de: ["Welcher Anschluss ist jetzt an der Leitung oder am Behälter?", "Dann passt das Schauglas ohne Anpassungen."] },
  "k-pressure": {
    nl: ["Welke PN- of Class-waarde staat er op de bestaande flens?", "De boutgaten moeten overeenkomen, anders past het niet."],
    en: ["Which PN or Class rating is marked on the existing flange?", "The bolt holes must match, otherwise it will not fit."],
    de: ["Welche PN- oder Class-Angabe steht auf dem vorhandenen Flansch?", "Die Schraubenlöcher müssen übereinstimmen, sonst passt es nicht."] },
  "k-nominal_size": {
    nl: ["Welke maat heeft de aansluiting?", "Meet bij twijfel de buitendiameter van de leiding of flens."],
    en: ["What size is the connection?", "If in doubt, measure the outside diameter of the pipe or flange."],
    de: ["Welche Größe hat der Anschluss?", "Messen Sie im Zweifel den Außendurchmesser der Leitung oder des Flansches."] },
  "k-type": {
    nl: ["Kunt u er van één kant bij, of van twee kanten?", "Met glas aan twee kanten valt er licht door het product. Dat helpt bij een donker of troebel product."],
    en: ["Can you reach it from one side or from both sides?", "With glass on both sides, light passes through the product. That helps with dark or cloudy products."],
    de: ["Ist es von einer Seite oder von beiden Seiten zugänglich?", "Mit Glas auf beiden Seiten fällt Licht durch das Produkt. Das hilft bei dunklen oder trüben Produkten."] },
  "k-glass": {
    nl: ["Wordt het glas erg heet, of komt er een sterk loog of zuur tegenaan?", "Niet elke glassoort kan daartegen."],
    en: ["Does the glass get very hot, or does it come into contact with a strong alkali or acid?", "Not every type of glass can withstand that."],
    de: ["Wird das Glas sehr heiß, oder kommt es mit starker Lauge oder Säure in Berührung?", "Nicht jede Glassorte hält das aus."] },
  "k-gasket": {
    nl: ["Wat komt er allemaal tegen de pakking aan, ook bij het reinigen?", "De pakking moet tegen het product én het reinigingsmiddel kunnen."],
    en: ["What comes into contact with the gasket, including during cleaning?", "The gasket must withstand both the product and the cleaning agent."],
    de: ["Womit kommt die Dichtung in Berührung, auch beim Reinigen?", "Die Dichtung muss das Produkt und das Reinigungsmittel vertragen."] },
  "k-wisser": {
    nl: ["Wordt het glas van binnen vies of beslaat het?", "Met een wisser maakt u het glas schoon zonder de installatie te openen."],
    en: ["Does the glass get dirty or fog up on the inside?", "With a wiper you clean the glass without opening the installation."],
    de: ["Wird das Glas innen schmutzig oder beschlägt es?", "Mit einem Wischer reinigen Sie das Glas, ohne die Anlage zu öffnen."] },
  "k-variante": {
    nl: ["Zijn er bijzondere eisen aan de uitvoering, bijvoorbeeld door het product of de omgeving?", "Dan kiezen we meteen de juiste uitvoering."],
    en: ["Are there any special requirements for the version, for example because of the product or the environment?", "Then we choose the right version straight away."],
    de: ["Gibt es besondere Anforderungen an die Ausführung, zum Beispiel wegen des Produkts oder der Umgebung?", "Dann wählen wir gleich die richtige Ausführung."] },
  "k-mantel": {
    nl: ["Kan er op die plek iets tegen het glas stoten?", "Een beschermmantel verkleint de kans op breuk."],
    en: ["Could something hit the glass in that location?", "A protective jacket reduces the risk of breakage."],
    de: ["Kann an dieser Stelle etwas gegen das Glas stoßen?", "Ein Schutzmantel verringert die Bruchgefahr."] },
  "k-zubehoer": {
    nl: ["Wilt u het glas ook kunnen schoonspoelen of extra beschermen?", "Dat bestelt u het makkelijkst meteen mee."],
    en: ["Would you also like to be able to rinse the glass or protect it further?", "It is easiest to order that at the same time."],
    de: ["Möchten Sie das Glas auch abspülen oder zusätzlich schützen können?", "Das bestellen Sie am einfachsten gleich mit."] },
};

/* Voor- en nadelen per type voor 'Ons advies' (Frank 26-12), uit ACI's eigen omschrijvingen en maatlijsten. apart = alleen voor een bijzonder doel. */
window.ACI_KENMERKEN = {
  "tweezijdig": { nl: "Glas aan twee kanten, zodat er licht door het product valt", en: "Glass on both sides, so light passes through the product", de: "Glas auf beiden Seiten, sodass Licht durch das Produkt fällt" },
  "kleurglas": { nl: "Met helder glas, zodat u ook de kleur ziet", en: "With clear glass, so you also see the colour", de: "Mit klarem Glas, sodass Sie auch die Farbe sehen" },
  "leeg": { nl: "Zonder dode ruimte, er blijft niets in staan", en: "No dead space, nothing stays behind", de: "Totraumfrei, es bleibt nichts zurück" },
  "rondom": { nl: "Rondom zicht op het product", en: "All-round view of the product", de: "Rundumsicht auf das Produkt" },
  "flens": { nl: "Direct op een bestaande flens te monteren", en: "Mounts directly on an existing flange", de: "Direkt auf einem vorhandenen Flansch zu montieren" },
  "tussen": { nl: "Past tussen twee flenzen en neemt weinig ruimte in", en: "Fits between two flanges and takes little space", de: "Passt zwischen zwei Flansche und braucht wenig Platz" },
  "draad": { nl: "Direct in de leiding te schroeven", en: "Screws directly into the pipe", de: "Direkt in die Leitung einzuschrauben" },
  "draadtank": { nl: "In de tank te schroeven, lassen is niet nodig", en: "Screws into the tank, no welding needed", de: "In den Behälter einzuschrauben, kein Schweißen nötig" },
  "gelast": { nl: "Vast ingelast, dus geen flenzen die kunnen lekken", en: "Welded in, so there are no flanges that can leak", de: "Fest eingeschweißt, daher keine Flansche, die undicht werden können" },
  "hogedruk": { nl: "Geschikt voor hoge druk", en: "Suitable for high pressure", de: "Für hohen Druck geeignet" },
  "vacuum": { nl: "Geschikt voor druk en vacuüm", en: "Suitable for pressure and vacuum", de: "Für Druck und Vakuum geeignet" },
  "licht": { nl: "Licht uitgevoerd en daardoor voordelig", en: "Lightweight and therefore economical", de: "Leicht ausgeführt und dadurch preiswert" },
  "groot": { nl: "Groot zichtvlak", en: "Large viewing area", de: "Große Sichtfläche" },
  "niveau": { nl: "Toont het niveau over een grote hoogte", en: "Shows the level over a great height", de: "Zeigt den Füllstand über eine große Höhe" },
  "hygiene": { nl: "Hygiënische uitvoering voor voeding en farmacie", en: "Hygienic version for food and pharmaceuticals", de: "Hygienische Ausführung für Lebensmittel und Pharma" },
  "norm": { nl: "Ontwerp volgens DIN 28120 voor drukvaten", en: "Design according to DIN 28120 for pressure vessels", de: "Ausführung nach DIN 28120 für Druckbehälter" },
  "mangat": { nl: "Sluit een mangat af en geeft zicht naar binnen", en: "Closes a manway and gives a view inside", de: "Verschließt ein Mannloch und gibt Sicht nach innen" },
  "drieweg": { nl: "Met drie aansluitingen, voor een splitsing", en: "With three connections, for a branch", de: "Mit drei Anschlüssen, für eine Abzweigung" },
  "stand": { nl: "In elke stand te monteren", en: "Can be installed in any position", de: "In jeder Lage einzubauen" },
  "reflex": { nl: "Leverbaar met reflexglas: bij een helder product ziet u het niveau goed", en: "Available with reflex glass: shows the level clearly with a clear product", de: "Mit Reflexglas lieferbar: zeigt bei klarem Produkt den Füllstand deutlich" },
  "transparant": { nl: "Leverbaar met doorzichtig glas, zodat er licht door een troebel product valt", en: "Available with transparent glass, so light passes through a cloudy product", de: "Mit transparentem Glas lieferbar, sodass Licht durch ein trübes Produkt fällt" },
  "wisser": { nl: "Leverbaar met een wisser om het glas schoon te maken", en: "Available with a wiper to clean the glass", de: "Mit einem Wischer zum Reinigen des Glases lieferbar" },
  "sproeier": { nl: "Leverbaar met een sproei-inrichting om het glas schoon te spoelen", en: "Available with a spray device to rinse the glass clean", de: "Mit einer Sprühvorrichtung zum Abspülen des Glases lieferbar" },
  "geenwisser": { nl: "Geen wisser of sproei-inrichting mogelijk", en: "No wiper or spray device possible", de: "Kein Wischer und keine Sprühvorrichtung möglich" },
  "webshop": { nl: "Meerdere uitvoeringen staan in onze webshop", en: "Several versions are in our web shop", de: "Mehrere Ausführungen sind in unserem Webshop" },
  "zwaar": { nl: "Zwaar uitgevoerd: bij lage druk is een lichter type voordeliger", en: "Heavy design: at low pressure a lighter type is more economical", de: "Schwere Ausführung: Bei niedrigem Druck ist ein leichterer Typ günstiger" },
  "buis": { nl: "De glazen buis is gevoelig voor stoten", en: "The glass tube is sensitive to impact", de: "Das Glasrohr ist stoßempfindlich" },
  "vensters": { nl: "Zicht door twee vensters, niet rondom", en: "View through two windows, not all round", de: "Sicht durch zwei Fenster, nicht rundum" },
  "enkelglas": { nl: "Glas aan één kant: in een donkere tank is extra licht nodig", en: "Glass on one side: a dark tank needs extra light", de: "Glas auf einer Seite: In einem dunklen Behälter ist zusätzliches Licht nötig" },
  "lassen": { nl: "Er moet aan de tank worden gelast", en: "The tank has to be welded", de: "Am Behälter muss geschweißt werden" },
  "vastgelast": { nl: "Zit vast in de leiding en is later niet los te nemen", en: "Fixed in the pipe and cannot be taken out later", de: "Fest in der Leitung und später nicht lösbar" },
  "klein": { nl: "Alleen voor kleine maten", en: "Only for small sizes", de: "Nur für kleine Größen" },
  "drukloos": { nl: "Alleen voor drukloze tanks", en: "Only for unpressurised tanks", de: "Nur für drucklose Behälter" },
  "lagedruk": { nl: "Alleen voor lage druk, tot {n} bar", en: "Only for low pressure, up to {n} bar", de: "Nur für niedrigen Druck, bis {n} bar" },
  "alleenmangat": { nl: "Alleen voor grote openingen, vanaf DN 300", en: "Only for large openings, from DN 300", de: "Nur für große Öffnungen, ab DN 300" },
  "alleendrieweg": { nl: "Alleen zinvol bij een splitsing in de leiding", en: "Only useful at a branch in the pipe", de: "Nur sinnvoll bei einer Abzweigung in der Leitung" },
};
window.ACI_TYPEN = {
  "typ-520": {"plus": ["tweezijdig", "tussen", "hogedruk"], "min": ["zwaar"]},
  "typ-520a": {"plus": ["tweezijdig", "flens", "hogedruk"], "min": ["zwaar"]},
  "typ-522": {"plus": ["tweezijdig", "draad", "hogedruk"], "min": ["zwaar", "klein"]},
  "typ-530": {"plus": ["tweezijdig", "flens"], "min": ["zwaar", "vensters"]},
  "typ-530a": {"plus": ["tweezijdig", "flens"], "min": ["zwaar", "vensters"]},
  "typ-531": {"plus": ["tweezijdig", "gelast"], "min": ["vastgelast"]},
  "typ-550": {"plus": ["tweezijdig", "flens", "stand"], "min": ["vensters"]},
  "typ-550v": {"plus": ["tweezijdig", "vacuum", "flens"], "min": ["vensters"]},
  "typ-550a": {"plus": ["tweezijdig", "flens", "stand"], "min": ["vensters"]},
  "typ-551": {"plus": ["tweezijdig", "draad"], "min": ["klein", "vensters"]},
  "typ-590": {"plus": ["tweezijdig", "drieweg", "hogedruk"], "min": ["alleendrieweg"], "apart": true},
  "typ-620": {"plus": ["rondom", "flens"], "min": ["buis"]},
  "typ-620a": {"plus": ["rondom", "flens"], "min": ["buis"]},
  "typ-622": {"plus": ["rondom", "draad"], "min": ["buis", "klein"]},
  "typ-640": {"plus": ["rondom", "tussen"], "min": ["buis"]},
  "typ-640a": {"plus": ["rondom", "tussen"], "min": ["buis"]},
  "typ-641": {"plus": ["rondom", "tussen"], "min": ["buis"]},
  "typ-670": {"plus": ["rondom", "tussen"], "min": ["buis"]},
  "typ-671": {"plus": ["rondom", "tussen"], "min": ["buis"]},
  "typ-321": {"plus": ["flens"], "min": ["enkelglas"]},
  "typ-321a": {"plus": ["flens"], "min": ["enkelglas"]},
  "typ-322": {"plus": ["flens", "hogedruk"], "min": ["zwaar", "enkelglas"]},
  "typ-322a": {"plus": ["flens", "hogedruk"], "min": ["zwaar", "enkelglas"]},
  "typ-325": {"plus": ["mangat"], "min": ["alleenmangat", "enkelglas"], "apart": true},
  "typ-392": {"plus": ["draadtank", "hogedruk"], "min": ["klein", "enkelglas"]},
  "typ-394": {"plus": ["draadtank", "hogedruk"], "min": ["klein", "enkelglas"]},
  "typ-317": {"plus": ["licht"], "min": ["drukloos", "lassen", "enkelglas"]},
  "typ-318": {"plus": ["licht"], "min": ["lassen", "enkelglas"]},
  "typ-318v": {"plus": ["vacuum", "licht"], "min": ["lassen", "enkelglas"]},
  "typ-320": {"plus": ["norm"], "min": ["lassen", "enkelglas"]},
  "typ-327": {"plus": ["hygiene"], "min": ["lassen", "klein", "enkelglas"], "hygienisch": true},
  "typ-390": {"plus": ["hogedruk"], "min": ["lassen", "enkelglas"]},
  "typ-390v": {"plus": ["vacuum"], "min": ["lassen", "enkelglas"]},
  "typ-330": {"plus": ["niveau"], "min": ["lassen"]},
  "typ-334": {"plus": ["groot", "licht"], "min": ["lassen"]},
  "typ-335": {"plus": ["niveau", "groot", "licht"], "min": ["lassen"]},
  "typ-336": {"plus": ["groot"], "min": ["lassen"]},
  "typ-337": {"plus": ["niveau"], "min": ["lassen"]},
};

/* Zichtmaat in mm per type en aansluitmaat, uit ACI's databladen (Di; bij langwerpige glazen de zichthoogte SL). De zichtmaat is vaak anders dan de DN-maat. */
window.ACI_ZICHT = {
  "typ-317": {"dn-50": 80, "dn-80": 100, "dn-100": 125, "dn-125": 150, "dn-150": 175, "dn-200": 225, "dn-300": 300, "dn-400": 370},
  "typ-318": {"dn-50": 80, "dn-80": 100, "dn-100": 125, "dn-125": 150, "dn-150": 175, "dn-200": 225, "dn-300": 305, "dn-400": 390},
  "typ-318v": {"dn-50": 80, "dn-80": 100, "dn-100": 125, "dn-125": 150, "dn-150": 175, "dn-200": 225, "dn-300": 305},
  "typ-320": {"dn-25": 48, "dn-40": 65, "dn-50": 80, "dn-80": 100, "dn-100": 125, "dn-125": 150, "dn-150": 175, "dn-200": 225, "dn-250": 280, "dn-300": 325},
  "typ-321": {"dn-40": 48, "dn-50": 65, "dn-80": 80, "dn-100": 100, "dn-125": 125, "dn-150": 125, "dn-200": 150},
  "typ-321a": {"nps-2": 65, "nps-3": 80, "nps-4": 100, "nps-5": 125, "nps-6": 125, "nps-8": 150},
  "typ-322": {"dn-40": 40, "dn-50": 50, "dn-80": 80, "dn-100": 100},
  "typ-322a": {"nps-1-1-2": 40, "nps-2": 50, "nps-3": 80, "nps-4": 100},
  "typ-325": {"dn-300": 175, "dn-350": 225, "dn-400": 280, "dn-450": 280, "dn-500": 325, "dn-600": 325, "dn-700": 325, "dn-800": 325},
  "typ-327": {"dn-25": 26, "dn-32": 32, "dn-40": 38, "dn-50": 50, "dn-65": 66, "dn-80": 81, "dn-100": 100, "dn-125": 125, "dn-150": 150},
  "typ-392": {"g-1-2": 15, "g-1": 25, "g-1-1-2": 40, "g-2": 40},
  "typ-394": {"g-1-2": 15, "g-1": 25, "g-1-1-2": 40, "g-2": 40},
  "typ-330": {"baulaenge-140-mm": 79, "baulaenge-170-mm": 124, "baulaenge-220-mm": 174, "baulaenge-250-mm": 204, "baulaenge-300-mm": 264, "baulaenge-310-mm": 264, "baulaenge-350-mm": 304, "baulaenge-370-mm": 324, "baulaenge-400-mm": 354, "baulaenge-500-mm": 454, "baulaenge-600-mm": 564, "baulaenge-620-mm": 564, "baulaenge-700-mm": 654, "baulaenge-740-mm": 694, "baulaenge-800-mm": 754, "baulaenge-930-mm": 884, "baulaenge-1000-mm": 954},
  "typ-334": {"baulaenge-270-mm": 200, "baulaenge-340-mm": 270, "baulaenge-410-mm": 340, "baulaenge-480-mm": 410, "baulaenge-550-mm": 480, "baulaenge-620-mm": 550, "baulaenge-690-mm": 620},
  "typ-335": {"baulaenge-270-mm": 200, "baulaenge-340-mm": 270, "baulaenge-410-mm": 340, "baulaenge-480-mm": 410, "baulaenge-550-mm": 480, "baulaenge-620-mm": 550, "baulaenge-690-mm": 620},
  "typ-336": {"baulaenge-250-mm": 180, "baulaenge-310-mm": 240, "baulaenge-370-mm": 300, "baulaenge-430-mm": 360, "baulaenge-490-mm": 420, "baulaenge-550-mm": 480, "baulaenge-610-mm": 540, "baulaenge-670-mm": 600},
  "typ-337": {"baulaenge-176-mm": 124, "baulaenge-226-mm": 174, "baulaenge-256-mm": 204, "baulaenge-316-mm": 264, "baulaenge-376-mm": 324, "baulaenge-436-mm": 384, "baulaenge-496-mm": 444, "baulaenge-536-mm": 484},
  "typ-390": {"21-3": 17, "26-9": 22, "33-7": 28, "42-2": 37, "48-3": 43, "60-3": 54, "76-1": 70, "88-9": 83, "114-3": 107, "139-7": 132, "168-3": 160, "219-1": 207, "273": 260, "323-9": 310, "355-6": 340},
  "typ-390v": {"21-3": 17, "26-9": 22, "33-7": 28, "42-2": 37, "48-3": 43, "60-3": 54, "76-1": 70, "88-9": 83, "114-3": 107, "139-7": 132, "168-3": 160, "219-1": 207, "273": 260, "323-9": 310, "355-6": 340},
};

// Glasmaat per type en aansluitmaat, voor het reserveglas (Frank 26-12). Alleen maten die vaststaan; ontbreekt een type, dan bepalen wij de maat.
// 320: glasdiameter en dikte per drukklasse staan in het datablad. 330 en 337: glas is steeds 16 mm langer dan het zicht, zonder de bruggen
// ("verdeckte Sicht") bij meer glazen achter elkaar; zo komt elke lengte uit op een maat uit DIN 7081. Breedte 34 en dikte 17 mm: alle lengtes
// bestaan alleen in die maat. l = glaslengte, n = aantal glazen in de armatuur.
window.ACI_GLAS = {
  "typ-320": { "dn-25": { d: 63, s16: 10 }, "dn-40": { d: 80, s16: 12 }, "dn-50": { d: 100, s16: 15 }, "dn-80": { d: 125, s10: 15, s16: 20 }, "dn-100": { d: 150, s10: 20, s16: 25 }, "dn-125": { d: 175, s10: 20, s16: 25 }, "dn-150": { d: 200, s10: 25, s16: 30 }, "dn-200": { d: 250, s10: 30, s16: 40 }, "dn-250": { d: 300, s10: 45 }, "dn-300": { d: 355, s10: 45 } },
  "typ-330": { "baulaenge-140-mm": { l: 95, n: 1 }, "baulaenge-170-mm": { l: 140, n: 1 }, "baulaenge-220-mm": { l: 190, n: 1 }, "baulaenge-250-mm": { l: 220, n: 1 }, "baulaenge-300-mm": { l: 280, n: 1 }, "baulaenge-310-mm": { l: 280, n: 1 }, "baulaenge-350-mm": { l: 320, n: 1 }, "baulaenge-370-mm": { l: 340, n: 1 }, "baulaenge-400-mm": { l: 370, n: 1 }, "baulaenge-500-mm": { l: 220, n: 2 }, "baulaenge-600-mm": { l: 280, n: 2 }, "baulaenge-620-mm": { l: 280, n: 2 }, "baulaenge-700-mm": { l: 320, n: 2 }, "baulaenge-740-mm": { l: 340, n: 2 }, "baulaenge-800-mm": { l: 370, n: 2 }, "baulaenge-930-mm": { l: 280, n: 3 }, "baulaenge-1000-mm": { l: 220, n: 4 } },
  "typ-337": { "baulaenge-176-mm": { l: 140, n: 1 }, "baulaenge-226-mm": { l: 190, n: 1 }, "baulaenge-256-mm": { l: 220, n: 1 }, "baulaenge-316-mm": { l: 280, n: 1 }, "baulaenge-376-mm": { l: 340, n: 1 }, "baulaenge-436-mm": { l: 400, n: 1 }, "baulaenge-496-mm": { l: 460, n: 1 }, "baulaenge-536-mm": { l: 500, n: 1 } },
};

// Verschillen uit de databladen waarmee een gelijke stand in ons advies wordt doorbroken (Frank 26-12: "extra vragen stellen die een onderscheid
// kunnen maken"). Ontbreekt een kenmerk bij een type, dan telt die vraag daar niet mee.
window.ACI_SOORT = {
  "typ-322a": { norm: "asme" },
  "typ-321a": { norm: "asme" },
  "typ-322": { norm: "en" },
  "typ-321": { norm: "en" },
  "typ-620": { norm: "en", kijk: "rondom", bouw: "compleet", venster: "v200" },
  "typ-620a": { norm: "asme", kijk: "rondom", bouw: "compleet", venster: "v200" },
  "typ-622": { kijk: "rondom", bouw: "compleet" },
  "typ-640": { norm: "en", kijk: "rondom", bouw: "ring" },
  "typ-640a": { norm: "asme", kijk: "rondom", bouw: "ring" },
  "typ-641": { norm: "en", kijk: "rondom", bouw: "ring" },
  "typ-670": { norm: "en", kijk: "rondom", bouw: "compleet", venster: "v50" },
  "typ-671": { norm: "en", kijk: "rondom", bouw: "compleet", venster: "v50" },
  "typ-520": { norm: "en", kijk: "vensters", bouw: "compleet" },
  "typ-520a": { norm: "asme", kijk: "vensters", bouw: "compleet" },
  "typ-522": { kijk: "vensters", bouw: "compleet" },
  "typ-530": { norm: "en", kijk: "vensters", bouw: "compleet" },
  "typ-530a": { norm: "asme", kijk: "vensters", bouw: "compleet" },
  "typ-531": { kijk: "vensters", bouw: "compleet" },
  "typ-550": { norm: "en", kijk: "vensters", bouw: "compleet" },
  "typ-550v": { norm: "en", kijk: "vensters", bouw: "compleet" },
  "typ-550a": { norm: "asme", kijk: "vensters", bouw: "compleet" },
  "typ-551": { kijk: "vensters", bouw: "compleet" },
  "typ-590": { norm: "en", kijk: "vensters", bouw: "compleet" },
  "typ-392": { draad: "buiten" },
  "typ-394": { draad: "binnen" },
  "typ-330": { kader: "recht" },
  "typ-334": { kader: "recht" },
  "typ-335": { kader: "ovaal" },
  "typ-336": { kader: "ovaal" },
  "typ-337": { kader: "ovaal" },
};
// Hoogste druk in bar per aansluitmaat (rij PS in het datablad): bij grotere maten mag er minder druk op. Niet genoemd = de grens van het type geldt.
window.ACI_PS = {
  // "*" = grens van het hele type volgens het datablad; ACI's configurator gaat hier hoger (40, 50 en 320 bar)
  "typ-330": { "*": 35 }, "typ-550a": { "*": 40 }, "typ-390": { "*": 250 },
  // met wisser SGW zit er een gat in het glas: veel minder druk. Glas en grens uit ACI's prijslijst 320 en SGW (08/2025).
  "typ-320+wisser": { "dn-50": 8, "dn-80": 5, "dn-100": 5, "dn-125": 8, "dn-150": 5, "dn-200": 4, "dn-250": 4, "dn-300": 4 },
  "typ-620": { "dn15": 16, "dn-20": 16, "dn-25": 16, "dn-32": 16, "dn-40": 16, "dn-50": 16, "dn-65": 10, "dn-80": 10, "dn-100": 10, "dn-125": 8, "dn-150": 7, "dn-200": 5 },
  "typ-620a": { "nps-1-2": 16, "nps-3-4": 16, "nps-1": 16, "nps-1-1-2": 16, "nps-2": 16, "nps-3": 10, "nps-4": 10, "nps-6": 7, "nps-8": 5 },
  "typ-640": { "dn-10": 16, "dn15": 16, "dn-20": 16, "dn-25": 16, "dn-32": 16, "dn-40": 16, "dn-50": 16, "dn-65": 16, "dn-80": 16, "dn-100": 16, "dn-125": 16, "dn-150": 16, "dn-200": 16, "dn-250": 10, "dn-300": 10, "dn-350": 10, "dn-400": 10, "dn-450": 10, "dn-500": 10 },
  "typ-640+acryl": { "dn-10": 16, "dn15": 16, "dn-20": 16, "dn-25": 16, "dn-32": 16, "dn-40": 16, "dn-50": 16, "dn-65": 16, "dn-80": 10, "dn-100": 10, "dn-125": 10, "dn-150": 8, "dn-200": 8, "dn-250": 8, "dn-300": 6, "dn-350": 6, "dn-400": 6, "dn-450": 6, "dn-500": 6 },
  "typ-640a": { "nps-1-2": 20, "nps-3-4": 20, "nps-1": 20, "nps-1-1-4": 20, "nps-1-1-2": 20, "nps-2": 20, "nps-2-1-2": 20, "nps-3": 20, "nps-4": 20, "nps-5": 19, "nps-6": 16, "nps-8": 15, "nps-10": 10, "nps-12": 10, "nps-14": 10, "nps-16": 10, "nps-18": 10, "nps-20": 10 },
  "typ-640a+acryl": { "nps-1-2": 19, "nps-3-4": 18, "nps-1": 16, "nps-1-1-4": 16, "nps-1-1-2": 16, "nps-2": 16, "nps-2-1-2": 14, "nps-3": 14, "nps-4": 10, "nps-5": 10, "nps-6": 8, "nps-8": 8, "nps-10": 6, "nps-12": 6, "nps-14": 6, "nps-16": 6, "nps-18": 6, "nps-20": 6 },
  "typ-641": { "dn-10": 40, "dn15": 40, "dn-20": 40, "dn-25": 40, "dn-32": 40, "dn-40": 40, "dn-50": 40, "dn-65": 25, "dn-80": 25, "dn-100": 25, "dn-125": 20 },
  "typ-671": { "dn15": 40, "dn-20": 40, "dn-25": 40, "dn-32": 30, "dn-40": 25, "dn-50": 25, "dn-65": 25, "dn-80": 25, "dn-100": 25, "dn-125": 20 },
};
// Hoogste druk in bar per pakking en per glas, uit de tabel "Betriebsbedingungen" (DRUCK) in de databladen 330, 392, 530, 550, 551, 640A en 641
// (Frank 26-12: "Zijn er nog andere accessoires die druk beperken?"). ACI's eigen configurator laat FKM, NBR, siliconen en EPDM tot 25 bar toe,
// maar de databladen zetten daar een kruis; wij houden het datablad aan. Grafiet heeft geen aparte grens. Uitzondering per type gaat voor.
window.ACI_PAK = { "*": { fkm: 16, nbr: 16, silikon: 16, epdm: 16, ptfe: 40, "klingersil-c4400": 40 }, "typ-641": { fkm: 25 } };
window.ACI_GLASDRUK = { "typ-330": { "borosilikatglas-ungehaertet": 16 } };
