# D-Deck · Empfangssalon der ersten Klasse

Vom Gang kommt man vor die große Bildwirkerei. An beiden Seiten des Schachts führen Durchgänge zum Speisesaal. Die zweite Tür an der Gangseite geht direkt in die vordere Freitreppe. Wer den Flügel sucht, hält sich vom Gangeingang links und geht bis zum hinteren Fensterplatz.

## Vorbilder

- [The Shipbuilder, Juni 1911, Abschnitte „First-class Dining Saloon“ und „The Reception Room“](https://www.encyclopedia-titanica.org/passenger-accommodation.html) gibt die volle Breite von 92 Fuß und die Länge von 54 Fuß an. Zum weißen jakobäischen Relief gehören ein dunkler Axminsterteppich, tiefe Sofas, Damastsessel, Korbstühle, kleine Tische und ein Flügel.
- Der [abgedruckte Grundriss](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/73-PlanOfFirstClassDiningSaloon.jpg) und die [farbige Innenansicht](https://www.ggarchives.com/CVimages/OT/Titanic/TheShipbuilder/1911-Midsummer/74-FirstClassReceptionRoom-500.jpg) zeigen die beiden Seitenflügel, den mittleren Einbau mit der Sitzgruppe, Tische an den Fenstern und den Flügel an der Steuerbordseite. Abgeleitet sind auch die flachen Deckenschalen, die geschwungenen Stuckleisten und der zusätzliche Teppich vor der Treppe.
- Der [Prospekt der White Star Line von 1911](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/WhiteStarLineBrochure-OlympicAndTitanic-1911.html) beschreibt die Tapisserie nach den *Chasses de Guise*, den Nachmittagstee und die Musik. [Filson Youngs zeitgenössische Beschreibung](https://www.gutenberg.org/cache/epub/31992/pg31992-images.html) erwähnt die Lage des Wandteppichs unmittelbar gegenüber der Treppe.
- [Steinway & Sons nennt für den Empfangssalon das Model B](https://www.steinway.com/news/articles/rms-titanic-five-steinway-pianos-for-the-ages). Als Vorbild dienen die Länge von rund 2,10 Metern, das Mahagonifurnier und die Intarsien des von A. Heaton & Co. vollendeten Instruments.
- Für das Bildmotiv dient der April aus der verwandten Serie *Chasses de Maximilien*, Louvre OA 7315. Die [gemeinfreie Aufnahme auf Wikimedia Commons](https://commons.wikimedia.org/wiki/File%3ALe_mois_d%27avril_ou_Le_signe_du_taureau_ou_Le_Retour_de_la_chasse%2C_de_la_tenture_dite_des_Chasses_de_Maximilien_-_Mus%C3%A9e_du_Louvre_Objets_d%27Art_OA_7315.jpg) liegt lokal in `public/guise.jpg`. Der im Modell sichtbare Ausschnitt lässt einen Teil der Einfassung weg.

## Einrichtung und Bedienung

Der Salon hat 15 Tischgruppen, 66 auswählbare Sitzplätze einschließlich der Klavierbank, sechs Palmen, zwölf Stützen und zwölf bleiverglaste Fensterfelder mit je zwei dahinter liegenden runden Schiffsfenstern. Die Stühle haben gebogene Korbrücken mit durchbrochten Flechtflächen. Auf den Tischen wechseln Tee, Bücher, Lesebrillen, Blumen und Gebäcketageren. Über gefüllten Tassen steigt Wasserdampf auf. Sechs Personen beleben den Raum.

An der Klavierbank mit **R** Platz nehmen. Bei eingeschaltetem Ton erklingt eine von zwei eigens geschriebenen kurzen Walzerpassagen in Es-Dur. Die 52 weißen und 36 schwarzen Tasten folgen dem Audiotakt. Erneutes **R** zum Aufstehen dämpft den Klang. Die gedruckten Noten auf dem Pult übertragen Tonhöhen und Taktpositionen aus denselben beiden Passagen in ein vereinfachtes Notenbild.

Das Bild wird beim ersten Aufbau der verbundenen Räume geladen. Die fünf unveränderten MP3-Aufnahmen von [Alexander Holms Salamander Grand Piano](https://github.com/sfzinstruments/SalamanderGrandPiano) in der [Fassung von Tone.js](https://tonejs.github.io/audio/salamander/) kommen erst beim ersten Hinsetzen mit Ton hinzu. Die Anwendung passt Tonhöhe, Lautstärke und Ausklang beim Abspielen an. Für die Aufnahmen gilt [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Die genaue Zuordnung steht in [public/credits/reception.txt](public/credits/reception.txt).

## Grenzen der Rekonstruktion

Die veröffentlichten Ansichten von 1911 zeigen im Wesentlichen das Schwesterschiff *Olympic*. [Thomas Andrews’ Aufzeichnungen mit Mark Chirnsides Kommentar](https://markchirnside.co.uk/wp-content/uploads/2022/12/Thomas-Andrews-Notes-1911.pdf) verweisen auf die Vergrößerung des Empfangsraums für die *Titanic*. Die Außenmaße folgen dem historischen Bericht. Stützenraster, Schachtverkleidung, Tischpositionen, Leuchten, Muster, Farbwerte und Türbreiten sind für die begehbare Fassung ausgearbeitet. Die Bildwirkerei ist eine Annäherung an das beschriebene Motiv. Ein Beleg für genau diesen Monat an Bord fehlt.

Die offene Halle gibt den Blick auf die Freitreppe frei. Die Sichtachse zur Tapisserie folgt der [Beschreibung des Empfangs in The Shipbuilder](https://www.encyclopedia-titanica.org/passenger-accommodation.html). Beide Türen zum Speisesaal bewegen sich bei Annäherung. Nur an der seitlichen Gangtür wechselt die Szene. Der Flügel ist ein eigenes 3D-Modell. Klang und Musik sind eine heutige Inszenierung ohne nachgewiesenen Bezug zur konkreten Aufführung an Bord.

## Prüfung

`node --experimental-strip-types --test tests/reception.test.mjs tests/floorPaths.test.mjs` prüft die begehbaren Wege, alle Sitzplätze, die vier Schwellen und die Tasten samt Abbruch beim Aufstehen. `node tests/reception.mjs` nutzt die lokale Vorschau auf Port 5188 oder die Umgebungsvariable `URL`. Die Browserprüfung kontrolliert Bildabruf, getrennt nachgeladene Klaviertöne, beide Varianten und den Hin- und Rückweg durch die steuerbordseitige Speisesaaltür. Die Prüfbilder liegen unter `qa-runs/reception/`.
