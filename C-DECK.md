# Die beiden Parlour Suites auf C-Deck

Die Suiten liegen außen, beiderseits des vorderen Treppenbereichs. Vom öffentlichen Längsgang aus hat jeder der sechs nummerierten Räume eine eigene Tür. Ein privater Gang zwischen den Schlafzimmern verbindet beide mit dem Bad. Je eine Ankleide öffnet sich zu ihrem Schlafzimmer. Das separate WC ist vom Bad aus zugänglich. Anders als auf B-Deck reichen die Suiten bis an die Außenhaut.

| Lage | Salon | Vorderes Schlafzimmer | Achteres Schlafzimmer |
| --- | --- | --- | --- |
| Steuerbord | [C55](http://127.0.0.1:4188/?kabine=C55) · Régence, Mahagoni und Gold | [C57](http://127.0.0.1:4188/?kabine=C57) · Empire, weiß und vergoldet | [C59](http://127.0.0.1:4188/?kabine=C59) · französisches Schlafzimmer mit geschnitzter Eiche |
| Backbord | [C62](http://127.0.0.1:4188/?kabine=C62) · Louis XIV, Eiche | [C64](http://127.0.0.1:4188/?kabine=C64) · Adam, weiß mit Profilen | [C66](http://127.0.0.1:4188/?kabine=C66) · französisches Schlafzimmer mit geschnitzter Eiche |

## Historische Grundlage

- [The Shipbuilder, Sonderausgabe 1911, Passenger Accommodation](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt die jeweils zwei Schlafzimmer und Ankleiden sowie Bad, Toilette und Salon. Die Ausführung orientiert sich an den Zeichnungen und Fotografien des Kapitels zu den Suiten.
- [Abbildung 92 des Vergleichsplans](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/86-PlanOfSuiteRoomsOnCDeck.jpg) zeigt die Aufteilung der C-Deck-Suiten zwischen den Kabinen an der Bordwand. Die abgedruckte Nummerierung der Olympic weicht von der späteren Titanic ab. Die [Fassung im GG Archives](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-06-PassengerAccommodation.html) zeigt in Abbildung 96 einen Salon im Stil Louis XIV mit Spiegel und Uhr über dem Kamin, zwei seitlichen Fenstern, rundem Tisch und gepolsterten Sitzen.
- Die [Diskussion der Tariftabellen und Kabinennummern](https://www.encyclopedia-titanica.org/community/threads/c-deck-cabin-numbers.1751/) ordnet die sechs Nummern den beiden Suiten der Titanic zu. Die [Zusammenstellung der Einrichtungsstile](https://www.encyclopedia-titanica.org/community/threads/suites-on-b-and-c-decks.17237/page-2) und der [Abgleich der Varianten](https://www.encyclopedia-titanica.org/community/threads/your-favorite-stateroom-style-on-titanic-olympic.31386/) dienen als ergänzende Sekundärquellen für die Raumgestaltung.

Der Vergleichsplan ist eine Grundlage für Raumfolge, Funktionsbereiche und Ausstattung. Die Maße der einzelnen Wände, Lage der Türen, einheitliche Deckhöhe, Farbgebung, Stoffe und Verteilung der Möbel sind Entwurfsentscheidungen für die begehbare Fassung. Die Suiten teilen sich eine Längsachse mit den beiden Suiten des B-Decks. Die Außenwand liegt 13,97 Meter von der Schiffsmitte entfernt. Die Suiten verwenden keine übernommenen Bilder oder Modelle aus den genannten Quellen.

## Umsetzung und Prüfung

- `src/cSuitePlan.ts` beschreibt die Raumgrenzen in Metern, benannte Zugänge, Positionen für die Raumsuche und die Wandabschnitte. Die Kollisionen und die Prüfung verdeckter Spiegel greifen auf dieselben Abschnitte zu.
- `src/cSuite.ts` modelliert Wandfelder, Decken, Bullaugen, geraffte Stoffbahnen und bewegliche Innentüren. `src/cSuiteFurniture.ts` erzeugt die Ausstattung einschließlich Kaminen, Uhren, Betten, Sitzplätzen, Armaturen und Spiegeln.
- `npm test` prüft die Wege vom Gang, die Erreichbarkeit der acht Bereiche auf jeder Seite und die tatsächlichen Spiegel in der erzeugten Geometrie.
- `node tests/isolated.mjs cSuites` prüft die beiden Suiten im Browser, einschließlich Spiegel, Wasserhahn und durchgehendem Gehen vom Salon ins hintere Schlafzimmer. Die Aufnahmen liegen im lokalen Ordner `qa-runs/cSuites`.
