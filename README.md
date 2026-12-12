# Titanic · 1912

Der deutschsprachige 3D-Rundgang verbindet zehn Ebenen mit 32 Stationen und 840 nummerierten Kabineneinträgen. Ein eigener 74-sekündiger Kurzfilm zeigt den Untergang. Das Modell läuft mit TypeScript, Three.js und WebGL 2. Für einen Spielstart sind keine Dienste oder Schlüssel erforderlich. Bilder, Schriften, 19 Tondateien und Audioerzeugung sind lokal.

## Auf diesem Rechner

Die [lokale Vorschau](http://127.0.0.1:4188/) läuft, solange der Vorschauprozess aktiv ist. Die [Entwicklungsfassung](http://127.0.0.1:5188/) ist separat gestartet. Die alte Anwendung liegt weiterhin im Branch `main`. Der Neubau hat eine unabhängige Historie im Branch `neubau-1912`.

### Direkt ausprobieren

* [C41 am Spiegel](http://127.0.0.1:4188/?kabine=C41&blick=spiegel) öffnet den Rundgang nach Klick auf „C41 betreten“ am Waschtisch. Mit R das Wasser aufdrehen, seitlich gehen und dabei das Spiegelbild beobachten.
* In [C45](http://127.0.0.1:4188/?kabine=C45) bis neben das Bett gehen, zur Wand drehen und mit R die Oberkoje ausklappen. In [C40](http://127.0.0.1:4188/?kabine=C40) lässt sich das Sofa zum Schlafplatz umbauen.
* Auf dem Bootsdeck zwischen den Rettungsbootgruppen an die offene Reling gehen und die Leertaste drücken. Nach dem Eintauchen mit WASD schwimmen und mit R an Bord zurückkehren.

## Start und Build

Mit einer aktuellen Node-Version, hier getestet mit 26.15.0, im Projektverzeichnis ausführen.

```sh
npm ci
npm run dev
```

`npm run build` prüft TypeScript und erstellt die statische Website in `dist/`. `npm run preview` bedient diesen Ordner lokal. Für beide Server wird ausschließlich die IPv4-Loopback-Adresse verwendet. Die Seite über HTTP öffnen, da das direkte Öffnen der HTML-Datei den Modulimport einschränkt.

## Rundgang

| Eingabe | Wirkung |
| --- | --- |
| W, A, S, D oder Pfeiltasten | Gehen und drehen |
| Ziehen mit der Maus oder einem Finger | Umsehen |
| Umschalt | Schneller gehen |
| M | Grundriss, Raumsuche und Stationen |
| E | Informationen zum aktuellen Ort |
| R | Ansprechen, Tür, Licht, Wasserhahn, Koje, Sitzplatz, Steuerrad, Telegraf, Funk oder Schwimmbad |
| F | Außenansicht und Rückkehr |
| Mausrad oder W und S | Entfernung in der Außenansicht |
| N und V | Tageszeit und Sicht auf See |
| H und Escape | Hilfe und zurück |
| Leertaste an der offenen Reling | Über Bord springen |
| Leertaste im Film | Pause und Wiedergabe |

### Umfang und Grenzen

Das Verzeichnis umfasst 1.145 Türziele. Davon führen 26 nach draußen. Die 1.119 Innenraumeinträge verteilen sich auf 840 nummerierte Kabinen einschließlich der Salons von Suiten und 279 weitere Ziele. Mehrere Türen können in denselben Szenentyp führen. So teilen sich die Kesselräume ein Modell.

In 520 Einträgen gibt es einen Spiegel. Die Reflexion folgt der Position und Blickrichtung. Als Spielfigur dient ein fiktiver Reisender im dunklen Anzug. Die Mimik der sechs Figurentypen ist auf Blinzeln, Kopfbewegung und Blickkontakt beschränkt.

Die beiden Längsgänge, Querverbindungen, zwei Treppenwege und die meisten Einzelräume liegen in gemeinsamen Schiffskoordinaten. Die Einrichtung entsteht beim Annähern an die Tür. Die größeren Stationen und Außendecks wechseln beim Durchqueren in eigene Szenen. Der Deckplan ist ein spielbarer Entwurf. Die Archivquellen belegen ausgewählte Maße und Ausstattungen. Das Modell hat wiederkehrende Grundrisse und deutlich weniger individuell ausgearbeitete Räume als das Vorbild. Figuren und Bewegungen sind stilisiert. Die Filminszenierung verdichtet die letzte Nacht.

## Reproduzierbare Prüfungen

* `npm test` prüft Katalog, Bewegung, Schiffsmaße, Geometrie, Einstiege, Treppenlauf, Gesprächsziele und die Filmzeit.
* `npm run test:browser` benötigt die Entwicklungsfassung und einen installierten Edge-Browser. `BROWSER=chrome` als Umgebungsvariable wählt Chrome. Mit `ALL=1` werden alle Stationen fotografiert. Ausgaben landen unter `qa-runs/`.
* `npm run test:tour` prüft im Entwicklungsbuild unter anderem Audio, Sprung, Schwimmen, Deckwechsel, Wasserhahn, Spiegel, Beleuchtung, Kojen und Sitzplätze.
* `npm run test:film` lässt den Film über die laufende Vorschau vollständig abspielen und prüft die Rückkehr zur Freitreppe.
* `node tests/visual.mjs ansichten` erstellt auf der Entwicklungsfassung vergleichbare Aufnahmen. Weitere Argumente wählen Stationen wie `boat-close`, `stairs`, `fore` und `film13`. Der Name des Zielordners steht an erster Stelle.

## Dokumentation

[Technischer Audit und offene Arbeit](AUDIT.md) · [Historische Quellen](QUELLEN.md) · [Bildmaterial und Generierungsaufträge](BILDER.md) · [Audio, Himmel und Gesichtsmodell](public/credits/README.txt)
