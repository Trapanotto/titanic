# Küchen, Anrichten und Vorratskammern

Die [britische Untersuchung von 1912](https://titanicinquiry.org/BOTInq/BOTReport/botRepAccomo.php) ordnet Restaurantküche und Anrichte dem B-Deck zu. Auf C liegt die Mannschaftsküche. Auf D beschreibt der Bericht die Anrichten der ersten und zweiten Klasse, auf F die Küche und die Anrichten der dritten Klasse. [The Shipbuilder vom Juni 1911](https://www.encyclopedia-titanica.org/passenger-accommodation.html) beschreibt den Arbeitsbereich zwischen den beiden Speisesälen, darunter auch Backstuben und Spülräume.

Die Szene nutzt die 17 Küchen und 30 Anrichten und Vorratsräume des Raumverzeichnisses. Raumgrößen und Zimmernummern folgen dem vorhandenen Gangmodell. Die historische Hauptanrichte nahm eine deutlich größere Fläche ein. Die enge Unterteilung in einzelne Arbeitsplätze, das grüne Fliesenband und die Aufstellung der Geräte sind gestalterische Entscheidungen.

Die bestückten Arbeitsflächen hängen vom Zweck des Raumes ab. In der Backstube stehen Öfen, Backbleche und ein Nudelholz. In der Konditorei liegen kleine Törtchen. Die Eisküche zeigt Kübel mit Handkurbeln, die Warmküche Herdplatten und Kochgeschirr, die Spülküche Becken und Abtropfgeschirr. Tafelservice, Silber, Gläser, Kannen, Obst, Flaschen und Trockenvorräte erscheinen in den jeweiligen Räumen. Die Geräte sind Anschauungsmodelle.

`tests/galley.test.mjs` kontrolliert die 52 Grundrisse mit der tatsächlichen Möblierung, prüft die Mittelgänge und zählt getrennte begehbare Flächen. `tests/galley.mjs` öffnet neun Räume im Browser und erzeugt Bilder in `qa-runs/galley/`.
