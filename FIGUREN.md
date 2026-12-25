# Menschen im Rundgang

Auf dem Bootsdeck führen die beiden Personen nahe der mittleren Reling ein Gespräch. Sie pausieren, wenden sich zum Atlantik und drehen sich wieder zueinander. Der Steward passiert die Liegestühle und prüft die freie Fläche vor den Türen. Im Speisesaal der ersten Klasse hat jeder der beiden Stewards acht Stationen entlang der Haupt- und Quergänge. In der Empfangshalle führt der Weg vom Speisesaal über den Teppich zurück zum Eingang.

## Gesichter und Kleidung

Die Besetzung umfasst 19 fiktive Varianten. 17 davon sind auf Bootsdeck und Promenade vertreten. Grundlage bleiben sechs Porträts und sechs Kostümschnitte. Die Varianten teilen daher einzelne Gesichtszüge und können mehrmals an Bord vorkommen.

- `src/cast.ts` kombiniert Gesicht, Körperbau und Schnitt. Die zugehörigen Geometrien variieren an Kinn, Wangen, Stirn, Nase und Augen. Die Porträts liegen als Texturen auf beweglichen 3D-Köpfen. Für einige Gesichter werden zwei Vorlagen über gemeinsame anatomische Bezugspunkte gemischt.
- `src/likeness.ts` zeichnet seit Dezember 2026 die Köpfe an Bord. Unter jedem Porträt liegt ein anatomischer Schädel aus MakeHuman, in Blender auf die Gesichtszüge gebogen. Haut, Ohren und Hals teilen sich eine Textur. Frisuren und Bärte bestehen aus einzelnen Strähnen. Aus der Ferne und auf schwachen Geräten kommen nur die breiten Strähnen zum Einsatz. Der Bau ist in `tools/heads/README.md` beschrieben. Die im Folgenden beschriebenen älteren Köpfe erscheinen, wenn die Dateien aus `public/heads/` nicht geladen sind, etwa in den Modelltests.
- `src/portrait.ts` formt Kiefer, Wangenknochen, Nasenspitze, Augenabstand und Lippen für jede Figur. Die Gesichter sind leicht asymmetrisch. Für den zweiten Hautton setzt sich die Farbe beim Übergang von Wange zu Ohr fort. `src/profile.ts` verbindet beide Ohren in einem gemeinsamen Netz und bindet den Hals an zwei Gelenke. Der Kragen bleibt am Oberkörper und der Nacken folgt der Drehung und Neigung des Kopfs.
- `src/expression.ts` unterscheidet Haut, Lippen, Augenweiß und Hornhaut durch Farbe und Lichtreflexion. Die Iris wird in lokalen Millimetern auf dem Kopf positioniert. Damit bleiben die Pupillen rund, wenn die Lider sich schließen. Die Figuren wechseln ihren Blickpunkt in individuellen Abständen und korrigieren ihn anschließend leicht. Bei Blickkontakt werden die Ausschläge kleiner. Beim Sprechen öffnet sich der Mund aus einer fast geschlossenen Ruhelage. Erst bei stärkerer Öffnung sieht man die oberen Schneidezähne.
- `src/faceDetails.ts` modelliert am nahen Kopf zwei gewölbte Hornhautflächen. Die Reflexe verschieben sich mit der Kamera. Pro Auge sind 35 Wimpern und 78 Brauenhaare am beweglichen Gesicht verankert. Bei den Schnurrbärten folgen 276 einzelne Haare der Oberlippe und ihren Mundwinkeln. Diese Details teilen sich einen Zeichenaufruf mit dem Gesicht.
- `src/jaw.ts` verfeinert die Kontur von Kiefer und Kinn zwischen den anatomischen Bezugspunkten. Die angrenzenden Flächen teilen sich die neuen Kanten. Unter dem Haaransatz folgt der Nacken der Rundung des Hinterkopfs.
- `src/scalp.ts` vermisst beim Aufbau jeder Frisur die Kopfform in 136 Richtungen. Die Haarwurzeln übernehmen die Texturkoordinaten der Haut an der jeweiligen Stelle. `src/barber.ts` modelliert die Wellen und den Scheitel als durchgehende Oberfläche und ergänzt einzelne Strähnen. Figuren derselben Variante teilen sich die fertigen Netze. `src/outfitter.ts` und `src/millinery.ts` modellieren unter anderem Melone, Filzhut, Schiebermütze, Strohhut, Rosetten und Drahtbrillen.
- `src/tailoring.ts`, `src/sleeves.ts` und `src/haberdashery.ts` passen Oberkörper, Ärmel, Revers und Fliege aneinander an. Das Revers folgt den gemessenen Nähten des jeweiligen Schnitts. Mehrere Anzüge und Kleider verwenden neu gefärbte Stoffe.
- `src/weave.ts` erzeugt das Köpergewebe für Ärmel, Hosen und Oberteile. `src/cobbler.ts` verbindet die Sohlen der Nahmodelle mit den beiden Abrollpunkten jedes Schuhs.
- `src/trousers.ts` modelliert die Arbeitshose mit gemeinsamer Mittelnaht bis zur Schrittgabel. Die Gewichte verteilen die Bewegung auf Becken, Oberschenkel und Knie. Über dem offenen Arbeitshemd liegen gewölbte Hosenträger mit Lederriemen und Schnallen. Die Schiebermütze hat acht Bahnen mit Nähten und einem prozeduralen Webmuster.
- `src/hands.ts` biegt die Finger bei Inspektionen oder im Gespräch und öffnet die Hand bei Gesten. Der Rocksaum hat getrennte Formen für beide Schritte und eine seitliche Auslenkung, die verzögert auf Richtungswechsel reagiert.

