# Zu Fuß durch die Maschinenanlage

Vom [Feuerstand 2.3 zum Manöverstand](http://127.0.0.1:4188/?raum=kesselraum2&blick=feuerstand23achtern&ziel=manoeverstand) führt der Weg zunächst durch den Kesselraum 1. Vor dem Losgehen die mittlere Feuertür mit **R** öffnen. Beim Weggehen ändert der Luftzug der Feuerung Richtung und Lautstärke. **M → Standort merken** speichert den Ausgangspunkt für den Rückweg.

Der [längere Weg von Kesselraum 6 bis in den Maschinenraum](http://127.0.0.1:4188/?raum=kesselraum6&ziel=maschinenraum) folgt den Durchgängen auf der Tankdecke. Unter den Kesseln und in den niedrigen Schottöffnungen senkt sich die Blickhöhe. Zwischen den Kesselsätteln geht der Besucher langsamer. Beide Seitengänge bleiben offen. Die Leitern führen auf zwei Stege je Seite und im Maschinenraum auf vier.

## Längsschnitt

Die Abmessungen zwischen den Schotten stammen aus dem [britischen Untersuchungsbericht von 1912](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php). Die [Beschreibung der Maschinen und Kessel](https://titanicinquiry.org/BOTInq/BOTReport/botRepMach.php) nennt die Abmessungen der beiden Kesselbauarten und die Anschlüsse der Dampfversorgung. Die [Tabellen über die wasserdichten Türen](https://www.encyclopedia-titanica.org/an-analysis-of-titanics-vertical-and-lateral-watertight-doors-20167.html) unterscheiden die Schottebene vom zurückgesetzten Einbauort der Schiebetür am Ende des Durchgangs durch den Querbunker.

| Von achtern nach vorn | Schotten | Länge in Fuß | Durchgang im vorderen Bunker in Fuß | Kessel | Feuerungen |
|---|---|---:|---:|---|---:|
| Kolbenmaschinen | L–K | 69 | — | — | — |
| Kesselraum 1 | K–J | 36 | 12 | 5 einseitig | 15 |
| Kesselraum 2 | J–H | 60 | 13,5 | 5 doppelseitig | 30 |
| Kesselraum 3 | H–G | 57 | 10,5 | 5 doppelseitig | 30 |
| Kesselraum 4 | G–F | 57 | 10,5 | 5 doppelseitig | 30 |
| Kesselraum 5 | F–E | 57 | 9 | 5 doppelseitig | 30 |
| Kesselraum 6 | E–D | 54 | 9 | 4 doppelseitig | 24 |

Die Öffnungen E bis J liegen 9 Fuß 2 Zoll an Steuerbord. Sie messen 4 Fuß in der Breite und 5 Fuß 6 Zoll in der Höhe. K liegt 8 Fuß 6 Zoll an Steuerbord und ist nur 2 Fuß 9 Zoll breit. D liegt auf der Mittellinie. An D und den zusätzlichen Ausgängen in den Maschinengang schließt das allgemeine Wegenetz des Rundgangs an. Diese Anschlüsse, die seitlichen Stege, Querabstände, Durchschlupfhöhen, Armaturen und Möblierung sind Modellentscheidungen. Die Durchgänge bleiben im Rundgang offen. Die Ziffern der Feuerstände bezeichnen Raum und Kessel im Modell.

## Umsetzung

- `src/stokeholds.ts` legt Orte, Abmessungen und Durchgänge fest. `src/tank.ts` verschiebt die lokalen Bezugspunkte entlang einer gemeinsamen Längsachse. Der Standort in der Welt, die Blickrichtung und die Bewegung bleiben beim Übergang erhalten. Bis zu drei benachbarte Räume und zehn Lichtquellen sind gleichzeitig aktiv.
- Die [Kessel](SCOTCH.md) und der [Maschinenraum](MASCHINENRAUM.md) sind eigene Konstruktionen. Die Gebläsegeräusche, der Eisenklang der Tritte und die Riegel verwenden synthetische Klänge zusammen mit den vorhandenen Aufnahmen. Geschwindigkeiten und Instrumente sind für den Rundgang inszeniert.
- `tests/tank.test.mjs` führt durch alle 42 gerichteten Raumkombinationen auf der Tankdecke, prüft die 23 niedrigen Durchgänge sowie Hin- und Rückwege für jede der 159 Feuerungen. `tests/scotch.test.mjs` prüft die Bedienung. `node tests/isolated.mjs engineWalk stokeholds scotch engine` prüft mit laufender Grafik den Weg durch K, den Weg durch alle sechs Heizräume, Rückwege, Feuerungen und Maschinen.
