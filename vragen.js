/* Vragen bij de stappen van de kijkglas-configurator (Frank 26-12-2026). Per vraag en taal: [vraag, waarom het belangrijk is];
   tip = alleen voor de medewerker. Algemene vragen: scripts/configurator_samen/vragen.js. "k-<stap>" = de stap in config.steps. */
window.ACI_VRAGEN = {
  "product": {
    nl: ["Welk product stroomt erdoor of zit erin?", "Het product bepaalt welk glas, welke pakking en welk materiaal geschikt zijn."],
    en: ["Which product flows through it or is inside it?", "The product determines which glass, gasket and material are suitable."],
    de: ["Welches Produkt fließt hindurch oder ist darin?", "Das Produkt bestimmt, welches Glas, welche Dichtung und welches Material geeignet sind."] },
  "helder": {
    nl: ["Is het product helder, of donker of troebel?", "Door een donker of troebel product ziet u weinig zonder extra licht."],
    en: ["Is the product clear, or dark or cloudy?", "With a dark or cloudy product you see little without extra light."],
    de: ["Ist das Produkt klar, oder dunkel oder trüb?", "Bei einem dunklen oder trüben Produkt sieht man ohne zusätzliches Licht wenig."] },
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
