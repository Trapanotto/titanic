# Bibliothek der zweiten Klasse auf C-Deck

## Historischer Raum

[The Shipbuilder, Sonderausgabe 1911, „Second-class Library“](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt den Raum zwischen den beiden Treppen der zweiten Klasse. Die veröffentlichten 58 Fuß Breite und 40 Fuß Länge ergeben 17,6784 × 12,192 m im Modell. Die Höhe von 2,7432 m stammt aus der Deckvorgabe des Rundgangs. Der Raum orientiert sich am britischen Adamstil mit hellen Bergahornfeldern über einem Mahagonisockel, gepolsterten Mahagonimöbeln und Wiltonteppich.

Die [Gesamtansicht in Abb. 115](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/101-SecondClassLibrary-500.jpg) zeigt die längs laufenden Träger mit schlanken Säulen, die quer verlaufenden Deckenfelder, die Verteilung der Sitzgruppen und die große Vitrine am vorderen Ende. Der [Fensterentwurf in Abb. 116](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/102-WindowsInSecondClassLibrary-500.jpg) zeigt die paarweise Anordnung, das geschnitzte Mittelsäulchen und die seitlich gerafften Vorhänge. Beide Abbildungen sind Teil der [Ausgabe über die Schwesterschiffe](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-06-PassengerAccommodation.html).

Für die Details der Leuchten, die geschwungene Lehne der Sessel und das verglaste Regal diente eine [Aufnahme von Bedford Lemere & Co., 1914, National Maritime Museum G10777](https://www.rmg.co.uk/collections/objects/rmgc-object-20501) als Vorlage. Sie zeigt die Bibliothek der *Olympic* mit Blick nach Backbord. Die [Beschreibung der zweiten Klasse](https://en.wikipedia.org/wiki/Second-_and_third-class_facilities_on_the_Titanic#Second_class) nennt die Schreibtische an den Fenstern und die Nutzung als Leihbibliothek.

## Rundgang und Lektüre

Vom mittigen C-Deck-Eingang führt ein freier Gang zur verglasten Bücherwand. Die acht Schreibtische verteilen sich auf beide Fensterseiten. Vier davon tragen ein Buch auf einem geneigten Pult. Wer dort mit **R** Platz nimmt, öffnet den Band. Ein zweiter Druck auf **R** schließt ihn beim Aufstehen. Die vier deutschen Miniaturen „Über den Atlantik“, „Briefe von Bord“, „An der Reling“ und „Aus dem Hafen“ wurden eigens für den Rundgang geschrieben. Die gezeigten Titel, das aufgedruckte Jahr 1911 und die Einbände gehören zur Fiktion.

Der Raum hat 58 einzeln wählbare Sitzplätze, einen Echtzeitspiegel, zwei Reisende und einen Steward. Die genauen Farben und Stoffmuster, die Anordnung der einzelnen Sitzgruppen und Schreibutensilien sowie Bild und Spiegel an der Eingangswand sind rekonstruiert. Die sichtbare Promenade hinter den Fenstern bildet die gedeckte Außenansicht ab. Der Anschluss an das begehbare C-Deck erfolgt durch die Mitteltür.

## Prüfung

- `node --experimental-strip-types --test tests/library.test.mjs tests/floorPaths.test.mjs` prüft die zusammenhängende Bodenfläche, die Wege zu allen acht Schreibtischen, die Auswahl aller Sitzplätze, das einzelne Öffnen und Schließen der vier Bücher sowie die Bewegung der Personen.
- `node tests/library.mjs` nutzt die laufende lokale Vorschau auf Port 5188 oder die Umgebungsvariable `URL`. Es prüft die Spiegelung, das Platznehmen am Lesepult, die Rückkehr zur Tür und den Durchgang auf C-Deck. Die Vergleichsbilder liegen danach in `qa-runs/library/`.
