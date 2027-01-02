# Titanic · 1912

Die R.M.S. Titanic im Browser: frei begehbar vom Bug bis in den Kesselraum, dazu die letzte Nacht als geführte Geschichte.

**[An Bord gehen](https://trapanotto.github.io/titanic/)**

## An Bord

- **Das ganze Schiff:** Außendecks, Brücke, Funkraum, Freitreppe, Salons, Speisesaal, Maschinen, Post, Türkisches Bad und die Gänge aller zehn Decks mit rund 1200 Räumen, die sich öffnen lassen.
- **Missionen und Reise:** zwölf Aufgaben mit Stempeln im Bordpass, vier erfundene Lebenswege in acht Kapiteln, ein Reisetagebuch und Telegramme.
- **Die letzte Nacht:** die geführte Geschichte von Clara, vom Eisberg bis zur Carpathia. Dazu ein kurzer Film.
- **Ohne 3D:** [Bilderrundgang](https://trapanotto.github.io/titanic/bilder.html) und [Rettungskarte](https://trapanotto.github.io/titanic/rettung.html) laufen auch auf sehr alten Geräten, [beides zusammen](https://trapanotto.github.io/titanic/Titanic-Offline.html) als eine Datei ohne Internet.

## Steuerung

| | Rechner | Handy | Gamepad |
| --- | --- | --- | --- |
| Gehen | WASD oder Pfeiltasten, Umschalt = schneller | linker Daumen | linker Stick |
| Umsehen | Maus | rechter Daumen | rechter Stick |
| Benutzen | E | Taste unten rechts | A oder X |
| Springen, ducken | Leertaste, C | | Y, B |
| Menü | Esc oder M | oben rechts | Start |
| Foto, Deckplan, Tagebuch | P, N, J | im Menü | im Menü |

Im Menü stellst du auch Tageszeit, Ton, Grafikstufe, Blickgeschwindigkeit, Textgröße und ruhige Bewegung ein. Alles wird im Browser gespeichert und lässt sich als Datei mitnehmen.

## Entwicklung

```bash
npm ci
npm run dev
```

`npm test` prüft die Logik. Nach `npm run build` spielen `npm run test:browser`, `npm run test:tour` und `npm run test:pages` die gebaute Seite durch. `npm run pictures` nimmt die Bilder des Rundgangs neu auf (nur auf dem Mac, bei laufendem `npm run dev`). Jeder Push auf `main` wird geprüft und auf GitHub Pages veröffentlicht.

## Aufbau

| Ordner | Inhalt |
| --- | --- |
| [src/core](src/core) | Schiffsplan, Geometrie-Baukasten, Materialien, Kollision, Steuerung, Bildausgabe, Qualitätsstufen |
| [src/world](src/world) | Decks, Räume, Meer, Himmel, Eisberg, Figuren |
| [src/annex](src/annex) | Gänge, Kabinen und Räume hinter den Türen, bei Bedarf gebaut |
| [src/tour](src/tour) | Missionen, Reise, Tagebuch, Deckplan, Film, Foto |
| [src/pages](src/pages) | Bilderrundgang und Rettungskarte |
| [src/play](src/play) | Die letzte Nacht, Untergang, Ton |
| [src/ui](src/ui) | Oberfläche |

- **Kurze Ladezeit:** Geometrie wird aus dem Schiffsplan erzeugt, Texturen malt die Grafikkarte beim Start. Heruntergeladen werden nur Code, und eine Schrift. Klänge und Musik berechnet der Browser selbst.
- **Schwache Geräte:** Lampenlicht ist in die Eckpunkte eingerechnet, ein Raum besteht aus wenigen Zeichenaufrufen. Die Bildauflösung passt sich laufend an die Bildrate an.
- **Starke Geräte:** physikalische Materialien, Schatten, Spiegelungen im Wasser, Umgebungsverdeckung und Lichthöfe.

Vier Grafikstufen lassen sich mit `?q=0` bis `?q=3` erzwingen.

## Historisches

Maße und Lage der Räume folgen den veröffentlichten Plänen und dem [britischen Untersuchungsbericht](https://www.titanicinquiry.org/BOTInq/BOTReport/botRepTitanic.php). Einrichtung und Wege sind vereinfacht. Das kleine Mädchen Clara und die Spielfigur sind erfunden.

Die frühere, umfangreichere Fassung liegt im Branch `archiv/version-1`, die kompakte zweite in `archiv/version-2`. Quellen und Lizenzen stehen in [public/credits](public/credits/README.txt).
