# Gymnastikraum auf dem Bootsdeck

## Besuch

Der Raum ist 44 Fuß lang, 18 Fuß breit und 9 Fuß 6 Zoll hoch. Vom Eingang aus sieht man links die Fenster und rechts die beleuchteten Schautafeln. Ein durchgehender Gang führt bis zum hinteren Paar Reitgeräte. Die begehbare Breite der Eingangstür beträgt 1,10 m.

Beim Blick auf einen freien Platz erscheint die jeweils passende Aktion für **R**. Mit derselben Taste steht man auf und kehrt an seinen vorherigen Standort zurück.

- Die beiden Standfahrräder bewegen ihre Kurbeln, Pedale und Speichenräder. Jedes Rad treibt einen eigenen Zeiger am gemeinsamen Meilenzähler an.
- Die beiden Ruderplätze liegen einander gegenüber. Die Hebel schwenken um die seitlichen Lager. Die Rollen unter dem Schiebesitz laufen auf zwei Schienen.
- Zwei elektrische Reitgeräte erzeugen einen vertikalen Hub. Beim dritten Gerät, dem sogenannten Kamel am Fenster, dreht sich der Sattel zusätzlich seitlich.

Beim Absteigen laufen die Geräte aus. An der Wand stehen zwei benutzbare Korbstühle. Der Seilzug und die gepolsterte Liege sind Einrichtungsmodelle. Den Menschen im Raum stellt eine generische Figur der Besatzung dar.

## Vorlagen und Modellentscheidungen

- [The Shipbuilder, Juni 1911, Abb. 90](https://www.ggarchives.com/OT/Titanic/25-ImageLibrary/TheShipbuilder-06-PassengerAccommodation.html) zeigt den Charakter des Gymnastikraums und die Nutzung der Geräte. Auch die [Ansicht aus der White-Star-Broschüre von 1912](https://commons.wikimedia.org/wiki/File:Titanic_gymnasium.jpg) zeigt die Rundbogenfenster, die weiße Decke und die niedrige Holzvertäfelung.
- [Francis Browne, Aufnahme vom 11. April 1912](https://commons.wikimedia.org/wiki/File:Titanic-gym.png) ist die wichtigste Vorlage für die Lager der Ruderhebel, die schlanken Säulen, den Gewichtsapparat und die Position der hellen Weltkarte.
- [Lawrence Beesley, *The Loss of the S. S. Titanic*, Kapitel 1](https://www.encyclopedia-titanica.org/the-loss-of-the-ss-titanic-lawrence-beesley~chapter-1~part-1.html) berichtet von den Fahrrädern vor der Abfahrt.
- [Le Gymnase du Titanic](https://titanic-1912.fr/page145) vergleicht Bilder der Schwesterschiffe und beschreibt das Linoleum mit braunen Rauten, das Strukturglas, die beiden Leuchttafeln und die Bewegungsabläufe der Maschinen. Diese Zusammenstellung dient unter anderem als Vorlage für das Paar von Reitgeräten, das dritte Sitzgerät mit Drehbewegung und den gemeinsamen rot-blauen Entfernungsmesser.

Alle Geräte, Schautafeln und Bauteile sind eigenständig modelliert oder gezeichnet. Weltkarte und Schnitte durch das Schiff sind schematische Darstellungen. Die Instrumentenskala und die Geschwindigkeit der Apparate dienen der Inszenierung. Die Tür an der Stirnseite folgt der Fußwegverbindung des Rundgangs. Die acht Fenster an der Längswand und die beiden Fenster der rückwärtigen Wand lassen bewegtes Licht durch Strukturglas fallen.

Die Bewegung der Kurbel steuert auch den Ton. Die Fahrradkette tickt in kurzen Abständen. Am Umkehrpunkt der Ruderbank und bei der Bewegung der beiden Satteltypen mischt sich zum synthetischen mechanischen Klang ein Ausschnitt der Holzaufnahme. Die Geräusche sind eine Vertonung der Apparate.

## Prüfung

`node --experimental-strip-types --test tests/gym.test.mjs tests/floorPaths.test.mjs tests/model.test.mjs` prüft den freien Antritt an der Tür, die Erreichbarkeit aller neun Plätze und die Augenbewegung während des Trainings. Die Wegeprüfung untersucht die begehbaren Flächen auch zwischen nahe beieinander stehenden Geräten.

`node tests/gym.mjs` verwendet einen laufenden lokalen Vite-Server und prüft in Edge das Einsteigen, die Bewegung und das Verlassen der Geräte sowie die Aktion zum Gang. Für einen eigenen Server kann `URL` gesetzt werden. Die Bildserie liegt unter `qa-runs/gym/`.
