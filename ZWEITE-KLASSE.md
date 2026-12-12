# Der Speisesaal der zweiten Klasse

Auf D-Deck hinter den Küchen öffnet sich der Saal über die gesamte Schiffsbreite. Vom Eingang aus blickt man über die langen Tafeln zur Anrichte. Beidseits führen Gänge weiter bis an die Fenster und um die Rückseite der Anrichte. Auf dem Spiegel erscheinen die Gäste, die Stewards und der eigene Standort im Raum.

## Historische Grundlage

Der [Bericht aus *The Shipbuilder* vom Juni 1911](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt einen 71 Fuß langen Saal mit Eichenvertäfelung in frühenglischem Stil und 394 Plätzen an langen Tischen mit Drehstühlen. Die räumliche Einordnung folgt dem [D-Deck-Plan auf Tafel IV](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/Plate4c-DeckPlansForSaloonDeckD.jpg). Der Raum im Modell misst 92 × 71 Fuß, rund 28,04 × 21,64 Meter.

[Die Abbildungen 113 und 114 aus *The Shipbuilder*](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-06-PassengerAccommodation.html) zeigen [den Saal mit gedeckten Tafeln](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/99-SecondClassDiningSaloon.jpg) und [eine Fenstergruppe im Detail](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/100-PanellingInSecondClassDiningSaloon-500.jpg). Im Modell finden sich die paarigen Fenster, gedrechselte Säulchen, geschnitzte Ranken, ein umlaufender Blattfries, die hellen Stützen, das Kleeblattmuster der Decke und die einzeln gefassten Glühlampen wieder.

Vom Schwesterschiff *Olympic* sind ein [Drehstuhl der zweiten Klasse](https://www.titanicmuseum.org/artefacts/second-class-dining-chair/) und eine [Linoleumfliese mit Lilienmotiv](https://www.titanicmuseum.org/artefacts/rms-olympic-second-class-linoleum-tile/) erhalten. Diese Stücke dienen als Vorlagen für Rückenlehnen, Armstützen, Polster und Bodenmuster. Der Museumsstuhl hat einen später ersetzten Fuß. Für die Platzzahl folgt die Szene der zeitgenössischen Schiffsbeschreibung.

## Räumliche Umsetzung

Die Quellen geben die Platzzahl vor. Die genaue Verteilung der Stühle, die Farbfolge des Bodens, die Form der Tischwäsche und die Bewegungen der Gäste sind Entscheidungen für diese Rekonstruktion. Sechs Querreihen bestehen jeweils aus vier Tafeln. Die zwölf äußeren Tafeln haben je 18, die acht langen inneren je 16 und die vier kürzeren je 12 Plätze. Hinzu kommen zwei Stühle an den Stirnseiten. Zusammen sind es 394 Plätze.

Alle Stühle lassen sich mit **R** benutzen und wieder verlassen. Auf jedem Platz liegen Porzellan mit blauem Rand und White-Star-Wimpel, Messer, Gabeln, Löffel und eine gefaltete Serviette mit Silberring. Die Gläser, Blüten und Blätter, das Salz- und Pfeffergestell und der Faltenwurf der Decken sind räumlich modelliert. Die eigenen Muster und Modelle entstehen im Browser. Die historischen Abbildungen dienen der Recherche.

## Prüfung

`node --experimental-strip-types --test tests/second.test.mjs` prüft jeden Platz von einem freien Standort hinter dem Stuhl, beide Richtungen des Rundwegs, die Verbindung aller begehbaren Flächen und die Bewegungen der drei Stewards über 45 simulierte Sekunden.

`node tests/second.mjs` verwendet die lokale Vorschau auf Port 5188 oder die Umgebungsvariable `URL`. Die Browserprobe prüft Hinsetzen, Aufstehen und den Rückweg am Ausgang. Sie speichert Ansichten von Tischen, Fensterpaar, Spiegel, Stirnplätzen, hinterem Quergang und Nachtbeleuchtung unter `qa-runs/second/`.
