# Die letzte Nacht · Technische und historische Grundlage

Der 80-Sekunden-Film stellt den Verlauf in zwölf selbst gestalteten Einstellungen dar. Die Zeitabstände sind für die Kamera verkürzt. Aus dem Abspielzeitpunkt lassen sich die Positionen beider Schiffsteile, der Boote, der Riemen und der Trümmer auch beim Rückwärtsspulen neu berechnen.

## Rettungsboote

Der [britische Untersuchungsbericht von 1912](https://www.titanicinquiry.org/BOTInq/BOTReport/BOTRepBoats.php) beschreibt das Freimachen, Ausschwenken und Fieren der Boote. Für ihre Reihenfolge verwendet das Modell die Tabelle von Wormstedt, Fitch und Behe, wiedergegeben bei [Samuel Halpern, Lifeboats, Launch Times, List and Trim](https://www.encyclopedia-titanica.org/lifeboats-launch-times-list-and-trim-1.html). Die Schätzungen der Uhrzeiten und einzelne Reihenfolgen an Backbord unterscheiden sich je nach Quelle.

| Schiffsseite | Reihenfolge im Film |
| --- | --- |
| Steuerbord | 7, 5, 3, 1, 9, 11, 13, 15, C |
| Backbord | 8, 6, 16, 14, 12, 2, 10, 4, D |

Die Kamera begleitet Boot 6 bis aufs Wasser. Faltboote C und D liegen vor dem Aussetzen bei den Kuttern. A und B kommen beim Überfluten des vorderen Bootsdecks frei. B treibt gekentert weiter. Die Belegung ist als kleine Gruppe vereinfachter Figuren dargestellt. Haltung, Kopfbedeckung, Decken und Korkwesten wechseln zufällig. Sie bildet keine Passagierliste ab. Ruderbewegungen, Fallleinen und Abstände auf der See sind gestaltet. Das Umladen zwischen Booten wird ausgelassen.

## Rumpf und Wasser

Das [Marine Forensics Panel, The Breakup of Titanic](https://www.titanicmodel.net/uploads/4/1/6/0/41607523/mfp_breakup_paper.pdf) untersucht anhand der Wrackteile, wie der Rumpf in der Nähe der Wasseroberfläche versagt haben kann. Die [Sammlung von Augenzeugenberichten von Bill Wormstedt](https://www.encyclopedia-titanica.org/articles/wormstedt.pdf) enthält unterschiedliche Beobachtungen zur Trennung und zum letzten Aufrichten des Hecks. [Archibald Gracie](https://www.gutenberg.org/cache/epub/67584/pg67584-images.html) berichtet über den vorderen Schornstein und das gekenterte Faltboot.

Die Inszenierung trennt den Rumpf zwischen drittem und viertem Schornstein bei rund 17 Grad Trimm. Das Heck sinkt kurz zurück, richtet sich daraufhin steil auf und verschwindet. Vor dem Bruch neigt sich das Schiff erst rund 3 Grad nach Steuerbord, später bis zu 6 Grad nach Backbord. Vier Raketen stehen für die etwa acht, von denen der Untersuchungsbericht spricht. In welche Richtung der erste Schornstein fiel, ist umstritten, im Film fällt er nach Backbord. Die Belege stehen im [Abgleich mit den Quellen](ABGLEICH.md). Die genaue Neigung, die Folge der Schornsteinstürze, die abgerissenen Deckprofile und die Bewegung der Bruchstücke sind Modellentscheidungen. Die Geometrie öffnet die Außenhaut und legt Träger, Decks und Leitungen frei. Der dritte Schornstein treibt nach dem Sturz einen Augenblick, bevor er vollläuft; auch das ist gestaltet. Heck, Ruder, Wellenhosen und Schrauben sind in `src/plates.ts` modelliert, die Bruchkante in `src/fracture.ts`. Weißwasser folgt der Lage beider Hälften an der Wasserlinie (`src/whitewater.ts`): Tropfen, zerrissene Schaumballen und Sprühnebel steigen dort auf, wo der Rumpf ins Meer schneidet, wo die Schornsteine aufschlagen und wo das Heck zurückfällt. Jeder Tropfen behält Ort und Wucht seiner Entstehung, auch wenn die Quelle weiterwandert oder versiegt. Das vordere Ende bleibt nach dem Bruch noch gut zwei Sekunden sichtbar. Das Meer merkt sich die letzten Lagen beider Rumpfhälften, daher bleibt hinter ihnen eine Schaumspur zurück (`src/flood.ts`). Die Bewegung beruht auf zeitgesteuerten Posen, Wellenfunktionen und Partikelbahnen. Eine Berechnung des einströmenden Wasservolumens, der Festigkeit und der inneren Flutung ist darin nicht enthalten.

## Eisberg, Licht und Menschen

Die Form des Eisbergs folgt Schilderungen von Überlebenden, die ihn mit dem Felsen von Gibraltar verglichen. Eine Zusammenstellung der Aussagen gibt [Rare Historical Photos](https://rarehistoricalphotos.com/iceberg-sunk-titanic-1912/). Bruchflächen, Schmelzmulden, Wasserlinie und Schneeauflage sind gestaltet, ebenso die genaue Berührung mit dem Bug. `src/iceberg.ts` erzeugt die Geometrie ohne externe Dateien. Beim Vorbeigleiten brechen Eisstücke ab und fallen auf das Bootsdeck. Überlebende berichteten von Eis auf dem vorderen Welldeck; die Verlagerung in den Bildausschnitt ist gestaltet.

Die Nacht war mondlos. Damit der Rumpf lesbar bleibt, erhält jede Einstellung ein schwaches, kühles Führungslicht als Ersatz für Sternenlicht (`src/filmLight.ts`). Die Wandlampen beleuchten Decks, Wände und Menschen (`src/deckLamps.ts`), die Laternen der Rettungsboote ihre Insassen. Die Farbgebung wechselt mit den vier Abschnitten des Films und verliert zum Ende hin an Farbe. Mit dem Stromausfall erlöschen Fenster, Decklampen und Kuppel. Die Laternen der Rettungsboote brennen weiter. Auf dem Wasser ziehen sich die Spiegelungen der Lampen zu senkrechten Streifen. Unbeleuchtete Kabinen bleiben samt Vorhängen dunkel (`src/deckWindows.ts`). Notraketen erhellen für einen Augenblick das Deck (`src/rockets.ts`). Nach dem Stopp der Maschinen bläst Dampf an den vorderen drei Schornsteinen ab.

Ab dem Aussetzen der Boote füllen vereinfachte Figuren die offenen Decks und gehen später nach achtern (`src/crowd.ts`). Wen das Wasser erreichen würde, der bricht vorher auf und läuft ihm davon. Am steil aufgerichteten Heck sind nur noch Menschen zu sehen, die sich halten können. Ihre Zahl liegt unter der Zahl der Menschen, die tatsächlich noch an Bord waren. Haltung, Kleidung und Wege stellen keine einzelnen Personen dar. Menschen im Wasser oder im Fallen zeigt der Film bewusst nicht. Figuren kommen nur bei einem Schnitt hinzu oder fallen weg. Die letzte Einstellung blickt aus der Nähe der Rettungsboote auf das Heck und steigt danach zu den Sternen auf. Eine Schlusstafel nennt Uhrzeit und Opferzahl.

In der letzten Einstellung kommt die Kamera zwei Booten bis auf wenige Meter nahe. Dort sitzen die Menschen aus dem Rundgang mit ihren Gesichtern und Kleidern (`src/survivors.ts`). Jede Haltung wird einmal eingefroren und für alle passenden Plätze gemeinsam gezeichnet. Die meisten schauen zum Heck, einige wenden sich ab. An jedem ausgelegten Riemen sitzt ein Ruderer, der im Takt seines Riemens zieht. Die übrigen Boote behalten einfachere Figuren. Wer wo saß, ist frei erfunden.

## Ton

Der Ton entsteht im Browser und folgt denselben Zeitpunkten wie das Bild (`src/filmSound.ts`): drei Glockenschläge aus dem Krähennest, das Schleifen am Eis, abblasender Dampf, knarrende Taljen, ächzender Rumpf, stürzende Schornsteine, Stromausfall, Bruch und aufsteigende Luft. Die Zeiten der Einschläge stammen aus `src/whitewater.ts`. Wer am Zeitregler zieht, löst die übersprungenen Geräusche nicht aus. Klangfarbe und Lautstärke sind gestaltet, nicht belegt. `tests/filmSound.test.mjs` prüft die Zuordnung zum Bild.

## Rumpf im Modell

Vor- und Achterdeck folgen im Modell dem Sprung des Rumpfs, also dem leichten Anstieg zu Bug und Heck, ohne Stufe. Beim Original waren die Welldecks vor der Brücke und vor dem Poopdeck abgesenkt. Diese Abweichung bleibt bestehen, weil im begehbaren Grundriss an dieser Stelle Räume auf C-Deck liegen.

## Die Außendecks des begehbaren Modells

Die Schiffsgeometrie wird im Rundgang und im Film gemeinsam verwendet. Der [Deckplan der Encyclopedia Titanica für A-Deck](https://www.encyclopedia-titanica.org/titanic-deckplans/a-deck.html) beschreibt das freie achtere Promenadendeck. Im Rundgang lassen sich die beiden Seiten hier und auf dem Bootsdeck achtern zu Fuß verbinden. Lage, Beschilderung und Gestaltung der 26 Passagetüren einschließlich der beiden Niedergänge auf Vor- und Achterdeck sind an das Gangraster des Modells angepasst. Die Maße geben keine dokumentierten Originalpositionen der Türen wieder. Auf dem Achterdeck stehen Bänke, Spills, Ladekräne und die erhöhte Dockbrücke (`src/afterDeck.ts`). Ihre Arbeitslampen beleuchten nachts das Deck. Das Vorschiff bleibt bis auf die Lampe am Niedergang dunkel, damit der Ausguck nicht geblendet wird.

## Prüfung

`node --experimental-strip-types --test tests/film.test.mjs` prüft Reihenfolge, Rückwärtsspulen, Schiffsbruch und Rückkehr zum intakten Modell. `tests/crowd.test.mjs` prüft, dass die Figuren innerhalb der Reling bleiben, nicht springen und nur an Schnitten erscheinen oder verschwinden. Bei laufender Entwicklungsfassung erzeugt `node tests/sinking.mjs filmplus 32 51 58 64 70` in Edge einzelne Filmansichten und eine Ansicht nach der Rückkehr zum Rundgang. Der vollständige Abspieltest läuft mit `npm run test:film` über die lokale Produktionsvorschau.
