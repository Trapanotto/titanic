# Köpfe der Reisenden

Die Dateien in `public/heads/` entstehen mit Blender 4.5, der Erweiterung MPFB und dem MakeHuman-Grundpaket. Beides wird nur zum Bauen gebraucht. Das Spiel lädt nur das Ergebnis.

`TITANIC_HEADS` zeigt auf einen Arbeitsordner mit

- `landmarks.json`, einer Kopie von `src/landmarks.json`
- `bilder/portraits.png`, dem als PNG gespeicherten `public/portraits.webp`
- `makehuman/pack/`, dem entpackten MakeHuman-Paket
- einem in Blender eingerichteten MPFB mit denselben Häuten

Reihenfolge, jeweils `blender -b --python <Skript> -- <Nummer>`:

1. `anpassen.py` für 0 bis 5, zuerst 0: biegt den MakeHuman-Kopf auf die Bezugspunkte des Porträts.
2. `backen.py` für 0 bis 5: verbindet Porträt und Haut zu einer Textur, dazu Relief und Haaransatz.
3. `straehnen.py`, ohne Nummer: malt das Bild der Haarsträhnen.
4. `frisur.py` für 0 bis 6: baut Haut, Haare, Bart, Wimpern, Augen und die leichte Fassung. 6 ist das Kind.
5. `node tools/heads/pack.mjs`: verkleinert alles nach `public/heads/` und nennt die Größen für `src/assets.ts`.

Für Handys und die niedrige Qualitätsstufe erzeugt der letzte Schritt zusätzlich `light0.bin` bis `light6.bin`. Sie enthalten genau die bereits verwendeten breiten Haar- und Bartsträhnen. Die feinen Strähnen bleiben in `head0.bin` bis `head6.bin`. Die leichte Fassung lässt sich aus diesen sieben Dateien allein mit `node tools/heads/light.mjs` neu packen. Die ausgegebenen Bytezahlen gehören nach `src/assets.ts`. Der Test `node --test tests/lightHeads.test.mjs` vergleicht die tatsächlich geladenen Geometriedaten beider Fassungen.

Beim Produktionsbuild schreibt Vite zusätzlich 14 Dateien nach `dist/heads/delta/`. Vor der gzip-Kompression speichert `tools/heads/delta.mjs` die Differenzen aufeinanderfolgender Positionen, UV-Koordinaten und Dreiecksindizes. Der Browser stellt diese Werte direkt im entpackten Puffer wieder her. Die ursprünglichen Dateien bleiben für ältere Seitenversionen und den Entwicklungsserver verfügbar. Pro Kopf lädt der Rundgang nur eine Fassung. Im mobilen Sparmodus bleiben die zusätzlichen Köpfe ganz aus.

`node --test tests/headDelta.test.mjs` vergleicht alle entpackten Dateien byteweise. Bei laufender Produktionsvorschau prüft `URL=http://127.0.0.1:4188/ node tests/headTransfer.mjs` die tatsächlich geladenen und wiederhergestellten Daten in Edge. Mit `BROWSER=webkit` läuft dieselbe Prüfung in WebKit.
