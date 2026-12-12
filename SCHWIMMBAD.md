# F-Deck · Schwimmbad erster Klasse

## Rundgang

Vom Treppenabsatz aus erreicht man den Umgang um das Becken. An der Steuerbordwand stehen drei Bänke mit je zwei Sitzplätzen. Auf der gegenüberliegenden Seite öffnen sich die Vorhänge von 13 Umkleiden beim Näherkommen. Die beiden Brausen am Gangende des Raums laufen, solange jemand in der jeweiligen Dusche steht.

Mit Blick zum Becken steigt man über **R** an der näheren Leiter ein. Die Bewegungstasten steuern das Schwimmen. **R** führt über die jeweils nähere Leiter zurück auf den Umgang. Auf den Bänken dient dieselbe Taste zum Hinsetzen und Aufstehen.

## Historische Grundlage

- [The Shipbuilder, Juni 1911, Abschnitt „Swimming Bath“ und Abb. 88](https://www.encyclopedia-titanica.org/passenger-accommodation.html) nennt die Lage an Steuerbord vor den türkischen Bädern und 30 × 14 Fuß als Beckenmaß. Das ergibt 9,144 × 4,2672 Meter.
- [Archibald Gracie, The Truth About the Titanic, Kapitel 1](https://www.gutenberg.org/files/67584/67584-h/67584-h.htm) schildert sein Bad am 14. April 1912 in erwärmtem Salzwasser. Seine Angabe von sechs Fuß Tiefe entspricht 1,8288 Metern.
- [Titanic Pages, Titanic Swimming Pool](https://www.titanicpages.com/swimmingpool) beschreibt 13 Umkleiden, zwei Duschen, Bullaugen und die Badezeiten. Die dort wiedergegebene Aufnahme des Schwesterschiffs Olympic dient als Vorbild für die hellen Spanten, die Handläufe, die Stützenreihe, den dunklen Streifen im Becken und die Leiter. Die englische Hinweistafel fasst die Öffnungszeiten und den Preis eines einzelnen Bades zusammen.

Der äußere Raum von 30 × 45 Fuß, die exakte Aufteilung der Kabinen, die zweite Leiter, die Farbgebung und die Einzelstücke der Ausstattung sind für den begehbaren Rundgang ausgearbeitet. Die Quellen dienen als Referenzen. Die Geometrie, Stoffe und Schilder entstehen im Programm.

## Darstellung des Wassers

Die Wasserlinie liegt 16 Zentimeter unter dem Umgang. Boden, Wände, Tritte und Leiterholme sind eigene Geometrien unter der Wasseroberfläche. Für jeden ihrer Eckpunkte berechnet der Shader die scheinbare Tiefe aus dem Brechungsgesetz. Die obere Ansicht stammt von einer zweiten, an der Wasserlinie gespiegelten Kamera. Die Wellen verformen beide Ansichten. Bei flachem Blickwinkel dominiert die Spiegelung, beim Blick nach unten treten Fliesen und Stufen hervor.

Überlagerte Wellen, über die Fliesen wandernde Lichtmuster und sechs zeitversetzt abklingende Wellenringe bilden die Bewegung im Becken ab. Die Beleuchtung des Wassers ist eine optische Näherung. Die Bewegung folgt vorgegebenen Wellen und den zurückgelegten Schwimmstrecken.

## Prüfung

```sh
node --experimental-strip-types --test tests/swimming.test.mjs tests/floorPaths.test.mjs
node tests/isolated.mjs swimming
```

Die Geometrietests prüfen die Maße, beide Wege, die Zugänge zu allen 15 Nebenräumen, die Vorhänge, die Brausen und die Wellenspur. Die Browserprüfung durchquert das Becken, prüft den Ausstieg an der anderen Leiter, den hörbaren Duschbetrieb über den Audiopegel und das Sitzen am Fenster. Unter `qa-runs/swimming` entstehen Ansichten aus Augenhöhe, von der Wasserlinie, unter der Dusche und bei Nacht.
