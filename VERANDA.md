# Die beiden Verandacafés auf A-Deck

[Die lokale Strecke](http://127.0.0.1:4188/?raum=veranda&ziel=rauchsalon) beginnt im Steuerbordcafé. Vom Eingang aus auf die achtere Promenade gehen, am Schacht entlang auf die andere Seite wechseln und das Backbordcafé betreten. Die Drehtür führt in den Rauchsalon. Im Spiel drehen die Glasflügel bei Annäherung zur Seite. Über die Gangtüren kann der Besucher das A-Deck in beiden Richtungen weiter erkunden.

## Vorlage

[The Shipbuilder, Sommer 1911, Abschnitt „Verandah Cafes and Palm Courts“](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt die Abmessungen von 30 mal 25 Fuß je Café, die breiten Außenfenster, die grünen Rankgitter und den einseitigen Durchgang zum Rauchsalon. Der [Grundriss von Rauchsalon und Veranden, Abb. 83](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/80a-PlanOfFirstClassSmokingRoom-Verandahs-PalmCourts.jpg) zeigt die beiden Fenstererker, die offenen Zugänge achtern und den Mittelbereich. Der zeitgenössische Bericht behandelt Olympic und Titanic gemeinsam.

## Modell

Die Innenmaße je Seite sind 9,144 mal 7,62 Meter. Jeder Fenstererker besteht aus drei Flächen mit Sprossen, Riegeln und einer profilierten Brüstung. Die Gitter tragen räumliche Efeuranken. An den Tischen stehen Korbsessel, Porzellan und Blumen. Bei Annäherung und Blick auf einen freien Stuhl bietet **R** das Sitzen an.

Die Promenade hinter den Cafés gehört zum begehbaren Raumpaar. Sie zeigt die Reling, Leuchten, Lüftungslamellen und Rettungsringe. Der Zugang zur großen Außenpromenade der Schiffsansicht führt über den A-Deck-Gang. Der zusätzliche Ganganschluss, die Breite des Promenadenstücks und die Verteilung der Möbel sind Modellentscheidungen. Die Veranden bilden zusammen eine Station im Verzeichnis. Es wurden keine Kabinennummern ergänzt.

## Prüfung

`node tests/isolated.mjs deckA` folgt dem Wegpfeil aus dem Steuerbordcafé über die Promenade und durch das Backbordcafé in den Rauchsalon. Dann geht es zurück und über den A-Deck-Gang zum Schreibzimmer. Der Test durchquert auch die Verbindung zwischen Schreibzimmer und Salon in beiden Richtungen. Während des Rundgangs setzt der Test keine Koordinaten.

`tests/gateways.test.mjs` prüft zusätzlich, dass die Kamera an beiden gemeinsamen Übergängen auf A ihre Weltposition beibehält. Die geometrische Erreichbarkeit der freien Flächen wird in `tests/floorPaths.test.mjs` geprüft.
