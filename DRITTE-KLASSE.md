# Die Speiseräume auf F-Deck

Der Rundgang führt vom achteren Zugang an der Anrichte vorbei zu zwei Durchgängen im Querschott. Im vorderen Raum führt eine breite Holztreppe zum Arbeitsgang auf E-Deck. Beide Speiseabteilungen und die Treppe liegen in derselben begehbaren Szene. 20 quer zur Schiffslängsachse stehende Tafeln tragen 473 Gedecke. Die kleineren Gruppen lassen neben Treppe und Anrichte mehr Platz. An jedem Stuhl funktioniert die Sitzinteraktion.

## Vorlagen für die Rekonstruktion

- [The Shipbuilder, Passenger Accommodation, 1911](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt die zwei Abteilungen über die ganze Schiffsbreite, 100 Fuß Gesamtlänge, 473 Plätze, Seitenfenster und weiß emaillierte Oberflächen. Die [historische Abbildung 118](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-06-PassengerAccommodation.html) zeigt die dunklen Tafeln, einzelne Stühle mit gebogener Rückenlehne, Decksbalken und Rundstützen. Die gemeinsame Veröffentlichung über die Schwesterschiffe dient als typologisches Vorbild.
- Der [britische Untersuchungsbericht über das Schiff](https://titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php) liefert 92 Fuß 6 Zoll Schiffsbreite und 8 Fuß 6 Zoll Deckshöhe. Der [Abschnitt zu den Unterkünften](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) verortet die Räume in benachbarten wasserdichten Abteilungen und beschreibt den 20 Fuß breiten Aufgang zum Arbeitsgang. Im Modell beträgt die lichte Breite des Treppenlaufs rund sechs Meter.
- Der [Plan von F-Deck](https://www.encyclopedia-titanica.org/titanic-deckplans/f-deck.html) und die [Beschreibung der dritten Klasse](https://en.wikipedia.org/wiki/Second-_and_third-class_facilities_on_the_Titanic) geben die Lage zu den Kesselschächten vor. Die verkleideten Schächte teilen die Speisefläche in Backbord- und Steuerbordseite.
- Die [Übersicht der Geschirrmuster](https://www.encyclopedia-titanica.org/a-look-at-the-china-patterns-used-on-titanic.html) und das [Ausstellungsheft zu Titanic-Funden](https://www.nieonline.com/tbtimes/downloads/supplements/2012_TITANIC.pdf#page=12) liefern die Vorlage für schlichtes weißes Geschirr mit roter Reedereiflagge. Die Menükarte an der Anrichte gibt die [Frühstücksauswahl vom 14. April 1912 laut Titanic Belfast](https://www.titanicbelfast.com/history-of-titanic/titanic-stories/titanic-food-for-all-classes/) wieder.

Die historische Platzzahl und die Hauptmaße bestimmen den Grundriss. Die Verteilung der Stühle auf die Tafeln, die genaue Lage von Durchgängen, Leuchten und Beschlägen sowie die Ausführung der Anrichte, der Uhr und der Gedecke sind gestalterische Rekonstruktionen. Der rechteckige Raum berücksichtigt die Innenverkleidung über Wandstärken und Kollisionsabstände. Die Schiffsbreite ist das Außenmaß. Im Spiel gibt es keine Quellenmarkierungen.

## Wege und Prüfung

Die beiden Längsgänge verlaufen bei x = ±3,84 m. Vom vorderen Quergang bei z = −0,886 m gelangt man zum Fuß der Treppe. Das Podest beginnt bei z = −5,785 m auf 2,5908 m Höhe. Geschlossene Seitenwangen schützen den Übergang zwischen beiden Ebenen.

`node --experimental-strip-types --test tests/third.test.mjs tests/floorPaths.test.mjs` prüft die zusammenhängende freie Fläche, alle 473 Sitzpositionen, sämtliche Tischreihen, beide Schottdurchgänge und die Treppe in beiden Richtungen. `node tests/third.mjs` startet eine eigene lokale Vite-Instanz und speichert elf Browseransichten unter `qa-runs/third`.
