# Menschen im Rundgang

Auf dem Bootsdeck führen die beiden Personen nahe der mittleren Reling ein Gespräch. Sie pausieren, wenden sich zum Atlantik und drehen sich wieder zueinander. Der Steward passiert die Liegestühle und prüft die freie Fläche vor den Türen. Im Speisesaal der ersten Klasse hat jeder der beiden Stewards acht Stationen entlang der Haupt- und Quergänge. In der Empfangshalle führt der Weg vom Speisesaal über den Teppich zurück zum Eingang.

## Bewegung und Kollision

- `src/itinerary.ts` beschreibt Orte, Blickrichtungen, Tätigkeiten und Aufenthaltszeiten. 34 Figuren verteilen sich auf beide Seiten des Bootsdecks und der Promenade. In den Kabinengängen bewegen sich acht Personen auf der jeweils aktiven Ebene.
- `src/errands.ts` prüft vor einem Schritt den Grundriss, andere Personen und die Position des Besuchers. Der geplante Schritt reserviert für kurze Zeit einen Wegabschnitt. Bei einem Hindernis prüft die Figur seitliche Wege. Ist kein Platz, wartet sie und kann ein blockiertes Ziel überspringen.
- `src/gait.ts` berechnet Hüfte und Knie aus den Aufsetzpunkten beider Schuhe. Auch beim Anfahren, Anhalten und Drehen bleibt der Stützfuß in Deckkoordinaten fixiert.
- `src/company.ts` steuert Blickkontakt, das Prüfen der Manschette, ein Vorbeugen zu Einrichtungsgegenständen, Gesten und das Wechselspiel von Sprechen und Zuhören. `src/expression.ts` bewegt Augenlider, Brauen, Mund und Kinn. Die Mundbewegungen sind frei inszeniert. Einzelne Sätze sind nicht vertont.

Die sechs Figuren sind fiktiv. Das Verhalten veranschaulicht mögliche Situationen an Bord. Die Dienstwege sind keine historisch belegten Tagesabläufe einzelner Menschen. Die Personen bleiben in ihrem jeweiligen Bereich. Die kurze Untergangsinszenierung hat eine eigene Regie. Die Kollisionsprüfung verwendet Grundrisse und Körperabstände. Sie simuliert keine Berührungen einzelner Finger, Stoffe oder Hutkrempen.

## Lokal prüfen

`node --experimental-strip-types --test tests/motion.test.mjs tests/traffic.test.mjs` prüft Fußkontakt, Schritttempo bei unterschiedlichen Bildraten, alle Außenrouten, die Gänge auf zehn Decks, Begegnungen und Mimik.

`node tests/stewards.mjs` öffnet einen isolierten Vite-Server und rendert neun Spieleinstellungen mit Edge. Unter `qa-runs/stewards/` liegen Ansichten des Gesprächs, einer Begegnung mit dem Steward, der Promenade, des C-Deck-Gangs und der Gesellschaftsräume. Anschließend simuliert der Test je 106,5 Sekunden in elf Innenbereichen. Er prüft Abstände und die erreichten Stationen. In neun Bereichen geht der Besucher zusätzlich geradeaus durch den Hauptgang. `--rooms` überspringt die Aufnahmen.
