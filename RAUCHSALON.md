# Rauchsalon der ersten Klasse

Der Rauchsalon auf dem achteren A-Deck misst über die Erker 63 Fuß in der Breite. Die Seitenschiffe sind 65 Fuß lang, die lichte Höhe beträgt 12 Fuß und 3 Zoll. Der Kamin liegt mittschiffs an der Achterwand. Zwei vordere Türen flankieren den Schacht. Die rückwärtige Drehtür führt ins Verandacafé an Backbord.

## Historische Vorlagen

- [The Shipbuilder, Sommer 1911, Abb. 82 bis 84](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-06-PassengerAccommodation.html) und der [Grundriss in Abb. 83](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/80a-PlanOfFirstClassSmokingRoom-Verandahs-PalmCourts.jpg) liefern Maße, Zugänge, Kamin, Sitzgruppen und Ausführung der Mahagonivertäfelung mit Perlmutteinlagen.
- [Robert John Welch, Aufnahme H1548](https://commons.wikimedia.org/wiki/File:SmokeRoom.jpg) und die [Ansicht zur Kaminwand](https://commons.wikimedia.org/wiki/File:First_Class_Smoking_Room_Olympic.jpg) zeigen die Olympic. Vor allem die Messingleuchter, Deckengesimse, Sitzschalen, gedrechselten Tischfüße, die Spiegel an den Trennwänden und das vierblättrige Bodenmuster orientieren sich an diesen Aufnahmen.
- [White Star Line, Broschüre von 1911](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/WhiteStarLineBrochure-OlympicAndTitanic-1911.html) beschreibt geprägtes grünes Leder. [Titanic International Society](https://titanicinternationalsociety.org/wp-content/uploads/2009/08/titanicinformationbooklet.pdf#page=7) nennt Norman Wilkinsons *Plymouth Harbor* über dem Kamin. Die [Diskussion der Baumaße](https://www.encyclopedia-titanica.org/community/threads/size-of-the-first-class-smoking-room.50787/) ergänzt Angaben zu Fensterbreiten, Bild und Kaminsims.

## Umsetzung

Die Anordnung folgt dem zeitgenössischen Plan mit vier schräg auslaufenden Fensternischen und zwei Querschirmen. Die kleinen Abstände zwischen Tischgruppen und Säulen sind für die begehbare Kamera angepasst. Die 102 auswählbaren Plätze beschreiben das Modell. Die Türen zur Veranda drehen zur Seite, damit auch beim Richtungswechsel ein freier Laufweg bleibt. Die Einbauten hinter der Täfelung wie Schacht und Servicebereich sind außerhalb des begehbaren Raums.

Die Sessel und Sofas haben profilierte Polsterschalen mit umlaufendem Keder. Das Linoleum, die Lederprägung, die Perlmuttmuster, sechs Glasbilder, das Zifferblatt und eine eigene Hafenansicht entstehen im Browser. Historische Abbildungen dienen nur als Vorlagen. Die Glasbilder reagieren auf die Tageszeit. Beide Spiegel nutzen die Reflexionskamera des Rundgangs.

Im schwarzen Rost liegen einzelne Kohlestücke. Ein Shader integriert bewegte Flammen entlang des Blickstrahls. Die flackernde Lichtquelle beleuchtet den Marmorsims und den Boden. Das Knistern entsteht per Web Audio aus kurzen gefilterten Geräuschimpulsen. Abstand und Blickrichtung regeln Lautstärke, Filter und Stereoposition.

## Lokale Prüfung

- `node tests/smoking.mjs` prüft im laufenden Rundgang beide Richtungen der Verandaverbindung, die Erreichbarkeit aller 102 Sitzplätze, die Bewegung von vier Gästen und einem Steward sowie Stereolage, Entfernung und Stummschaltung des Kaminfeuers. Neun Ansichten landen in `qa-runs/smoking`.
- `node --experimental-strip-types --test tests/floorPaths.test.mjs` prüft, ob sämtliche freien Flächen vom Einstieg erreichbar sind.
