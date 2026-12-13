# Türkisches Bad auf F-Deck

## Rundgang

Vom F-Gang führt der Weg unter einer vergoldeten Haube in den Temperierraum. Von dort öffnen sich das Heißluftbad und das Dampfbad. In Richtung Freitreppe kommt man an beiden Wasch- und Massageräumen, dem Wäschebereich und dem elektrischen Lichtbad vorbei. Auf der Innenseite münden zwei Öffnungen im Kühlraum. Alle sieben Besuchsziele liegen in einem durchgängig begehbaren 3D-Modell.

Auf die niedrigen Liegen, Klappstühle und Bänke kann man sich mit **R** setzen. Der Trinkbrunnen steht an der langen Innenwand des Kühlraums. Mit **R** den Hahn öffnen und schließen. Das Handrad bewegt sich, der Wasserstrahl läuft an, Ringe ziehen über die Wasserfläche und die Tonspur reagiert. Der Schminktisch an der Stirnwand hat einen Reflexionsspiegel. Im Dampfbad steigen bewegte Schwaden über dem Heizregister auf.

Die Buchstaben am Eingang orientieren sich an englischen Beschriftungen. *Shampoo* bezeichnet hier die Wasch- und Massagebehandlung. *Electric Bath* bezeichnet den elektrisch beheizten Lichtbadkasten mit aufgeschlagenem Deckel.

## Quellen und Zuordnung

- Der zeitgenössische [Plan der ersten Klasse aus dem Besitz von Caroline Bonnell](https://www.encyclopedia-titanica.org/titanic-plan-first-class-accommodation-caroline-bonnell.html) führt die Abfolge der Wärme-, Dampf-, Wasch- und Kühlräume auf. Für die Lage der Räume ist die Seite der *Titanic* im [F-Deck-Vergleich von Paul Lee](https://www.paullee.com/titanic/f_deck_comp.jpg) maßgeblich. Der [Begleittext unter F Deck](https://www.paullee.com/titanic/switch.php) erklärt die Verlagerung des Kühlraums und des elektrischen Bads gegenüber der *Olympic*.
- [The Shipbuilder, Juni 1911, „Turkish Baths“](https://www.encyclopedia-titanica.org/passenger-accommodation.html) und [die Perspektive aus derselben Ausgabe](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/82-CoolingRoomOfTheTurkishBaths-500.jpg) dienen als Vorlage für den Kühlraum. Dazu zählen rote Deckenfelder, vergoldete Balken, bronzene Leuchten, geschnitztes Teak, blaugrüne Fliesen, Liegen, Einlegetische, Leinwandstühle, Spiegel und Marmorbrunnen.
- Die Ausgabe von 1911 zeigt auch die [geöffnete](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/116a-OneOfTheElectricBaths-Open-500.jpg) und die [geschlossene Ausführung des Lichtbads](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/116b-OneOfTheElectricBaths-InUse-500.jpg). Die [elektrotechnische Beschreibung](https://www.encyclopedia-titanica.org/the-electrical-equipment.html) bezieht sich auf die Planung beider Schiffe. Hier ist ein elektrischer Baderaum an der Bordwand nach dem späteren Plan eingerichtet.
- [J. Milford, The Turkish Baths](https://www.jmilford-titanic.com/2014/05/the-turkish-baths.html) beschreibt die beleuchteten Scheinschiffsfenster und die Duschvorrichtung über den Marmorliegen der Waschräume. Der Aushang am Eingang greift die von [Titanic Pages aufgeführten Besuchszeiten](https://www.titanicpages.com/turkishbaths) und die Kartenausgabe auf C-Deck auf.

## Modellgrenzen

Das lokale Rechteck von 40 mal 76 Fuß ist eine aus dem Plan abgeleitete Einpassung. Die tatsächliche Nutzfläche ist wegen der Einbauten kleiner. Die innere Längsachse bleibt für den durchgehenden Weg zwischen Gang und Freitreppe frei. Ausschnitte und Türen sind dafür angepasst. Die Maschinenverkleidung und die Warmluftkammer hinter dem Lamellengitter sind geschlossene Einbauten. Der Wäschebereich im Zwischenfeld ersetzt den nicht im Detail aufgelösten Versorgungsschacht.

Die historische Innenansicht zeigt überwiegend die *Olympic*. Die Fliesenmotive, Lichtgitter, Uhr- und Messinstrumente, Textilien und Beschläge sind eigene Entwürfe nach den verfügbaren Beschreibungen. Die echten Rumpffenster sitzen in den außenliegenden Räumen. Im innenliegenden Kühlraum leuchten geschnitzte Schirme. Das Lichtbad und die Waschdüsen zeigen ihre Bauform und bleiben außer Betrieb.

## Prüfung

`node --experimental-strip-types --test tests/baths.test.mjs tests/floorPaths.test.mjs` prüft alle sieben Ziele, beide Ausgänge, die erreichbaren 33 Sitzplätze, den Spiegel und den Brunnen. Die Flächenprüfung sucht auch nach kleinen abgetrennten Bereichen zwischen Möbeln.

`node tests/baths.mjs` verwendet die lokale Vorschau auf Port 5188 oder die Umgebungsvariable `URL`. Die Browserprüfung besucht alle Räume, erfasst die Spiegelung und betätigt den Brunnen und eine Liege. Sie läuft durch den offenen Zugang in die Freitreppe und wieder zurück. Bilder liegen anschließend unter `qa-runs/baths/`.
