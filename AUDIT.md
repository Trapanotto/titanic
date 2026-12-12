# Audit und Architekturentscheidung

Geprüft wurde der öffentliche [Stand a23a34b](https://github.com/Trapanotto/titanic/tree/a23a34b85589a388ed209e05b4ea91ebf470cf87). Die neue Anwendung liegt in einer eigenen Git-Historie. Ausgangspunkt für ihre Rekonstruktion waren historische Beschreibungen und die Antworten zum gewünschten Erlebnis. Der Neubau enthält keine importierten Module, Geometriedaten, Testdateien oder Bilder aus dem alten Projekt.

## Ergebnis der Prüfung

Der Altstand ließ sich lokal bauen. Auch `node tools/smoke.mjs --all --bake` bestand mit dem Profil high. Vor dem Zusammenfassen zählte der Test 58.594 Meshes. Danach verblieben 5.944 Meshes. Die gesamte Testszene umfasste 18.141.195 Dreiecke, 12.684 Kollisionskörper und 142 Infopunkte. Für den zusammengefassten Teil meldete das Programm 816 MB Vertexdaten. Dieser Test baut bewusst alle Bereiche und verwendet einen Canvas-Ersatz. Die Zahlen belegen weder den tatsächlichen Speicherbedarf eines einzelnen Bildes noch die Bildrate eines Besuchers.

### Wichtigste Befunde

| Gewicht | Beleg im alten Stand | Auswirkung und Entscheidung |
| --- | --- | --- |
| Hoch | [Deckaufbau](https://github.com/Trapanotto/titanic/blob/a23a34b/src/main.js#L317-L385) und [Streaming](https://github.com/Trapanotto/titanic/blob/a23a34b/src/app/stream.js#L1-L115) | Der erste Durchlauf baut die logischen Daten aller Innenbereiche zusammen mit Geometrie auf. Beim erneuten Aufbau werden Registrierungsmethoden und Zustände der Welt zeitweise ersetzt. Das koppelt Nachladen, Fehlerbehandlung und globale Daten. Der Neubau kennt Ziele und Maße vor jedem 3D-Aufbau. Eine Station entsteht in einer eigenen Gruppe, die erst nach Prüfung den Vorgänger ablöst. |
| Hoch | [Laufende Aktualisierung](https://github.com/Trapanotto/titanic/blob/a23a34b/src/main.js#L155-L189) | Ein Fehler während des Weltupdates überspringt die anschließenden Aktualisierungen inklusive Deckstreaming. Nach fünf Meldungen können wiederkehrende Fehler unsichtbar bleiben. Im Neubau führt ein gescheiterter Einstieg zu einer sichtbaren Fehlermeldung. Die Tests laden jedes Ziel einzeln. |
| Hoch | [Beschreibung des Modells](https://github.com/Trapanotto/titanic/blob/a23a34b/README.md) und [interner Geometriebericht](https://github.com/Trapanotto/titanic/blob/a23a34b/docs/AUDIT_BRIEF.md) | Die README nennt rund 1.100 Räume und zugleich vereinfachte Kabinennummern und Grundrisse. Die Modellmenge vermittelt mehr historische Sicherheit, als die Dokumentation trägt. Der Neubau dokumentiert Quellen und Grenzen getrennt vom spielbaren Verzeichnis. Die Zahl der Wege und Türen ist kein Maß für die historische Genauigkeit. |
| Mittel | [Grafikstufe](https://github.com/Trapanotto/titanic/blob/a23a34b/src/main.js#L65-L73) | Bei einem erkannten Parameter ist der rechte Zweig der Oder-Bedingung ohnehin wahr. Damit sperrt die Liste der zulässigen Profile keine explizite Auswahl. Das kann als Debugfunktion gewollt sein, die Bedingung gibt darüber keine klare Auskunft. Der Neubau trennt eine vom Besucher gewählte Sparstufe von der Bildgestaltung. |
| Mittel | [Zeit und Kamera](https://github.com/Trapanotto/titanic/blob/a23a34b/src/app/sinking.js#L103-L131) und [Ende des Films](https://github.com/Trapanotto/titanic/blob/a23a34b/src/app/sinking.js#L1138-L1165) | Die feste Kamera passt zum bestätigten Konzept. Für die Rückkehr wird die URL neu geladen. Jetzt berechnet eine Zeitfunktion die Inszenierung, und das vorhandene Modell wird beim Wechsel neu ausgerichtet. So funktionieren Pause und Rücksprung ohne Seitenwechsel. |
| Mittel | [Auslieferung](https://github.com/Trapanotto/titanic/blob/a23a34b/.github/workflows/pages.yml) und [Prüfprogramm](https://github.com/Trapanotto/titanic/blob/a23a34b/tools/smoke.mjs) | Die alte Pipeline baut und veröffentlicht, ohne den vorhandenen Geometrietest oder einen echten WebGL-Test auszuführen. Das lokale Paket-Audit meldete für den alten Entwicklungsstand zwei betroffene Abhängigkeiten, esbuild und Vite. Der Neubau enthält ein neues Paketverzeichnis mit festgeschriebenen Versionen, Modelltests, einen Browserparcours und einen vollständigen Filmtest. Keine Veröffentlichung eingerichtet. |

## Architektur des Neubaus

* `catalog.ts` ist der deutschsprachige Katalog. Einheiten werden am Eingang von Fuß in Meter umgerechnet. `walk.ts` löst die Bewegung mit kurzen Teilschritten und getrennten Achsen.
* `craft.ts` sammelt Transformationen je Geometrie und Material. Dieselbe Form wird über Instanzen wiederholt. `hull.ts` und `yard.ts` beschreiben Schiff und Ausrüstung. Die Räume verwenden eigene lokale Koordinaten. `rooms.ts`, `works.ts`, `stair.ts`, `furniture.ts` und `ornament.ts` erzeugen den jeweils sichtbaren Bereich.
* `company.ts` und `tailoring.ts` erzeugen Figuren mit Gelenken und profilierten Oberflächen. `encounters.ts` enthält kurze, erfundene Gespräche und Wegziele. Die dargestellten Personen sind fiktiv.
* `sequence.ts` definiert den 74-sekündigen Film. Schiffsbewegung, Licht, Absenken der Boote, Flugbahnen und Kamera werden aus der Filmzeit berechnet. `spray.ts`, `atlantic.ts`, `lens.ts` und `sound.ts` liefern die Umgebungs- und Bildeffekte.
* `voyage.ts` hält den Renderer, die Kamera und die aktive Szene. `main.ts` verwaltet Menüs und Eingaben. Für den WebGL-Test gibt es nur im Entwicklungsbuild einen ausdrücklich aktivierten Testzugang.

## Erweiterung des Rundgangs

* `manifest.ts` verwaltet die Türen. `lodging.ts` trennt die einzelnen Ausstattungsmerkmale von der Platzierung entlang der Gänge. `passages.ts` erzeugt Decks und Treppen sowie Türen und den aktiven Raum. `fitout.ts`, `appointments.ts`, `basin.ts` und `pullman.ts` stellen die zugehörigen Möbel und Beschläge bereit.
* `glass.ts` berechnet aus Betrachterposition und Spiegelöffnung eine asymmetrische Projektion. Die Spiegelebene begrenzt das Sichtvolumen nach vorn. Ein wiederverwendeter HDR-Bildpuffer reicht für die jeweils eingerichtete Kabine. Der Besucher ist nur im Reflexionsdurchlauf sichtbar. Mehrere gleichzeitig sichtbare Spiegel würden zusätzliche Bildpuffer oder ein gemeinsames Texturatlas-Verfahren benötigen.
* `pilot.ts` ermittelt Aktionen und Übergänge. `swim.ts` ermittelt Höhe und Eintauchen an derselben zeitabhängigen Wasseroberfläche wie der Shader. `foley.ts` mischt lokal gespeicherte Geräusche mit synthetischen Klängen. In der Ferne haben Figuren weniger Geometrie. In der Nähe bewegen sich zusätzlich Augenlider, Kopf und Kleidung.

## Offene Arbeit für eine vollständige Rekonstruktion

1. Alle Decks anhand maßstäblicher, für diesen Zweck nutzbarer Pläne in einem gemeinsamen Koordinatensystem erfassen. Spanten, Raumgrenzen, Durchgänge und Treppen als prüfbare Datensätze mit Quellenangabe führen. Gänge und Kabinen sind verbunden. Separat geladene Salons und Außenbereiche müssen noch physisch in diese Geometrie eingepasst werden.
2. Die Raumpläne durch historische Fachleute gegenprüfen lassen. Besonders Ankerausrüstung, Schotten, Aufbauten, die Sitzordnung und die Maschinen benötigen weitere Detailarbeit. Ein bestandener Kollisionstest prüft keine historische Richtigkeit.
3. Für Produktionsqualität brauchen die Figuren individuelle, durchgehend animierte Körper und Gesichter, Wegeplanung und einen Tagesablauf. Derzeit laufen oder gestikulieren sie nach festgelegten Mustern. Die Dialoge werden gelesen. Die Geräuschkulisse verbindet Aufnahmen und synthetische Töne.
4. Die Geometrie der geöffneten Bruchstelle, die Zeitfolge der einzelnen Boote und die Strömung wären separat zu modellieren und zu validieren. Der Film verwendet gestaltete Bewegungen und ein reflektierendes Wellenfeld. Eine validierte Flutungs- oder Struktursimulation ist nicht enthalten.
5. Vor einer Veröffentlichung weitere Gerätekombinationen, Langzeitspeicherbedarf und Skalierung auf hochauflösenden Displays messen. Der lokale Durchlauf in Edge liefert keine allgemeine Leistungszusage.
