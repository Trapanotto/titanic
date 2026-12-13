# Kolbenmaschinenraum

## Rundgang

Am vorderen Ende des Maschinenraums liegt der Manöverstand. Die beiden Maschinentelegrafen, die Messinstrumente und die Uhr sind vom Mittelgang aus zu sehen. Von dort führen die beiden Quergänge an die Außenseiten der Maschinen. Am hinteren Ende überspannen Stahltritte die Wellen, die weiter in den Turbinenraum führen. An jeder Bordseite lassen sich vier Wartungsstege mit den Leitern erreichen. Die Tür im Schott K verbindet den Maschinenraum mit dem Kesselraum Nr. 1.

## Maschinen

Die beiden gegenläufigen Maschinen arbeiten bei 75 Umdrehungen pro Minute. Von vorn nach achtern stehen in jeder Maschine vier Zylinder. Der Abdampf der beiden Niederdruckzylinder gelangt durch die Sammelleitung zur mittleren Turbine in einem eigenen Abteil.

| Zylinder | Bohrung | Oberer Totpunkt nach dem Hochdruckkolben |
| --- | ---: | ---: |
| Niederdruck vorn | 97 Zoll | 206° |
| Hochdruck | 54 Zoll | 0° |
| Mitteldruck | 84 Zoll | 106° |
| Niederdruck achtern | 97 Zoll | 260° |

Alle acht Kolbenstangen folgen demselben geometrischen Prinzip. Der Kurbelzapfen läuft auf einem Kreis mit 37,5 Zoll Radius. Die Höhe des Kreuzkopfes ergibt sich aus dem seitlichen Versatz des Zapfens und der konstanten Pleuellänge von 168,75 Zoll. Der Hub beträgt 75 Zoll oder 1,905 m. Die paarigen Exzenter bewegen je eine Schwinge für die Ventilsteuerung. Die bewegten Bauteile beider Maschinen werden nach Geometrie und Material zusammengefasst.

## Historische Grundlage

- [Britischer Untersuchungsbericht von 1912, Schotten und Türen](https://titanicinquiry.org/BOTInq/BOTReport/botRepWC.php) liefert die Abteilungslänge von 69 Fuß und die Lage des Übergangs durch das vordere Schott.
- [The Shipbuilder, Sonderausgabe 1911, Propelling Machinery](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-04-PropellingMachinery.html) beschreibt die Aufteilung der Zylinder, die schweren Gussteile und die geteilten Stützen. Der [Querschnitt in Abb. 53](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/53-SectionThroughReciprocatingEngineRoom.jpg) bildet die Grundlage für die Lage der Wellen und Maschinen im Raum. Das [Werkstattfoto in Abb. 54](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/54-OneSetOfReciprocatingEngines-500.jpg) zeigt die Zylindermäntel, den offenen Kreuzkopf und die Stützen.
- [White Star Line Memorial Foundation, Engines of the Olympic Class Ships](https://wslmf.org/discover/technical/olympic-class-engines/exterior/) nennt die Bohrungen, den Hub, die Höhe von 38,5 Fuß, die Pleuellänge und den Wellendurchmesser. Weitere Anhaltspunkte für die Stangenmaße liefert die [Transkription des technischen Notizbuchs](https://www.encyclopedia-titanica.org/community/threads/engine-specifications-as-per-the-engineering-notebook.38577/).
- [Encyclopedia Titanica, Titanic’s Prime Mover](https://www.encyclopedia-titanica.org/titanic-prime-mover.html) erklärt den Kurbelversatz nach Yarrow, Schlick und Tweedy, die Ventilsteuerung und die Manöverplattform mit zwei Telegrafen und einer gemeinsamen elektrischen Uhr.

Die Anordnung der Wartungsstege und der Stahltreppen über den Wellen folgt den Anforderungen des durchgängigen Rundgangs. Die Rohrführung im Detail, die Anordnung der Hilfspumpen, die Farbfassung, die Einzelinstrumente und die Schmiervorrichtungen sind eigenständige Ausarbeitungen. Der Manöverstand zeigt den laufenden Betrieb. Seine Ventile und Telegrafen sind nicht bedienbar. Die Instrumente sind animiert, der Dampfkreislauf wird nicht thermodynamisch berechnet.

## Prüfung

`node --experimental-strip-types --test tests/engine.test.mjs tests/floorPaths.test.mjs tests/navigation.test.mjs tests/model.test.mjs` untersucht die Totpunkte, den konstanten Abstand zwischen Kurbel- und Kreuzkopfzapfen, die bewegten Instanzmatrizen, die Standorte der Arbeiter, die Höhen der Wellenübergänge und die durchgängigen Wege über die Leitern.

`node tests/engine.mjs` prüft im laufenden lokalen Vite-Server die sichtbare Bewegung, durchsteigt in Edge alle vier Ebenen der Backbordseite und schreibt die Ansichten nach `qa-runs/engine/`.