Die Haarsträhnen haben einen der Kämmrichtung folgenden Glanz. Feine Muster werden nach ihrer Größe im Bild gefiltert. Die sieben Federn des Damenhuts behalten je 94 einzelne Äste. Diese verjüngen sich zur Spitze. Die Blüten teilen sich ein Modell für die Seidenblätter. In der Nahansicht braucht der Kopf mit diesem Hut 38.418 Dreiecke, der Gast mit Melone 18.966 und die erste Offiziersvariante 18.400. Bei größerer Entfernung wechselt die Darstellung zu vereinfachten Modellen. Einzelne feine Accessoires und Haare entfallen dabei.

Die Erweiterung verwendet die vorhandenen Projekttexturen und eigene Geometrie. Die Herkunft der vorhandenen Gesichtstopologie ist in `public/credits/README.txt` dokumentiert. Die Figuren sind künstlerisch rekonstruiert. Haaransatz, Mundinnenraum und die Lichtbrechung am Auge bleiben auch aus nächster Nähe vereinfacht. Insbesondere die fünf Damen beruhen auf demselben weiblichen Porträt.

## Bewegung und Kollision

- `src/itinerary.ts` beschreibt Orte, Blickrichtungen, Tätigkeiten und Aufenthaltszeiten. 34 Figuren verteilen sich auf beide Seiten des Bootsdecks und der Promenade. In den Kabinengängen bewegen sich acht Personen auf der jeweils aktiven Ebene.
- `src/errands.ts` prüft vor einem Schritt den Grundriss, andere Personen und die Position des Besuchers. Der geplante Schritt reserviert für kurze Zeit einen Wegabschnitt. Bei einem Hindernis prüft die Figur seitliche Wege. Ist kein Platz, wartet sie und kann ein blockiertes Ziel überspringen.
- `src/gait.ts` berechnet Hüfte und Knie aus den Aufsetzpunkten beider Schuhe. Auch beim Anfahren, Anhalten und Drehen bleibt der Stützfuß in Deckkoordinaten fixiert.
- `src/company.ts` steuert Blickkontakt, das Prüfen der Manschette, ein Vorbeugen zu Einrichtungsgegenständen, Gesten und das Wechselspiel von Sprechen und Zuhören. `src/expression.ts` bewegt Augenlider, Brauen, Mund und Kinn. Die Mundbewegungen sind frei inszeniert. Einzelne Sätze sind nicht vertont.

Das Verhalten veranschaulicht mögliche Situationen an Bord. Die Dienstwege sind keine historisch belegten Tagesabläufe einzelner Menschen. Die Personen bleiben in ihrem jeweiligen Bereich. Die kurze Untergangsinszenierung hat eine eigene Regie. Die Kollisionsprüfung verwendet Grundrisse und Körperabstände. Sie simuliert keine Berührungen einzelner Finger, Stoffe oder Hutkrempen.

## Lokal prüfen

`node tests/people.mjs people-final` speichert sieben Spielansichten vom Bootsdeck, aus dem Maschinenraum und dem Kesselraum unter `qa-runs/people-final/`. Die Kamera richtet sich nach den aktuellen Positionen des Maschinenpersonals. Für den Direktvergleich von Kopf und Körper unter konstantem Licht eignet sich die separate Figurenansicht.

`node --experimental-strip-types --test tests/people.test.mjs` prüft die Mittelnaht beim Beugen, den Hals bei Kopfdrehungen und die unabhängige Bewegung der Finger und des Rocksaums.

`node --experimental-strip-types --test tests/portrait.test.mjs` prüft bei allen 19 Köpfen die Lippen in Ruhe und beim Sprechen, den Lidschluss mit gleichzeitigem Lächeln und Blickwechsel sowie die Zahl der Dreiecke. Strahlentests kontrollieren den Kontakt der Haarwurzeln mit der Haut und den Abstand der Frisur darüber. Weitere Tests kontrollieren die Hornhaut beim Blinzeln, die Bewegung der Gesichtshaare, das vereinfachte Fernmodell und die Blickbewegungen zweier Varianten mit und ohne Blickkontakt.

`node --experimental-strip-types --test tests/garments.test.mjs` prüft Saum, Kniebewegung und Bodenkontakt der Sohlen.

`node --experimental-strip-types --test tests/motion.test.mjs tests/traffic.test.mjs` prüft Fußkontakt, Schritttempo bei unterschiedlichen Bildraten, alle Außenrouten, die Gänge auf zehn Decks, Begegnungen und Mimik.

`node tests/figures.mjs wardrobe-final` rendert je vier Tafeln mit frontalen, schrägen und seitlichen Kopfansichten, Oberkörpern und Ganzkörpern unter identischer Beleuchtung. Die Aufnahmen liegen unter `qa-runs/wardrobe-final/`.

`node tests/stewards.mjs` öffnet einen isolierten Vite-Server und rendert elf Spieleinstellungen mit Edge. Unter `qa-runs/stewards/` liegen Ansichten des Gesprächs, einer Begegnung mit dem Steward, der Promenade, des C-Deck-Gangs und der Gesellschaftsräume. Anschließend simuliert der Test je 106,5 Sekunden in elf Innenbereichen. Er prüft Abstände und die erreichten Stationen. In neun Bereichen geht der Besucher zusätzlich geradeaus durch den Hauptgang. `--rooms` überspringt die Aufnahmen.
