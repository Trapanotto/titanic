# Lese- und Schreibzimmer der ersten Klasse

Das Zimmer liegt am Salon auf A-Deck. Vom gemeinsamen Seitengang führt eine mittige Öffnung in den Hauptraum. Hinter der Säule trifft man auf den großen Erker. Rechts liegt die erhöhte Fensternische mit dem Schreibmöbel, links die Kaminwand.

## Quellen und Rekonstruktion

- [The Shipbuilder, Sommerausgabe 1911, Passenger Accommodation](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt eine Hülle von 41 × 41 Fuß und 12 Fuß 3 Zoll Höhe. Das entspricht rund 12,50 × 12,50 × 3,73 m. Die weiße Wandvertäfelung und die weiße Stuckdecke orientieren sich an englischen Vorbildern von 1770 bis 1780.
- [Grundriss in Abb. 80](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/77-PlanOfFirstClassLounge-ReadingAndWritingRoom-ADeck.jpg) und [Raumansicht in Abb. 81](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/78-FirstClassReadingAndWritingRoom-500.jpg) im [Bildteil der Ausgabe](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-06-PassengerAccommodation.html) dienten als Vorlage für die Anordnung beider Räume, die Fenster, den Durchgang und die Sitzgruppen. Die Möbel stehen so, dass zwischen den Gruppen auch mit der im Spiel verwendeten Schulterbreite ein Weg bleibt.
- [White Star Line, Olympic & Titanic, 1911, S. 10](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/WhiteStarLineBrochure-OlympicAndTitanic-1911.html) nennt die vergoldete Spiegeleinfassung über Kamin und elektrischer Uhr sowie die quadratischen Fensterscheiben. Die Uhr hat drei bewegliche Zeiger. Im ovalen Spiegel sieht man den Raum aus der eigenen Blickrichtung.
- Die [Diskussion zu den Kaminen der Titanic](https://www.encyclopedia-titanica.org/community/threads/did-titanic-have-functional-fireplaces.17091/) stützt die Darstellung des Kamins als dekorative Nische ohne Kohlefeuer. Für den Altrosaton des Teppichs wurde die [Farbnotiz zu Band II von *Titanic, The Ship Magnificent*, S. 238](https://titanic-ma.weebly.com/uploads/2/9/6/1/29612025/1st_class_reading__writing_room.pdf) herangezogen.

Die Ausgabe von 1911 und die Broschüre behandeln beide Schwesterschiffe. Das Modell ist eine eigenständige Interpretation dieser Vorlagen. Einzelne Schnitzereien, Rosetten, Blütenmuster, Leuchten, Farben der Stoffe und die Anordnung der Schreibutensilien sind eigens entworfen. Die bewegte See hinter der Reling und die Projektion der Fenstersprossen auf den Teppich reagieren auf die Tageszeit. Die sichtbare Promenade hinter den Scheiben dient in dieser Szene als Kulisse.

## Benutzung

Im Erker und an den Teetischen lassen sich insgesamt 30 Plätze benutzen. Hinter der kleinen Stufe im rechten Zimmerteil steht der Sekretär mit Löschwiege, Siegel, Tintenfässern und Feder. Den Schreibtisch ansehen und **R** drücken. Der Brief wird während der Eingabe auf die Papiertextur gezeichnet. Der Entwurf bleibt beim Verlassen und erneuten Betreten des Zimmers bis zum Neuladen im Arbeitsspeicher. Er lässt sich jederzeit leeren. Es gibt keinen Versand und keinen Eintrag im Browserspeicher.

## Prüfung

`node --experimental-strip-types --test tests/writing.test.mjs tests/floorPaths.test.mjs` prüft die Wege durch den Eingang und über die Stufe, Sichtwinkel für den Schreibtisch, die Auswahl jedes Sitzes und den Zusammenhang der begehbaren Flächen.

`node tests/writing.mjs` prüft bei laufendem lokalen Vite-Server in Edge den Spiegel, Hinsetzen und Aufstehen, das Erstellen und Löschen des Briefes und den Rückweg zum Zimmer. Bilder von Erker, Kamin, Schreibplatz und Abendlicht entstehen in `qa-runs/writing/`.
