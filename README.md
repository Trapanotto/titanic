# Titanic · 1912

Ein deutschsprachiger 3D-Rundgang mit 31 Stationen auf zehn Ebenen und einem eigenen 74-sekündigen Kurzfilm. Das Modell läuft mit TypeScript, Three.js und WebGL 2. Für einen Spielstart sind keine Dienste oder Schlüssel erforderlich. Bilder, Schriften und Audioerzeugung sind lokal.

## Auf diesem Rechner

Die [lokale Vorschau](http://127.0.0.1:4188/) läuft, solange der Vorschauprozess aktiv ist. Die [Entwicklungsfassung](http://127.0.0.1:5188/) ist separat gestartet. Die alte Anwendung liegt weiterhin im Branch `main`. Der Neubau hat eine unabhängige Historie im Branch `neubau-1912`.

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
| M | Deckplan und Stationen |
| E | Informationen zum aktuellen Ort |
| R | Eine Person in Blickrichtung ansprechen oder einen angebotenen Durchgang benutzen |
| F | Außenansicht und Rückkehr |
| Mausrad oder W und S | Entfernung in der Außenansicht |
| N und V | Tageszeit und Sicht auf See |
| H und Escape | Hilfe und zurück |
| Leertaste im Film | Pause und Wiedergabe |

Der Rundgang verbindet ausgewählte Räume per Stationswechsel. Die Einzelräume, die Außendecks und die Freitreppe sind begehbar. Der Rundgang enthält keine lückenlose Verbindung sämtlicher Kabinen. Die Inszenierung verdichtet die letzte Nacht. Bewegungen der Figuren und Dialoge sind gestaltet. Die Grafik bleibt besonders bei Figuren, Sekundärräumen und Wassereffekten hinter einer fotorealistischen Großproduktion zurück.

## Reproduzierbare Prüfungen

* `npm test` prüft Katalog, Bewegung, Schiffsmaße, Geometrie, Einstiege, Treppenlauf, Gesprächsziele und die Filmzeit.
* `npm run test:browser` benötigt die Entwicklungsfassung und einen installierten Edge-Browser. `BROWSER=chrome` als Umgebungsvariable wählt Chrome. Mit `ALL=1` werden alle Stationen fotografiert. Ausgaben landen unter `qa-runs/`.
* `node tests/production.mjs` lässt den Film über die laufende Vorschau vollständig abspielen und prüft die Rückkehr zur Freitreppe.
* `node tests/visual.mjs ansichten` erstellt auf der Entwicklungsfassung vergleichbare Aufnahmen. Weitere Argumente wählen Stationen wie `boat-close`, `stairs`, `fore` und `film13`. Der Name des Zielordners steht an erster Stelle.

## Dokumentation

[Technischer Audit und offene Arbeit](AUDIT.md) · [Historische Quellen](QUELLEN.md) · [Bildmaterial und Generierungsaufträge](BILDER.md)
