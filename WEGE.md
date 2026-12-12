# Öffentliche Innenräume

## Haupteingang der ersten Klasse

Die [Freitreppe](FREITREPPE.md) verbindet den oberen Eingang auf dem Bootsdeck mit den Ebenen A bis F. Auf D besteht ein direkter Durchgang zum [Empfangssalon](EMPFANG.md). Von dort führen zwei Durchgänge in den [Speisesaal](SPEISESAAL.md). Auf F lassen sich Schwimmbad und türkisches Bad direkt vom Treppenhaus erreichen.

## Vom Squashplatz zur Galerie

Der [zeitgenössische Bericht über die Passagierbereiche](https://www.encyclopedia-titanica.org/passenger-accommodation.html) verortet die Zuschauer am achteren Ende des Squashplatzes. [Titanic Pages](https://www.titanicpages.com/squashcourt) beschreibt die Ebenen des Spielfelds auf G und der Galerie auf F. Die spielbare Fassung erhält die volle Fläche des vorhandenen Spielfelds. Der obere Zugang und die 16 Stufen im hinteren Gang sind ein räumlicher Entwurf für den durchgehenden Rundgang. Die Türen auf F und G führen von beiden Decks in dieselbe Szene.

## Arbeitsgänge

Im Modell führen die Seitengänge in den Maschinenräumen um die Stirnseiten der Aggregate. Im Kesselraum liegt der Quergang am Eingang. Für die jetzt sichtbaren äußeren Kesselenden sind Feuerungstüren, Niete, Sockel und Rohrleitungen modelliert. Der [britische Untersuchungsbericht über die Maschinenanlage](https://titanicinquiry.org/BOTInq/BOTReport/botRepMach.php) unterscheidet einseitig und doppelseitig befeuerte Kessel. Die Szene zeigt ein gemeinsames Modell mit doppelseitiger Feuerung. Ausführung, Zahl und Anordnung der Kessel sind für den Rundgang vereinfacht. Zwölf Wartungsstege lassen sich links und rechts über Leitern erreichen. Im Maschinenraum liegen auf jeder Seite vier Ebenen, im Kesselraum zwei. Neben den Sprossen löst R den Auf- oder Abstieg aus. Höhe, Anordnung und Leitern sind für den Rundgang entworfen.

## Flächenprüfung

Der Test in `tests/floorPaths.test.mjs` zerlegt den Boden entlang der Kollisionskanten von Mobiliar, Säulen, Geländern und Wänden. Auch kleine Bereiche zwischen Hindernissen gehen so in die Prüfung ein. Von der Startposition aus müssen die freien Abschnitte auf dem modellierten Boden über Bewegungen in beiden Richtungen erreichbar sein. Ergänzende Laufwege führen durch den Schalterbereich des Zahlmeisters, um die Maschinen und über die Treppe zwischen Squashplatz und Galerie.

`tests/navigation.test.mjs` simuliert von jedem der 1.169 Einträge den geführten Rückweg zu einem gemeinsamen Treppenabsatz seines Decks. Der Start liegt innerhalb der eingerichteten Kabinen und Suiten oder am gangseitigen Ausgang separat geladener Bereiche. Ein zusätzlicher Test führt durch eine 60 cm breite Engstelle. Der Test prüft auch beide Laufrichtungen und den Rückweg für jeden Wartungssteg. `tests/ladders.mjs` kontrolliert im Browser den Aufstieg, zwei Markierungen übereinander, die Anweisungen für die Leitern und die Rückkehr auf den Boden beider Räume.

Der Test zur Flächenprüfung bezieht sich auf die im Spiel definierten Kollisionsflächen der separat geladenen Innenräume. Er kann weder die historische Anordnung belegen noch feststellen, ob jede sichtbare Fläche als betretbarer Boden erfasst wurde. Für die verknüpften Decks, Kabinen und Suiten gibt es eigene Tests.
