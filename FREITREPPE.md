# Die vordere Freitreppe

## Durch das Treppenhaus

Auf dem [Bootsdeck](http://127.0.0.1:4188/?treppe=Boot) zweigen links und rechts die Treppenläufe zur Uhr ab. Beide führen über denselben Absatz zur breiten Mitteltreppe hinunter. Auf jedem folgenden Stockwerk bis E führen die seitlichen Läufe hinab und die Mitte hinauf. Rechts führt auf E ein einzelner Lauf weiter zum F-Deck.

Auf A bis E liegen beim Blick zur Treppe links drei Aufzüge. Vor das Gitter treten, in seine Richtung schauen und **R** drücken. Nach der Zielwahl folgen die Anfahrt der Kabine, der Einstieg, die Fahrt und der Ausstieg. Das Drehen und Gehen beim Ein- und Aussteigen übernimmt die Anwendung. Die Stockwerksanzeige über jedem Gitter verfolgt die Kabinenhöhe. Der Zielpfeil führt zu Fuß über die Stufen.

Auf D sieht man beim Abstieg durch die offene Halle direkt auf die Tapisserie im Empfangssalon. Die beiden Türen neben der Tapisserie verbinden den Empfang mit dem Speisesaal. Auf F befinden sich die Zugänge zum Schwimmbad und zum türkischen Bad beiderseits der Gangtür.

## Quellen und Modellentscheidungen

* Das [Titanic Museum](https://www.titanicmuseum.org/artefacts/rms-olympic-grand-staircase-oak-moulding/) zeigt ein erhaltenes Eichenprofil der Olympic und zitiert die zeitgenössische Beschreibung der eisernen Ranken mit bronzenen Blüten und Blättern. Für die Geländer sind die geschweiften Stäbe und Rosetten als wiederkehrende dreidimensionale Bauteile modelliert. Die genaue Windung der Stäbe und der Eierstab am Kuppelrand sind gestalterische Rekonstruktionen.

* Der [Untersuchungsbericht 1912, S. 16 und 21](https://www.govinfo.gov/content/pkg/SERIALSET-06179_00_00-019-0933-0000/pdf/SERIALSET-06179_00_00-019-0933-0000.pdf#page=16) belegt die vordere Verbindung zum Bootsdeck sowie drei Aufzüge für A bis E.
* [Encyclopedia Titanica](https://www.encyclopedia-titanica.org/titanic/grand-staircase/) beschreibt die beiden kurzen Treppenläufe am oberen Eingang, den zentralen Lauf, die Eiche, die Metallarbeiten und den 21-flammigen Leuchter auf D. [Titanic Pages](https://www.titanicpages.com/grandstaircase) beschreibt die Fortsetzung bis F. Eine [Übersicht der einzelnen Absätze](https://en.wikipedia.org/wiki/Grand_Staircase_of_the_Titanic) nennt die Gemälde auf den unteren Zwischenabsätzen.
* Die Geometrie entsteht in einem gemeinsamen Raum mit sieben Ebenen und fünf Zwischenabsätzen. Die Höhen ab A folgen den Deckhöhen des Modells. Der Abstand A bis Bootsdeck beträgt im Treppenhaus 3,30 m. Im restlichen Modell beträgt er 3,09 m. Kuppel, Treppenteilung, Anschlüsse, Durchgänge, Dekor, Bronzefiguren, Aufzugkabinen und Fahrzeiten sind eigenständige Entwürfe. Die Aufzüge liegen für die Bedienung an der Seitenwand. Auf dem Vorbild befanden sie sich vor dem Treppenhaus. Der Empfang öffnet sich auf D zum Treppenhaus. Auf F ist der Absatz für die beiden offenen Bädereingänge verbreitert. Die Nebeneinanderstellung beider Eingänge verkürzt den historischen Weg. Die Türen zum Gangnetz bleiben Szenenwechsel.

## Bilder der unteren Absätze

Die vier Werke dienen als regionale Vergleichsmotive. Ihre Verwendung an Bord ist nicht belegt. Sie werden beim ersten Aufbau der zusammenhängenden Bereiche geladen. Bildnachweise und Lizenzen sind auf den verlinkten Objektseiten zu finden.

* B · James Arthur O’Connor, Bangor, Belfast Lough · [Yale Center for British Art, CC0](https://commons.wikimedia.org/wiki/File:James_Arthur_O'Connor_-_Bangor%2C_Belfast_Lough_-_B1974.12.1205_-_Yale_Center_for_British_Art.jpg) · `public/bangor.jpg`
* C · Andrew Nicholl, The Long Bridge, Belfast · [Ulster Museum, gemeinfrei](https://commons.wikimedia.org/wiki/File:Andrew_Nicholl_(1804-1886)_-_The_Long_Bridge%2C_Belfast_-_BELUM.P85.1917_-_Ulster_Museum.jpg) · `public/longbridge.jpg`
* D · James Glen Wilson, Emigrant Ship Leaving Belfast · [Ulster Museum, gemeinfrei](https://commons.wikimedia.org/wiki/File:James_Glen_Wilson_(1827-1863)_-_Emigrant_Ship_Leaving_Belfast_-_BELUM.U178_-_Ulster_Museum.jpg) · `public/emigrant.jpg`
* E · Andrew Nicholl, Landscape · [Ulster Museum, gemeinfrei](https://commons.wikimedia.org/wiki/File:Andrew_Nicholl_(1804-1886)_-_Landscape_-_BELUM.U724_-_Ulster_Museum.jpg) · `public/landscape.jpg`

## Prüfung

`tests/well.test.mjs` verfolgt 132 gerichtete Wege zwischen den zwölf Absätzen, alle 60 möglichen Fahrten der drei Aufzüge zwischen unterschiedlichen Zieldecks sowie die beidseitigen Durchgänge. `tests/floorPaths.test.mjs` untersucht die freien Teilflächen jedes Absatzes. `tests/foyers.mjs` fährt im Browser mit dem mittleren Aufzug von A nach D. `tests/descent.mjs` geht mit der Wegführung vom Bootsdeck bis F, besucht Schwimmbad und türkisches Bad, steigt bis D, geht durch den Empfang in den Speisesaal und folgt dem Rückweg zur Markierung auf dem Bootsdeck.
