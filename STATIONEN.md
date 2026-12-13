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

Die [Grundrissprüfung](tests/layoutAudit.test.mjs) vergleicht auf zehn Ebenen die belegten Flächen des Gangrasters. Bei den eingerichteten Räumen unter A wird die Rumpfbreite an beiden Enden der Zelle berücksichtigt. Dazu kommen die freien Standorte vor 129 Fenstern und die 32 Schwellen zum Bootsdeck und zur A-Promenade. Der [Browsertest](tests/doorways.mjs) geht in beiden Richtungen über 74 Übergänge und prüft den vollständigen Weg zwischen Deck und Rauchzimmer.

Die 1.241 Verzeichniseinträge umfassen Räume und Zugänge. Große Säle und Teile der Maschinenanlage haben eigene lokale Koordinaten. Die Prüfung auf Überschneidungen im Gangraster erfasst dort die Zugänge. Sie belegt weder die maßstäbliche Lage jedes Saals im Rumpf noch die historische Identität aller 840 nummerierten Kabinen. Die [Quellenübersicht](QUELLEN.md) beschreibt den Stand der Kabinenaufteilung.

## Abstände im Rundgang

Die beiden rechten Spalten zeigen je Längsgang das größte Intervall zwischen zwei Türmitten oder zwischen Gangende und erster Tür. Einbezogen sind die beiden Wände desselben Gangs sowie die abzweigenden Seitenausgänge. Der [Abstandstest](tests/access.test.mjs) ermittelt diese Werte aus dem Gangraster. Sie helfen bei der Suche nach eintönigen Strecken. Die Breite eines Durchgangs und der Weg um Möbel oder durch einen Quergang bleiben dabei außen vor.

| Deck | Einträge | Davon nummeriert | Davon Übergänge | Backbord in m | Steuerbord in m |
| --- | ---: | ---: | ---: | ---: | ---: |
| Bootsdeck | 49 | 0 | 20 | 13,9 | 17,4 |
| A | 72 | 34 | 21 | 14,1 | 12,9 |
| B | 131 | 97 | 5 | 7,2 | 10,5 |
| C | 188 | 148 | 4 | 9,2 | 12,0 |
| D | 148 | 100 | 4 | 13,9 | 13,9 |
| E | 219 | 180 | 3 | 9,3 | 10,5 |
| F | 225 | 188 | 5 | 8,5 | 11,7 |
| G | 128 | 93 | 3 | 13,9 | 16,8 |
| Orlop | 45 | 0 | 2 | 20,9 | 23,5 |
| Tankdecke | 36 | 0 | 7 | 21,0 | 21,0 |

Ein nummerierter Eintrag kann zugleich der Zugang zu einer eigenen Szene sein. Die längste Strecke auf dem Orlop liegt an Steuerbord. Für die historische Prüfung ist dort zuerst der Verlauf der Ladungs- und Vorratsbereiche mit einem maßstäblichen Plan zu vergleichen.

## Lampenraum

Der [britische Untersuchungsbericht von 1912, Abschnitt C Deck](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) beschreibt den Lampenraum an Backbord am hinteren Ende des Vorschiffs. Er lag damit am vorderen Welldeck. Im Gangmodell liegt sein Zugang bei der 96-Meter-Station, neben dem Bereich für Ankergeschirr und Mannschaft.

## Fracht

Der [Abschnitt Below G Deck](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) zählt sechs vordere und einen achteren Laderaum einschließlich Zwischendecks. Das untere Orlop reichte durch Vorpiek und ersten Laderaum. Die [Tabelle der wasserdichten Abteilungen](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php) ordnet den vorderen Abteilungen A bis D Ladung, Kohle, Gepäck und Post zu. Hinter den Vorräten und der gekühlten Ladung lag weitere Fracht zwischen O und P.

Die Ziffern 1 bis 7 bezeichnen im Rundgang die sieben zugänglichen Frachtbereiche. Die sechs vorderen Zugänge folgen vom Bug aus aufeinander. Damit beide Längsgänge Zugang zur Ladung bieten, liegen die Türen im Modell abwechselnd an Backbord und Steuerbord. Der Zugang zu Nummer 7 liegt achtern hinter den Vorratsräumen. Die beiden Ziele des unteren Orlops liegen auf Höhe von Vorpiek und erstem Laderaum. Das Postlager liegt beim Übergang zur Schiffspost.

## Kohlenbunker

Die [Abteilungstabelle](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php) nennt die Kesselräume von Nummer 1 zwischen J und K bis Nummer 6 zwischen D und E. Die Durchgänge durch die Querbunker beschreibt der [Längsschnitt der Maschinenanlage](KESSELRAEUME.md). Im Rundgang liegt jeder nummerierte Bunker auf Höhe des zugehörigen Kesselraumzugangs auf der jeweils anderen Schiffsseite. Diese Aufteilung der Eingänge ist eine Modellentscheidung.

`tests/stations.test.mjs` prüft die Lage nach der Belegung aller Räume und der Anpassung an die Rumpfform. Der Test kontrolliert außerdem die eindeutige Zuordnung der Namen und die Reihenfolge der Zugänge.
