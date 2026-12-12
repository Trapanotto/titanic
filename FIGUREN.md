# Menschen im Rundgang

Auf dem Bootsdeck führen die beiden Personen nahe der mittleren Reling ein Gespräch. Sie pausieren, wenden sich zum Atlantik und drehen sich wieder zueinander. Der Steward passiert die Liegestühle und prüft die freie Fläche vor den Türen. Im Speisesaal der ersten Klasse hat jeder der beiden Stewards acht Stationen entlang der Haupt- und Quergänge. In der Empfangshalle führt der Weg vom Speisesaal über den Teppich zurück zum Eingang.

## Gesichter und Kleidung

Die Besetzung umfasst 19 fiktive Varianten. 17 davon sind auf Bootsdeck und Promenade vertreten. Grundlage bleiben sechs Porträts und sechs Kostümschnitte. Die Varianten teilen daher einzelne Gesichtszüge und können mehrmals an Bord vorkommen.

- `src/cast.ts` kombiniert Gesicht, Körperbau und Schnitt. Die zugehörigen Geometrien variieren an Kinn, Wangen, Stirn, Nase und Augen. Die Porträts liegen als Texturen auf beweglichen 3D-Köpfen. Für einige Gesichter werden zwei Vorlagen über gemeinsame anatomische Bezugspunkte gemischt.
- `src/portrait.ts` rundet den Unterkiefer vom Kinn zu den Ohren. `src/profile.ts` bindet den Hals an zwei Gelenke. Der Kragen bleibt am Oberkörper und der Nacken folgt der Drehung und Neigung des Kopfs.
- `src/barber.ts` formt Scheitel, Schläfen, Dutt und Bart aus gebogenen, sich verjüngenden Strähnen. `src/outfitter.ts` und `src/millinery.ts` modellieren unter anderem Melone, Filzhut, Schiebermütze, Strohhut, Rosetten und Drahtbrillen.
- `src/tailoring.ts`, `src/sleeves.ts` und `src/haberdashery.ts` passen Oberkörper, Ärmel, Revers und Fliege aneinander an. Das Revers folgt den gemessenen Nähten des jeweiligen Schnitts. Mehrere Anzüge und Kleider verwenden neu gefärbte Stoffe.

- `src/trousers.ts` modelliert die Arbeitshose mit gemeinsamer Mittelnaht bis zur Schrittgabel. Die Gewichte verteilen die Bewegung auf Becken, Oberschenkel und Knie. Über dem offenen Arbeitshemd liegen gewölbte Hosenträger mit Lederriemen und Schnallen. Die Schiebermütze hat acht Bahnen mit Nähten und einem prozeduralen Webmuster.
- `src/hands.ts` biegt die Finger bei Inspektionen oder im Gespräch und öffnet die Hand bei Gesten. Der Rocksaum hat getrennte Formen für beide Schritte und eine seitliche Auslenkung, die verzögert auf Richtungswechsel reagiert.

Die Erweiterung verwendet die vorhandenen Projekttexturen und eigene Geometrie. Die Herkunft der vorhandenen Gesichtstopologie ist in `public/credits/README.txt` dokumentiert. Bei größerer Entfernung wechselt die Darstellung zu vereinfachten Modellen. Einzelne feine Accessoires und Haare entfallen dabei.

## Bewegung und Kollision

- `src/itinerary.ts` beschreibt Orte, Blickrichtungen, Tätigkeiten und Aufenthaltszeiten. 34 Figuren verteilen sich auf beide Seiten des Bootsdecks und der Promenade. In den Kabinengängen bewegen sich acht Personen auf der jeweils aktiven Ebene.
- `src/errands.ts` prüft vor einem Schritt den Grundriss, andere Personen und die Position des Besuchers. Der geplante Schritt reserviert für kurze Zeit einen Wegabschnitt. Bei einem Hindernis prüft die Figur seitliche Wege. Ist kein Platz, wartet sie und kann ein blockiertes Ziel überspringen.
- `src/gait.ts` berechnet Hüfte und Knie aus den Aufsetzpunkten beider Schuhe. Auch beim Anfahren, Anhalten und Drehen bleibt der Stützfuß in Deckkoordinaten fixiert.
- `src/company.ts` steuert Blickkontakt, das Prüfen der Manschette, ein Vorbeugen zu Einrichtungsgegenständen, Gesten und das Wechselspiel von Sprechen und Zuhören. `src/expression.ts` bewegt Augenlider, Brauen, Mund und Kinn. Die Mundbewegungen sind frei inszeniert. Einzelne Sätze sind nicht vertont.

Das Verhalten veranschaulicht mögliche Situationen an Bord. Die Dienstwege sind keine historisch belegten Tagesabläufe einzelner Menschen. Die Personen bleiben in ihrem jeweiligen Bereich. Die kurze Untergangsinszenierung hat eine eigene Regie. Die Kollisionsprüfung verwendet Grundrisse und Körperabstände. Sie simuliert keine Berührungen einzelner Finger, Stoffe oder Hutkrempen.

## Lokal prüfen

`node tests/people.mjs people-final` speichert sieben Spielansichten vom Bootsdeck, aus dem Maschinenraum und dem Kesselraum unter `qa-runs/people-final/`. Die Kamera richtet sich nach den aktuellen Positionen des Maschinenpersonals. Für den Direktvergleich von Kopf und Körper unter konstantem Licht eignet sich die separate Figurenansicht.

`node --experimental-strip-types --test tests/people.test.mjs` prüft die Mittelnaht beim Beugen, den Hals bei Kopfdrehungen und die unabhängige Bewegung der Finger und des Rocksaums.

`node --experimental-strip-types --test tests/motion.test.mjs tests/traffic.test.mjs` prüft Fußkontakt, Schritttempo bei unterschiedlichen Bildraten, alle Außenrouten, die Gänge auf zehn Decks, Begegnungen und Mimik.

`node tests/figures.mjs wardrobe-final` rendert je vier Tafeln mit frontalen, schrägen und seitlichen Kopfansichten, Oberkörpern und Ganzkörpern unter identischer Beleuchtung. Die Aufnahmen liegen unter `qa-runs/wardrobe-final/`.

`node tests/stewards.mjs` öffnet einen isolierten Vite-Server und rendert elf Spieleinstellungen mit Edge. Unter `qa-runs/stewards/` liegen Ansichten des Gesprächs, einer Begegnung mit dem Steward, der Promenade, des C-Deck-Gangs und der Gesellschaftsräume. Anschließend simuliert der Test je 106,5 Sekunden in elf Innenbereichen. Er prüft Abstände und die erreichten Stationen. In neun Bereichen geht der Besucher zusätzlich geradeaus durch den Hauptgang. `--rooms` überspringt die Aufnahmen.
