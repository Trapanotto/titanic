# Titanic · 1912

Die R.M.S. Titanic im Browser: frei begehbar vom Bug bis in den Kesselraum, dazu die letzte Nacht als geführte Geschichte.

**[An Bord gehen](https://trapanotto.github.io/titanic/)**

## Steuerung

| | Rechner | Handy |
| --- | --- | --- |
| Gehen | WASD oder Pfeiltasten, Umschalt = schneller | linker Daumen |
| Umsehen | Maus | rechter Daumen |
| Benutzen | E | Taste unten rechts |
| Menü | Esc | ☰ |

Im Menü wechselst du Ort, Tageszeit, Ton und Grafikstufe.

## Entwicklung

```bash
npm ci
npm run dev
```

`npm test` prüft Bewegung und Geräteerkennung, `npm run build && npm run test:browser` spielt die gebaute Seite durch. Jeder Push auf `main` wird geprüft und auf GitHub Pages veröffentlicht.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| [src/core](src/core) | Schiffsplan, Geometrie-Baukasten, Materialien, Kollision, Steuerung, Bildausgabe, Qualitätsstufen |
| [src/world](src/world) | Decks, Räume, Meer, Himmel, Eisberg, Figuren |
| [src/play](src/play) | Die letzte Nacht, Untergang, Ton |
| [src/ui](src/ui) | Oberfläche |

- **Kurze Ladezeit:** Geometrie wird aus dem Schiffsplan erzeugt, Texturen malt die Grafikkarte beim Start. Heruntergeladen werden nur Code, eine Schrift und einige kurze Tonaufnahmen, die erst nach dem Betreten laden.
- **Schwache Geräte:** Lampenlicht ist in die Eckpunkte eingerechnet, ein Raum besteht aus wenigen Zeichenaufrufen. Die Bildauflösung passt sich laufend an die Bildrate an.
- **Starke Geräte:** physikalische Materialien, Schatten, Spiegelungen im Wasser, Umgebungsverdeckung und Lichthöfe.

Vier Grafikstufen lassen sich mit `?q=0` bis `?q=3` erzwingen.

## Historisches

Maße und Lage der Räume folgen den veröffentlichten Plänen und dem [britischen Untersuchungsbericht](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php). Einrichtung und Wege sind vereinfacht. Das kleine Mädchen Clara und die Spielfigur sind erfunden.

Die frühere, umfangreichere Fassung liegt im Branch `archiv/version-1`. Quellen und Lizenzen stehen in [public/credits](public/credits/README.txt).
