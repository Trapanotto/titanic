# Quartiere im Vorschiff

Beide Stationen bestehen aus mehreren frei begehbaren Abteilen. Die Verbindung zu den umliegenden Gängen bleibt am jeweiligen achteren Ende. Jede untere Koje hat einen eigenen Sitzpunkt. Mit den zusätzlichen Hockern und der Umkleidebank sind insgesamt 81 Sitzpositionen verfügbar.

## E-Deck

Im [britischen Untersuchungsbericht von 1912](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) sind drei Abteile mit je 24 Kojen für die Wachen der Kohlenzieher, anschließend 44 Plätze für Seeleute an Backbord und Waschräume unter anderem an Steuerbord beschrieben. [The Shipbuilder, Working Arrangements, 1911](https://www.encyclopedia-titanica.org/working-arrangements-of-the-ships.html) bestätigt die Unterbringung der Seeleute vorn auf E.

Der Ausschnitt misst 56 mal 63 Fuß. Die drei Wachen teilen sich auf drei Schlafabteile auf. Das zusammenhängende Matrosenquartier ist durch zwei Türen erreichbar. Im Waschraum stehen sechs Waschplätze mit Spiegeln, drei abgetrennte Toiletten mit Hochspülkästen, eine Bank und belüftete Spinde.

## G-Deck

Der Untersuchungsbericht nennt [sieben Kabinen für 34 Personen im Bereich der Posträume](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php). Hier sind dafür vier Vierbettkabinen und drei Sechsbettkabinen auf einer Fläche von 40 mal 48 Fuß eingerichtet. Der [zeitgenössische Bericht über Passagierunterkünfte](https://www.encyclopedia-titanica.org/passenger-accommodation.html) behandelt die unterschiedlichen Kojenarten und ihre Hersteller. Die [historische Aufnahme einer Vierbettkabine, Seite 6](https://www.aquietsea.org/pdfs/TITANIC%20IMMIGRANTS%20EXILES%20AND%20TYCOONS.pdf#page=6) zeigt Waschplatz, Spiegel und Handtücher zwischen den Kojen. Der Farbentwurf mit weiß gestrichenem Holz und lachsfarbenem Linoleum folgt einer [sekundären Beschreibung](https://titanic.fandom.com/wiki/Third_Class_cabins).

Die Kapazitäten und die ungefähre räumliche Einordnung folgen den Quellen. Maße der beiden Ausschnitte, Einzelbelegung, Nummerierung, Anordnung der Kojen, Fenster und Leitungen sowie Ausstattung und Reisegepäck sind für den Rundgang rekonstruiert. Die gezeigten Personen sind fiktiv.

## Kontrolle

`node --experimental-strip-types --test tests/berths.test.mjs` prüft den Zusammenhang der begehbaren Flächen, Zugänge zu allen Sitzpunkten, die Kojen- und Kabinengänge, den Waschraum und die Figurenpositionen während der Bewegung. `node tests/berths.mjs` prüft 15 Blickpositionen im Browser und speichert diese lokal unter `qa-runs/berths`.
