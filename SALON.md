# Salon der ersten Klasse auf A-Deck

## Raum und Quellen

[The Shipbuilder, Sonderausgabe 1911, Abschnitt „Lounge“](https://www.encyclopedia-titanica.org/passenger-accommodation.html) nennt für den Salon 59 Fuß Länge, 63 Fuß Breite und 12 Fuß 3 Zoll Höhe. Das Modell misst 17,9832 × 19,2024 × 3,7338 m. Die Zeitschrift beschreibt einen Salon im Stil Ludwigs XV. mit Anleihen aus Versailles. Den Gästen diente er unter anderem zur Lektüre, zum Kartenspiel und zum Tee.

Die [Grundrisszeichnung in Abb. 80](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/77-PlanOfFirstClassLounge-ReadingAndWritingRoom-ADeck.jpg) zeigt die beiden seitlichen Wege am achteren Schacht, das geschwungene Bücherregal, die Stellung der Stützen, vier Erker, die Fenstergruppen an den Enden und den Gang neben dem Lese- und Schreibzimmer. Das Modell übernimmt diese Raumfolge. Die Wege führen an den Seiten der Bibliothek vorbei. Die Gänge liegen im Salon bei x = ±4,28 m. In Richtung Bug zweigt der Zugang zum Lese- und Schreibzimmer rechts von der Kaminwand ab. Die [zeitgenössische Innenansicht](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/76-FirstClassLounge-500.jpg) diente als Vorlage für den Aufbau der Decke, die vergoldeten Einfassungen und die Form der Sessel.

Das [Titanic Museum](https://www.titanicmuseum.org/artefacts/rms-olympic-first-class-lounge-carpet/) zeigt ein 17 × 14 Zoll großes Teppichfragment der *Olympic*. An diesem erhaltenen Stück orientieren sich die ockerfarbenen Akanthusblätter und der dunkle Grund des neu gezeichneten Teppichs. Der Museumstext beschreibt geschnitzte Eiche, Musikinstrumente, Wandleuchten, Rundbogenspiegel und eine Deckenleuchte mit 49 Lichtern. Im Modell sind die Musikinstrumente als plastische Leiern ausgeführt. Die Leuchte hat drei konzentrische Reihen mit 24, 16 und 8 Gläsern und ein mittleres Glas. Für die Beleuchtung des Raums teilen sich die Gläser eine Lichtquelle.

Die [Übersicht der Einrichtungen der ersten Klasse](https://en.wikipedia.org/wiki/First-class_facilities_of_the_Titanic#First-class_lounge) beschreibt grün-goldene Polster, das Mahagoniregal der Leihbibliothek und den elektrischen Heizeinsatz im Marmorkamin. [Encyclopedia Titanica](https://www.encyclopedia-titanica.org/artemis-versailles.html) dokumentiert den Standort der Diana auf dem Kaminsims und die Wiederentdeckung im Trümmerfeld. Die Figur mit Hirsch besteht aus einem eigens modellierten, zusammengefassten Netz mit gefaltetem Gewand, gedrehter Kopfhaltung und ovalem Sockel.

## Umsetzung und Grenzen

- `src/lounge.ts` baut den Raum mit Fenstern, Erkern, Stützen, Decke, Licht, Bibliothek, drei reflektierenden Spiegeln und sechs Personen. Zwei Stewards laufen entlang der seitlichen Gänge.
- `src/loungeDecor.ts` modelliert Wandfelder, Instrumente, Spiegelrahmen, Leuchten, Bücher und Kamin und zeichnet die Stoffe und den Teppich. `src/loungeBronze.ts` erzeugt die Plastik auf dem Kaminsims.
- `src/loungeChairs.ts` stellt die Sitzgruppen mit geschwungenen Lehnen, verzierten Beinen, ovalen Teetischen, Spieltischen, Porzellan, Gebäck, Blumen, Büchern und einer Zeitung zusammen. 65 Plätze sind im Spiel einzeln auswählbar.

Der Plan und die Illustration stammen aus einer gemeinsamen Veröffentlichung über die beiden Schwesterschiffe. Einzelmaße der Erker und Einbauten wurden aus ihren Proportionen abgeleitet. Die genaue Verteilung der Möbel und der Lichter, die textile Musterwiederholung, die Bemalung des Porzellans, die Spielkarten, die Buchrücken und der Zeitungssatz sind gestalterische Ergänzungen. Die Sitzgruppen lassen Platz für den Rundgang. Das Teppichfragment belegt einen Ausschnitt des Musters der *Olympic*. Die Promenade hinter den Fenstern ist eine lokale Außenansicht. Der Zugang vom Salon zum Gang erfolgt über die beiden Türen.

## Prüfung

`node --experimental-strip-types --test tests/lounge.test.mjs` prüft die beiden Wege, die Umkehr durch den Gang des Schreibzimmers, alle Sitzplätze, die Spiegel und die Bewegung der sechs Personen während einer simulierten Minute.

`node tests/lounge.mjs` erwartet die lokale Vite-Vorschau auf Port 5188 oder eine über `URL` gesetzte Basisadresse. Der Browser prüft die Spiegelung, Hinsetzen und Aufstehen sowie den Weg ins Schreibzimmer und zurück mit den Bewegungstasten. Bilder von Erkern, Türanschlüssen, Sitzgruppe, Kamin, Leuchte und Bibliothek liegen nach dem Test in `qa-runs/lounge/`.
