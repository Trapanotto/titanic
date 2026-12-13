# Die letzte Nacht · Technische und historische Grundlage

Der 74-Sekunden-Film stellt den Verlauf in zwölf selbst gestalteten Einstellungen dar. Die Zeitabstände sind für die Kamera verkürzt. Aus dem Abspielzeitpunkt lassen sich die Positionen beider Schiffsteile, der Boote, der Riemen und der Trümmer auch beim Rückwärtsspulen neu berechnen.

## Rettungsboote

Der [britische Untersuchungsbericht von 1912](https://www.titanicinquiry.org/BOTInq/BOTReport/BOTRepBoats.php) beschreibt das Freimachen, Ausschwenken und Fieren der Boote. Für ihre Reihenfolge verwendet das Modell die Tabelle von Wormstedt, Fitch und Behe, wiedergegeben bei [Samuel Halpern, Lifeboats, Launch Times, List and Trim](https://www.encyclopedia-titanica.org/lifeboats-launch-times-list-and-trim-1.html). Die Schätzungen der Uhrzeiten und einzelne Reihenfolgen an Backbord unterscheiden sich je nach Quelle.

| Schiffsseite | Reihenfolge im Film |
| --- | --- |
| Steuerbord | 7, 5, 3, 1, 9, 11, 13, 15, C |
| Backbord | 8, 6, 16, 14, 12, 2, 10, 4, D |

Die Kamera begleitet Boot 6 bis aufs Wasser. Faltboote C und D liegen vor dem Aussetzen bei den Kuttern. A und B kommen beim Überfluten des vorderen Bootsdecks frei. B treibt gekentert weiter. Die Belegung ist als kleine Gruppe vereinfachter Figuren dargestellt. Sie bildet keine Passagierliste ab. Ruderbewegungen, Fallleinen und Abstände auf der See sind gestaltet. Das Umladen zwischen Booten wird ausgelassen.

## Rumpf und Wasser

Das [Marine Forensics Panel, The Breakup of Titanic](https://www.titanicmodel.net/uploads/4/1/6/0/41607523/mfp_breakup_paper.pdf) untersucht anhand der Wrackteile, wie der Rumpf in der Nähe der Wasseroberfläche versagt haben kann. Die [Sammlung von Augenzeugenberichten von Bill Wormstedt](https://www.encyclopedia-titanica.org/articles/wormstedt.pdf) enthält unterschiedliche Beobachtungen zur Trennung und zum letzten Aufrichten des Hecks. [Archibald Gracie](https://www.gutenberg.org/cache/epub/67584/pg67584-images.html) berichtet über den vorderen Schornstein und das gekenterte Faltboot.

Die Inszenierung trennt den Rumpf zwischen drittem und viertem Schornstein bei rund 17 Grad Trimm. Das Heck sinkt kurz zurück, richtet sich daraufhin steil auf und verschwindet. Die genaue Neigung, die Folge der Schornsteinstürze, die abgerissenen Deckprofile und die Bewegung der Bruchstücke sind Modellentscheidungen. Die Geometrie öffnet die Außenhaut und legt Träger, Decks und Leitungen frei. Weißwasser folgt der Lage beider Hälften an der Wasserlinie. Die Bewegung beruht auf zeitgesteuerten Posen, Wellenfunktionen und Partikelbahnen. Eine Berechnung des einströmenden Wasservolumens, der Festigkeit und der inneren Flutung ist darin nicht enthalten.

## Die Außendecks des begehbaren Modells

Die Schiffsgeometrie wird im Rundgang und im Film gemeinsam verwendet. Der [Deckplan der Encyclopedia Titanica für A-Deck](https://www.encyclopedia-titanica.org/titanic-deckplans/a-deck.html) beschreibt das freie achtere Promenadendeck. Im Rundgang lassen sich die beiden Seiten hier und auf dem Bootsdeck achtern zu Fuß verbinden. Lage, Beschilderung und Gestaltung der 26 Passagetüren einschließlich der beiden Niedergänge auf Vor- und Achterdeck sind an das Gangraster des Modells angepasst. Die Maße geben keine dokumentierten Originalpositionen der Türen wieder.

## Prüfung

`node --experimental-strip-types --test tests/film.test.mjs` prüft Reihenfolge, Rückwärtsspulen, Schiffsbruch und Rückkehr zum intakten Modell. Bei laufender Entwicklungsfassung erzeugt `node tests/sinking.mjs filmplus 32 51 58 64 70` in Edge einzelne Filmansichten und eine Ansicht nach der Rückkehr zum Rundgang. Der vollständige Abspieltest läuft mit `npm run test:film` über die lokale Produktionsvorschau.
