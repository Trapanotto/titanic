# Raumfolge und Wege an Bord

In den Gangplänen nimmt die Längskoordinate zum Bug hin zu. Backbord hat das Vorzeichen −1, Steuerbord +1. Die Werte in `src/stations.ts` steuern die Wahl der Zugänge im Gangraster. Sie geben keine vermessenen Türpositionen an.

## Vom Bootsdeck ins Rauchzimmer der Ingenieure

[Den Rundgang mit Wegpfeil starten](https://trapanotto.github.io/titanic/?ziel=rauchzimmer-der-ingenieure). Der [Plan bei Bob Read, Seite 17](https://www.titanic-cad-plans.website/wp-content/uploads/2023/06/An-Analysis-of-the-Layout-of-Water-Pipes-on-Titanic.pdf#page=17) zeigt auf Steuerbord die gemeinsame Wand von Rauchzimmer und Tankraum. Im Modell gehört das Fenster vor den beiden Sesseln zum Rauchzimmer. Die Außentür daneben führt durch einen gefliesten Quergang zum Längsgang. Am roten Teppich biegt man links ab und nimmt die erste Tür links.

Früher endeten die Seitenausgänge direkt am Längsgang. Bei 22 von 32 Türen auf Bootsdeck und A lagen die getrennt bestimmten Innen- und Außenpositionen längs des Schiffs um mehr als einen halben Meter auseinander. Der größte Versatz betrug 4,13 m. Die Türen verwenden jetzt auf beiden Seiten dieselbe Kennung und Längskoordinate. Die Quergänge überbrücken die Tiefe der angrenzenden Räume. Die Breite, Ausstattung und genaue Lage dieser Verbindungen sind im Modell rekonstruiert.

![Steuerbord am dritten Schornstein und gemeinsamer Längsschnitt](STATIONEN.svg)

Der obere Ausschnitt zeigt die Abstände im spielbaren Innenraum. Der 2,40 m breite Längsgang verbindet das Rauchzimmer bei −10,46 m und den Quergang bei −6,97 m. Der Tankraum schließt bei −13,95 m direkt an. Ein Schritt durch die Außentür überträgt die Position in die lokale Geometrie des Bootsdecks. Die Darstellung endet an dieser Schwelle. Die Schiffsbreite des Außenmodells und die Breiten der beiden Innenraumreihen sind noch getrennt modelliert.

## Schotten und durchgehende Achsen

Der untere Schnitt ordnet alle zehn Gangpläne auf derselben Meterachse an. Die 16 Längen aus der [Abteilungstabelle der britischen Untersuchung](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php) ergeben zusammen 850 Fuß. [Die Untersuchung zur Stabilität, Seite 10](https://www.titanicology.com/Titanica/Stability%26Trim.pdf#page=10) erläutert den Abstand der beiden Lote. Das Spiel setzt das vordere Lot an den senkrechten Modellbug bei 134,53 m und rechnet jede Länge mit 0,3048 m je Fuß um. Der Überhang am Heck bleibt außerhalb der Abteilungstabelle.

Die [gemeinsame Längsachse](src/shipSection.ts) legt im Spiel die Zugänge der sechs Kesselräume und der Kolbenmaschinen in die jeweiligen Schottbereiche. Die vier Schornsteinachsen bleiben bis D im Innenraster für Schächte frei. Diese Reservierung erfasst die Achsen. Der vollständige Querschnitt der Zu- und Abluftleitungen ist noch offen.

Die sieben Zugänge zur vorderen Freitreppe lagen zuvor zwischen 20,95 und 45,50 m. Sie treffen jetzt auf allen Ebenen von Bootsdeck bis F bei 36,50 m auf den Steuerbordgang. Die [britische Beschreibung der Treppen und Räume](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) liefert die Deckfolge. Die genaue Anschlussposition ergibt sich aus der Gangbreite und dem Treppenschacht des Modells. Auch die Eingänge zum Squashplatz und seiner Galerie auf G und F sowie zum Speisesaal der dritten Klasse auf E und F liegen jeweils übereinander. Beim Postlager auf Orlop beträgt der Versatz zur Schiffspost auf G noch 5,5 cm.

Die Zeichnung lässt sich mit `node tests/stationsDrawing.mjs --write` aus dem Grundriss neu erzeugen. Der Stationentest vergleicht die Datei mit den aktuellen Koordinaten.

## Abgleich der Decks

Der [britische Untersuchungsbericht von 1912](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) dient als Grundlage für die Schiffseiten und die Nachbarschaft der Räume. Auf dem Bootsdeck liegen Navigationszimmer und Kapitänskajüte an Steuerbord. Die Funkerkabine schließt innen auf Höhe der Funkstation an. Auf D liegen Krankenstation und Behandlung an Steuerbord und die Anrichte der zweiten Klasse an Backbord. Auf E liegen die Kabinen der ersten und zweiten Klasse und ihr Treppenzugang an Steuerbord, Matrosen und Ingenieursmesse an Backbord.

Die [Grundrissprüfung](tests/layoutAudit.test.mjs) vergleicht auf zehn Ebenen die belegten Flächen des Gangrasters. Bei den eingerichteten Räumen unter A wird die Rumpfbreite an beiden Enden der Zelle berücksichtigt. Dazu kommen die freien Standorte vor 131 Fenstern und die 32 Schwellen zum Bootsdeck und zur A-Promenade. Der [Browsertest](tests/doorways.mjs) geht in beiden Richtungen über 74 Übergänge und prüft den vollständigen Weg zwischen Deck und Rauchzimmer.

Die 1.289 Verzeichniseinträge umfassen Räume und Zugänge. Große Säle und Teile der Maschinenanlage haben eigene lokale Koordinaten. Die Prüfung auf Überschneidungen im Gangraster erfasst dort die Zugänge. Sie belegt weder die maßstäbliche Lage jedes Saals im Rumpf noch die historische Identität aller 840 nummerierten Kabinen. Die [Quellenübersicht](QUELLEN.md) beschreibt den Stand der Kabinenaufteilung.

## Offiziersquartiere und Kapitän

Der fünfte Offizier Harold Lowe schilderte vor dem [US-Senat](https://www.titanicinquiry.org/USInq/AmInq05Lowe03.php), auf welcher Schiffsseite seine Kollegen wohnten. Auf Steuerbord lagen die Räume des Kapitäns und die Kabine des vierten Offiziers. Auf Backbord folgen von vorn der leitende Offizier und die Offiziere eins, zwei, drei, fünf und sechs. Diese Reihenfolge und der Zugang zur Brücke über Navigationszimmer und Ruderhaus folgen der [Beschreibung der Offiziersquartiere](https://www.titanicpages.com/officersquarters). [Titanic Officers](https://www.titanicofficers.com/titanic_01_smith_09.html) beschreibt die Aufteilung der Kapitänswohnung in Wohnraum, Schlafzimmer und Bad.

Im Rundgang verbindet eine Innentür den Wohnraum mit dem Navigationszimmer, eine zweite das Schlafzimmer mit dem Privatbad. Die Lage der Türöffnungen, die Anschläge und die interne Verbindung zwischen Schlafraum und Bad sind für das Gangmodell rekonstruiert. Alle vier Räume behalten ihren eigenen Zugang vom Steuerbordgang. Vom Wohnraum gelangt man durch das Navigationszimmer und die hintere Steuerbordtür ins Ruderhaus. Zum Schlafzimmer führt der Weg über den Gang.

Die [beiden Türöffnungen](src/captainDoors.ts) sind im Bootsdeckgrundriss 1,12 m breit. Ihre Mitten liegen bei (56,75 m / 3,30 m) und (61,03 m / 8,70 m). Die Türflügel schwenken auf festen Scharnieren in Richtung Bad und Navigationszimmer. Die Kollisionsflächen bewegen sich mit. Die Einrichtung beider Räume bleibt beim Durchqueren sichtbar. Die [Durchgangstests](tests/captainDoors.test.mjs) prüfen freie Sicht und Anschläge am 3D-Modell, die geführten Wege in beiden Richtungen und die geschlossenen Türen in der Außenansicht.

Im [Kartenraum](https://trapanotto.github.io/titanic/?raum=kartenraum) liegen Zirkel und Lineale auf der Seekarte. Im [Navigationszimmer](https://trapanotto.github.io/titanic/?raum=navigationszimmer) stehen Instrumente und Arbeitsbücher. Die gezeichneten Küsten, die eingezeichnete Route und die privaten Hefte in den acht Quartieren sind für den Rundgang entworfen. Die Räume teilen sich die Wandverkleidungen des Gangmodells.

Die [Aussage Marconis vor der britischen Untersuchung](https://www.titanicinquiry.org/BOTInq/BOTInq26Marconi01.php) beschreibt die Ausrüstung für den Funkbetrieb. Der Rundgang zeigt die Stromversorgung in zwei Bereichen. Im [Funkmaschinenraum](https://trapanotto.github.io/titanic/?raum=funkmaschinenraum) stehen ein gekoppelter Maschinensatz und eine Schalttafel. Im [Akkumulatorenraum](https://trapanotto.github.io/titanic/?raum=akkumulatoren) sieht man die Batterien mit Kupferbrücken. Anzahl, Aussehen und Aufstellung der Einzelteile sind gestalterische Entscheidungen.

## Kabinendienst und Personal der ersten Klasse

Die [Auswertung der Mannschaftspläne bei Encyclopedia Titanica](https://www.encyclopedia-titanica.org/community/threads/crew-accommodations.54721/) nennt neun Zweibettkabinen für Stewardessen. Im Modell verteilen sich die sieben Kabinen für den Dienst in der ersten Klasse auf A, B, dreimal C, D und E. Der zweiten Klasse sind die beiden übrigen auf E und F zugeordnet. Die Zuordnung der Decks dient als Grundlage. Die genaue Längsposition, die Anordnung der Kojen und die Gegenstände auf den Schreibtischen sind rekonstruiert.

Achtern auf C liegen an Backbord die unnummerierten Kabinen von Obersteward, Restaurantleiter und Assistenzarzt. Für ihre Nachbarschaft, das Mahagoni und das zweifarbige Linoleum stützt sich das Modell auf die [Diskussion zur Kabine Andrew Latimers](https://www.encyclopedia-titanica.org/community/threads/where-did-andrew-latimer-sleep.54641/). Der Blick auf die geschlossene Promenade der zweiten Klasse fehlt im Modell noch.

[The Shipbuilder](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt eine Kleiderbügelei und einen eigenen Speiseraum für die Bediensteten der Passagiere. [Titanic Belfast](https://www.titanicbelfast.com/history-of-titanic/titanic-stories/titanic-food-for-all-classes) verortet den Eingang des Speisesalons auf C bei der Treppe und erwähnt die versilberten Serviettenringe. Der Rundgang setzt den Salon an die vordere Kante des achteren Treppenhauses. Die [Anrichte](https://www.encyclopedia-titanica.org/community/threads/the-aft-spiral-staircase.38659/) belegt die Nachbarzelle, die Bügelei eine Zelle am Backbordgang. Zahl und Verteilung der Tische sind für den begehbaren Raum rekonstruiert.

## Kühlanlage und Vorräte

Die [technische Beschreibung von J. & E. Hall](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-05-Refrigeration.html) ordnet die beiden horizontalen Doppelmaschinen an Backbord bei den Kolbenmaschinen an. Auf dem Orlop lagen darüber vier Verdampfer und drei vertikale Doppelpumpen, höher die Rücklauftanks der Solekühlung. Im Modell liegen die Ausrüstungen an Backbord zwischen den Schotten K und L. Die Rücklauftanks sind G zugeordnet. Das Modell teilt die Anlage auf mehrere begehbare Räume auf. Rohrverlauf, Instrumente und die Abmessungen der Maschinen sind vereinfacht.

Die [Beschreibung der Kühlräume in The Shipbuilder](https://www.encyclopedia-titanica.org/refrigerating-installation.html) unterscheidet nach Temperatur und Lagergut. Im achteren Orlop sind deshalb unter anderem gesonderte Kammern für Blumen, Gemüse, Hammelfleisch, Champagner und Mineralwasser eingerichtet. Eine weitere Kammer steht für die eigenen Vorräte des À-la-carte-Restaurants. Die einzelnen Lager liegen im Gangmodell auf derselben Ebene, während sich die historischen Vorräte über mehrere Decks verteilten. Gemäß der [Schottentabelle](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php) liegt der Zugang zur verderblichen Fracht zwischen N und O, der zum achteren Laderaum zwischen O und P.

## Abstände im Rundgang

Die beiden rechten Spalten zeigen je Längsgang das größte Intervall zwischen zwei Türmitten oder zwischen Gangende und erster Tür. Einbezogen sind die beiden Wände desselben Gangs sowie die abzweigenden Seitenausgänge. Der [Abstandstest](tests/access.test.mjs) ermittelt diese Werte aus dem Gangraster. Sie helfen bei der Suche nach eintönigen Strecken. Die Breite eines Durchgangs und der Weg um Möbel oder durch einen Quergang bleiben dabei außen vor.

| Deck | Einträge | Davon nummeriert | Davon Übergänge | Backbord in m | Steuerbord in m |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bootsdeck | 55 | 0 | 20 | 13,9 | 17,4 |
| A | 75 | 34 | 21 | 14,1 | 12,9 |
| B | 133 | 97 | 5 | 7,2 | 10,5 |
| C | 199 | 148 | 4 | 6,1 | 12,0 |
| D | 155 | 100 | 4 | 13,9 | 13,9 |
| E | 224 | 180 | 3 | 4,7 | 10,5 |
| F | 228 | 188 | 5 | 8,5 | 11,7 |
| G | 130 | 93 | 3 | 13,9 | 16,8 |
| Orlop | 53 | 0 | 2 | 20,9 | 23,5 |
| Tankdecke | 37 | 0 | 7 | 21,0 | 21,0 |

Ein nummerierter Eintrag kann zugleich der Zugang zu einer eigenen Szene sein. Die längste Strecke auf dem Orlop liegt an Steuerbord. Für die historische Prüfung ist dort zuerst der Verlauf der Ladungs- und Vorratsbereiche mit einem maßstäblichen Plan zu vergleichen.

## Nachtrag zu Schiffsführung und Dienstbereichen

Die [zusätzlichen Räume](src/seaService.ts) belegen 25 freie Felder des Gangmodells. Der [Geometrietest](tests/cabinSpace.test.mjs) prüft ihre Zuordnung und ihre Möblierung. Das [Ruderhaus](BRUECKE.md) ist Teil der Kommandobrücke und erhält keinen zusätzlichen Eintrag im Gangraster.

| Bereich | Grundlage | Übertragung ins Modell |
| --- | --- | --- |
| Bootsdeck | [Titanic Pages, Officers’ Quarters](https://www.titanicpages.com/officersquarters) führt Rauchzimmer, Anrichte, Toiletten und eine Kabine für die Stewards der Offiziere auf. | Der Quergang aufs Bootsdeck liegt an Steuerbord zwischen dem Rauchzimmer der Offiziere und der Kabine des vierten Offiziers. Die Türmitten folgen im Modell bei 48,82 m, 52,31 m und 55,79 m aufeinander. |
| A bis C | Der [Planschlüssel](https://www.encyclopedia-titanica.org/deck-plan-key.html) nennt einen achteren Lüfterraum auf A. [The Shipbuilder, Kitchens, Pantries, etc.](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt eigene Anrichten für Rauchsalons, Büfetts und Gesellschaftsräume. | Der Lüfterraum, die Anrichte beim Verandacafé, die Anrichten an den Rauchzimmern und der Teedienst bei der Bibliothek bilden diese Funktionen ab. Die Zuordnung jedes einzelnen Teedienstes zu einer eigenen Tür ist eine Rekonstruktion. |
| D | [The Shipbuilder](https://www.encyclopedia-titanica.org/passenger-accommodation.html) nennt Gemüsevorbereitung, Kohlenvorrat und Vorratskammer an Steuerbord sowie den Aufzug zu den gekühlten Vorräten, kalte Anrichten und Apparate zur Milchbereitung. | Die Küche erhält die drei Steuerbordräume und eine Ladestelle mit vergittertem Lastenkorb. Der Aufzug befördert im Rundgang keine Personen. Die Aufteilung in kalte Anrichte und Tee- und Milchküche dient der Darstellung der Geräte. |
| E und F | Der [Untersuchungsbericht](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) verortet Personalquartiere an Backbord und Wäscheräume beim Schwimmbad auf F. Die [Aufstellung der Mannschaftsquartiere](https://www.oocities.org/thetitanicsite/crewqsal.html) unterscheidet Personal für Speisesaal, Kabinen, Küche und Restaurant. | Vierbettgruppen zeigen die verschiedenen Dienste. Zahl, Maße und Bettverteilung der originalen Mannschaftsquartiere lassen sich daraus nicht ableiten. |
| G und Orlop | Der [Bericht zu den Decks C, G und unter G](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) beschreibt Maschinenwerkstatt und Gerätevorräte sowie den Zugriff über die vorderen Luken auf Gepäck und Post. Der [Orlop-Plan](https://titanic.fandom.com/wiki/Orlop_Deck) führt die Gepäckräume der ersten und zweiten Klasse zusammen. | Die Armaturen liegen an der Werkstatt, die Koffer beim Postlager. Es bleibt zu prüfen, wie groß die jeweiligen Abteilungen waren und an welchen Spanten ihre Zugänge lagen. |

## Lampenraum

Der [britische Untersuchungsbericht von 1912, Abschnitt C Deck](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) beschreibt den Lampenraum an Backbord am hinteren Ende des Vorschiffs. Er lag damit am vorderen Welldeck. Im Gangmodell liegt sein Zugang bei der 96-Meter-Station, neben dem Bereich für Ankergeschirr und Mannschaft.

## Fracht

Der [Abschnitt Below G Deck](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) zählt sechs vordere und einen achteren Laderaum einschließlich Zwischendecks. Das untere Orlop reichte durch Vorpiek und ersten Laderaum. Die [Tabelle der wasserdichten Abteilungen](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php) ordnet den vorderen Abteilungen A bis D Ladung, Kohle, Gepäck und Post zu. Hinter den Vorräten und der gekühlten Ladung lag weitere Fracht zwischen O und P.

Die Ziffern 1 bis 7 bezeichnen im Rundgang die sieben zugänglichen Frachtbereiche. Die sechs vorderen Zugänge folgen vom Bug aus aufeinander. Damit beide Längsgänge Zugang zur Ladung bieten, liegen die Türen im Modell abwechselnd an Backbord und Steuerbord. Der Zugang zu Nummer 7 liegt achtern hinter den Vorratsräumen. Die beiden Ziele des unteren Orlops liegen auf Höhe von Vorpiek und erstem Laderaum. Das Postlager liegt beim Übergang zur Schiffspost.

## Kohlenbunker

Die [Abteilungstabelle](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php) nennt die Kesselräume von Nummer 1 zwischen J und K bis Nummer 6 zwischen D und E. Die Durchgänge durch die Querbunker beschreibt der [Längsschnitt der Maschinenanlage](KESSELRAEUME.md). Im Rundgang liegt jeder nummerierte Bunker auf Höhe des zugehörigen Kesselraumzugangs auf der jeweils anderen Schiffsseite. Diese Aufteilung der Eingänge ist eine Modellentscheidung.

`tests/stations.test.mjs` prüft die Lage nach der Belegung aller Räume und der Anpassung an die Rumpfform. Der Test kontrolliert außerdem die eindeutige Zuordnung der Namen und die Reihenfolge der Zugänge.
