# Die Schiffskessel der Titanic

## Historische Grundlage

Der [Untersuchungsbericht von 1912, Abschnitt „Boilers“](https://www.govinfo.gov/content/pkg/SERIALSET-06179_00_00-019-0933-0000/pdf/SERIALSET-06179_00_00-019-0933-0000.pdf#page=30) nennt 15 Fuß 9 Zoll Durchmesser für beide Bauformen. Die 24 doppelseitigen Kessel waren 20 Fuß lang. Die fünf einseitigen Hilfskessel maßen 11 Fuß 9 Zoll. Das ergibt im Modell 4,8006 m Durchmesser und 6,096 bzw. 3,5814 m Länge. An jeder beheizten Stirnseite liegen drei Feuerungen, insgesamt 159.

[The Shipbuilder, Sonderausgabe 1911](https://www.encyclopedia-titanica.org/the-propelling-machinery.html) beschreibt den Betriebsdruck von 215 Pfund je Quadratzoll, die Abgaszüge und die Verteilung der Kessel auf sechs Räume. Für die Modellierung waren der [Querschnitt der Räume 1 und 2](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/45-SectionsThroughBoilerRoomsNos1and2-500.jpg), die [Werftaufnahme der Kessel](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/46-BoilersArrangedAtHarlandAndWolffsWorks-500.jpg) und die [Aufnahme der Abgaszüge](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/47-SetOfBoilerUptakes-500.jpg) besonders hilfreich. Der Schnitt zeigt die tiefere mittlere Feuerung. Das Werftfoto zeigt die genieteten Stöße und die noch unvollständig ausgerüsteten Stirnbleche.

[Sam Halpern, Titanic’s Prime Mover](https://www.encyclopedia-titanica.org/titanic-prime-mover.html) beschreibt den Verlauf der Rauchgase und den Feuerraum. [Feeding the Fires](https://www.titanicmodel.net/uploads/4/1/6/0/41607523/feeding_the_fires.pdf) erläutert den Unterschied zwischen der oberen Feuertür und der darunterliegenden Öffnung des Aschenkastens. Die [technische Beschreibung der Feuerungsanzeiger von 1911](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-04-PropellingMachinery.html) erklärt die zeitliche Abstimmung der Heizer, die unter anderem gleichzeitig offene, einander gegenüberliegende Feuertüren vermeiden sollte.

## Rundgang und Modell

Wer am Boden vor einer Feuerung steht und sie anblickt, öffnet mit **R** die zugehörige Tür. Der Riegel hebt sich und das Blatt dreht sich am linken Scharnier. Erneutes Betätigen schließt die Tür. Im Rundgang ist je Kesselraum eine Feuertür gleichzeitig offen. Beim Wechsel schließt die erste, bevor sich die zweite öffnet. Der Aschenkasten, die Ventile und die Instrumente sind Teil der Rekonstruktion.

- `src/scotchShell.ts` baut Mantel, Sättel, genietete Bänder, Stirnbleche mit echten Öffnungen, Rauchkästen, Abgashauben und Armaturen. Die Nummern laufen innerhalb eines Raums von 1 bis 5 bzw. 4. Dieselbe Kesselnummer steht an beiden Enden.
- `src/scotchDoors.ts` bündelt die Beschläge nach Material. Alle Türen und Riegel eines Raums nutzen wiederverwendbare Geometrie und eigene Bewegungsmatrizen.
- `src/scotchFinish.ts` erzeugt Eisenoberflächen mit Walzspuren, Rost und kleinen Vertiefungen. `src/scotchFire.ts` berechnet die Flammen entlang des Blickstrahls durch ein dreidimensionales Dichtefeld über dem modellierten Kohlebett. Ein lokales Licht und Funken folgen der aktiven Feuerung.
- `src/scotch.ts` verbindet das Modell mit der Blickrichtung und der Aktion im Spiel. Die Koordinaten bleiben relativ zum jeweiligen Kesselraum.

Höhe der Auflager, genaue Lage der Armaturen und Flansche, Türbeschläge, Beschriftung und Farbgebung sind aus den Vorlagen abgeleitet. Die Kesselnummern dienen der Orientierung. Zeigerbewegung, Glut und Flammen sind visuell simuliert. Die Modellierung umfasst den einsehbaren Brennraum und die äußere Ausrüstung. Sie bildet weder den vollständigen inneren Rohrsatz noch einen thermodynamischen Betrieb ab.

## Prüfungen

`node --experimental-strip-types --test tests/scotch.test.mjs` prüft alle 159 Zugriffspositionen, beide Kesseltypen, Blickrichtung, Riegelbewegung, den Wechsel auf die Gegenfeuerung und die Wiederverwendung der Ressourcen.

`node tests/scotch.mjs` nutzt die laufende lokale Vite-Vorschau auf Port 5188 oder die Umgebungsvariable `URL`. Der Test bedient in Kesselraum 3 die tiefere und die höhere Feuertür sowie eine Gegenfeuerung. In Raum 1 kontrolliert er die einseitige Ausführung mit geschlossener Rückseite. Die Vergleichsbilder liegen danach in `qa-runs/scotch/`.
